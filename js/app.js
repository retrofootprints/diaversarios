import { drawOrrery, planetAge } from './orrery.js';
import { toUTC as utc, todayUTC, lastDay, lifeYearFn } from './dates.js';
import { candidates, mergeByDay, PLANETS } from './milestones.js';
import { curate } from './curate.js';
const KEY='dayversary.v1', MS=864e5;
const SAMPLE='1993-06-15';
const CAPS=s=>s[0].toUpperCase()+s.slice(1);
const PL=PLANETS.map(p=>[CAPS(p.id),p.period,1,p.color]);
const CATS={thousands:'Thousands',sequences:'Sequences',planets:'Planet birthdays'};
const $=id=>document.getElementById(id);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const nf=new Intl.NumberFormat();
const fmt=new Intl.DateTimeFormat(undefined,{weekday:'short',day:'numeric',month:'short',year:'numeric',timeZone:'UTC'});
const ord=n=>n+(['th','st','nd','rd'][(n%100-20)%10]||['th','st','nd','rd'][n%100]||'th');

let st={bd:null,cats:{thousands:true,sequences:true,planets:true},nUp:12};
try{const s=JSON.parse(localStorage.getItem(KEY)||'null');if(s){st.bd=s.bd||null;if(s.cats)st.cats={...st.cats,...s.cats}}}catch(e){}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify({bd:st.bd,cats:st.cats}))}catch(e){}};

const yrs=d=>(d/365.2425).toFixed(1);
const ALN={birthSky:'Back to your birth sky',grand:'Grand alignment',five:'Five-planet line-up'};
const label=c=>c.kind=='days100'?'100 days':c.kind=='planet'?ord(c.n)+' '+CAPS(c.planet)+' birthday':c.kind=='align'?ALN[c.align]:c.kind=='seqUp'?'Counting up: '+c.day:c.kind=='seqDown'?'Counting down: '+c.day:c.kind=='repdigit'?'All '+String(c.day)[0]+'s: '+c.day:nf.format(c.day)+' days';
function picks(bd){
  return curate(mergeByDay(candidates(lastDay(bd)),st.cats),lifeYearFn(bd)).map(e=>({d:e.day,labels:e.items.map(label),tier:e.star?3:1}));
}

function rowHTML(x,b,now){
  const date=new Date(b+x.d*MS),diff=x.d-now;
  const rel=diff==0?'Today!':diff>0?(diff==1?'Tomorrow':'in '+nf.format(diff)+' days'):nf.format(-diff)+' days ago';
  const tag=x.tier==3?'<span class="tag">Big one</span>':'';
  return `<li class="row t${x.tier}"><div class="when">${esc(fmt.format(date))}<small>${esc(rel)}</small></div><div class="what">${x.labels.map(esc).join(' · ')}${tag}<small>age ${yrs(x.d)}</small></div><div class="dn">${nf.format(x.d)}</div></li>`;
}

function render(){
  const bd=st.bd||SAMPLE;
  $('bd').value=st.bd||'';
  const b=utc(bd),now=Math.round((todayUTC()-b)/MS);
  $('bd').max=new Date(todayUTC()).toISOString().slice(0,10);
  $('note').textContent=st.bd?'Saved only in this browser. Nothing is sent anywhere.':'Showing a sample birthdate (15 June 1993). Enter yours above.';
  $('count').textContent=now>=0?nf.format(now):'—';

  $('chips').innerHTML=Object.entries(CATS).map(([k,v])=>`<button class="chip" type="button" data-k="${k}" aria-pressed="${!!st.cats[k]}">${v}</button>`).join('');
  const vis=picks(bd);
  const up=vis.filter(x=>x.d>=now),past=vis.filter(x=>x.d<now).reverse();

  const nx=$('next');
  const hit=up.find(x=>x.d==now);
  if(now<0){nx.className='next';nx.innerHTML='<small>Hmm</small><div class="big">That date is in the future</div>'}
  else if(hit){nx.className='next party';nx.innerHTML=`<small>Today is a dayversary!</small><div class="big">${hit.labels.map(esc).join(' · ')}</div><p>Day ${nf.format(now)} · go celebrate 🎉</p>`}
  else if(up.length){
    const n=up[0],big=up.find(x=>x.tier==3);
    const d=n.d-now;
    let h=`<small>Next up, ${d==1?'tomorrow':'in '+nf.format(d)+' days'}</small><div class="big">${n.labels.map(esc).join(' · ')}</div><p>${esc(fmt.format(new Date(b+n.d*MS)))}</p>`;
    if(big&&big!==n)h+=`<p style="margin-top:10px;opacity:.85">Next big one: <b>${big.labels.map(esc).join(' · ')}</b>, ${esc(fmt.format(new Date(b+big.d*MS)))} (in ${nf.format(big.d-now)} days)</p>`;
    nx.className='next';nx.innerHTML=h;
  }else{nx.className='next';nx.innerHTML='<small>Nothing left in range</small><div class="big">Pick a category below</div>'}

  $('up').innerHTML=up.length?up.slice(0,st.nUp).map(x=>rowHTML(x,b,now)).join(''):'<li class="empty">Turn on a category to see dayversaries.</li>';
  $('moreUp').hidden=up.length<=st.nUp;
  $('past').innerHTML=past.length?past.map(x=>rowHTML(x,b,now)).join(''):'<li class="empty">None yet.</li>';
  $('pastBox').querySelector('summary').textContent=`Already happened (${past.length})`;
  drawOrb();
}

const orb=$('orb');
function drawOrb(){
  const b=utc(st.bd||SAMPLE),now=Math.max(0,(todayUTC()-b)/MS);
  drawOrrery(orb,now,PL.map(([name,period,,color])=>({name,period,color})));
  $('leg').innerHTML=PL.map(([n,per,,col])=>{const {years,pct}=planetAge(now,per);return`<span><i style="background:${col}"></i>${n}: age ${years}, ${pct}%</span>`}).join('');
}
const ro=new ResizeObserver(drawOrb);ro.observe(orb);

$('f').addEventListener('submit',e=>{e.preventDefault();const v=$('bd').value;if(!v)return;st.bd=v;st.nUp=12;save();render()});
$('clr').addEventListener('click',()=>{st.bd=null;try{localStorage.removeItem(KEY)}catch(e){}render()});
$('chips').addEventListener('click',e=>{const c=e.target.closest('.chip');if(!c)return;st.cats[c.dataset.k]=!st.cats[c.dataset.k];save();render()});
$('moreUp').addEventListener('click',()=>{st.nUp+=24;render()});
window.addEventListener('focus',render);
render();
