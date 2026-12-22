const KEY='pool_route_chemical_log_v1';let records=[];try{records=JSON.parse(localStorage.getItem(KEY)||'[]')}catch(e){}
let deferred=null;if('serviceWorker'in navigator)addEventListener('load',()=>navigator.serviceWorker.register('./sw.js').catch(console.error));
const $=id=>document.getElementById(id);
addEventListener('beforeinstallprompt',e=>{e.preventDefault();deferred=e;$('installBtn').classList.remove('hidden')});
$('installBtn').onclick=async()=>{if(!deferred)return;deferred.prompt();await deferred.userChoice;deferred=null;$('installBtn').classList.add('hidden')};
function flags(r){const f=[];if(r.chlorine!==''&&(r.chlorine<1||r.chlorine>3))f.push('chlorine');if(r.ph!==''&&(r.ph<7.2||r.ph>7.6))f.push('pH');if(r.alk!==''&&(r.alk<80||r.alk>120))f.push('alkalinity');return f}
function save(){localStorage.setItem(KEY,JSON.stringify(records))}
function render(){$('statStops').textContent=records.length;$('statPools').textContent=new Set(records.map(r=>r.pool.toLowerCase())).size;
$('statFlags').textContent=records.filter(r=>flags(r).length).length;$('recordCount').textContent=records.length+' stops';$('itemList').innerHTML='';
if(!records.length)$('itemList').innerHTML='<li class="p-3 text-sm text-slate-500">No stops yet. Log your first pool above.</li>';
records.forEach((r,i)=>{const f=flags(r);const li=document.createElement('li');li.className='p-3 rounded-xl bg-white dark:bg-slate-900 shadow-sm';
li.innerHTML=`<div class="flex justify-between gap-2"><b class="text-sm"></b><span class="text-xs px-2 py-1 rounded-full ${f.length?'bg-red-100 text-red-800':'bg-emerald-100 text-emerald-800'}">${f.length?'Check: '+f.join(', '):'In range'}</span></div><div class="text-sm"></div><div class="text-xs text-slate-500"></div>`;
li.querySelector('b').textContent=r.pool;
li.children[1].textContent=`Cl ${r.chlorine||'—'} · pH ${r.ph||'—'} · Alk ${r.alk||'—'}`+(r.notes?' — '+r.notes:'');
li.children[2].textContent=[r.date&&('Visited '+r.date),r.next&&('Next '+r.next)].filter(Boolean).join(' · ');
const del=document.createElement('button');del.className='mt-2 min-h-[44px] px-3 rounded-lg bg-slate-200 dark:bg-slate-800 text-xs';del.textContent='Delete';
del.onclick=()=>{records.splice(i,1);save();render()};li.appendChild(del);$('itemList').appendChild(li)})}
$('logForm').onsubmit=e=>{e.preventDefault();records.unshift({pool:$('pool').value.trim(),date:$('date').value,next:$('next').value,chlorine:$('chlorine').value,ph:$('ph').value,alk:$('alk').value,notes:$('notes').value.trim(),created_at:new Date().toISOString()});e.target.reset();save();render()};
$('exportBtn').onclick=()=>{const rows=[['pool','date','next_visit','chlorine','ph','alkalinity','notes','flags']].concat(records.map(r=>[r.pool,r.date,r.next,r.chlorine,r.ph,r.alk,r.notes,flags(r).join(';')]));
const csv=rows.map(r=>r.map(c=>'"'+String(c??'').replace(/"/g,'""')+'"').join(',')).join('\n');
const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([csv],{type:'text/csv'}));a.download='pool-route-chemical-log.csv';a.click();URL.revokeObjectURL(a.href)};
render();
