const DOCS_KEY = 'invoice_maker_docs_v1';
const BIZ_KEY = 'invoice_maker_biz_v1';
let docs = JSON.parse(localStorage.getItem(DOCS_KEY) || '[]');
let docType = 'Invoice';
let deferredPrompt = null;

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => navigator.serviceWorker.register('./sw.js').catch(console.error));
}
window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  deferredPrompt = e;
  document.getElementById('installBtn').classList.remove('hidden');
});

const $ = (id) => document.getElementById(id);
const money = (n) => '$' + (Math.round(n * 100) / 100).toFixed(2);

function nextNumber() {
  const nums = docs.map((d) => parseInt(String(d.number).replace(/\D/g, ''), 10)).filter((n) => !isNaN(n));
  return 'INV-' + String((nums.length ? Math.max(...nums) : 1000) + 1);
}

function addItemRow(desc = '', qty = 1, price = '') {
  const row = document.createElement('div');
  row.className = 'item-row';
  row.innerHTML =
    '<div class="desc"><label>Description</label><input type="text" class="i-desc" placeholder="Labor, materials..."></div>' +
    '<div class="qty"><label>Qty</label><input type="number" class="i-qty" min="0" step="0.01" inputmode="decimal"></div>' +
    '<div class="price"><label>Price $</label><input type="number" class="i-price" min="0" step="0.01" inputmode="decimal"></div>' +
    '<button type="button" class="danger small i-del" aria-label="Remove item">✕</button>';
  row.querySelector('.i-desc').value = desc;
  row.querySelector('.i-qty').value = qty;
  row.querySelector('.i-price').value = price;
  row.querySelector('.i-del').addEventListener('click', () => { row.remove(); recalc(); });
  row.querySelectorAll('input').forEach((i) => i.addEventListener('input', recalc));
  $('items').appendChild(row);
}

function readItems() {
  return [...document.querySelectorAll('.item-row')].map((r) => ({
    desc: r.querySelector('.i-desc').value.trim(),
    qty: parseFloat(r.querySelector('.i-qty').value) || 0,
    price: parseFloat(r.querySelector('.i-price').value) || 0,
  })).filter((i) => i.desc || i.price);
}

function totals() {
  const sub = readItems().reduce((s, i) => s + i.qty * i.price, 0);
  const tax = sub * ((parseFloat($('taxRate').value) || 0) / 100);
  const disc = parseFloat($('discount').value) || 0;
  return { sub, tax, disc, grand: Math.max(0, sub + tax - disc) };
}

function recalc() {
  const t = totals();
  $('subTotal').textContent = money(t.sub);
  $('taxTotal').textContent = money(t.tax);
  $('discTotal').textContent = '-' + money(t.disc);
  $('grandTotal').textContent = money(t.grand);
}

function currentDoc() {
  const t = totals();
  return {
    id: Date.now(),
    type: docType,
    biz: $('bizName').value.trim(),
    client: $('clientName').value.trim(),
    number: $('docNumber').value.trim() || nextNumber(),
    date: $('docDate').value,
    due: $('dueDate').value,
    items: readItems(),
    taxRate: parseFloat($('taxRate').value) || 0,
    discount: t.disc,
    total: t.grand,
    notes: $('notes').value.trim(),
    paid: false,
  };
}

function saveDocs() { localStorage.setItem(DOCS_KEY, JSON.stringify(docs)); }

function renderSaved() {
  $('savedCount').textContent = docs.length + (docs.length === 1 ? ' document' : ' documents');
  const list = $('savedList');
  list.innerHTML = '';
  docs.forEach((d, idx) => {
    const li = document.createElement('li');
    li.className = 'saved';
    const left = document.createElement('div');
    const title = document.createElement('div');
    title.innerHTML = '<strong></strong> <span class="' + (d.paid ? 'paid' : 'unpaid') + '">' + (d.paid ? 'Paid' : 'Unpaid') + '</span>';
    title.querySelector('strong').textContent = d.type + ' ' + d.number;
    const meta = document.createElement('div');
    meta.className = 'meta';
    meta.textContent = (d.client || 'No client') + (d.date ? ' · ' + d.date : '');
    left.append(title, meta);
    const right = document.createElement('div');
    right.style.display = 'flex'; right.style.gap = '.4rem'; right.style.alignItems = 'center';
    const amt = document.createElement('span'); amt.className = 'amt'; amt.textContent = money(d.total);
    const toggle = document.createElement('button'); toggle.className = 'ghost small'; toggle.textContent = d.paid ? 'Unpaid' : 'Paid';
    toggle.addEventListener('click', () => { docs[idx].paid = !docs[idx].paid; saveDocs(); renderSaved(); });
    const del = document.createElement('button'); del.className = 'danger small'; del.textContent = '✕';
    del.addEventListener('click', () => { docs.splice(idx, 1); saveDocs(); renderSaved(); });
    right.append(amt, toggle, del);
    li.append(left, right);
    list.appendChild(li);
  });
}

