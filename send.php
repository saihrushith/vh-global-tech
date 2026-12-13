<?php
declare(strict_types=1);

const INBOX = 'info@vhglobaltech.com';
const FAILED = 'We could not send your enquiry. Please email info@vhglobaltech.com directly.';
header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');

function respond(int $status, string $message): void {
    http_response_code($status);
    $ok = $status === 200;
    if (strpos($_SERVER['HTTP_ACCEPT'] ?? '', 'application/json') !== false) {
        header('Content-Type: application/json; charset=UTF-8');
        echo json_encode(compact('ok', 'message'));
    } else {
        header('Content-Type: text/html; charset=UTF-8');
        echo '<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>VH Global Technologies</title><link rel="stylesheet" href="css/studio.css"><main class="wrap block"><h1>VH Global Technologies</h1><p>',
            htmlspecialchars($message, ENT_QUOTES, 'UTF-8'), '</p><br><a class="btn" href="index.html#contact">Return to contact</a></main></html>';
    }
    exit;
}

function field(string $key, int $limit): string {
    $value = $_POST[$key] ?? '';
    if (!is_string($value) || strlen($value) > 4 * $limit ||
        !preg_match('//u', $value) || preg_match_all('/./us', $value) > $limit ||
        strpos($value, chr(0)) !== false ||
        ($key !== 'message' && preg_match('/[[:cntrl:]]/', $value))) {
        respond(422, 'Check the length and format of your details.');
    }
    return trim($value);
}

// The static preview can post only after this PHP handler is installed.
$preview = ($_SERVER['HTTP_ORIGIN'] ?? '') === 'https://saihrushith.github.io';
header('Vary: Origin');
if ($preview) {
    header('Access-Control-Allow-Origin: https://saihrushith.github.io');
    if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
        header('Access-Control-Allow-Methods: POST');
        header('Access-Control-Allow-Headers: X-VHGT-Form, Content-Type');
        http_response_code(204);
        exit;
    }
    if (($_SERVER['HTTP_X_VHGT_FORM'] ?? '') !== 'enquiry') {
        respond(403, 'Please use the website enquiry form.');
    }
}
if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    header('Allow: POST');
    respond(405, 'Use the website enquiry form.');
}
if ((!$preview && ($_SERVER['HTTP_SEC_FETCH_SITE'] ?? '') === 'cross-site') || !empty($_POST['website'])) {
    respond(403, 'Please use the enquiry form on our website.');
}
if ((int)($_SERVER['CONTENT_LENGTH'] ?? 0) > 24576) {
    respond(413, 'Please shorten your message.');
}
$name = field('name', 100);
$email = field('email', 254);
$topic = field('topic', 100);
$mobile = field('mobile', 24);
$digits = preg_replace('/[^0-9]/', '', $mobile);
if (!preg_match('/^\+?[0-9 ()-]+$/D', $mobile) || strlen($digits) < 7 || strlen($digits) > 15) {
    respond(422, 'Please enter a valid mobile number.');
}
$message = field('message', 1200);
if ($name === '' || $topic === '' || !filter_var($email, FILTER_VALIDATE_EMAIL)) {
    respond(422, 'Enter your name, a valid email address and an enquiry topic.');
}

// Count only valid requests. The temporary file contains a timestamp and count, no form data.
$bucket = hash('sha256', __DIR__ . '|' . ($_SERVER['REMOTE_ADDR'] ?? 'unknown'));
$file = @fopen(sys_get_temp_dir() . '/vhgt-' . $bucket, 'c+');
if (!$file || !flock($file, LOCK_EX)) {
    respond(503, FAILED);
}
$window = json_decode(stream_get_contents($file), true);
if (!is_array($window) || time() >= ($window['until'] ?? 0)) {
    $window = ['until' => time() + 600, 'count' => 0];
}
if ($window['count'] >= 5) {
    header('Retry-After: ' . max(1, $window['until'] - time()));
    respond(429, 'Too many enquiries. Try again in ten minutes or email info@vhglobaltech.com.');
}
$window['count']++;
rewind($file);
ftruncate($file, 0);
fwrite($file, json_encode($window));
fclose($file);

const ENQUIRY_LOG = 'vhgt-enquiries.jsonl';
function logDirectory(): string
{
    $documentRoot = $_SERVER['DOCUMENT_ROOT'] ?? '';
    $root = $documentRoot === '' ? false : realpath($documentRoot);
    if ($root === false) {
        throw new RuntimeException('Document root could not be resolved.');
    }

    $configured = getenv('VHGT_LOG_DIR');
    $directory = realpath($configured !== false && $configured !== '' ? $configured : dirname($root));
    if ($directory === false || !is_dir($directory)) {
        throw new RuntimeException('Private log directory does not exist.');
    }

    $rootPrefix = rtrim($root, DIRECTORY_SEPARATOR) . DIRECTORY_SEPARATOR;
    $directoryPrefix = rtrim($directory, DIRECTORY_SEPARATOR) . DIRECTORY_SEPARATOR;
    $compare = PHP_OS_FAMILY === 'Windows' ? 'strncasecmp' : 'strncmp';
    if ($compare($directoryPrefix, $rootPrefix, strlen($rootPrefix)) === 0) {
        throw new RuntimeException('Log directory must be outside the document root.');
    }

    return $directory;
}

