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

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    header('Allow: POST');
    respond(405, 'Use the website enquiry form.');
}
if (($_SERVER['HTTP_SEC_FETCH_SITE'] ?? '') === 'cross-site' || !empty($_POST['website'])) {
    respond(403, 'Please use the enquiry form on our website.');
}
if ((int)($_SERVER['CONTENT_LENGTH'] ?? 0) > 24576) {
    respond(413, 'Please shorten your message.');
}
$name = field('name', 100);
$email = field('email', 254);
$topic = field('topic', 100);
$mobile = field('mobile', 24);
if ($mobile !== '') {
    $digits = preg_replace('/[^0-9]/', '', $mobile);
    if (!preg_match('/^\+?[0-9 ()-]+$/D', $mobile) || strlen($digits) < 7 || strlen($digits) > 15) {
        respond(422, 'Please enter a mobile number with 7 to 15 digits.');
    }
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

$mobileLine = $mobile === '' ? '' : "\r\nMobile: $mobile";
$body = "Website enquiry\r\n\r\nTopic: $topic\r\nName: $name\r\nEmail: $email$mobileLine\r\n\r\nMessage:\r\n$message";
$headers = [
    'From' => 'VH Global Technologies <' . INBOX . '>',
    'Reply-To' => $email,
    'MIME-Version' => '1.0',
    'Content-Type' => 'text/plain; charset=UTF-8',
    'Content-Transfer-Encoding' => 'base64'
];
$subject = strpos($topic, 'Free demo') === 0 ? 'Free demo request' : 'New website enquiry';
try {
    $sent = function_exists('mail') && @mail(INBOX, 'VH Global Technologies | ' . $subject,
        chunk_split(base64_encode($body)), $headers);
} catch (Throwable $error) {
    $sent = false;
}
if (!$sent) {
    respond(503, FAILED);
}
respond(200, 'Thank you! Your enquiry has been submitted.');