function docText(d) {
  const lines = [
    d.type.toUpperCase() + ' ' + d.number,
    d.biz ? 'From: ' + d.biz : '',
    d.client ? 'Bill to: ' + d.client : '',
    d.date ? 'Date: ' + d.date : '',
    d.due ? 'Due: ' + d.due : '',
    '',
    ...d.items.map((i) => i.desc + '  x' + i.qty + '  ' + money(i.price) + '  =  ' + money(i.qty * i.price)),
    '',
    'Total: ' + money(d.total),
    d.notes ? '\n' + d.notes : '',
  ];
  return lines.filter((l) => l !== '').join('\n');
}

function setType(t) {
  docType = t;
  $('typeInvoice').classList.toggle('on', t === 'Invoice');
  $('typeEstimate').classList.toggle('on', t === 'Estimate');
  $('saveBtn').textContent = 'Save ' + t.toLowerCase();
}

$('typeInvoice').addEventListener('click', () => setType('Invoice'));
$('typeEstimate').addEventListener('click', () => setType('Estimate'));
$('addItem').addEventListener('click', () => addItemRow());
['taxRate', 'discount'].forEach((id) => $(id).addEventListener('input', recalc));
$('bizName').addEventListener('input', () => localStorage.setItem(BIZ_KEY, $('bizName').value));

$('saveBtn').addEventListener('click', () => {
  const d = currentDoc();
  if (!d.items.length) { alert('Add at least one item first.'); return; }
  docs.unshift(d);
  saveDocs();
  renderSaved();
  $('docNumber').value = nextNumber();
  $('clientName').value = '';
  $('items').innerHTML = '';
  addItemRow();
  recalc();
  alert(d.type + ' ' + d.number + ' saved. Total ' + money(d.total) + '.');
});

$('printBtn').addEventListener('click', () => {
  const d = currentDoc();
  const area = $('printArea');
  area.innerHTML = '<pre style="font-family:inherit;white-space:pre-wrap;font-size:14px"></pre>';
  area.querySelector('pre').textContent = docText(d);
  area.classList.remove('hidden');
  window.print();
  area.classList.add('hidden');
});

$('shareBtn').addEventListener('click', async () => {
  const d = currentDoc();
  const text = docText(d);
  if (navigator.share) {
    try { await navigator.share({ title: d.type + ' ' + d.number, text }); } catch (e) { /* user cancelled */ }
  } else {
    await navigator.clipboard.writeText(text);
    alert('Invoice copied — paste it into a text or email.');
  }
});

$('exportBtn').addEventListener('click', () => {
  const rows = [['type', 'number', 'client', 'date', 'due', 'total', 'paid'],
    ...docs.map((d) => [d.type, d.number, d.client, d.date, d.due, d.total.toFixed(2), d.paid ? 'yes' : 'no'])];
  const csv = rows.map((r) => r.map((c) => '"' + String(c).replace(/"/g, '""') + '"').join(',')).join('\n');
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
  const a = document.createElement('a');
  a.href = url; a.download = 'invoices.csv'; a.click();
  URL.revokeObjectURL(url);
});

$('installBtn').addEventListener('click', async () => {
  if (!deferredPrompt) return;
  deferredPrompt.prompt();
  await deferredPrompt.userChoice;
  deferredPrompt = null;
  $('installBtn').classList.add('hidden');
});

// init
$('bizName').value = localStorage.getItem(BIZ_KEY) || '';
$('docDate').value = new Date().toISOString().slice(0, 10);
const due = new Date(); due.setDate(due.getDate() + 14);
$('dueDate').value = due.toISOString().slice(0, 10);
$('docNumber').value = nextNumber();
addItemRow();
recalc();
renderSaved();
