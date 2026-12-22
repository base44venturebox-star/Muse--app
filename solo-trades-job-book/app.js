const KEY='solo_trades_job_book_v1';let records=[];try{records=JSON.parse(localStorage.getItem(KEY)||'[]')}catch(e){}
let deferred=null;if('serviceWorker'in navigator)addEventListener('load',()=>navigator.serviceWorker.register('./sw.js').catch(console.error));
const $=id=>document.getElementById(id);
addEventListener('beforeinstallprompt',e=>{e.preventDefault();deferred=e;$('installBtn').classList.remove('hidden')});
$('installBtn').onclick=async()=>{if(!deferred)return;deferred.prompt();await deferred.userChoice;deferred=null;$('installBtn').classList.add('hidden')};
const money=n=>'$'+Number(n||0).toLocaleString(undefined,{maximumFractionDigits:2});
function save(){localStorage.setItem(KEY,JSON.stringify(records))}
function render(){const f=$('filter').value;const rows=records.map((r,i)=>[r,i]).filter(([r])=>!f||r.status===f);
$('statJobs').textContent=records.length;$('statQuoted').textContent=money(records.reduce((s,r)=>s+ +r.quote||s,0));
$('statDone').textContent=money(records.filter(r=>['Done','Paid'].includes(r.status)).reduce((s,r)=>s+(+r.quote||0),0));
$('recordCount').textContent=rows.length+' shown';$('itemList').innerHTML='';
if(!rows.length)$('itemList').innerHTML='<li class="p-3 text-sm text-slate-500">No jobs yet. Add your first job above.</li>';
rows.forEach(([r,i])=>{const li=document.createElement('li');li.className='p-3 rounded-xl bg-white dark:bg-slate-900 shadow-sm';
li.innerHTML=`<div class="flex justify-between gap-2"><b class="text-sm"></b><span class="text-xs px-2 py-1 rounded-full bg-emerald-100 text-emerald-800"></span></div><div class="text-sm"></div><div class="text-xs text-slate-500"></div>`;
li.querySelector('b').textContent=r.client;li.querySelector('span').textContent=r.status;
li.children[1].textContent=r.job+(r.quote?' — '+money(r.quote):'');
li.children[2].textContent=[r.date,r.phone].filter(Boolean).join(' · ');
const del=document.createElement('button');del.className='mt-2 min-h-[44px] px-3 rounded-lg bg-slate-200 dark:bg-slate-800 text-xs';del.textContent='Delete';
del.onclick=()=>{records.splice(i,1);save();render()};li.appendChild(del);$('itemList').appendChild(li)})}
$('jobForm').onsubmit=e=>{e.preventDefault();records.unshift({client:$('client').value.trim(),phone:$('phone').value.trim(),job:$('job').value.trim(),date:$('date').value,quote:$('quote').value,status:$('status').value,created_at:new Date().toISOString()});e.target.reset();save();render()};
$('filter').onchange=render;
$('exportBtn').onclick=()=>{const rows=[['client','phone','job','date','quote','status']].concat(records.map(r=>[r.client,r.phone,r.job,r.date,r.quote,r.status]));
const csv=rows.map(r=>r.map(c=>'"'+String(c??'').replace(/"/g,'""')+'"').join(',')).join('\n');
const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([csv],{type:'text/csv'}));a.download='solo-trades-job-book.csv';a.click();URL.revokeObjectURL(a.href)};
render();
