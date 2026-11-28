'use strict';
const data=window.RADAR;
const $=id=>document.getElementById(id);
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const money=n=>n>=1e9?'$'+(n/1e9).toFixed(2)+'B':n>=1e6?'$'+(n/1e6).toFixed(1)+'M':'$'+Math.round(n).toLocaleString('en-US');
let selected=null,page=0,sort='implied_value_usd',direction=-1,expanded=false;
$('date').textContent='DATA AS OF '+data.as_of;
const early=data.rows.filter(r=>r.status==='No token recorded');
$('metrics').innerHTML=[['Protocols screened',data.rows.length,'fixed universe'],['No token recorded',early.length,'research candidates'],['Watchlist coverage',data.watchlist.length+'/'+data.watchlist.length,'all retained'],['Valuation peers',data.peer_count,'snapshot market caps']].map(([label,n,note])=>`<div class="metric"><span>${label}</span><strong>${n}</strong><small>${note}</small></div>`).join('');
[...new Set(data.rows.map(r=>r.category).filter(Boolean))].sort().forEach(c=>{const o=document.createElement('option');o.textContent=c;$('category').append(o);});
function detail(r){
 if(!r)return;$('detail').innerHTML=`<p class="eyebrow">PROTOCOL DOSSIER / GLOBAL #${r.rank}</p><h2>${esc(r.name)}</h2><span class="sub">${esc(r.category)} · ${esc(r.chains.join(', '))}</span><span class="pill">${esc(r.status)}${r.watchlist?' · WATCHLIST':''}</span><div class="big">${money(r.implied_value_usd)}</div><div class="range">Hypothetical circulating cap · ${r.confidence.toLowerCase()} evidence</div><div class="range">Scenario range ${money(r.low)}–${money(r.high)}</div><div class="breakdown"><div><span>Observed TVL</span><b>${money(r.tvl_usd)}</b></div><div><span>Category peer multiple</span><b>${r.multiple.toFixed(2)}× / ${r.peer_count} peers</b></div><div><span>Momentum adjustment</span><b>${r.momentum.toFixed(3)}×</b></div><div><span>Tracking-age adjustment</span><b>${r.maturity.toFixed(3)}×</b></div><div><span>Tracking history</span><b>${r.age_days===null?'Unreported':Math.round(r.age_days)+' days'}</b></div></div><button id="expand">${expanded?'Compact view ↑':'Open research plan ↗'}</button>${expanded?'<h3>Research before activity</h3><ol>'+r.farm_steps.map(s=>'<li>'+esc(s)+'</li>').join('')+'</ol>':'<p class="caution">No launch date, rewards program, or allocation is established. Explore the plan for costs, time and exit criteria.</p>'}`;
 $('expand').onclick=()=>{expanded=!expanded;document.querySelector('.workspace').classList.toggle('expanded',expanded);detail(r);};
}
function render(){
 const query=$('search').value.trim().toLowerCase(),category=$('category').value,status=$('status').value,watch=$('watch').value;
 const rows=data.rows.filter(r=>(status==='All protocols'||r.status===status)&&(!category||r.category===category)&&(!watch||r.watchlist)&&(!query||(r.name+' '+r.chains.join(' ')).toLowerCase().includes(query)));
 rows.sort((a,b)=>{const av=a[sort]??-Infinity,bv=b[sort]??-Infinity;return direction*(av===bv?0:av>bv?1:-1)||a.rank-b.rank;});
 page=Math.min(page,Math.max(0,Math.ceil(rows.length/8)-1));
 $('count').textContent=rows.length;
 if(!rows.some(r=>r.slug===selected))selected=rows[0]?.slug??null;
 const shown=rows.slice(page*8,page*8+8);
 $('rows').innerHTML=shown.map(r=>`<tr class="${selected===r.slug?'chosen':''}"><td>${r.rank}</td><td><button class="protocol" data-slug="${esc(r.slug)}">${esc(r.name)}</button><span class="sub">${esc(r.category)} · ${esc(r.chains[0]??'Unreported')}</span></td><td><strong>${money(r.implied_value_usd)}</strong><span class="sub">${money(r.low)}–${money(r.high)}</span></td><td>${money(r.tvl_usd)}</td><td class="${r.growth>=0?'up':'down'}">${r.growth===null?'—':(r.growth>=0?'+':'')+r.growth.toFixed(1)+'%'}</td><td><span class="tag">${r.watchlist?'WATCHLIST':r.confidence.toUpperCase()}</span></td></tr>`).join('')||'<tr><td colspan="6" class="empty">No protocols match these filters. Reset to explore the universe.</td></tr>';
 for(const button of document.querySelectorAll('[data-slug]'))button.onclick=()=>{selected=button.dataset.slug;render();};
 $('pageInfo').textContent=`${rows.length?page*8+1:0}–${Math.min(page*8+8,rows.length)} of ${rows.length} protocols`;$('prev').disabled=page===0;$('next').disabled=(page+1)*8>=rows.length;
 if(selected)detail(rows.find(r=>r.slug===selected));else $('detail').innerHTML='<p>No selected protocol.</p>';
}
for(const id of ['search','status','category','watch'])$(id).addEventListener(id==='search'?'input':'change',()=>{page=0;render();});
$('reset').onclick=()=>{$('search').value='';$('category').value='';$('status').value='No token recorded';$('watch').value='';page=0;render();};
$('prev').onclick=()=>{page--;render();};$('next').onclick=()=>{page++;render();};
for(const b of document.querySelectorAll('[data-sort]'))b.onclick=()=>{direction=sort===b.dataset.sort?-direction:-1;sort=b.dataset.sort;page=0;render();};
$('methodButton').onclick=()=>$('method').showModal();$('closeMethod').onclick=()=>$('method').close();
const params=new URLSearchParams(location.search);
if(params.get('view')==='filtered'){$('category').value='Lending';$('watch').value='yes';}
if(params.get('view')==='detail'){expanded=true;document.querySelector('.workspace').classList.add('expanded');}
render();
