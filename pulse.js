/* dwsy. studio: счётчик сайта. Только наблюдает за страницей, на видео и дизайн не влияет.
   Если сервер статистики недоступен, сайт работает как обычно.
   Номер посетителя не создаётся: на устройстве лежат только даты прошлых визитов, на сервер уходит «был N дней назад». */
(()=>{
'use strict';
try{
const API='https://api.dywess.com/e',PANEL='https://admin.dywess.com',S=window.SITE,D=document,N=navigator;
if(!S||!/^(www\.)?dywess\.com$/.test(location.hostname)&&!window.PULSE_TEST||N.webdriver&&!window.PULSE_TEST)return;
const url=window.PULSE_TEST||API;

/* свои визиты не считаются: переключатель в настройках панели */
const h=/^#pulse-(off|on)$/.exec(location.hash);
if(h){const off=h[1]=='off';try{off?localStorage.setItem('pulse-off','1'):localStorage.removeItem('pulse-off')}catch{}
 history.replaceState(null,'',location.pathname+location.search);try{opener&&opener.postMessage({pulse:h[1]},window.PULSE_PANEL||PANEL)}catch{}if(off||opener)return}
try{if(localStorage.getItem('pulse-off'))return}catch{}

/* Европа, а также «не отслеживать»: на устройстве ничего не сохраняется, повторные визиты не узнаются */
let zone='';try{zone=Intl.DateTimeFormat().resolvedOptions().timeZone||''}catch{}
const quiet=N.globalPrivacyControl===true||N.doNotTrack=='1'||/^(Europe|Atlantic\/(Reykjavik|Canary|Madeira|Azores|Faroe)|Arctic\/)/.test(zone)&&!/Moscow|Samara|Volgograd|Saratov|Ulyanovsk|Astrakhan|Kirov|Kaliningrad|Simferopol|Minsk|Kiev|Kyiv|Istanbul|Chisinau/.test(zone);
const today=()=>Math.floor((Date.now()+18e6)/864e5),KEEP=90;
let mem={s:0,l:{},e:{}};
if(!quiet)try{const m=JSON.parse(localStorage.getItem('pulse'));if(m&&m.l&&m.e)mem=m}catch{}
const write=()=>{if(quiet)return;const t=today();for(const k of['l','e'])for(const i in mem[k])if(!(t-mem[k][i]<=KEEP))delete mem[k][i];try{localStorage.setItem('pulse',JSON.stringify(mem))}catch{}};
/* null уже был сегодня, 0 впервые, N прошлый раз N дней назад */
const gap=(o,k)=>{const t=today(),was=o[k];o[k]=t;if(was===t)return null;const g=t-was;return was&&g>0&&g<=KEEP?g:0};

/* посещение: одна вкладка, до 30 минут перерыва */
const hex=()=>[...crypto.getRandomValues(new Uint8Array(8))].map(x=>x.toString(16).padStart(2,'0')).join('');
let ses=null;if(!quiet)try{ses=JSON.parse(sessionStorage.getItem('pulse'))}catch{}
const fresh=!ses||!/^[0-9a-f]{16}$/.test(ses.i)||Date.now()-ses.t>18e5||ses.n>450;
if(fresh)ses={i:hex(),n:0,t:0};
const keepSes=()=>{ses.t=Date.now();if(!quiet)try{sessionStorage.setItem('pulse',JSON.stringify(ses))}catch{}};

/* первая пачка */
const Q=new URLSearchParams(location.search);let ref='';try{const u=new URL(D.referrer);ref=u.protocol=='android-app:'?D.referrer.slice(14).split('/')[0]:u.hostname;if(ref==location.hostname)ref=''}catch{}
let head={v:fresh?1:0,p:1,g:gap(mem,'s'),r:ref.slice(0,100),u:['source','medium','campaign'].map(k=>(Q.get('utm_'+k)||'').slice(0,60)),t:N.maxTouchPoints>0?1:0};write();
let clicks=[],plays=[],copies=0,act=0,fails=0;

const flush=last=>{if(fails>2)return;
 if(cur)save();
 const a=Math.min(600,Math.floor(act));
 if(!head&&!clicks.length&&!plays.length&&!copies&&!Object.keys(acts).length&&a<(last?1:20))return;
 act-=a;
 const send=(c,e,first)=>{const x=first?doneActs():[];const b=JSON.stringify({i:ses.i,n:ses.n++,v:0,p:0,g:null,...(first&&head||{}),a:first?a:0,c,m:first?copies:0,e,...(x.length?{x}:{})});
  /* одинаковая пачка дважды не засчитается, поэтому повтор безопасен */
  const go=again=>fetch(url,{method:'POST',body:b,keepalive:true,credentials:'omit',headers:{'content-type':'text/plain'}}).then(()=>{fails=0},()=>{fails++;if(again)setTimeout(()=>go(false),8000)});
  if(last&&N.sendBeacon){try{if(N.sendBeacon(url,b))return}catch{}}
  if(window.fetch)go(!last)};
 let first=true;do{send(clicks.splice(0,30),plays.splice(0,30),first);first=false}while(clicks.length||plays.length);
 head=null;copies=0;keepSes()};

/* активное время: вкладка видна, и за последние 5 минут человек что-то трогал */
let touched=performance.now(),tick=touched;
for(const n of['pointerdown','pointermove','keydown','wheel','touchstart','scroll'])addEventListener(n,()=>{touched=performance.now()},{passive:true,capture:true});
const awake=()=>!D.hidden&&performance.now()-touched<3e5;

/* эдиты: слушаем события самих видео, код плеера не меняется */
const file=p=>String(p||'').split(/[?#]/)[0].split('/').pop(),slug=p=>file(p).replace(/\.\w+$/,'').toLowerCase().replace(/[^a-z0-9_-]+/g,'-').slice(0,60),map={};
for(const w of S.works||[])for(const f of[w.video,w.videoPhone,w.videoLite])if(f)map[decodeURIComponent(file(f))]=slug(w.id||w.video);
const idOf=v=>{try{return map[decodeURIComponent(file(v.currentSrc||v.src))]}catch{}};
const shown=(S.works||[]).filter(w=>w.show!==false),flat=x=>x.replace(/[-_]/g,''),ask=slug(Q.get('edit')),direct=ask?shown.find(w=>[w.slug,w.id||w.video].some(x=>x&&flat(slug(x))==flat(ask))):null,first=direct||shown[Math.max(0,Math.min(shown.length-1,(S.first||1)-1))],opens=first?slug(first.id||first.video):'';let cur=null,auto=true;
/* избранное, «поделиться», копирование, прямые ссылки. Обновление страницы не считается новым открытием */
const acts={},did=(k,id)=>{const n=k+' '+id;acts[n]=Math.min(20,(acts[n]||0)+1)},doneActs=()=>{const o=Object.entries(acts).map(([k,n])=>{const[a,id]=k.split(' ');return[id,a,n]});for(const k in acts)delete acts[k];return o};
{let nav='';try{nav=performance.getEntriesByType('navigation')[0].type}catch{}if(direct&&nav!='reload'&&nav!='back_forward')did('open',opens)}
let quick;D.addEventListener('dwsy',e=>{const[k,id]=e.detail||[];if(k=='sound'){if(cur)cur.snd=Math.min(20,cur.snd+1);else early=1}else if(['fav','share','copy'].includes(k)){did(k,id);clearTimeout(quick);quick=setTimeout(flush,1500)}});let early=0;const CELL=.25;
/* отрезок засчитывается, только если он действительно проигран: перемотка ничего не добавляет */
const save=()=>{const p=cur;if(!p)return;
 let c=-1;if(p.sec>=1){const off=p.dur-p.from,got=p.seen.size*CELL/off;c=p.end&&got>=.9||got>=.985?20:Math.max(0,Math.min(19,Math.floor(got*20)));c=Math.max(c,p.sent)}
 const t=Math.round((p.sec-p.gone)*10);
 if(c<0&&!p.snd&&!p.ful||c==p.sent&&t<5&&!p.snd&&!p.ful)return;
 let g=null,rep=0;if(c>=0&&p.sent<0){rep=mem.e[p.id]?1:0;g=gap(mem.e,p.id);write()}
 plays.push([p.id,p.man,c<0?0:Math.min(6000,Math.max(0,t)),c,p.sent,p.snd,p.ful,rep,g]);
 if(c>=0){p.gone=p.sec;p.sent=c}p.snd=p.ful=0};
const onTime=e=>{const v=e.target;if(v.tagName!='VIDEO'||v.paused||v.seeking||!v.isConnected)return;const id=idOf(v);if(!id||!(v.duration>0)||!isFinite(v.duration))return;
 if(!awake()){if(cur)cur.last=null;return}
 const t=v.currentTime,big=!!v.closest('dialog');
 if(!cur||cur.id!=id||cur.end){const start=!cur&&id==opens;save();cur={id,man:auto&&(cur||start)?0:1,sec:0,gone:0,sent:-1,dur:v.duration,from:start?Math.min(t,v.duration*.8):0,seen:new Set,last:null,v,snd:early,ful:0,end:false};auto=early=0}
 const p=cur;if(big&&p.v!=v)p.ful++;if(p.v!=v){p.v=v;p.last=null}
 const now=performance.now();
 if(p.last!==null){const d=t-p.last;if(d>0&&d<1.5&&d<(now-p.lt)/1000*Math.max(1,v.playbackRate)+.4){p.sec+=d/Math.max(.25,v.playbackRate);for(let k=Math.floor(p.last/CELL);k<=Math.floor(Math.min(t,p.dur-.01)/CELL);k++)if(k*CELL>=p.from-CELL)p.seen.add(k)}}
 else if(t<.6)p.seen.add(0);
 p.last=t;p.lt=now};
D.addEventListener('timeupdate',onTime,true);
for(const n of['seeking','pause','emptied'])D.addEventListener(n,e=>{if(cur&&e.target==cur.v)cur.last=null},true);
D.addEventListener('ended',e=>{if(cur&&e.target==cur.v){cur.end=true;save();auto=true}},true);

/* клики */
let lastId='',lastT=0;const onClick=e=>{const t=e.target;if(!t||!t.closest||e.type=='auxclick'&&e.button!=1)return;
 const k=t.closest('nav [data-id]');if(k){const id=slug(k.dataset.id),n=performance.now();if(id==lastId&&n-lastT<800)return;lastId=id;lastT=n;clicks.push([id,gap(mem.l,id)]);write();setTimeout(flush,1200)}
 if(t.closest('#tk button'))auto=false};
addEventListener('click',onClick,true);addEventListener('auxclick',onClick,true);
/* почта действительно скопирована: сайт показал об этом сообщение */
const mails=(S.links||[]).filter(l=>l.copy).map(l=>l.copy),toast=D.querySelector('.toast');
if(toast&&mails.length)new MutationObserver(()=>{const s=toast.querySelector('span');if(s&&mails.includes(s.textContent)&&copies<20){copies++;setTimeout(flush,1200)}}).observe(toast,{childList:true});

let beat=0;setInterval(()=>{const n=performance.now(),d=(n-tick)/1000;tick=n;if(!awake()){return}if(d<3)act+=d;if((beat+=d)>=230){beat=0;flush()}},1000);
D.addEventListener('visibilitychange',()=>{if(D.hidden){flush(true)}else{tick=performance.now();touched=tick;if(Date.now()-ses.t>18e5){ses={i:hex(),n:0,t:0};head={v:1,p:0,g:gap(mem,'s'),r:'',u:['','',''],t:N.maxTouchPoints>0?1:0};write();setTimeout(flush,1500)}}});
addEventListener('pagehide',()=>flush(true));
const begin=()=>setTimeout(flush,1500);D.readyState=='complete'?begin():addEventListener('load',begin);
}catch(e){}
})();
