import { drawOrrery, planetAge } from './orrery.js';
const KEY='dayversary.v1', MS=864e5, MAXD=40200;
const SAMPLE='1993-06-15';
const PL=[['Mercury',87.969,25,'#c9c2b8'],['Venus',224.701,10,'#f6cf86'],['Mars',686.98,1,'#ff6b4a'],['Jupiter',4332.59,1,'#e3ad74'],['Saturn',10759.22,1,'#f3dc9a'],['Uranus',30688.5,1,'#8fe3ec']];
const CATS={thousands:'Thousands',sequences:'Sequences',planets:'Planet birthdays'};
const $=id=>document.getElementById(id);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const nf=new Intl.NumberFormat();
const fmt=new Intl.DateTimeFormat(undefined,{weekday:'short',day:'numeric',month:'short',year:'numeric',timeZone:'UTC'});
const ord=n=>n+(['th','st','nd','rd'][(n%100-20)%10]||['th','st','nd','rd'][n%100]||'th');

let st={bd:null,cats:{thousands:true,sequences:true,planets:true},nUp:12};
try{const s=JSON.parse(localStorage.getItem(KEY)||'null');if(s){st.bd=s.bd||null;if(s.cats)st.cats={...st.cats,...s.cats}}}catch(e){}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify({bd:st.bd,cats:st.cats}))}catch(e){}};

const utc=s=>{const[y,m,d]=s.split('-').map(Number);return Date.UTC(y,m-1,d)};
const todayUTC=()=>{const t=new Date();return Date.UTC(t.getFullYear(),t.getMonth(),t.getDate())};
const yrs=d=>(d/365.2425).toFixed(1);

function gen(){
  const out=[];const add=(d,label,cat,tier)=>{if(d>0&&d<=MAXD)out.push({d,label,cat,tier})};
  add(100,'100 days','thousands',1);add(500,'500 days','thousands',1);
  for(let d=1000;d<=MAXD;d+=1000)add(d,nf.format(d)+' days','thousands',d%10000==0?3:d%5000==0?2:1);
  for(const len of[4,5])for(let a=1;a+len-1<=9;a++){
    let up='',dn='';for(let i=0;i<len;i++){up+=a+i;dn+=a+len-1-i}
    add(+up,'Counting up: '+up,'sequences',len==5?3:2);
    add(+dn,'Counting down: '+dn,'sequences',len==5?3:1);
  }
  for(let k=1;k<=9;k++){add(1111*k,'All '+k+'s: '+1111*k,'sequences',1);add(11111*k,'All '+k+'s: '+11111*k,'sequences',3)}
  for(const[name,per,step]of PL)for(let n=step;n*per<=MAXD;n+=step){
    const t=name=='Saturn'||name=='Uranus'?3:name=='Jupiter'||(name=='Mars'&&n%10==0)?2:1;
    add(Math.round(n*per),ord(n)+' '+name+' birthday','planets',t);
  }
  const m=new Map();
  for(const x of out){const g=m.get(x.d);if(g){if(!g.labels.includes(x.label))g.labels.push(x.label);g.cats.add(x.cat);g.tier=Math.max(g.tier,x.tier)}else m.set(x.d,{d:x.d,labels:[x.label],cats:new Set([x.cat]),tier:x.tier})}
  return[...m.values()].sort((a,b)=>a.d-b.d);
}
const ALL=gen();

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
  const vis=ALL.filter(x=>[...x.cats].some(c=>st.cats[c]));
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

function ics(){
  if(!st.bd)return'';
  const b=utc(st.bd),now=Math.round((todayUTC()-b)/MS);
  const ds=t=>new Date(t).toISOString().slice(0,10).replace(/-/g,'');
  const stamp=new Date().toISOString().replace(/[-:]/g,'').slice(0,15)+'Z';
  const ev=ALL.filter(x=>x.d>=now&&[...x.cats].some(c=>st.cats[c])).slice(0,150).map(x=>{const t=b+x.d*MS;
    return['BEGIN:VEVENT','UID:dv-'+st.bd+'-'+x.d+'@dayversary','DTSTAMP:'+stamp,'DTSTART;VALUE=DATE:'+ds(t),'DTEND;VALUE=DATE:'+ds(t+MS),'SUMMARY:Dayversary: '+x.labels.join(' / ').replace(/[,;]/g,' '),'DESCRIPTION:Day '+x.d+' of your life','END:VEVENT'].join('\r\n')});
  return['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Dayversary//EN',...ev,'END:VCALENDAR'].join('\r\n');
}

$('f').addEventListener('submit',e=>{e.preventDefault();const v=$('bd').value;if(!v)return;st.bd=v;st.nUp=12;save();render()});
$('clr').addEventListener('click',()=>{st.bd=null;try{localStorage.removeItem(KEY)}catch(e){}render()});
$('chips').addEventListener('click',e=>{const c=e.target.closest('.chip');if(!c)return;st.cats[c.dataset.k]=!st.cats[c.dataset.k];save();render()});
$('moreUp').addEventListener('click',()=>{st.nUp+=24;render()});
$('ics').addEventListener('click',()=>{
  const n=$('icsNote');if(!st.bd){n.textContent='Save your birthdate first.';return}
  try{const u=URL.createObjectURL(new Blob([ics()],{type:'text/calendar'}));const a=document.createElement('a');a.href=u;a.download='dayversaries.ics';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),4000);n.textContent='If no download started, this preview blocks downloads. It works once the page is on your own site.'}
  catch(e){n.textContent='Downloads are blocked here. It works once the page is on your own site.'}
});
window.addEventListener('focus',render);
render();
