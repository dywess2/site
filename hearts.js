/* Лайки и избранное: память и связь с api.dywess.com. Кнопки рисует app.js.
   Число лайков считает сервер, этот файл сообщает только «поставить» или «снять».
   Случайный номер браузера появляется вместе с первым лайком. Избранное с устройства никуда не уходит. */
window.LIKES=(()=>{
'use strict';
const API=window.DWSY_API??(/(^|\.)dywess\.com$/.test(location.hostname)?'https://api.dywess.com':'');
const read=k=>{try{return JSON.parse(localStorage.getItem(k))}catch{return null}},write=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch{}};
const subs=[],emit=(...a)=>{for(const f of subs)f(...a)},obj=v=>v&&typeof v=='object'&&!Array.isArray(v)?v:{};

/* v номер браузера, has подтверждённые лайки, my число сразу после моего нажатия, n общие числа, at их время по часам сервера */
let v=null,has=new Set,my={},n={},at=0;
const take=()=>{const s=obj(read('likes'));v=/^[0-9a-f]{32}$/.test(s.v)?s.v:null;has=new Set(Array.isArray(s.has)?s.has:[]);my=obj(s.my);n=obj(s.n);at=+s.at||0},keep=()=>write('likes',{v,has:[...has],my,n,at});take();
const want=new Map,busy=new Set,timer={},rev={};let doubt=false,asked=0,tries=0,rt;
const liked=id=>want.has(id)?want.get(id):has.has(id);
/* null значит «пока неизвестно»: ноль показывается, только если его прислал сервер */
const count=id=>at||n[id]!=null?Math.max(0,(+n[id]||0)+(liked(id)?1:0)-(has.has(id)?1:0)):null;
const call=(path,body,ms=9000)=>{const c=window.AbortController?new AbortController:null,t=c&&setTimeout(()=>c.abort(),ms);return fetch(API+path,{credentials:'omit',cache:'no-store',signal:c?c.signal:undefined,...(body?{method:'POST',body:JSON.stringify(body),keepalive:true,headers:{'content-type':'text/plain'}}:{})}).finally(()=>clearTimeout(t))};

/* общие числа: один запрос на все эдиты. Обновляются при заходе, при возвращении на вкладку и при смене эдита, но не чаще раза в минуту */
const load=async()=>{if(!API)return;clearTimeout(rt);asked=Date.now();try{const r=await call('/likes');if(!r.ok)throw 0;const d=await r.json();if(!(d.at>0))throw 0;const was=n;n=obj(d.n);at=d.at;for(const id in my){if(my[id][1]>at||busy.has(id)&&was[id]!=null)n[id]=my[id][1]>at?my[id][0]:was[id];else delete my[id]}tries=0;keep();emit('count')}catch{if(tries++<3)rt=setTimeout(load,[4000,15000,60000][tries-1])}};
/* свои лайки: сервер знает точнее, если страницу закрыли до ответа. Чужим браузерам и кешу этот ответ не достаётся */
const mine=async()=>{if(!API||!v)return;const was={...rev};try{const r=await call('/mine',{v});if(!r.ok)throw 0;const s=new Set((await r.json()).mine);for(const id of new Set([...s,...has]))if(!busy.has(id)&&!want.has(id)&&was[id]===rev[id])s.has(id)?has.add(id):has.delete(id);doubt=false;keep();emit('mine')}catch{doubt=true}};
const fresh=()=>{if(document.hidden)return;if(Date.now()-asked>60000){tries=0;load()}if(doubt)mine()};

const send=async(id,again=true)=>{clearTimeout(timer[id]);delete timer[id];if(busy.has(id)||!want.has(id))return;const on=want.get(id);if(on==has.has(id)){want.delete(id);return}
 let r=null,d=null;busy.add(id);try{r=await call('/like',{v,e:id,on:on?1:0});if(r.ok)d=await r.json()}catch{}busy.delete(id);
 if(d&&d.on===on){on?has.add(id):has.delete(id);n[id]=d.n;my[id]=[d.n,d.at];rev[id]=(rev[id]||0)+1;if(want.get(id)==on)want.delete(id);keep();emit('count',id);if(want.has(id))plan(id);return}
 /* повтор безопасен: сервер хранит состояние, а не прибавляет единицу */
 if((!r||r.status>=500)&&again&&!document.hidden&&navigator.onLine!==false){busy.add(id);setTimeout(()=>{busy.delete(id);send(id,false)},1200);return}
 if(want.get(id)!==on){plan(id);return}
 want.delete(id);doubt=!r;emit('undo',id,r&&r.status==429?'often':'net')},
plan=id=>{clearTimeout(timer[id]);timer[id]=setTimeout(()=>send(id),350)};
/* экран меняется сразу, на сервер уходит только последнее состояние после серии быстрых нажатий */
const set=(id,on)=>{if(liked(id)==on)return false;if(!v){const s=obj(read('likes'));v=/^[0-9a-f]{32}$/.test(s.v)?s.v:[...crypto.getRandomValues(new Uint8Array(16))].map(x=>x.toString(16).padStart(2,'0')).join('');keep()}
 rev[id]=(rev[id]||0)+1;want.set(id,on);emit('set',id);plan(id);return true};
/* страницу закрывают или сворачивают: ждать ответа некогда, запрос отдаётся браузеру, а при возвращении состояние сверяется с сервером */
const flush=()=>{for(const id in timer){clearTimeout(timer[id]);delete timer[id];if(busy.has(id)||!want.has(id))continue;const on=want.get(id);if(on==has.has(id)){want.delete(id);continue}
 let ok=false;try{ok=!!API&&navigator.sendBeacon(API+'/like',JSON.stringify({v,e:id,on:on?1:0}))}catch{}if(!ok){send(id,false);continue}if(n[id]!=null)n[id]=Math.max(0,+n[id]+(on?1:-1));on?has.add(id):has.delete(id);want.delete(id);doubt=true;keep()}};
document.addEventListener('visibilitychange',()=>document.hidden?flush():fresh());addEventListener('pagehide',flush);addEventListener('online',()=>{asked=0;fresh()});

let favs=new Set;const takeF=()=>{const f=read('favs');favs=new Set(Array.isArray(f)?f.filter(x=>typeof x=='string'):[])};takeF();
const fav=(id,on)=>{if(favs.has(id)==on)return;takeF();on?favs.add(id):favs.delete(id);write('favs',[...favs]);emit('fav',id)};
/* вторая вкладка с сайтом */
addEventListener('storage',e=>{if(e.key=='favs'){takeF();emit('fav')}else if(e.key=='likes'){take();emit('count')}});
load();mine();
return{liked,count,set,fresh,on:f=>subs.push(f),fav,isFav:id=>favs.has(id)};
})();