function saveEnquiry(string $id, array $fields): bool
{
    $path = logDirectory() . DIRECTORY_SEPARATOR . ENQUIRY_LOG;
    if (is_link($path) || (file_exists($path) && !is_file($path))) {
        throw new RuntimeException('Invalid log file.');
    }

    $previousMask = umask(0077);
    $file = @fopen($path, 'c+b');
    umask($previousMask);
    if ($file === false) {
        throw new RuntimeException('Could not open the enquiry log.');
    }

    try {
        if (!flock($file, LOCK_EX)) {
            throw new RuntimeException('Could not lock the enquiry log.');
        }

        // A retry should not send another email. Check the newest records under the write lock.
        if (fseek($file, 0, SEEK_END) !== 0) {
            throw new RuntimeException('Could not locate the end of the enquiry log.');
        }
        $end = ftell($file);
        if ($end === false) {
            throw new RuntimeException('Could not read the enquiry log size.');
        }
        $start = max(0, $end - 524288);
        if (fseek($file, $start) !== 0) {
            throw new RuntimeException('Could not read recent enquiries.');
        }
        if ($start > 0) {
            fgets($file);
        }
        $recordPrefix = '{"id":"' . $id . '"';
        while (($record = fgets($file)) !== false) {
            if (strncmp($record, $recordPrefix, strlen($recordPrefix)) === 0) {
                return false;
            }
        }

        $record = json_encode(
            ['id' => $id, 'receivedAt' => gmdate('c'), 'answers' => $fields],
            JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_THROW_ON_ERROR
        ) . "\n";
        if (!feof($file) || fseek($file, $end) !== 0) {
            throw new RuntimeException('Could not reach the end of the enquiry log.');
        }
        if (fwrite($file, $record) !== strlen($record) || !fflush($file)) {
            ftruncate($file, $end);
            throw new RuntimeException('Could not store the full enquiry.');
        }

        return true;
    } finally {
        fclose($file);
    }
}


$id = field('submissionId', 36);
if ($id === '') {
    $id = bin2hex(random_bytes(16));
} elseif (!preg_match('/^[a-f0-9]{32}$/D', $id)) {
    respond(422, 'Please refresh the page and try again.');
}
$fields = compact('topic', 'name', 'email', 'mobile', 'message');
$id = hash('sha256', $id . json_encode($fields, JSON_THROW_ON_ERROR));
try {
    $new = saveEnquiry($id, $fields);
} catch (Throwable $error) {
    error_log('VHGT private enquiry storage unavailable.');
    respond(503, FAILED);
}
$thanks = 'Thank you! We received your enquiry and will be in touch.';
if (!$new) {
    respond(200, $thanks);
}
$labels = ['topic'=>'Interest', 'name'=>'Name', 'email'=>'Email', 'mobile'=>'Mobile number', 'message'=>'Message'];
$rows = '';
foreach ($fields as $key => $value) {
    $safe = nl2br(htmlspecialchars($value, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8'));
    $rows .= '<tr><th style="padding:12px;text-align:left;background:#edf3ff">' . $labels[$key]
        . '</th><td style="padding:12px">' . $safe . '</td></tr>';
}
$body = '<!doctype html><html><body style="font-family:Arial,sans-serif;color:#101936">'
    . '<h2 style="color:#173da9">VH Global Technologies | New enquiry</h2>'
    . '<table border="1" cellspacing="0" style="border-collapse:collapse;border-color:#cbd9e2">'
    . $rows . '</table><p>Reference: ' . $id . '</p></body></html>';
$headers = [
    'From' => 'VH Global Technologies <' . INBOX . '>',
    'Reply-To' => $email,
    'MIME-Version' => '1.0',
    'Content-Type' => 'text/html; charset=UTF-8',
    'Content-Transfer-Encoding' => 'quoted-printable'
];
$subject = strpos($topic, 'Free demo') === 0 ? 'Free demo request' : 'New website enquiry';
try {
    $sent = function_exists('mail') && @mail(INBOX, 'VH Global Technologies | ' . $subject,
        quoted_printable_encode($body), $headers, '-f' . INBOX);
} catch (Throwable $error) {
    $sent = false;
}
if (!$sent) {
    error_log('VHGT mail handoff failed for saved enquiry ' . $id);
}
respond(200, $thanks);
