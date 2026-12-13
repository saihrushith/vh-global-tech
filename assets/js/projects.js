(function () {
  const root = document.querySelector('#projects');
  if (!root) return;
  function active(button, selector) {
    root.querySelectorAll(selector).forEach(function (item) {
      const selected = item === button;
      item.classList.toggle('is-active', selected);
      item.setAttribute('aria-pressed', String(selected));
    });
  }
  function set(selector, value) { root.querySelector(selector).textContent = value; }
  const documents = {
    invoice: ['invoice-1042.pdf', 'Invoice', 'Northstar Supplies', 'INV-1042', '₹ 24,500.00'],
    receipt: ['receipt-285.pdf', 'Receipt', 'City Office Mart', 'REC-285', '₹ 3,250.00']
  };
  root.querySelectorAll('[data-document]').forEach(function (button) {
    button.addEventListener('click', function () {
      active(button, '[data-document]');
      const d = documents[button.dataset.document];
      ['file', 'type', 'supplier', 'reference', 'total'].forEach(function (key, i) { set('[data-doc-' + key + ']', d[i]); });
    });
  });
  const periods = {
    month: ['₹ 1,24,800', 'For the sample month', '₹ 72,000', '₹ 33,000', '₹ 19,800', '57.7%', '26.4%', '15.9%'],
    year: ['₹ 14,97,600', 'For the sample year', '₹ 8,64,000', '₹ 3,96,000', '₹ 2,37,600', '57.7%', '26.4%', '15.9%']
  };
  root.querySelectorAll('[data-period]').forEach(function (button) {
    button.addEventListener('click', function () {
      active(button, '[data-period]');
      const d = periods[button.dataset.period];
      ['total', 'period', 'compute', 'storage', 'network'].forEach(function (key, i) { set('[data-cloud-' + key + ']', d[i]); });
      ['compute', 'storage', 'network'].forEach(function (key, i) { root.querySelector('[data-cloud-bar="' + key + '"]').style.width = d[i + 5]; });
    });
  });
  const tickets = {
    access: ['“I can’t sign in to my account and need access to my order.”', 'Account access', 'High', 'Account support'],
    billing: ['“Could you explain the charge on my latest invoice?”', 'Billing enquiry', 'Normal', 'Billing support']
  };
  root.querySelectorAll('[data-ticket]').forEach(function (button) {
    button.addEventListener('click', function () {
      active(button, '[data-ticket]');
      const d = tickets[button.dataset.ticket];
      ['message', 'topic', 'priority', 'route'].forEach(function (key, i) { set('[data-ticket-' + key + ']', d[i]); });
    });
  });
})();

