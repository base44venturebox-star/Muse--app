'use strict';
const KEY='expiry-tracker-v1';
let items=[]; try{items=JSON.parse(localStorage.getItem(KEY))||[]}catch(e){items=[]}
let filter='all';
const $=id=>document.getElementById(id);
const save=()=>localStorage.setItem(KEY,JSON.stringify(items));
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function daysLeft(expiry){const t=new Date();t.setHours(0,0,0,0);const d=new Date(expiry+'T00:00:00');return Math.round((d-t)/864e5)}
function status(d){return d<0?'expired':d<=7?'soon':'ok'}
function label(d){return d<0?`Expired ${-d}d ago`:d===0?'Expires today':d===1?'Expires tomorrow':`${d} days left`}
function render(){
  items.sort((a,b)=>a.expiry.localeCompare(b.expiry));
  const ds=items.map(i=>daysLeft(i.expiry));
  $('sExpired').textContent=ds.filter(d=>d<0).length;
  $('sSoon').textContent=ds.filter(d=>d>=0&&d<=7).length;
  $('sMonth').textContent=ds.filter(d=>d>=0&&d<=30).length;
  const shown=items.filter(i=>{const d=daysLeft(i.expiry);return filter==='all'||(filter==='expired'?d<0:d>=0&&d<=+filter)});
  $('empty').classList.toggle('hidden',shown.length>0);
  $('list').innerHTML=shown.map(i=>{const d=daysLeft(i.expiry);return `<li class="item ${status(d)}"><div><strong>${esc(i.name)}</strong> <span class="meta">× ${esc(i.qty)}</span><div class="badge">${label(d)}</div><div class="meta">${esc(i.expiry)}${i.lot?' · Lot '+esc(i.lot):''}${i.loc?' · '+esc(i.loc):''}</div></div><div class="actions"><button class="ghost small" data-sold="${i.id}">Sold / used</button><button class="ghost small" data-waste="${i.id}">Wasted</button></div></li>`}).join('');
  document.querySelectorAll('[data-sold],[data-waste]').forEach(b=>b.onclick=()=>{const id=b.dataset.sold||b.dataset.waste;const kind=b.dataset.sold?'sold':'wasted';const it=items.find(x=>x.id===id);if(it){it.done=kind;it.doneAt=new Date().toISOString();items=items.filter(x=>x.id!==id);const log=JSON.parse(localStorage.getItem(KEY+'-log')||'[]');log.push(it);localStorage.setItem(KEY+'-log',JSON.stringify(log));save();render()}});
}
$('add').onclick=()=>{const name=$('name').value.trim(),expiry=$('expiry').value;if(!name||!expiry){alert('Add a product name and expiry date.');return}
  items.push({id:Date.now().toString(36)+Math.random().toString(36).slice(2,7),name,expiry,qty:$('qty').value||1,lot:$('lot').value.trim(),loc:$('loc').value.trim()});
  ['name','lot','loc'].forEach(id=>$(id).value='');$('qty').value=1;save();render();$('name').focus()};
$('filters').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;filter=b.dataset.f;document.querySelectorAll('#filters button').forEach(x=>x.classList.toggle('on',x===b));render()});
function csvText(){const rows=[['product','expiry','days_left','quantity','lot','location'],...items.map(i=>[i.name,i.expiry,daysLeft(i.expiry),i.qty,i.lot,i.loc])];
  return rows.map(r=>r.map(v=>`"${String(v??'').replace(/"/g,'""')}"`).join(',')).join('\n')}
$('csv').onclick=()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([csvText()],{type:'text/csv'}));a.download='expiry-tracker.csv';a.click();URL.revokeObjectURL(a.href)};
$('share').onclick=async()=>{const text=items.length?items.map(i=>`${label(daysLeft(i.expiry))} — ${i.name} ×${i.qty} (${i.expiry})`).join('\n'):'No dated items tracked.';
  if(navigator.share){try{await navigator.share({title:'Expiry list',text})}catch(e){}}else{await navigator.clipboard.writeText(text);alert('Expiry list copied.')}};
render();
if('serviceWorker' in navigator)navigator.serviceWorker.register('./sw.js').catch(()=>{});
