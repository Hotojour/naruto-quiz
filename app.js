// ——— основа: элементы, память браузера, мелкие помощники ———
const $=id=>document.getElementById(id),app=$("app"),root=document.documentElement;
const RM=matchMedia("(prefers-reduced-motion: reduce)").matches;
const el=(tag,props={},...kids)=>{const e=document.createElement(tag);for(const k in props){if(/^(aria-|role$|data-)/.test(k))e.setAttribute(k,props[k]);else e[k]=props[k]}e.append(...kids.flat().filter(x=>x!=null&&x!==false));return e};
const btn=(cls,text,fn)=>el("button",{type:"button",className:cls,onclick:fn},text);
const wait=ms=>new Promise(r=>setTimeout(r,ms));
const low=t=>t?t[0].toLowerCase()+t.slice(1):"";
const plural=(n,a,b,c)=>n%10===1&&n%100!==11?a:n%10>1&&n%10<5&&(n%100<10||n%100>20)?b:c;
const mem=(()=>{const m={};return{
  get(k,d){try{const v=localStorage.getItem(k);return v?JSON.parse(v):k in m?m[k]:d}catch(e){return k in m?m[k]:d}},
  set(k,v){m[k]=v;try{v===null?localStorage.removeItem(k):localStorage.setItem(k,JSON.stringify(v))}catch(e){}}}})();
// ссылки и записи прошлых версий хранят прежние номера: узнаём их по контрольной сумме
const oldSum=t=>[...String(t)].reduce((h,ch)=>(h*31+ch.charCodeAt(0))>>>0,7)%65521;
const byId=id=>CHARS.find(c=>c.id===id)||CHARS[OLD.indexOf(oldSum(id))];
const elOf=c=>ELS.find(e=>e[0]===c.el);
// новый экран в истории: кнопка «Назад» в телефоне возвращает на прошлый, а не закрывает сайт
const nav=q=>{try{if(location.search===q)return setUrl(q);history.pushState(null,"",q)}catch(e){}};
const setUrl=q=>{try{history.replaceState(null,"",q||location.pathname)}catch(e){}};
const GLYPH={fire:"M12 2.500c.6 4.200 6 6.400 6 12a6 6 0 0 1-12 0c0-2.700 1.700-4.200 2.800-6.200 1 .8 1.600 1.800 1.800 3C12.600 8.600 12.500 5.500 12 2.500z",storm:"M13.500 2.500 5.500 13.500h5.500L9.500 21.500l9-12h-6z",light:"M12 7.500a4.500 4.500 0 1 0 0 9 4.500 4.500 0 0 0 0-9zM12 2v2.500M12 19.500V22M2 12h2.500M19.500 12H22M5 5l1.700 1.700M17.300 17.300 19 19M19 5l-1.700 1.700M6.700 17.300 5 19",water:"M12 2.500c3.600 5.400 6.200 8.400 6.200 12.300a6.200 6.200 0 0 1-12.400 0C5.800 10.900 8.400 7.900 12 2.500zM9 15a3 3 0 0 0 3 3",stone:"M2.500 19.500 9 6.500l4 7 2.800-4 5.700 10zM9 6.500l1.500 6",ice:"M12 2v20M3.300 7l17.400 10M20.700 7 3.300 17M9.500 3.500 12 6l2.500-2.500M9.500 20.500 12 18l2.500 2.500",wind:"M2.500 9h11a3 3 0 1 0-3-3M2.500 13h16a3 3 0 1 1-3 3M2.500 17h7a2.300 2.300 0 1 1-2.300 2.300",void:"M12 6.500a5.500 5.500 0 1 0 0 11 5.500 5.500 0 0 0 0-11zM3.500 16.500c-3-2.600 2-8 8-10.500s11-1.500 9 2.500-12 10-17 8z",gravity:"M6 4v8a6 6 0 0 0 12 0V4M6 4h3.500v8a2.500 2.500 0 0 0 5 0V4H18M6 7.500h3.500M14.500 7.500H18"};
function tag(c){const e=elOf(c),w=el("span",{className:"tag",style:`--e:${e[2]}`});w.innerHTML=`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${GLYPH[c.el]}"/></svg>`;w.append("Стихия: "+e[1]);return w}
const pic=c=>el("img",{className:"pic",src:`ents/thumb/${c.id}.jpg`,alt:"",loading:"lazy",decoding:"async",width:220,height:220});
const panel=(...k)=>el("section",{className:"panel in"},el("i",{className:"bar"}),...k);
let toastT=0;
function toast(t){let b=$("toast");if(!b){b=el("div",{id:"toast",role:"status"});document.body.append(b);void b.offsetWidth}b.textContent=t;b.classList.add("on");clearTimeout(toastT);toastT=setTimeout(()=>b.classList.remove("on"),3600)}
async function share(o,done){
  if(navigator.share&&matchMedia("(pointer:coarse)").matches){try{await navigator.share(o);return}catch(e){if(e&&e.name==="AbortError")return}}
  copy(`${o.text}\n${o.url}`,done);
}
async function copy(text,done){
  try{await navigator.clipboard.writeText(text)}
  catch(e){const a=el("textarea",{value:text,style:"position:fixed;opacity:0"});document.body.append(a);a.select();let ok=false;try{ok=document.execCommand("copy")}catch(x){}a.remove();if(!ok){done.textContent=text;return}}
  done.textContent="Скопировано. Отправь в чат.";
}

// ——— высота экрана ———
// На телефоне адресная строка то есть, то нет, и высота окна скачет. Берём её один раз и меняем только при повороте или если окно выросло.
const TOUCH=matchMedia("(pointer:coarse)").matches;
const Fit=(()=>{
  const fs=[],m={l:0,s:0,w:0};
  const read=u=>{const p=el("i",{style:`position:fixed;top:0;width:0;visibility:hidden;height:100vh;height:100${u}`});document.body.append(p);const h=p.offsetHeight;p.remove();return h};
  function take(){m.w=innerWidth;m.l=Math.max(read("lvh"),innerHeight);m.s=read("svh");if(TOUCH){root.style.setProperty("--lvh",m.l+"px");root.style.setProperty("--svh",m.s+"px")}}
  take();addEventListener("resize",()=>{if(TOUCH&&innerWidth===m.w&&innerHeight<=m.l)return;take();fs.forEach(f=>f())});
  return{on:f=>fs.push(f),get h(){return TOUCH?m.l:innerHeight}};
})();

// ——— картина на фоне: камера едет от улицы к космосу ———
const Scene=(()=>{
  const cam=$("cam"),bg=$("bg"),floor=$("floor"),tall=matchMedia("(max-aspect-ratio: 3/4)");
  let k=1,goal=1,run=0,last=0,imgs=null,turn=0,cur=null;
  const way=()=>cam.offsetHeight-bg.offsetHeight;
  // телефон: где браузер умеет, камеру за пальцем ведёт сам движок (правило ride в стилях), без скрипта и запаздывания
  const native=!RM&&TOUCH&&!!window.CSS&&CSS.supports("animation-timeline","scroll()");if(native)root.classList.add("ride");
  let moved=-1e4;const calm=()=>performance.now()-moved>700;addEventListener("scroll",()=>{moved=performance.now()},{passive:true});
  const put=()=>{cam.style.transform=`translate3d(0,${(-way()*k).toFixed(2)}px,0)`};
  const stop=()=>{cancelAnimationFrame(run);run=0};
  const to=v=>{stop();k=goal=v;cam.classList.remove("now");put()}; // 0 космос, 1 улица
  // за прокруткой камера идёт плавно, с небольшим запаздыванием, и не прыгает на каждый щелчок колеса
  const step=t=>{const d=Math.min(50,t-last);last=t;k+=(goal-k)*(1-Math.exp(-d/150));if(Math.abs(goal-k)*way()<.15){k=goal;run=0}else run=requestAnimationFrame(step);put()};
  const follow=(v,dark)=>{if(native)return;goal=v;floor.style.opacity=dark;cam.classList.add("now");if(RM){k=v;put()}else if(!run){last=performance.now();run=requestAnimationFrame(step)}};
  Fit.on(()=>{cam.classList.add("now");put()});
  // отдельные вспышки вместо постоянной анимации: между ними страница ничего не перерисовывает
  const at=(cls,x,y,k)=>{const n=el("i",{className:cls,style:`left:${x}%;top:${y}%;${k?`--k:${k}`:""}`});cam.append(n);return n};
  const signs=()=>tall.matches?[[16.9,69.4,"#56e4ff"],[84.1,73.3,"#d7ff3e"],[50,71.2,"#ffc46b"]]:[[21.9,61.3,"#56e4ff"],[11.7,50.6,"#ff4c9a"],[78.8,65.4,"#d7ff3e"],[89.2,58,"#56e4ff"],[50,65.7,"#ffc46b"]];
  async function flick(){
    if(!document.hidden&&calm()){const s=signs(),[x,y,c]=s[Math.random()*s.length|0],n=at("neon",x,y,c);for(const t of [60,90,40,160,50,240]){n.classList.toggle("on");await wait(t)}n.remove()}
    setTimeout(flick,2600+Math.random()*4200);
  }
  function drone(){
    if(!document.hidden&&calm()){const r=Math.random()<.5,n=at("drone fly",r?-2:102,42+Math.random()*16);n.style.setProperty("--dx",(r?1:-1)*104+"vw");n.style.setProperty("--dy",-40-Math.random()*90+"px");setTimeout(()=>n.remove(),9200)}
    setTimeout(drone,16e3+Math.random()*14e3);
  }
  if(!RM){setTimeout(flick,2500);setTimeout(drone,6000)}
  // сущность в воротах: снимки сменяют друг друга
  function gate(){
    if(!imgs){const g=el("div",{id:"gate",onclick:()=>isOpen()?cur&&open3D(cur,CHARS):knock()});imgs=[el("img",{alt:""}),el("img",{alt:""})];g.append(...imgs);cam.append(g)}
    clearInterval(turn);
    // до первого теста в воротах яйцо: кто внутри, пока секрет
    const g=imgs[0].parentNode;let egg=g.querySelector(".gegg");g.classList.toggle("shut",!isOpen());
    if(!isOpen()){
      cur=null;if(!egg){egg=el("div",{className:"gegg"},eggSvg());g.append(egg)}
      const n=document.querySelector(".gname");if(n)n.textContent="Внутри кто-то есть. Постучи";
      turn=setInterval(()=>{if(!document.hidden&&scrollY<innerHeight*.6&&calm())rock(.5)},4600);return;
    }
    if(egg)egg.remove();
    let i=Math.random()*CHARS.length|0;
    const next=async()=>{
      if(document.hidden||scrollY>innerHeight*.6||!calm())return;
      i=(i+11)%CHARS.length;const c=CHARS[i],[a,b]=imgs;b.src=`ents/big/${c.id}.webp`;
      try{await b.decode()}catch(e){return}
      a.classList.remove("on");b.classList.add("on");imgs.reverse();cur=c;const n=document.querySelector(".gname");if(n)n.textContent=`${c.n}, ${low(elOf(c)[1])}. Рассмотреть в 3D`;
    };
    next();turn=setInterval(next,5200);
  }
  const rock=p=>{const e=document.querySelector(".gegg");if(!RM&&e&&e.animate)e.animate([{transform:"none"},{transform:`rotate(${-9*p}deg)`},{transform:`rotate(${8*p}deg)`},{transform:`rotate(${-4*p}deg)`},{transform:"none"}],{duration:620,easing:"ease-out"})};
  let taps=0;const knock=()=>{rock(1.4);Snd.knock();const T=["Тук-тук. Внутри притихли.","Оттуда постучали в ответ.","Кажется, там хихикают.","Оно ждёт твоих ответов, а не стука.","Скорлупа крепкая. Её открывает только тест."];toast(T[taps++%T.length])};
  // лёгкая глубина от мыши: считаем только пока курсор движется
  if(!RM&&matchMedia("(hover:hover)").matches){let x=0,g=0,r=0;const step=()=>{x+=(g-x)*.08;cam.style.setProperty("--sx",x.toFixed(2)+"px");r=Math.abs(g-x)>.1?requestAnimationFrame(step):0};
    addEventListener("pointermove",e=>{g=(.5-e.clientX/innerWidth)*14;if(!r)r=requestAnimationFrame(step)},{passive:true})}
  // дождь: награда за все тайники
  let rain=null;
  function setRain(on){
    if(rain){rain.remove();rain=null}
    if(!on)return;
    const c=el("canvas",{width:240,height:240}),x=c.getContext("2d");x.strokeStyle="#cfe6ff";
    for(let i=0;i<26;i++){const X=Math.random()*240,Y=Math.random()*240,l=14+Math.random()*22;x.globalAlpha=.2+Math.random()*.5;for(const [a,b] of [[0,0],[240,0],[0,-240],[-240,0]]){x.beginPath();x.moveTo(X+a,Y+b);x.lineTo(X+a-l*.1,Y+b+l);x.stroke()}}
    rain=el("div",{className:"rain",style:`background-image:url(${c.toDataURL()})`});$("bg").append(rain);
  }
  put();
  return{to,follow,gate,knock,stopGate:()=>clearInterval(turn),shown:()=>cur,setRain,cam,tall};
})();
// путь камеры: первую треть экрана она стоит, потом плавно трогается, внизу страницы приходит в космос
const lift=(n,h)=>{const a=Fit.h*.3,s=Math.max(0,Math.min(1,(n-a)/Math.max(1,h-a)));return h>0?s*s*(1.6-.6*s):0};
const setTop=(()=>{let y=0;addEventListener("scroll",()=>{const end=root.scrollHeight-innerHeight,n=Math.max(0,Math.min(end,scrollY)),t=$("top");if(Math.abs(n-y)>(TOUCH?14:6)){t.classList.toggle("up",n>y&&n>Fit.h*.45);y=n} // отскок у краёв страницы не считается
  if(document.body.dataset.view==="home"){const h=root.scrollHeight-Fit.h;Scene.follow(1-lift(n,h),Math.max(0,1-n/(Fit.h*.8)).toFixed(3))}},{passive:true});
  return()=>{y=scrollY;$("top").classList.remove("up")}})();

// ——— тайники на картине ———
const Secrets=(()=>{
  const ALL={galaxy:"Галактика. Свет от неё шёл сюда дольше, чем существует этот город.",moon:"Луна. Говорят, там до сих пор ловит вайфай.",planet:"Планета с кольцами. С последнего этажа до неё рукой подать.",plate:"На табличке иероглиф «душа». Ворота пропускают всех.",tree:"Сакура цветёт круглый год: садовник перепрошил ей календарь.",lamp:"Каменный фонарь. Горит, пока хоть кто-то идёт домой."};
  const POS={wide:{galaxy:[20.3,14.9],moon:[81,17.7],planet:[50,33],plate:[50,65.7],tree:[69.6,69.5],lamp:[31.8,76.1],cat:[59.4,60.7]},tall:{galaxy:[29.7,12],moon:[75.6,14.7],planet:[50,34],plate:[50,71.2],tree:[79,73.9],lamp:[22.6,79.7],cat:[64.1,67.6]}};
  const got=new Set(mem.get("nq_sec4",[]).map(k=>k==="friend"?"lamp":k).filter(k=>ALL[k])),nodes=[];
  const paint=()=>document.querySelectorAll(".seccount").forEach(n=>n.textContent=`Тайники: ${got.size} из 6`);
  function hit(k){
    if(k==="cat")return toast("Мяу. Кот не тайник, он сторожит ворота.");
    const first=!got.has(k);got.add(k);mem.set("nq_sec4",[...got]);paint();
    toast(first&&got.size===6?"Все шесть тайников твои. Внизу главной теперь можно включить дождь.":ALL[k]);
  }
  function place(){nodes.splice(0).forEach(n=>n.remove());const p=POS[Scene.tall.matches?"tall":"wide"];for(const k in p){const b=el("button",{type:"button",className:"spot",tabIndex:-1,style:`left:${p[k][0]}%;top:${p[k][1]}%`,onclick:()=>hit(k)});Scene.cam.append(b);nodes.push(b)}}
  place();Scene.tall.addEventListener("change",place);
  if(got.size===6&&mem.get("nq_rain",0))Scene.setRain(true);
  return{count:()=>got.size,all:()=>got.size===6,paint};
})();

// ——— 3D: код моделей грузится только когда он понадобился ———
let e3=null,underStage=null;
const load3D=()=>e3||(e3=new Promise((ok,no)=>{const s=el("script",{src:"e3.js?v="+VER,onload:()=>{E3.tintAll(CHARS,ELS);ok(E3)},onerror:()=>{e3=null;no()}});document.head.append(s)}));
const beads=z=>z.map(v=>Math.round(Math.max(0,Math.min(5,2.5+v*.9))*10)/10); // черты человека в шкале 0–5
function stage(c,traits,delay=700){
  const s=el("div",{className:"stage",style:`--k:${c.col}`},el("img",{src:`ents/big/${c.id}.webp`,alt:`Сущность ${c.n}`}));
  const run=()=>load3D().then(E=>{if(s.isConnected&&!document.querySelector(".v3"))E.mount(s,{id:c.id,traits,label:`${c.n}: объёмная модель, её можно вращать`,ontap:e=>sparks(s,e)})}).catch(()=>{});
  underStage=()=>s.isConnected&&run();
  setTimeout(()=>s.isConnected&&run(),delay);
  return s;
}
const kin=c=>CHARS.filter(o=>o!==c).map(o=>[o.z.reduce((s,v,i)=>s+v*c.z[i],0)/Math.hypot(...o.z),o]).sort((a,b)=>b[0]-a[0]).slice(0,2).map(x=>x[1]);
const beast=c=>el("details",{},el("summary",{},"Кто прячется в ауре?"),el("div",{},`Присмотрись к контуру: это ${c.b}.`));
function open3D(c,list){
  if(document.querySelector(".v3"))return;
  list=list&&list.length>1?list:[c];
  const prev=document.activeElement,locked=document.body.classList.contains("lock");
  const im=el("img",{alt:""}),st=el("div",{className:"stage"},im),info=el("div",{className:"info"}),num=el("span",{"aria-live":"polite"}),tip=el("p",{className:"tip"},"Крути, приближай и нажимай");
  const x=el("button",{type:"button",className:"x","aria-label":"Закрыть",onclick:()=>close()});
  const side=(l,d)=>el("button",{type:"button","aria-label":l,onclick:()=>step(d)});
  const w=el("div",{className:"v3",role:"dialog","aria-modal":"true","aria-label":"Сущность в 3D"},el("div",{style:"position:relative;min-height:0"},st,tip,list.length>1?el("div",{className:"nav"},side("Предыдущая",-1),num,side("Следующая",1)):null),info,x);
  let v=null,n=0;
  function build(){
    w.style.setProperty("--k",c.col);w.style.setProperty("--c",c.col);im.src=`ents/big/${c.id}.webp`;num.textContent=`${list.indexOf(c)+1} из ${list.length}`;
    const top=strong(c.s).slice(0,5),far=[...Array(N).keys()].map(i=>[Math.abs(c.s[i]-MEAN[i])/DEV[i],i]).sort((a,b)=>b[0]-a[0])[0][1],more=CHARS.filter(o=>c.s[far]>0?o.s[far]<c.s[far]:o.s[far]>c.s[far]).length;
    info.replaceChildren(el("h2",{},c.n),tag(c),el("p",{style:"font-size:18px"},c.d),el("p",{},el("b",{},"Слабое место. "),c.a),el("p",{},el("b",{},"Чем питается. "),c.h[0].toUpperCase()+c.h.slice(1)+"."),
      el("p",{},el("b",{},"Главное отличие. "),`${TRAITS[far][c.s[far]>0?2:1].replace(/^./,x=>x.toUpperCase())}. Сильнее, чем у ${more} из ${CHARS.length-1} остальных.`),
      el("div",{className:"traits"},top.map(i=>axis(i,c.s[i]))),
      el("p",{className:"note"},isOpen()?`Ближе всех по характеру: ${kin(c).map(o=>o.n).join(" и ")}.`:"Остальные сущности откроются после твоего теста."),beast(c));
    info.scrollTop=0;if(v)v.set(c.id,c.ring,c.n);
    if(list.length>1&&e3)e3.then(E=>{const i=list.indexOf(c),k=list.length;E.ready(c.id).then(()=>{E.ready(list[(i+1)%k].id);E.ready(list[(i-1+k)%k].id)})}).catch(()=>{});
  }
  function step(d){c=list[(list.indexOf(c)+d+list.length)%list.length];build()}
  function keys(e){
    if(e.key==="Tab"){const b=[...w.querySelectorAll("button,summary")],i=b.indexOf(document.activeElement);e.preventDefault();b[(i+(e.shiftKey?-1:1)+b.length)%b.length].focus();return}
    e.stopImmediatePropagation();
    if(e.key==="Escape")close();else if(v&&e.key.startsWith("Arrow")){e.preventDefault();e.key==="ArrowLeft"?v.turn(-.35):e.key==="ArrowRight"?v.turn(.35):v.turn(0,e.key==="ArrowUp"?.2:-.2)}
  }
  function close(){if(v)v.stop();w.remove();removeEventListener("keydown",keys,true);if(!locked)document.body.classList.remove("lock");if(prev&&prev.focus)prev.focus({preventScroll:true});if(underStage)underStage()}
  addEventListener("keydown",keys,true);build();document.body.append(w);document.body.classList.add("lock");x.focus({preventScroll:true});
  load3D().then(E=>{if(w.isConnected)v=E.mount(st,{id:c.id,traits:c.ring,label:c.n,zoomable:true,ontap:e=>sparks(st,e),onmove:()=>{if(++n>12)tip.classList.add("off")}});if(!v)tip.remove()}).catch(()=>tip.remove());
}

// ——— окна ———
function sheet(title,...kids){
  if(document.querySelector(".modal"))return null;
  const prev=document.activeElement,body=el("div",{},...kids),x=el("button",{type:"button",className:"x","aria-label":"Закрыть",onclick:()=>close()});
  const m=el("div",{className:"modal",role:"dialog","aria-modal":"true","aria-label":title},panel(el("h2",{},title),body,x));
  const keys=e=>{if(document.querySelector(".v3"))return;if(e.key==="Escape")close();if(e.key==="Tab"){const b=[...m.querySelectorAll("button,summary,input")],i=b.indexOf(document.activeElement);e.preventDefault();b[(i+(e.shiftKey?-1:1)+b.length)%b.length].focus()}};
  const close=()=>{m.remove();document.body.classList.remove("lock");document.removeEventListener("keydown",keys);if(prev&&prev.focus)prev.focus({preventScroll:true})};
  m.addEventListener("click",e=>{if(e.target===m)close()});document.addEventListener("keydown",keys);
  document.body.append(m);document.body.classList.add("lock");x.focus({preventScroll:true});
  return{m,body,close};
}
const cell=(c,sub,list)=>{const b=el("button",{type:"button",className:"cell",style:`--k:${c.col}`,onclick:()=>open3D(c,list)},pic(c),el("span",{},c.n,sub?el("small",{},sub):null));return b};
const collection=()=>{const m=new Map();for(const r of Stats.mine()){const c=byId(r.id);if(!c)continue;const o=m.get(c)||{n:0,p:0};o.n++;o.p=Math.max(o.p,r.p);m.set(c,o)}return m};
// кнопка вверху: до теста зовёт пройти его, после ведёт к своей сущности
// сущности открываются после первого теста: иначе можно выбрать понравившуюся и подогнать ответы
const isOpen=()=>!!myLast()||Stats.mine().length>0;
const HUSH=["Имя скажу после теста.","Этот пока прячется.","Может, это ты. Может, твой друг.","Подглядывать нечестно. Но приятно.","Он тоже хочет знать, кто ты."];
let hushed=0;
function wall(){
  return el("div",{className:"wall"},CHARS.map((_,i)=>el("button",{type:"button","aria-label":"Скрытая сущность",style:`background-position:${i%7/6*100}% ${(i/7|0)/5*100}%`,onclick:e=>{const b=e.currentTarget;if(!RM)b.animate([{transform:"none"},{transform:"translateY(-9px) scale(1.12,.96)"},{transform:"translateY(0) scale(.94,1.05)"},{transform:"none"}],{duration:380,easing:"ease-out"});toast(HUSH[hushed++%HUSH.length])}})));
}
const myLast=()=>{const l=Team.last();return l&&Array.isArray(l.z)&&byId(l.id)?l:null};
function paintMe(){
  const b=$("meBtn"),l=myLast(),c=l&&byId(l.id);
  b.replaceChildren(...(c?[el("img",{alt:"",src:`ents/thumb/${c.id}.jpg`,width:28,height:28}),"Моя сущность"]:["Пройти тест"]));
  const L=Team.list(),C=Team.calls(),k=C.length+L.reduce((s,x)=>s+(Team.fresh(x)>0),0),t=$("teamsBtn");document.body.classList.toggle("crewed",L.length+C.length>0);t.replaceChildren("Компании",...(k?[el("i",{},String(k))]:[]));
}
function openMe(){
  if(myLast()){Run.leave();return mineView()}
  // по приглашению друга тест начинается с приглашением, незаконченный тест продолжается
  const b=[...app.querySelectorAll(".btn.main")].find(x=>/^(Пройти|Продолжить) тест/.test(x.textContent));if(b&&document.body.dataset.view!=="home")return b.click();
  const r=Run.read();if(r&&!r.done&&r.got.length){Run.resume(r);return quiz()}
  startQuiz();
}
function openHow(){
  sheet("Как работает тест",el("div",{className:"how"},
    el("p",{},`У характера здесь ${N} осей: темп, настроение, нервы, лёгкость и другие. У каждой два полюса, и оба нормальные. Каждый ответ сдвигает тебя по двум-трём осям.`),
    el("p",{},"Тест учитывает и то, мимо чего ты проходишь. Следующий вопрос он выбирает по твоим ответам: тот, который больше всего прояснит. Поэтому у друзей вопросы будут другие. Ответ, который спорит со всеми остальными, весит меньше: промахнуться может каждый."),
    el("p",{},"В конце, если похожих сущностей несколько, тест показывает их следы без имён. Ты сам выбираешь тот, в котором узнаёшь себя, и это считается как ещё один ответ."),
    el("p",{},"Если вопрос не про тебя, нажми «Не про меня». Он ничего не изменит, а вместо него придёт другой."),
    el("h3",{},"Что значит процент"),
    el("p",{},`Проявляется та из ${CHARS.length} сущностей, с которой совпадение выше всего. За каждое расхождение проценты снимаются, и в результате видно, за какие. С обычной сущностью совпадение около 50%, а 90% и выше значит, что вы очень похожи. Настроение и нервы весят больше остальных осей.`),
    el("h3",{},"Как сравниваются люди"),
    el("p",{},"У пары один процент. Больше всего в нём весит то, насколько вы похожи в теплоте, привязанности, уединении, игре, настроении и чуткости. Остальное зависит от того, закрывают ли сильные стороны одного слабые места другого. У случайных людей обычно выходит от 59 до 73%: это расчёт на модели, а не на живых парах. Процент компании: среднее по всем парам."),
    el("h3",{},"Насколько этому верить"),
    el("p",{},"Это игра про характер, а не диагноз. Сущности и вопросы придуманы для этого сайта, психологи их не проверяли."),
    el("h3",{},"Что видят другие"),
    el("p",{},"Имя, сущность и профиль черт видит любой, у кого есть ссылка на вашу компанию. Ответы на вопросы никуда не отправляются. Когда друг описывает тебя, сохраняются только черты, без имён. В общую статистику попадает только сущность и процент, без имени.")));
}

// ——— главная ———
let view={};
function show(name,...kids){
  if(e3)e3.then(E=>E.stop()).catch(()=>{});
  underStage=null;clearTimeout(pollT);document.body.dataset.view=name;app.replaceChildren(...kids.flat().filter(Boolean));paintMe();scrollTo(0,0);setTop();
  if(name!=="home")Scene.stopGate();
}
function home(){
  view={};setUrl();root.style.setProperty("--c","#8a7aff");
  const saved=Run.read(),going=saved&&!saved.done&&saved.got.length,L=Team.list(),C=Team.calls();
  const banner=going?btn("bann",["Тест не закончен"],()=>{Run.resume(saved);quiz()}):null;if(banner)banner.append(el("span",{},`Продолжить с вопроса ${done(saved.got)+1}`));
const one=L.length+C.length===1?L[0]||C[0]:null,news=L.reduce((s,x)=>s+Team.fresh(x),0);
  const mine=L.length+C.length?btn("bann",one?L.length?"Твоя компания":"Тебя зовут в компанию":L.length?`Твои компании: ${L.length}`:`Тебя зовут в компании: ${C.length}`,()=>one?openGroup(one):companies()):null;
  if(mine)mine.append(el("span",{},one?Team.label(one)+". Открыть":[news?`Новых людей: ${news}.`:"",L.length&&C.length?`Ещё зовут: ${C.length}.`:"","Открыть"].filter(Boolean).join(" ")));
  const name=el("button",{type:"button",className:"link gname",onclick:()=>{if(!isOpen())return Scene.knock();const c=Scene.shown();if(c)open3D(c,CHARS)}});
  const grid=el("div",{className:"grid"}),filters=el("div",{className:"filters"});
  const fill=e=>{const list=e?CHARS.filter(c=>c.el===e):CHARS;grid.replaceChildren(...list.map(c=>cell(c,"",list)));[...filters.children].forEach(b=>b.setAttribute("aria-pressed",b.dataset.e===(e||"")))};
  if(isOpen()){filters.append(...[["","Все","#d7ff3e"],...ELS].map(e=>el("button",{type:"button","data-e":e[0],style:`--e:${e[2]}`,onclick:()=>fill(e[0])},e[1])));fill("")}
  const rain=()=>Secrets.all()?btn("link",mem.get("nq_rain",0)?"Выключить дождь":"Включить дождь",e=>{const on=!mem.get("nq_rain",0);mem.set("nq_rain",on?1:0);Scene.setRain(on);e.target.textContent=on?"Выключить дождь":"Включить дождь"}):null;
  show("home",
    el("section",{className:"hero"},
      el("div",{},el("h1",{},"Какая сущность живёт в тебе"),el("p",{className:"lead"},"Двадцать ситуаций из обычной жизни. Ответь честно и сравни себя с друзьями.")),
      el("div",{className:"cta"},name,banner||mine,btn("btn main","Пройти тест",startQuiz),btn("btn","Позвать друзей",callFriends))),
    el("div",{className:"home"},
      panel(el("h2",{},"Самое интересное начинается вдвоём"),el("p",{},"У каждого своя сущность. Вместе они показывают, кто вы друг другу."),
        el("ol",{className:"steps"},
          el("li",{},el("h3",{},"Узнай свою"),el("p",{},`${LEN} вопросов, около четырёх минут. Если вопрос не про тебя, его можно заменить.`)),
          el("li",{},el("h3",{},"Кинь ссылку в чат"),el("p",{},"Одна ссылка на всех, до десяти человек. Каждый проходит тест сам.")),
          el("li",{},el("h3",{},"Смотрите, что будет"),el("p",{},"Кто проспит, кто всех разбудит, как вы переживёте поход и зомби, и что устроят ваши сущности во дворе.")))),
      isOpen()?el("div",{id:"all"},panel(el("h2",{},`${CHARS.length} сущности, 9 стихий`),el("p",{},"Нажми на любую, чтобы рассмотреть её в 3D."),filters,grid))
        :panel(el("h2",{},`${CHARS.length} сущности. Одна из них твоя`),el("p",{},"Имена, характеры и 3D откроются после теста. Так никто не подгонит ответы под того, кто понравился."),wall(),el("div",{className:"row"},btn("btn main","Узнать свою",openMe))),
      el("div",{className:"foot"},btn("link","Как работает тест",openHow),btn("link","Статистика",openStats),el("span",{className:"seccount",title:"На картине спрятаны шесть вещей, на которые можно нажать"}),rain(),el("span",{className:"ver"},"Версия 3.13"))));
  Secrets.paint();Scene.to(1,true);Scene.gate();
  if(L.length+C.length)sweep(()=>{if(document.body.dataset.view==="home"&&!document.querySelector(".v3,.modal")&&mine&&mine.isConnected&&!one){const n=Team.list().reduce((s,x)=>s+Team.fresh(x),0);if(n)mine.lastChild.textContent=`Новых людей: ${n}. Открыть`}});
}
function seeAll(){Run.clear();home();const p=$("all");if(p)p.scrollIntoView({block:"start"})}
function callFriends(){const l=Team.last();if(l&&byId(l.id)&&l.z)return form(null);session.want=true;toast("Сначала твоя сущность, потом ссылка для друзей.");startQuiz(true)}

// ——— прохождение: переживает обновление страницы ———
// got: [[номер вопроса, ответ]], ответ -1 значит «не про меня»; cur: вопрос, который сейчас на экране
let session={got:[]};
const qById=findQ,full=g=>g.map(([id,a])=>({q:qById(id),a})),done=g=>g.filter(x=>x[1]>=0).length;
const Run=(()=>{
  const K="nq_run",ver="39."+POOL.length;
  const ss=(v)=>{try{if(v===undefined)return sessionStorage.getItem(K);v===null?sessionStorage.removeItem(K):sessionStorage.setItem(K,v)}catch(e){return null}};
  // у каждой вкладки своя копия: два теста по двум приглашениям не перепутают ответы. Общая нужна, чтобы продолжить в новой вкладке
  const tab=v=>{try{if(v===undefined)return JSON.parse(sessionStorage.getItem(K+"_d")||"null");v===null?sessionStorage.removeItem(K+"_d"):sessionStorage.setItem(K+"_d",JSON.stringify(v))}catch(e){return null}};
  const fit=d=>d&&d.v===ver&&Array.isArray(d.got)&&Date.now()-d.ts<=3*864e5&&d.got.every(x=>{const q=qById(x[0]);return q&&(x[1]===-1||q.opts[x[1]])})?d:null;
  return{
    save(end){session.rid=session.rid||Math.random().toString(36).slice(2);const d={...session,v:ver,done:!!end,ts:Date.now()};mem.set(K,d);tab(d);ss(location.search||"-")},
    read(){return fit(tab())||fit(mem.get(K,null))},
    resume(d){session={got:d.got,rid:d.rid,cur:qById(d.cur)?d.cur:null,logged:!!d.logged,want:!!d.want,asNew:!!d.asNew,invite:Team.okId(d.invite)?d.invite:null,versus:d.versus&&byId(d.versus.id)&&Array.isArray(d.versus.z)?d.versus:null}},
    here:()=>ss()===(location.search||"-"),leave:()=>ss(null),clear(){const t=tab(),g=mem.get(K,null);if(!t||!g||g.rid===t.rid)mem.set(K,null);tab(null);ss(null)}};
})();
function startQuiz(keep){session={got:[],...(keep===true||keep&&keep.keep?{want:session.want,invite:session.invite,asNew:session.asNew,versus:session.versus}:{})};quiz()}
function nextQ(){
  if(session.cur)return qById(session.cur);
  const q=pickNext(full(session.got));session.cur=q?q.id:null;return q;
}
const LAYERS=["Улица","Крыша","Высота","Орбита","Тишина"],STEP=LEN/5;
let busy=false,was=null,echo="",askedAt=0;
function quiz(){
  const q=nextQ();if(!q){Run.save(true);return session.logged?result():hatch(result)}
  Run.save(false);busy=false;
  const n=done(session.got),extra=n>=LEN,lay=Math.min(4,Math.floor(n/STEP));
  let hud=document.querySelector(".hud"),box;
  if(document.body.dataset.view!=="quiz"||!hud){
    root.style.setProperty("--c","#d7ff3e");
    hud=el("div",{className:"hud"},el("div",{className:"names"},el("span"),el("span")),el("div",{className:"rise"},el("div",{className:"climb","aria-hidden":"true"},LAYERS.map(()=>el("i"))),el("div",{className:"who-is"})),el("p",{className:"echo","aria-live":"polite"}));
    box=el("div");show("quiz",el("div",{className:"page"},el("div",{},hud,box)));Egg.make(hud.querySelector(".who-is"));
  }else box=hud.nextSibling;
  const [a,b]=hud.querySelectorAll(".names>span");
  a.replaceChildren(el("b",{},q.kind==="trace"?"Последний шаг":extra?"Проверка":LAYERS[lay]),q.kind==="trace"?"":extra?`уточняющий вопрос ${n-LEN+1}`:`${n+1} из ${LEN}`);
  b.replaceChildren(sndBtn(),btn("link",session.got.length?"Назад":"Выйти",back),...(session.got.length?[el("button",{type:"button",className:"quit","aria-label":"Выйти, ответы сохранятся",onclick:()=>{Run.leave();home()}})]:[]));
  requestAnimationFrame(()=>hud.querySelectorAll(".climb i").forEach((s,i)=>s.style.setProperty("--p",Math.max(0,Math.min(1,(n-i*STEP)/STEP)))));
  Egg.set(n,n?score(full(session.got)).ranked[0].c:null);
  const say=hud.querySelector(".echo");say.replaceChildren(...(echo?[el("span",{},echo)]:[]));echo="";
  Scene.to(1-Math.min(1,n/LEN)*.94);
  const left=POOL.length-session.got.length,body=q.kind==="slide"||q.kind==="pair"?signal(q):q.kind==="duel"?duelist(q):q.kind==="pic"?pictures(q):q.kind==="trace"?traces(q):options(q);
  const p=panel(el("h2",{tabIndex:-1},q.text),q.sub?el("p",{className:"sub"},q.sub):null,q.kind==="fast"?clock():null,body,q.kind==="trace"?el("div",{className:"skip"},btn("link","Никто из них не я",skip)):!extra&&left>LEN-n+1?el("div",{className:"skip"},btn("link","Не про меня, дай другой",skip)):null);p.classList.add("q","k-"+q.kind);
  box.replaceChildren(p);if(scrollY>10)scrollTo(0,0);setTop();
  if(n&&!matchMedia("(pointer:coarse)").matches)p.querySelector("h2").focus({preventScroll:true});
  was=null;if(!session.cats)session.cats=[4+Math.floor(Math.random()*4),12+Math.floor(Math.random()*4)];
  if(session.cats.includes(n)&&!extra&&!RM)(session.cats[0]===n?cat:crane)(p);
  askedAt=performance.now();
  // 3D готовим заранее, пока человек читает последние вопросы: иначе телефон замирает, когда сущность появляется
  if(!RM&&n>=LEN-5)load3D().catch(()=>{});
  if(!RM&&n>=LEN-2)setTimeout(()=>{if(!busy&&document.body.dataset.view==="quiz")load3D().then(async E=>{if(!await E.warm())return;const L=score(full(session.got)).ranked;for(const r of L.slice(0,q.kind==="trace"?3:2))E.ready(r.c.id)}).catch(()=>{})},900);
}
const optBtn=(cls,i,...kids)=>el("button",{type:"button",className:cls+(was===i?" was":""),onclick:e=>answer(i,e.currentTarget,e)},...kids);
const options=q=>el("div",{className:q.kind==="fast"?"opts tiles4":"opts"},q.opts.map((o,i)=>optBtn("opt",i,o.t)));
// следы: лапа, описание и слабая сторона, но без имени
const PAW='<svg viewBox="0 0 40 40" aria-hidden="true"><ellipse cx="20" cy="27" rx="9.500" ry="7.500"/><ellipse cx="7.500" cy="18" rx="3.600" ry="4.800"/><ellipse cx="15" cy="10.500" rx="3.800" ry="5"/><ellipse cx="25" cy="10.500" rx="3.800" ry="5"/><ellipse cx="32.500" cy="18" rx="3.600" ry="4.800"/></svg>';
const traces=q=>el("div",{className:"trail"},q.opts.map((o,i)=>{const b=optBtn("opt track",i);b.innerHTML=PAW;b.append(el("span",{},el("b",{},o.t),el("small",{},"Обратная сторона: "+low(o.low))));return b}));
const duelist=q=>el("div",{className:"duel"},optBtn("opt",0,q.opts[0].t),el("i",{"aria-hidden":"true"},"или"),optBtn("opt",1,q.opts[1].t));
const pictures=q=>el("div",{className:"pics"},q.opts.map((o,i)=>{const b=optBtn("opt pict",i);b.innerHTML=`<svg viewBox="0 0 120 76" aria-hidden="true">${ART[q.id][i]}</svg>`;b.append(el("span",{},o.t));return b}));
// вопрос на время: полоса тает, но опоздать нельзя
function clock(){const t=el("p",{className:"clock"},el("span",{},"Не думай, первое, что в голову"),el("i"));t.lastChild.addEventListener("animationend",()=>{t.firstChild.textContent="Время вышло. Ничего страшного, отвечай спокойно"});return t}
// кот проходит по верхнему краю карточки
function cat(p){
  const b=el("button",{type:"button",className:"cat",tabIndex:-1,"aria-hidden":"true",onclick:()=>{b.classList.add("sit");echoNow(["Мур. Тест можно не прерывать.","Кот одобряет твои ответы. Все.","Мяу. Он просто мимо шёл."][Math.random()*3|0])}});
  b.innerHTML='<svg viewBox="0 0 64 40"><path d="M6 14c-5-2-5-9 0-12 1 4-1 7 4 10 6-3 18-3 26-1l3-8 5 4h5l5-4 2 11c0 5-4 8-9 8l-1 14h-4l-1-10H20l-2 10h-4l-1-12c-3-2-5-5-7-10z"/><g class="e"><circle cx="45" cy="13" r="1.500"/><circle cx="51" cy="13" r="1.500"/></g></svg>';
  p.append(b);b.addEventListener("animationend",e=>{if(e.target===b)b.remove()});
}
const echoNow=t=>{const e=document.querySelector(".echo");if(e)e.replaceChildren(el("span",{},t))};
// шкала: ползунок едет за пальцем, а сигнал за ним растёт. Отпустишь — встанет на ближайший из пяти ответов
function signal(q){
  const HUE=["#7d8cff","#5fb8ff","#c9c2ea","#ff9ac4","#d7ff3e"],NS="http://www.w3.org/2000/svg",sv=(t,a)=>{const e=document.createElementNS(NS,t);for(const k in a)e.setAttribute(k,a[k]);return e};
  const E=q.ends,NAME=E?q.opts.map(o=>o.t):LAB;
  const out=el("output",{},E?"Что ты чувствуешь? Двигай":"Насколько это про тебя?"),line=sv("path",{class:"live"}),rest=sv("path",{class:"rest"}),svg=sv("svg",{viewBox:"0 0 300 100",preserveAspectRatio:"none","aria-hidden":"true"});svg.append(rest,line);
  const knob=el("span",{className:"knob","aria-hidden":"true"}),inp=el("input",{type:"range",min:0,max:4,step:1,value:was==null?2:was,"aria-label":E?`${E[0]} или ${E[1]}`:q.text});
  const go=btn("btn main","Дальше",()=>set?answer(+inp.value,go):pick(+inp.value));let set=false;go.setAttribute("aria-disabled","true"); // нажали, не двигая: сначала показываем, что значит середина
  const wave=el("div",{className:"wave"},svg,[0,1,2,3,4].map(i=>el("s",{style:`left:${10+i*20}%`,"aria-hidden":"true"})),knob,inp);
  const jump=i=>()=>{pick(i);to(i);inp.focus({preventScroll:true})},stops=E?el("div",{className:"ends","aria-hidden":"true"},E.map((t,i)=>el("button",{type:"button",className:"end",tabIndex:-1,onclick:jump(i*4)},t)))
    :el("div",{className:"stops","aria-hidden":"true"},LAB.map((t,i)=>el("button",{type:"button",className:"stop",tabIndex:-1,onclick:jump(i)},t)));
  let x=+inp.value,aim=x,ph=0,raf=0,last=0,drag=null; // x и aim: место ползунка от 0 до 4
  const paint=()=>{
    const X=30+x*60,A=!set?7:4+x*10,n=90;let d="";
    for(let i=0;i<=n;i++){const u=i/n,px=u*X;d+=(i?"L":"M")+px.toFixed(1)+" "+(50+A*Math.pow(Math.sin(u*Math.PI),.7)*Math.sin(px*.21+ph)*(.72+.28*Math.sin(px*.067-ph*.6))).toFixed(1)}
    line.setAttribute("d",d);rest.setAttribute("d",`M${X.toFixed(1)} 50L300 50`);knob.style.left=X/3+"%";
  };
  const tick=t=>{
    const dt=Math.min(40,t-(last||t-16));last=t;const k=1-Math.exp(-dt/(drag?28:75));x+=(aim-x)*k;ph-=dt*.006;
    if(!drag&&Math.abs(aim-x)<.004){x=aim;raf=0;last=0;return paint()}
    paint();raf=wave.isConnected?requestAnimationFrame(tick):0;
  };
  const to=v=>{aim=v;if(RM){x=v;return paint()}if(!raf)raf=requestAnimationFrame(tick)};
  const pick=v=>{
    if(!set||v!==+inp.value){if(drag&&drag.touch&&navigator.vibrate)try{navigator.vibrate(6)}catch(e){}}
    inp.value=v;set=true;go.removeAttribute("aria-disabled");out.textContent=NAME[v];inp.setAttribute("aria-valuetext",NAME[v]);
    sig.style.setProperty("--h",HUE[v]);sig.classList.add("set");[...stops.children].forEach((b,i)=>b.classList.toggle("on",E?(i?v>2:v<2):i===v));
  };
  const at=e=>{const r=wave.getBoundingClientRect();return Math.max(0,Math.min(4,((e.clientX-r.left)/r.width*100-10)/20))};
  const move=e=>{const v=Math.max(0,Math.min(4,at(e)-drag.off));pick(Math.round(v));to(v)};
  wave.addEventListener("pointerdown",e=>{
    if(e.button||drag)return;const on=e.target===knob,touch=e.pointerType==="touch";
    drag={id:e.pointerId,off:on?at(e)-x:0,touch,moved:false};try{wave.setPointerCapture(e.pointerId)}catch(_){}
    wave.classList.add("drag");if(on||!touch)move(e); // касание мимо ползунка может быть прокруткой: ждём, чем оно станет
  });
  wave.addEventListener("pointermove",e=>{if(drag&&e.pointerId===drag.id)move(e)});
  const end=e=>{if(!drag||e.pointerId!==drag.id)return;if(e.type==="pointerup")move(e);drag=null;wave.classList.remove("drag");if(set)to(+inp.value);if(e.type==="pointerup")inp.focus({preventScroll:true})};
  wave.addEventListener("pointerup",end);wave.addEventListener("pointercancel",end);
  inp.addEventListener("input",()=>{pick(+inp.value);to(+inp.value)});
  inp.addEventListener("keydown",e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();e.stopPropagation();if(!set)pick(+inp.value);else go.click()}});
  const sig=el("div",{className:"sig"},...(E?[stops,wave,out]:[out,wave,stops]),el("div",{className:"row"},go));
  if(was!=null)pick(was);paint();return sig;
}
// искры из-под пальца
function sparks(node,e){
  if(RM)return;const r=node.getBoundingClientRect(),x=e&&e.clientX?e.clientX:r.left+r.width/2,y=e&&e.clientY?e.clientY:r.top+r.height/2,box=el("div",{className:"sparks",style:`left:${x}px;top:${y}px`}),C=["#d7ff3e","#ff4c9a","#56e4ff","#fff"];
  for(let i=0;i<12;i++){const s=el("i",{style:`background:${C[i%4]}`}),a=i/12*6.283+Math.random()*.5,d=34+Math.random()*58;box.append(s);s.animate([{transform:"translate(0,0) rotate(0) scale(1)",opacity:1},{transform:`translate(${Math.cos(a)*d}px,${Math.sin(a)*d+14}px) rotate(${200*Math.random()}deg) scale(.2)`,opacity:0}],{duration:420+Math.random()*180,easing:"cubic-bezier(.1,.8,.3,1)",fill:"forwards"})}
  document.body.append(box);setTimeout(()=>box.remove(),700);
}
async function leave(at,ms){
  await wait(RM?60:ms);const p=document.querySelector(".q");if(p){p.classList.remove("in");p.classList.add("out")}
  await wait(RM?0:150);return session===at&&document.body.dataset.view==="quiz";
}
async function answer(i,node,e){
  if(busy)return;busy=true;const at=session,q=qById(session.cur);node.classList.add("picked");try{sparks(node,e);feed(node,e,q.opts[i].w);Snd.pluck(done(session.got)%5+Math.floor(done(session.got)/4))}catch(_){} // украшения не должны останавливать тест
 
  if(e&&e.isTrusted&&navigator.vibrate)try{navigator.vibrate(8)}catch(_){}
  const quick=q.kind==="fast"&&performance.now()-askedAt<2600;if(!await leave(at,430))return;
  session.got.push([q.id,i]);session.cur=null;echo=q.opts[i].say;
  const n=done(session.got);
  if(quick)echo="Быстрее мысли. Засчитано.";
  if(n<LEN&&n%STEP===0)try{const c=score(full(session.got)).ranked[0].c;slam(LAYERS[n/STEP]);Snd.level(n/STEP);setTimeout(()=>Egg.shake(1.6),500);
    echo=["По скорлупе побежала первая трещина.",FEEL[c.el],"Внутри кто-то есть. Видишь силуэт?","Оно уже скребётся. Осталось четыре вопроса."][n/STEP-1]}catch(_){}
  quiz();
}
async function skip(){
  if(busy)return;busy=true;const at=session;if(!await leave(at,0))return;
  const tr=session.cur[0]==="=";session.got.push([session.cur,-1]);session.cur=null;echo=tr?"Понял, ищем дальше.":"Хорошо, вот другой.";quiz();
}
function back(){if(busy)return;if(!session.got.length){Run.clear();return home()}const x=session.got.pop();session.cur=x[0];was=x[1]>=0?x[1]:null;echo="";quiz()}
addEventListener("keydown",e=>{
  if(document.body.dataset.view!=="quiz"||document.querySelector(".modal,.v3")||e.metaKey||e.ctrlKey||e.altKey)return;
  if(e.key==="Backspace"){e.preventDefault();return back()}
  const o=document.querySelectorAll(".opt,.stop")[e.key-1];if(o){e.preventDefault();o.click()}
});

// ——— откуда берётся процент ———
// Процент = 100 минус потери. Потери делятся по 12 чертам в той доле, в какой черта разводит два профиля.
function splitLoss(z,c,p){
  const u=unit(z),d=u.map((x,i)=>(x-c.z[i])**2),sum=d.reduce((a,b)=>a+b,0)||1,loss=100-p,ex=d.map(x=>x/sum*loss),out=ex.map(Math.floor);
  const left=loss-out.reduce((a,b)=>a+b,0);ex.map((x,i)=>[x-out[i],i]).sort((a,b)=>b[0]-a[0]).slice(0,left).forEach(x=>out[x[1]]++);
  return{u,loss:out};
}
const pos=v=>Math.max(3,Math.min(97,50+v));
const strong=z=>[...Array(N).keys()].sort((a,b)=>Math.abs(z[b])-Math.abs(z[a]));
const MEAN=[...Array(N).keys()].map(i=>CHARS.reduce((s,c)=>s+c.s[i],0)/CHARS.length),DEV=MEAN.map((m,i)=>Math.sqrt(CHARS.reduce((s,c)=>s+(c.s[i]-m)**2,0)/CHARS.length));
// ось с двумя полюсами: одна отметка (от середины) или две (человек и тот, с кем сравнивают)
const poles=(i,v,end)=>el("div",{className:"poles"},el("span",{className:v<-.25?"on":""},TRAITS[i][1]),el("b",{},TRAITS[i][0],end?el("small",{},end):null),el("span",{className:v>.25?"on":""},TRAITS[i][2]));
const axis=(i,v)=>{const p=pos(v*15.5);return el("div",{className:"trait"},poles(i,v),el("div",{className:"t","aria-hidden":"true"},el("u",{style:`left:${Math.min(50,p)}%;width:${Math.abs(p-50)}%`}),el("i",{style:`left:${p}%`})))};
const traitRow=(i,a,b,end)=>el("div",{className:"trait two"},poles(i,0,end),el("div",{className:"t","aria-hidden":"true"},el("u",{style:`left:${Math.min(a,b)}%;width:${Math.abs(a-b)}%`}),el("i",{className:"th",style:`left:${b}%`}),el("i",{style:`left:${a}%`})));
const legend=(a,b)=>el("div",{className:"key"},el("span",{},el("i"),a),el("span",{},el("i",{className:"th"}),b));
function explain(z,c,p,ranked){
  const {u,loss}=splitLoss(z,c,p),ord=[...Array(N).keys()].sort((a,b)=>loss[b]-loss[a]),top=ord.filter(i=>loss[i]>0).slice(0,3),rest=100-p-top.reduce((s,i)=>s+loss[i],0);
  const avg=Math.round(ranked.reduce((s,r)=>s+r.p,0)/ranked.length);
  return el("details",{},el("summary",{},`Откуда взялись ${p}%`),el("div",{},
    el("p",{},`100 ${top.map(i=>`− ${loss[i]} (${low(TRAITS[i][0])})`).join(" ")}${rest?` − ${rest} (остальное)`:""} = ${p}%`),
    el("p",{className:"note",style:"margin:8px 0 14px"},`Проценты снимаются там, где вы с сущностью расходитесь. Со всеми ${CHARS.length} сущностями ты совпадаешь в среднем на ${avg}%.`),
    legend("ты",c.n),el("div",{className:"traits"},ord.map(i=>traitRow(i,pos(u[i]*78),pos(c.z[i]*78),loss[i]?`−${loss[i]}`:"совпало")))));
}
// общее русло: стихия говорит о тоне характера
const RIVER={fire:"Русло огня: сильные чувства и движение вперёд.",storm:"Русло грозы: нервная энергия, быстрые мысли, всё немного на грани.",light:"Русло света: ты чаще видишь хорошее и делишься им.",water:"Русло воды: чувства у тебя глубже, чем видно со стороны.",stone:"Русло камня: устойчивость, терпение, на тебя можно опереться.",ice:"Русло льда: ясная голова, контроль и дистанция.",wind:"Русло ветра: лёгкость, свобода и никакой спешки.",void:"Русло бездны: много внутреннего, ночного, о чём вслух говорят редко.",gravity:"Русло гравитации: у тебя своё поле. К одним всё притягивается само, другие держат орбиту подальше ото всех."};

// ——— результат ———
const about=c=>[el("p",{className:"big mid"},c.d),el("div",{className:"facts"},el("p",{},el("b",{},"Слабое место"),c.a),el("p",{},el("b",{},"Чем питается"),c.h[0].toUpperCase()+c.h.slice(1)+"."))];
const hexZ=z=>z.map(x=>Math.max(0,Math.min(15,Math.round((x+3)/.4))).toString(16)).join("");
const unhexZ=s=>/^[0-9a-f]{12}$/.test(s||"")?[...s].map(h=>parseInt(h,16)*.4-3):null;
// имя для друга живёт после решётки: такая часть адреса не уходит на сервер
const nameOk=(s,n=14)=>String(s||"").replace(/[^\p{L}\p{N} ._-]/gu,"").replace(/\s+/g," ").trim().slice(0,n);
function askNick(say,then){
  const had=mem.get("nq_nick4",null);if(had!==null)return then(nameOk(had));
  const inp=el("input",{type:"text",maxLength:14,placeholder:"Имя или ник",autocomplete:"off",id:"nick2",enterKeyHint:"done"}),fin=n=>{mem.set("nq_nick4",n);s.close();const k=document.getElementById("nick");if(k&&!k.value)k.value=n;then(n)};
  const go=btn("btn main","Поделиться",()=>fin(nameOk(inp.value)));inp.addEventListener("keydown",e=>{e.stopPropagation();if(e.key==="Enter")go.click()});
  const s=sheet("Как тебя подписать?",el("div",{className:"join"},el("p",{},say),el("label",{htmlFor:"nick2"},"Имя или ник"),inp,el("div",{className:"row"},go,btn("btn","Без имени",()=>fin("")))));
  if(s)setTimeout(()=>inp.focus(),60);
}
const shareMe=(c,p,z,out)=>askNick(`Друг откроет ссылку и увидит: «Имя: ${c.n}. А кто ты?»`,n=>share({title:"Моя сущность: "+c.n,text:`${n?n+". ":""}Моя сущность: ${c.n}, совпадение ${p}%. Пройди тест, и сайт покажет, как мы сочетаемся.`,url:`${BASE}r/${c.id}.html?p=${p}&k=${hexZ(z)}${n?"#n="+encodeURIComponent(n):""}`},out));
// почему эта сущность, а не ближайшая соседка: одна черта, которая решила
function why(z,c,ranked){
  const r=ranked.find(x=>x.c!==c),y=r.c,u=unit(z),i=[...Array(N).keys()].sort((a,b)=>(c.z[b]-y.z[b])*u[b]-(c.z[a]-y.z[a])*u[a])[0],up=u[i]>0,k=y.s[i]*(up?1:-1);
  return el("div",{className:"sec why"},el("h3",{},`Почему ${c.n}, а не ${y.n}`),el("p",{},`Эти двое ближе всех к тебе. Разницу сделала одна черта: ${low(TRAITS[i][0])}. ${TRAITS[i][up?3:5]} `,
    k<0?`У сущности «${y.n}» всё наоборот: ${TRAITS[i][up?1:2]}.`:k<1?`У сущности «${y.n}» эта черта почти не видна.`:`У сущности «${y.n}» это заметно слабее.`));
}
function character(z,c,p,ranked){
  const o=strong(z),side=i=>z[i]>0?[TRAITS[i][2],TRAITS[i][3],TRAITS[i][4]]:[TRAITS[i][1],TRAITS[i][5],TRAITS[i][6]];
  return el("div",{className:"sec"},el("h3",{},"Твой характер"),
      o.slice(0,2).map(i=>el("p",{style:"margin-top:8px"},el("b",{},`${TRAITS[i][0]}: ${side(i)[0]}. `),side(i)[1])),el("p",{style:"margin-top:8px"},el("b",{},"Обратная сторона. "),side(o[0])[2]),
      z[8]<-1.5?el("p",{className:"care"},"Если сумерки тянутся уже давно, расскажи об этом кому-то близкому или специалисту. Это нормально, и от этого правда бывает легче."):null,
      el("div",{className:"traits"},o.slice(0,6).map(i=>axis(i,z[i]))),explain(z,c,p,ranked));
}
function result(){
  const {ranked,z}=score(full(session.got)),{c,p}=ranked[0],res={id:c.id,p,z,t:false,v:2},s=session,out=el("p",{className:"ok mid","aria-live":"polite"});
  const first=!isOpen();if(!s.asNew)Team.setLast(res);
  if(!s.logged){s.logged=true;Stats.record(c,p);Run.save(true)}
  root.style.setProperty("--c",c.col);
  const st=stage(c,beads(z),900);st.classList.add("born");
  const join=joinBox(res,s.invite);
  const pg=el("div",{className:"page"},panel(
    st,el("h1",{className:"name"},c.n),el("p",{className:"mid"},tag(c)),el("p",{className:"pct"},el("b",{},p+"%"),"совпадение"),
    s.versus?null:el("div",{className:"row"},btn("btn main",s.invite?"Войти в компанию":"Позвать друзей",()=>{$("joinsec").scrollIntoView({behavior:RM?"auto":"smooth",block:"center"});setTimeout(()=>$("nick").focus({preventScroll:true}),RM?0:450)})),
    el("p",{className:"mid river"},RIVER[c.el]),...about(c),beast(c),
    s.versus?el("div",{className:"sec"},el("h2",{className:"mid"},"Ты и "+(s.versus.name||"друг")),pairView({z,h:CHARS.indexOf(c),name:"Ты"},{z:s.versus.z,h:CHARS.indexOf(byId(s.versus.id)),name:s.versus.name||"Друг"})):null,
    el("div",{className:"sec",id:"joinsec"},join),s.asNew?null:callsBox(s.invite),
    s.asNew?null:el("div",{className:"row"},btn("btn",s.versus?"Отправить другу мою сущность":"Поделиться результатом",()=>shareMe(c,p,z,out)),btn("btn","Картинка для сторис",()=>openStory(c,p,z)),out),
    why(z,c,ranked),s.asNew?null:mirrorBox(),character(z,c,p,ranked),
    el("div",{className:"sec"},el("h3",{},"Кто ещё на тебя похож"),el("div",{className:"kin"},ranked.slice(1,3).map(r=>el("button",{type:"button",className:"who",onclick:()=>open3D(r.c,[r.c,...ranked.slice(1,3).map(x=>x.c).filter(x=>x!==r.c)])},pic(r.c),el("span",{},r.c.n,el("small",{},r.p+"%"))))),s.asNew?null:el("p",{className:"mid",style:"margin-top:14px"},first?"Теперь тебе открыты остальные. ":"",btn("link",`Все ${CHARS.length} сущности`,seeAll))),
    el("div",{className:"foot",style:"margin-top:26px"},btn("link","Пройти ещё раз",()=>startQuiz()),btn("link","Как работает тест",openHow),btn("link","На главную",()=>{Run.clear();home()}))));
  show("page",pg);Scene.to(.04);
}
// своя страница: последний результат, сравнение с другом, компания и кто проявлялся раньше
const rankOf=z=>{const u=unit(z);return CHARS.map(c=>{const sim=dot(c.z,u);return{c,sim,p:pctOf(sim)}}).sort((a,b)=>b.sim-a.sim)};
function mineView(){
  const l=myLast();if(!l)return home();
  const c=byId(l.id),out=el("p",{className:"ok mid","aria-live":"polite"}),gid=Team.latest(),many=Team.list().length+Team.calls().length>1,old=collection();old.delete(c);const list=[...old.keys()];
  view={};nav("?me=1");root.style.setProperty("--c",c.col);
  show("page",el("div",{className:"page"},panel(el("p",{className:"mid note"},"Моя сущность"),stage(c,beads(l.z)),el("h1",{className:"name"},c.n),el("p",{className:"mid"},tag(c)),el("p",{className:"pct"},el("b",{},l.p+"%"),"совпадение"),
    el("div",{className:"row"},btn("btn main","Сравнить с другом",()=>shareMe(c,l.p,l.z,out)),btn("btn","Картинка для сторис",()=>openStory(c,l.p,l.z)),btn("btn",many?"Мои компании":gid?"Моя компания":"Собрать компанию",()=>{if(many)return companies();if(gid)return openGroup(gid);setUrl();form(null)})),
    el("p",{className:"mid note",style:"margin-top:12px"},"Друг откроет ссылку, пройдёт тест и увидит вас рядом."),out,
    el("p",{className:"mid river"},RIVER[c.el]),...about(c),beast(c),why(l.z,c,rankOf(l.z)),mirrorBox(),character(l.z,c,l.p,rankOf(l.z)),
    list.length?el("div",{className:"sec"},el("h3",{},"Кто проявлялся раньше"),el("div",{className:"grid"},list.map(x=>cell(x,old.get(x).p+"%",list)))):null,
    el("div",{className:"foot",style:"margin-top:26px"},btn("link",`Все ${CHARS.length} сущности`,seeAll),btn("link","Пройти ещё раз",()=>{setUrl();startQuiz()}),btn("link","На главную",home)))));
  Scene.to(.12);
}
// страница по ссылке друга: слева его сущность, справа твоё яйцо. Кнопка всегда на первом экране
function friendView(c,p,z,name){
  root.style.setProperty("--c",c.col);const my=Team.last(),mc=z&&my&&my.z&&byId(my.id),vs=z?{id:c.id,p:p||50,z,name}:null;
  const go=()=>{setUrl();session={got:[],versus:vs};startQuiz(true)},cmp=()=>duel(my,vs);
  const him=el("button",{type:"button",className:"side",onclick:()=>open3D(c)},el("img",{src:`ents/big/${c.id}.webp`,alt:"",width:720,height:720}),el("b",{},c.n),el("small",{},name||"Твой друг"));
  const you=el("button",{type:"button",className:"side you",onclick:mc?cmp:go,"aria-label":mc?mc.n:"Узнать свою сущность"},mc?el("img",{src:`ents/big/${mc.id}.webp`,alt:"",width:720,height:720}):el("span",{className:"egg-in"},eggSvg()),el("b",{},mc?mc.n:"?"),el("small",{},"Ты"));
  show("page",el("div",{className:"page"},panel(el("h1",{className:"mid ask"},name?`${name}: ${c.n}. А кто ты?`:`Твой друг: ${c.n}. А кто ты?`),
    el("div",{className:"versus",style:`--k:${c.col}`},him,el("i",{"aria-hidden":"true"},"??%"),you),
    el("p",{className:"mid"},z?mc?"Насколько вы подходите друг другу и где может искрить? Нажми, и увидишь.":"Насколько вы подходите друг другу и где может искрить? Узнаете после теста.":"Ответь на вопросы, и твоя сущность проявится."),
    el("div",{className:"row"},mc?btn("btn main","Сравнить с моей: "+mc.n,cmp):null,btn(mc?"btn":"btn main",mc?"Пройти тест заново":"Узнать свою сущность",go)),
    mc?null:el("p",{className:"mid note",style:"margin-top:10px"},`${LEN} вопросов, около четырёх минут`),
    el("div",{className:"sec"},el("h3",{},name?`Что за сущность у друга`:"Что это за сущность"),el("p",{className:"mid",style:"margin-top:10px"},tag(c)),...about(c)))));
  Scene.to(.12,true);
}
function duel(my,vs){
  const c=byId(my.id),out=el("p",{className:"ok mid","aria-live":"polite"});setUrl();root.style.setProperty("--c",c.col);
  show("page",el("div",{className:"page"},panel(el("h2",{className:"mid"},vs.name?"Ты и "+vs.name:"Ты и друг"),pairView({z:my.z,h:CHARS.indexOf(c),name:"Ты"},{z:vs.z,h:CHARS.indexOf(byId(vs.id)),name:vs.name||"Друг"}),
    el("div",{className:"row pair2 stack"},btn("btn main","Показать другу",()=>shareMe(c,my.p,my.z,out)),btn("btn","Собрать компанию",()=>form(null))),out,el("p",{className:"mid note",style:"margin-top:10px"},"По твоей ссылке друг увидит такое же сравнение."),el("div",{className:"mid"},btn("link","На главную",home)))));Scene.to(.2);
}
// ——— яйцо: реагирует на каждый ответ, трескается по дороге и вылупляется в конце ———
const SHELL="M50 6C73 6 88 42 88 66c0 24-17 38-38 38S12 90 12 66C12 42 27 6 50 6z";
const CRACKS=["M50 6l-5 13 8 7-5 11","M88 58l-13 3-5-8-11 5","M14 58l12 5 4-8 10 7-3 9","M48 37l9 8-7 9 10 8-5 10","M40 104l4-13-8-6 8-9M70 97l-6-10 7-7"];
function eggSvg(){
  const d=document.createElement("div");d.className="egg";
  d.innerHTML=`<svg viewBox="0 0 100 110" aria-hidden="true"><defs><clipPath id="eggc"><path d="${SHELL}"/></clipPath></defs><path class="aura" d="${SHELL}"/><g clip-path="url(#eggc)"><path class="b" d="${SHELL}"/><path class="s" d="M8 72q11-9 21 0t21 0 21 0 21 0v40H8z"/><circle class="d" cx="32" cy="50" r="7"/><circle class="d" cx="68" cy="36" r="5"/><circle class="d" cx="60" cy="60" r="9"/><path class="sh" d="M88 40c4 40-14 58-52 62 40 12 66-6 60-50z"/></g><path class="hl" d="M31 33c3-8 7-13 12-16"/>${CRACKS.map(c=>`<path class="k" d="${c}"/>`).join("")}<path class="o" d="${SHELL}"/></svg>`;
  return d;
}
const KNOCK=["Тук-тук. Внутри притихли.","Оттуда постучали в ответ.","Оно перевернулось на другой бок.","Кажется, там хихикают.","Оно тёплое. Не урони.","Там кто-то зевнул.","Ещё рано. Но ему приятно."];
const FEEL={fire:"Оно горячее, как чашка чая.",storm:"Оно искрит. Волосы встают дыбом.",light:"Оно светится, если накрыть ладонями.",water:"Внутри шумит прибой.",stone:"Оно тяжёлое, как валун.",ice:"На скорлупе проступил иней.",wind:"Оно почти ничего не весит.",void:"В скорлупе отражаются звёзды, которых здесь нет.",gravity:"К нему притягиваются скрепки и чужие взгляды."};
// что ответ добавил характеру: коротко и без оценки
const ADD={T:["без спешки","скорость"],W:["колючки","тепло"],B:["свобода","свои люди"],A:["дзен","высота"],R:["чутьё","холодный ум"],S:["толпа","тишина"],O:["хаос","порядок"],H:["всерьёз","шутка"],M:["сумерки","свет"],C:["мурашки","спокойствие"],I:["земля","фантазия"],F:["броня","чуткость"]};
const added=w=>{let b=0;w.forEach((v,i)=>{if(Math.abs(v)>Math.abs(w[b]))b=i});return w[b]?ADD[LET[b]][w[b]>0?1:0]:""};
const Egg=(()=>{
  let box=null,egg=null;
  const play=(n,k,o)=>{if(!RM&&n&&n.animate)n.animate(k,o)};
  const shake=(p=1)=>play(egg,[{transform:"none"},{transform:`rotate(${-9*p}deg) translateY(-2px)`},{transform:`rotate(${8*p}deg)`},{transform:`rotate(${-5*p}deg) translateY(-1px)`},{transform:"none"}],{duration:460,easing:"ease-out"});
  const gulp=()=>play(egg,[{transform:"none"},{transform:"scale(1.2,.84)"},{transform:"scale(.9,1.14) translateY(-4px)"},{transform:"none"}],{duration:420,easing:"ease-out"});
  return{
    make(host){box=host;egg=eggSvg();egg.append(el("div",{className:"in-egg"}));const b=el("button",{type:"button",className:"eggbtn",tabIndex:-1,"aria-hidden":"true",onclick:()=>{shake(1.3);Snd.knock();echoNow(KNOCK[Math.random()*KNOCK.length|0])}},egg);host.append(b)},
    // n — ответов дано; leader — кто сейчас впереди
    set(n,leader){
      if(!egg||!egg.isConnected)return;const lay=Math.min(5,Math.floor(n/STEP));egg.dataset.l=lay;
      egg.querySelectorAll(".k").forEach((p,i)=>p.classList.toggle("on",i<lay));
      if(leader&&n>=STEP*2){const e=elOf(leader);egg.style.setProperty("--g",e[2])}else egg.style.removeProperty("--g");
      const s=egg.querySelector(".in-egg");if(lay<3)return s.replaceChildren();
      if(s.dataset.id!==leader.id||!s.firstChild){s.dataset.id=leader.id;s.replaceChildren(el("img",{alt:"",src:`ents/big/${leader.id}.webp`}))}
    },
    shake,gulp,at(){const r=egg&&egg.isConnected&&egg.getBoundingClientRect();return r&&r.width&&r.bottom>0?[r.left+r.width/2,r.top+r.height/2]:null}
  };
})();
// ответ летит в яйцо
function feed(node,e,w){
  const to=Egg.at(),r=node.getBoundingClientRect(),x=e&&e.clientX?e.clientX:r.left+r.width/2,y=e&&e.clientY?e.clientY:r.top+r.height/2,t=added(w);
  if(RM||!to)return;
  const go=(n,d,dl,arc)=>{n.style.left=x+"px";n.style.top=y+"px";document.body.append(n);const dx=to[0]-x,dy=to[1]-y;
    n.animate([{transform:"translate(-50%,-50%) scale(.4)",opacity:0},{transform:`translate(calc(-50% + ${dx*.12+arc}px),calc(-50% + ${dy*.12-26}px)) scale(1.1)`,opacity:1,offset:.28},{transform:`translate(calc(-50% + ${dx}px),calc(-50% + ${dy}px)) scale(.25)`,opacity:.9}],{duration:d,delay:dl,easing:"cubic-bezier(.5,.05,.6,1)",fill:"both"}).onfinish=()=>n.remove()};
  if(t)go(el("span",{className:"chip","aria-hidden":"true"},"+ "+t),620,0,0);
  for(let i=0;i<3;i++)go(el("i",{className:"orb",style:`background:${["#d7ff3e","#ff4c9a","#56e4ff"][i]}`}),500+i*70,40*i,(i-1)*46);
  setTimeout(Egg.gulp,560);
}
// новый уровень: слово пролетает поперёк экрана
function slam(word){
  if(RM)return;const s=el("div",{className:"slam","aria-hidden":"true"},el("b",{},word));document.body.append(s);setTimeout(()=>s.remove(),1150);
}
// конфетти цвета сущности
function confetti(cols,n=70){
  if(RM)return;const b=el("div",{className:"conf","aria-hidden":"true"}),W=innerWidth,H=innerHeight;
  for(let i=0;i<n;i++){const s=el("i",{style:`background:${cols[i%cols.length]};left:${W/2}px;top:${H*.36}px;width:${5+Math.random()*7}px;height:${8+Math.random()*9}px`}),a=Math.random()*6.283,d=(.25+Math.random()*.75)*Math.min(W,760)*.6,x=Math.cos(a)*d,y=Math.sin(a)*d*.7-H*.12;b.append(s);
    s.animate([{transform:"translate(0,0) rotate(0)",opacity:1},{transform:`translate(${x}px,${y}px) rotate(${300*Math.random()}deg)`,opacity:1,offset:.35,easing:"cubic-bezier(.3,0,.8,.6)"},{transform:`translate(${x*1.15}px,${y+H*.75}px) rotate(${900*Math.random()}deg)`,opacity:.2}],{duration:1500+Math.random()*1000,easing:"cubic-bezier(.05,.8,.3,1)",fill:"forwards"})}
  document.body.append(b);setTimeout(()=>b.remove(),2700);
}
// ——— финал: яйцо надо раскрыть самому, три удара ———
function hatch(done){
  const R=score(full(session.got)),c=R.ranked[0].c;let n=0,over=false,t=0;
  if(RM)return done();
  root.style.setProperty("--c",c.col);
  const egg=eggSvg(),say=el("p",{className:"hsay","aria-live":"polite"},"Оно готово. Постучи"),b=el("button",{type:"button",className:"hegg","aria-label":"Постучать по яйцу"},egg),dots=el("div",{className:"hdots","aria-hidden":"true"},el("i"),el("i"),el("i"));
  egg.style.setProperty("--g",elOf(c)[2]);egg.dataset.l=5;egg.querySelectorAll(".k").forEach((p,i)=>p.classList.toggle("on",i<2));
  show("hatch",el("div",{className:"hatch"},say,b,dots));Scene.to(.05);b.focus({preventScroll:true});new Image().src=`ents/big/${c.id}.webp`;
  setTimeout(()=>load3D().then(async E=>{if(await E.warm())return E.ready(c.id).then(()=>{if(mine()&&!over)E.draw(c.id,beads(R.z),96,96,0,-.5,0,1)})}).catch(()=>{}),350); // собираем модель, пока яйцо дышит
  const at=session,mine=()=>session===at&&document.body.dataset.view==="hatch";
  const hit=()=>{
    if(over||!mine())return;n++;clearTimeout(t);dots.children[n-1].className="on";sparks(b,null);Snd.crack(n);if(navigator.vibrate)try{navigator.vibrate(12*n)}catch(e){}
    egg.querySelectorAll(".k").forEach((p,i)=>p.classList.toggle("on",i<2+n));egg.style.setProperty("--heat",n/3);
    egg.animate([{transform:"none"},{transform:`rotate(${-7*n}deg) scale(1.05)`},{transform:`rotate(${7*n}deg)`},{transform:`rotate(${-4*n}deg)`},{transform:"none"}],{duration:420});
    if(n<3){say.textContent=n===1?"Ещё!":"И ещё разок";t=setTimeout(hit,4500);return}
    over=true;say.textContent="";b.classList.add("burst");Snd.fanfare();
    setTimeout(()=>{if(!mine())return;const f=el("div",{className:"flash"});document.body.append(f);setTimeout(()=>f.remove(),800);done();confetti([c.col,elOf(c)[2],"#ffffff","#d7ff3e"])},430);
  };
  b.onclick=hit;t=setTimeout(hit,7000); // не постучали — раскроется само
}
// ——— гость: бумажный журавлик с предсказанием ———
const LUCK=["Сегодня тебе простят одну глупость. Выбери хорошую.","Кто-то прямо сейчас пересказывает твою шутку.","Носок найдётся. Не тот, но найдётся.","Ответ, который ты ищешь, уже в черновиках.","Скоро тебя похвалят, и ты не будешь знать, куда деть руки.","Звёзды советуют выпить воды.","Впереди день, когда всё получится с первого раза. Почти всё.","Тебя вспоминают чаще, чем ты думаешь.","Сегодня можно не быть полезным.","Кот из соседнего дома на твоей стороне."];
function crane(p){
  const b=el("button",{type:"button",className:"crane",tabIndex:-1,"aria-hidden":"true",onclick:e=>{sparks(b,e);Snd.pluck(9);echoNow("Предсказание: "+low(LUCK[Math.random()*LUCK.length|0]));b.remove()}});
  b.innerHTML='<svg viewBox="0 0 70 50"><path d="M4 20l22 6 10-24 6 24 24-10-18 18-10 12-10-8z"/><path class="f" d="M26 26l16 0-4 20M36 2l-10 24 12 8M42 26l6 8"/></svg>';
  p.append(b);b.addEventListener("animationend",e=>{if(e.target===b)b.remove()});
}
// ——— звук: по умолчанию выключен. Каждый ответ берёт следующую ноту ———
const Snd=(()=>{
  let ax=null,on=!!mem.get("nq_snd",0);const N5=[0,3,5,7,10];
  const hz=i=>220*Math.pow(2,(N5[i%5]+12*Math.floor(i/5))/12);
  const ctx=()=>{if(!on)return null;try{ax=ax||new (window.AudioContext||window.webkitAudioContext)();if(ax.state==="suspended")ax.resume();return ax}catch(e){return null}};
  const tone=(f,at=0,len=.5,v=.12,type="triangle")=>{const c=ctx();if(!c)return;const t=c.currentTime+at,o=c.createOscillator(),g=c.createGain();o.type=type;o.frequency.setValueAtTime(f,t);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+.012);g.gain.exponentialRampToValueAtTime(.0008,t+len);o.connect(g).connect(c.destination);o.start(t);o.stop(t+len+.02)};
  return{on:()=>on,toggle(){on=!on;mem.set("nq_snd",on?1:0);if(on){tone(hz(5));tone(hz(8),.09)}return on},
    pluck:i=>{tone(hz(i));tone(hz(i)*2,.02,.3,.04,"sine")},level:i=>[0,2,4,5].forEach((k,j)=>tone(hz(i+k),j*.07,.6)),
    knock:()=>{tone(150,0,.09,.2,"sine");tone(130,.11,.09,.16,"sine")},crack:n=>{tone(90+n*30,0,.12,.25,"square");tone(hz(4+n*2),.04,.5)},fanfare:()=>[0,2,3,5,7,10].forEach((k,j)=>tone(hz(5+k),j*.075,.9,.11))};
})();
const sndBtn=()=>{
  const b=el("button",{type:"button",className:"snd",onclick:()=>{Snd.toggle();paint()}}),paint=()=>{const on=Snd.on();b.setAttribute("aria-pressed",on);b.setAttribute("aria-label",on?"Выключить звук":"Включить звук");b.title=on?"Выключить звук":"Включить звук";
    b.innerHTML=`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.500h3.500L12 5.500v13l-4.500-4H4z" fill="currentColor"/><path d="${on?"M15 9a4.500 4.500 0 0 1 0 6M17.500 6.500a8 8 0 0 1 0 11":"M15.500 9.500l5 5M20.500 9.500l-5 5"}"/></svg>`};
  paint();return b;
};
// ——— картинка для сторис: 1080×1920, рисуется прямо в браузере ———
async function storyBlob(c,p,z){
  const W=1080,H=1920,k=document.createElement("canvas");k.width=W;k.height=H;const x=k.getContext("2d"),E=elOf(c);
  const im=s=>{const i=new Image();i.src=s;return i.decode().then(()=>i)};
  const [sky,city,big]=await Promise.all([im("bg/sky-m.webp"),im("bg/city-m.webp"),im(`ents/big/${c.id}.webp`),...["800 90px Tektur","600 40px Tektur","400 38px Onest","600 38px Onest"].map(f=>document.fonts.load(f,"Сущность"))]);
  const cover=(i,y,h)=>{const s=Math.max(W/i.width,h/i.height),w=i.width*s,q=i.height*s;x.drawImage(i,(W-w)/2,y+h-q,w,q)};
  x.fillStyle="#070512";x.fillRect(0,0,W,H);cover(sky,0,H);cover(city,0,H);
  let g=x.createLinearGradient(0,0,0,H);[[0,.55],[.16,.35],[.42,.1],[.58,.72],[1,.94]].forEach(([a,b])=>g.addColorStop(a,`rgba(7,5,18,${b})`));x.fillStyle=g;x.fillRect(0,0,W,H);
  g=x.createRadialGradient(W/2,720,60,W/2,720,520);g.addColorStop(0,"rgba(7,5,22,.9)");g.addColorStop(.55,c.col+"40");g.addColorStop(1,c.col+"00");x.fillStyle=g;x.fillRect(0,180,W,1080);
  x.textAlign="center";x.fillStyle="#d9d3f3";x.font="600 46px Tektur";x.fillText("Во мне живёт",W/2,250);
  x.drawImage(big,W/2-450,280,900,900);
  const fit=(t,f,px,w)=>{do{x.font=f.replace("$",px);px-=3}while(x.measureText(t).width>w)};
  x.shadowColor="#070512";x.shadowBlur=30;x.fillStyle="#fff";fit(c.n,"800 $px Tektur",136,940);x.fillText(c.n,W/2,1262);x.shadowBlur=0;
  x.fillStyle=E[2];x.font="600 40px Tektur";x.fillText(`Стихия: ${E[1]}. Совпадение ${p}%`,W/2,1334);
  const lines=[];x.font="400 40px Onest";let l="";for(const w of c.d.split(" ")){if(l&&x.measureText(l+w).width>860){lines.push(l.trim());l=""}l+=w+" "}lines.push(l.trim());
  x.fillStyle="#f4f1ff";lines.slice(0,3).forEach((t,i)=>x.fillText(t,W/2,1404+i*52));
  // две самые яркие черты
  let y=1404+Math.min(3,lines.length)*52+24;
  for(const i of strong(z).slice(0,2)){const v=pos(z[i]*15.5)/100,X=130,L=W-260;x.font="600 32px Onest";x.textAlign="left";x.fillStyle=v<.5?"#fff":"#9d93c4";x.fillText(TRAITS[i][1],X,y);x.textAlign="right";x.fillStyle=v>.5?"#fff":"#9d93c4";x.fillText(TRAITS[i][2],X+L,y);
    x.fillStyle="#2b2156";x.fillRect(X,y+18,L,9);x.fillStyle=c.col;x.fillRect(X+L*Math.min(.5,v),y+18,L*Math.abs(v-.5),9);x.fillRect(X+L*v-11,y+9,22,27);y+=78}
  x.textAlign="center";const by=1690,bw=760;x.beginPath();x.moveTo(W/2-bw/2,by);x.lineTo(W/2+bw/2-26,by);x.lineTo(W/2+bw/2,by+26);x.lineTo(W/2+bw/2,by+104);x.lineTo(W/2-bw/2+26,by+104);x.lineTo(W/2-bw/2,by+78);x.closePath();x.fillStyle="#d7ff3e";x.fill();
  x.fillStyle="#0c0922";x.font="800 44px Tektur";x.fillText("А кто живёт в тебе?",W/2,by+68);
  x.fillStyle="#d9d3f3";x.font="600 32px Onest";x.fillText(BASE.replace(/^https?:\/\//,"").replace(/\/$/,""),W/2,by+156);
  return new Promise((ok,no)=>k.toBlob(b=>b?ok(b):no(new Error("blob")),"image/jpeg",.92));
}
function openStory(c,p,z){
  const say=el("p",{className:"ok mid","aria-live":"polite"},"Рисую…"),box=el("div",{className:"story"}),s=sheet("Картинка для сторис",box,say);if(!s)return;
  storyBlob(c,p,z).then(b=>{
    if(!s.m.isConnected)return;
    const name="moya-sushchnost.jpg",url=URL.createObjectURL(b),file=new File([b],name,{type:"image/jpeg"}),can=navigator.canShare&&navigator.canShare({files:[file]})&&matchMedia("(pointer:coarse)").matches;
    const save=()=>{const a=el("a",{href:url,download:name});document.body.append(a);a.click();a.remove();say.textContent="Картинка сохранена. Добавь её в сторис и прикрепи ссылку на сайт."};
    box.replaceChildren(el("img",{src:url,alt:`Моя сущность: ${c.n}, совпадение ${p}%`,width:1080,height:1920}));say.textContent=matchMedia("(pointer:coarse)").matches?"Картинку можно и просто зажать пальцем, чтобы сохранить.":"";
    s.body.append(el("div",{className:"row"},can?btn("btn main","Отправить в сторис",()=>navigator.share({files:[file]}).catch(e=>{if(e&&e.name!=="AbortError")save()})):null,btn(can?"btn":"btn main","Скачать картинку",save)));
  }).catch(()=>{say.textContent="Не получилось нарисовать. Проверь интернет и попробуй ещё раз."});
}
// ——— рисунки для вопросов с картинками ———
const ART={
 weather:[
  '<circle cx="60" cy="38" r="15" fill="#ffd45e"/><path d="M60 8v9M60 59v9M30 38h9M81 38h9M39 17l6 6M75 53l6 6M81 17l-6 6M45 53l-6 6" stroke="#ffd45e" stroke-width="4"/>',
  '<path d="M30 52a13 13 0 0 1 2-26 20 20 0 0 1 38-3 15 15 0 0 1 18 29z" fill="#8f97b8"/><path d="M50 62a9 9 0 0 1 1-18 14 14 0 0 1 26-2 10 10 0 0 1 12 20z" fill="#b9c0dc"/>',
  '<path d="M34 40a12 12 0 0 1 2-24 19 19 0 0 1 36-3 14 14 0 0 1 16 27z" fill="#6f9fe8"/><path d="M42 49l-4 11M57 49l-6 17M72 49l-4 11M85 47l-4 11" stroke="#56e4ff" stroke-width="4"/>',
  '<path d="M34 38a12 12 0 0 1 2-24 19 19 0 0 1 36-3 14 14 0 0 1 16 27z" fill="#6a58b8"/><path d="M62 32L48 54h11l-5 18 20-25H62l7-15z" fill="#d7ff3e"/>',
  '<path d="M22 20h50M84 20h14M16 34h22M50 34h52M26 48h58M96 48h8M18 62h30M60 62h36" stroke="#a9a2cf" stroke-width="5"/>',
  '<path d="M16 28h52a10 10 0 1 0-10-10M16 42h78a10 10 0 1 1-10 10M16 56h40a8 8 0 1 1-8 8" fill="none" stroke="#7fdcae" stroke-width="5"/>'],
 place:[
  '<path d="M60 14c3 14 17 18 17 34a17 17 0 0 1-34 0c0-8 5-12 8-18 3 3 4 5 5 8 5-7 5-15 4-24z" fill="#ff8a3c"/><path d="M60 40c2 7 8 9 8 16a8 8 0 0 1-16 0c0-6 6-9 8-16z" fill="#ffd45e"/><path d="M38 70l44-8M38 62l44 8" stroke="#a5673c" stroke-width="5"/><circle cx="20" cy="50" r="6" fill="#ff4c9a"/><path d="M11 72c0-18 18-18 18 0z" fill="#ff4c9a"/><circle cx="100" cy="50" r="6" fill="#56e4ff"/><path d="M91 72c0-18 18-18 18 0z" fill="#56e4ff"/>',
  '<circle cx="84" cy="24" r="11" fill="#ffd9a0"/><path d="M8 44h104" stroke="#56e4ff" stroke-width="4"/><path d="M20 53h30M62 53h38" stroke="#2b6fd6" stroke-width="4"/><path d="M0 76c30-18 80-18 120 0z" fill="#d9b98a"/>',
  '<path d="M60 4L28 70h64z" fill="#ff4c9a" opacity=".35"/><path d="M14 70h92" stroke="#ff4c9a" stroke-width="6"/><circle cx="60" cy="34" r="7" fill="#fff"/><path d="M49 67c0-30 22-30 22 0z" fill="#fff"/><path d="M8 4c8 20 4 44 0 66M112 4c-8 20-4 44 0 66" stroke="#8a5bff" stroke-width="7" fill="none"/>',
  '<path d="M60 0v14M46 26a14 12 0 0 1 28 0z" stroke="#ffd45e" stroke-width="3" fill="#ffd45e"/><path d="M44 28L24 60h72L76 28z" fill="#ffd45e" opacity=".2"/><path d="M20 62h80" stroke="#c79a63" stroke-width="6"/><path d="M38 46h14v13H38zM68 46h14v13H68z" fill="#d7ff3e"/><path d="M52 50h5v5h-5M68 50h-5v5h5" stroke="#d7ff3e" stroke-width="2.500" fill="none"/>',
  '<path d="M18 14h10v48H18z" fill="#ff4c9a"/><path d="M31 22h12v40H31z" fill="#56e4ff"/><path d="M46 10h9v52h-9z" fill="#d7ff3e"/><path d="M58 26h13v36H58z" fill="#8a5bff"/><path d="M76 20l9-3 13 43-9 3z" fill="#ff9f2e"/><path d="M10 65h100" stroke="#c79a63" stroke-width="6"/>',
  '<circle cx="62" cy="36" r="20" fill="#8a5bff"/><path d="M45 27c12 4 24 4 35 0M43 40c14 4 26 4 38 0" stroke="#c063ff" stroke-width="4" fill="none"/><path d="M34 50c-18 10-22 6-14-2 14-13 50-30 76-34 16-2 14 4-6 18" stroke="#ffd45e" stroke-width="4" fill="none"/><circle cx="22" cy="16" r="2.500" fill="#fff"/><circle cx="100" cy="58" r="3" fill="#fff"/><circle cx="38" cy="8" r="2" fill="#fff"/>'],
 line:[
  '<path d="M12 38h96" stroke="#d7ff3e" stroke-width="5"/>',
  '<path d="M10 44c20-2 24-28 48-28s34 40 8 42-34-36-8-38 44 26 16 38-46-14-30-32 44 0 38 18 10 6 28-2" fill="none" stroke="#ff4c9a" stroke-width="4"/>',
  '<path d="M10 38c12-24 24-24 34 0s22 24 33 0 22-24 33 0" fill="none" stroke="#56e4ff" stroke-width="5"/>',
  '<path d="M10 58l18-40 14 34 18-42 14 46 16-36 18 32" fill="none" stroke="#ff9f2e" stroke-width="5"/>',
  '<path d="M61 40c-3-5 5-9 10-4s2 16-8 17-20-10-16-21 20-17 32-8 14 28 4 37-26 11-38 5-20-18-34-14" fill="none" stroke="#c39bff" stroke-width="4.500"/>',
  '<path d="M10 26h16M36 44h10M54 20l12 8M78 52h22M92 22h10M22 58l12-6M62 60h6M70 38l8-4" stroke="#a9a2cf" stroke-width="5"/>']
};
// ——— статистика: бесплатный публичный счётчик без аккаунтов, только числа ———
const Stats=(()=>{
  const API="https://abacus.jasoncameron.dev",LIM=26,SPAN=10400,q=[];let timer=0,hold=0;
  // Не больше 26 запросов за 10 секунд: лимит сервиса 30. Счёт общий для всех вкладок и переживает переход по ссылке.
  // Важность: 0 — то, чего ждут на экране, 1 — подробности, 2 — фоновые проверки.
  const pump=()=>{
    clearTimeout(timer);if(!q.length)return;
    const now=Date.now();if(hold>now){timer=setTimeout(pump,hold-now+20);return}
    const st=(mem.get("nq_rate",null)||[]).filter(t=>t<=now&&now-t<SPAN);
    while(q.length&&st.length<LIM){q.shift().go();st.push(now)}
    mem.set("nq_rate",st);if(q.length)timer=setTimeout(pump,st[0]+SPAN+30-now);
  };
  const slot=pr=>new Promise(go=>{const x={pr,go},i=q.findIndex(y=>y.pr>pr);i<0?q.push(x):q.splice(i,0,x);pump()});
  async function call(path,once,pr=1){
    for(let a=0;a<5;a++){
      await slot(pr);const r=await fetch(API+path,{cache:"no-store"});
      if(r.status===429){hold=Math.max(hold,Date.now()+Math.min(+r.headers.get("retry-after")*1000||2500,12000)+60);continue}
      if(r.status===404||(once&&r.status===409))return null;
      if(!r.ok)throw new Error("stats "+r.status);
      return r.json();
    }
    throw new Error("stats rate");
  }
  const hit=k=>call(`/hit/${NS}/${k}`);
  const get=async(k,pr)=>{const j=await call(`/get/${NS}/${k}`,false,pr);return j?+j.value||0:0};
  const create=async(k,v)=>!!(await call(`/create/${NS}/${k}?initializer=${v}`,true,0)); // false: ключ уже есть
  function visit(){try{if(sessionStorage.getItem("nq_v"))return;sessionStorage.setItem("nq_v","1")}catch(e){return}hit("visits").catch(()=>{})}
  async function record(c,p){
    mem.set("nq_mine",[{id:c.id,p,ts:Date.now()},...mine()].slice(0,300));
    try{await Promise.all([hit("done"),hit("e_"+c.id)]);const s=await hit("seq"),n=s&&s.value;if(n)await call(`/create/${NS}/log_${n}?initializer=${((Math.floor(Date.now()/6e4)*100+p)*64+CHARS.indexOf(c))*2}`)}catch(e){}
  }
  function decode(v){
    v=Math.floor(v/2);const i=v%64;v=Math.floor(v/64);const p=v%100,ts=Math.floor(v/100)*6e4,now=Date.now();
    return i>=CHARS.length||p<1||ts>now+864e5||ts<now-366*864e5?null:{c:CHARS[i],p,ts};
  }
  const mine=()=>mem.get("nq_mine",[]),cached=()=>mem.get("nq_stats3",null);
  // Берём готовый снимок (свой прошлый или вшитый в страницу) и добавляем только результаты после него.
  async function load(on){
    const d={visits:null,done:null,heroes:{},log:[],seq:null},emit=()=>on(d);
    const jobs=["visits","done"].map(k=>get(k).then(v=>{d[k]=v;emit()}));
    const now=await get("seq").catch(()=>null);d.seq=now;if(now===null){await Promise.allSettled(jobs);throw new Error("stats")}
    const base=[cached(),SNAP].filter(x=>x&&CHARS.every(c=>x.heroes[c.id]>=0)&&x.seq!=null&&x.seq<=now&&now-x.seq<=40&&Object.keys(x.heroes).length===CHARS.length).sort((a,b)=>b.seq-a.seq)[0],from=base?Math.min(base.seq,now-8):now-8;
    if(base){d.heroes={...base.heroes};emit()}
    for(let n=now;n>Math.max(0,from);n--)jobs.push(get("log_"+n).then(v=>{const r=v?decode(v):null;if(!r)return;if(n>now-8){d.log.push(r);d.log.sort((a,b)=>b.ts-a.ts)}if(base&&n>base.seq)d.heroes[r.c.id]++;emit()}));
    if(!base)for(const c of CHARS)jobs.push(get("e_"+c.id).then(v=>{d.heroes[c.id]=v;emit()}));
    const res=await Promise.allSettled(jobs);
    if(Object.keys(d.heroes).length===CHARS.length&&res.every(r=>r.status==="fulfilled"))mem.set("nq_stats3",{...d,log:[]});
    emit();
  }
  return{visit,record,load,cached,get,create,mine};
})();
const nf=n=>n==null?"…":Number(n).toLocaleString("ru-RU");
const ago=ts=>{const s=Math.max(0,(Date.now()-ts)/1000);return s<90?"только что":s<3600?Math.round(s/60)+" мин назад":s<86400?Math.round(s/3600)+" ч назад":Math.round(s/86400)+" дн назад"};
function openStats(){
  const w=sheet("Статистика");if(!w)return;
  let all=false;
  const row=(c,n,max,end)=>el("div",{className:"srow",style:`--k:${c.col}`},pic(c),el("span",{},c.n),el("i",{style:`--v:${max?Math.max(2,n/max*100):0}%`}),el("span",{},end));
  const draw=d=>{
    if(!d)return w.body.replaceChildren(el("p",{},"Считаем…"));
    if(!isOpen())return w.body.replaceChildren(el("div",{className:"tiles"},el("div",{},el("b",{},nf(d.visits)),plural(d.visits||0,"визит","визита","визитов")),el("div",{},el("b",{},nf(d.done)),"прошли тест")),el("p",{style:"margin-top:20px"},"Кто выпадает чаще, а кто почти никогда, покажу после твоего теста."));
    const full=Object.keys(d.heroes||{}).length===CHARS.length,sum=Object.values(d.heroes||{}).reduce((a,b)=>a+b,0),s=CHARS.map(c=>[c,d.heroes[c.id]||0]).sort((a,b)=>b[1]-a[1]),max=s[0][1],line=([c,n])=>row(c,n,max,`${nf(n)}, ${Math.round(n/sum*100)}%`),mine=Stats.mine();
    w.body.replaceChildren(...[
      el("div",{className:"tiles"},el("div",{},el("b",{},nf(d.visits)),plural(d.visits||0,"визит","визита","визитов")),el("div",{},el("b",{},nf(d.done)),"прошли тест")),
      ...(full&&sum?sum<20?[el("h3",{style:"margin-top:26px"},"Уже проявлялись"),...s.filter(x=>x[1]).map(line),el("p",{className:"note",style:"margin-top:12px"},`После 20 прохождений появится рейтинг, пока их ${sum}.`)]:
        [el("h3",{style:"margin-top:26px"},"Чаще всего"),...s.slice(0,5).map(line),el("h3",{style:"margin-top:26px"},"Реже всего"),...s.slice(-5).reverse().map(line),el("details",{open:all,ontoggle:e=>{all=e.target.open}},el("summary",{},"Все сущности"),el("div",{},s.map(line)))]:[]),
      ...(d.log&&d.log.length?[el("h3",{style:"margin-top:26px"},"Последние результаты"),...d.log.slice(0,8).map(r=>row(r.c,r.p,100,`${r.p}%, ${ago(r.ts)}`))]:[]),
      ...(mine.length?[el("h3",{style:"margin-top:26px"},"Твои прохождения"),...mine.slice(0,5).map(r=>{const c=byId(r.id);return c&&row(c,r.p,100,`${r.p}%, ${ago(r.ts)}`)})]:[]),
      el("p",{className:"note",style:"margin-top:20px"},"Считает бесплатный публичный счётчик, без имён и аккаунтов. Цифры примерные.")].filter(Boolean));
  };
  draw(Stats.cached());
  Stats.load(d=>w.m.isConnected&&draw(d)).catch(()=>{if(w.m.isConnected)w.body.append(el("p",{className:"note"},"Счётчик сейчас не отвечает. На тест это не влияет."))});
}
// ——— своя база: Firebase Realtime Database, обычными запросами без чужих библиотек ———
// Читать компанию может тот, кто знает её номер. Менять запись может только тот, кто её создал: это проверяют правила базы (rules.json).
const Cloud=(()=>{
  const K="nq_fb",go=async(u,o={})=>{const c=new AbortController(),t=setTimeout(()=>c.abort(),10000);try{return await fetch(u,{...o,cache:"no-store",signal:c.signal})}finally{clearTimeout(t)}};
  const keep=(t,u,r,s)=>{const d={t,u,r,e:Date.now()+(+s-120)*1e3};mem.set(K,d);return d};
  // незаметный вход: у каждого браузера свой номер, имени и почты в нём нет
  async function sign(){
    const d=mem.get(K,null);if(d&&d.t&&d.e>Date.now())return d;
    if(d&&d.r){const r=await go("https://securetoken.googleapis.com/v1/token?key="+FB.key,{method:"POST",headers:{"content-type":"application/x-www-form-urlencoded"},body:"grant_type=refresh_token&refresh_token="+encodeURIComponent(d.r)});if(r.ok){const j=await r.json();return keep(j.id_token,j.user_id,j.refresh_token,j.expires_in)}if(r.status!==400&&r.status!==403)throw new Error("auth "+r.status)}
    const r=await go("https://identitytoolkit.googleapis.com/v1/accounts:signUp?key="+FB.key,{method:"POST",headers:{"content-type":"application/json"},body:'{"returnSecureToken":true}'});if(!r.ok)throw new Error("auth "+r.status);
    const j=await r.json();return keep(j.idToken,j.localId,j.refreshToken,j.expiresIn);
  }
  const auth=()=>navigator.locks?navigator.locks.request(K,sign):sign(),at=(id,s)=>`${FB.url}/${FB.root}/${id}${s?"/s"+s:""}.json`;
  async function team(id){const r=await go(at(id));if(!r.ok)throw new Error("cloud "+r.status);return await r.json()||{}}
  // true: записано, false: место занято другим
  async function put(id,s,v){
    for(let a=0;a<2;a++){
      const k=await auth(),r=await go(at(id,s)+"?auth="+k.t,{method:v?"PUT":"DELETE",body:v?JSON.stringify({...v,o:k.u}):undefined});if(r.ok)return true;
      if(r.status!==401&&r.status!==403)throw new Error("cloud "+r.status);
      const x=(await team(id))["s"+s];if(x&&x.o!==k.u)return false;mem.set(K,{...k,e:0}); // ключ мог устареть: берём новый
    }
    throw new Error("cloud auth");
  }
  return{team,put,uid:()=>(mem.get(K,null)||{}).u||null};
})();
// ——— компания друзей ———
// Хранилище: своя база (cloud.js). Человека отличает его собственный номер, а не ссылка.
// Компании, собранные до версии 3.13, лежат в публичном счётчике: прежних людей читаем оттуда, новые приходят в базу.
const Team=(()=>{
  const ABC="абвгдеёжзийклмнопрстуфхцчшщъыьэюяіїєґabcdefghijklmnopqrstuvwxyz0123456789 -_.",B=ABC.length+1;
  const size=()=>10,legacy=id=>id.length===12?0:id.length===10?3:6; // сколько мест было у компании в счётчике
  const rnd=n=>crypto.getRandomValues(new Uint32Array(n));
  const newId=()=>[...rnd(12)].map(x=>"abcdefghijkmnpqrstuvwxyz23456789"[x%32]).join("");
  const okId=s=>/^[a-z0-9]{10,12}$/.test(s||"");
  const clean=s=>[...String(s||"").toLowerCase().replace(/\s+/g," ").trim()].filter(ch=>ABC.includes(ch)).slice(0,14).join("").trim();
  const cap=s=>s.replace(/(^|[ -])(\S)/g,(m,a,b)=>a+b.toUpperCase());
  const packN=s=>{let v=0;for(let i=7;i>=0;i--)v=v*B+(i<s.length?ABC.indexOf(s[i])+1:0);return v};
  const unpackN=v=>{let s="";for(let i=0;i<8;i++){const d=v%B;v=Math.floor(v/B);if(d)s+=ABC[d-1]}return s};
  // профиль новой версии помечен старшим разрядом, прежний переводим в нынешние черты
  const NEW=2**48,packZ=z=>NEW+z.reduce((v,x)=>v*16+Math.max(0,Math.min(15,Math.round((x+3)/.4))),0);
  const unpackZ=v=>{const now=v>=NEW,a=[];if(now)v-=NEW;for(let i=0;i<N;i++){a.unshift((v%16)*.4-3);v=Math.floor(v/16)}return now?a:fromOld(a)};
  const packM=m=>(((m.uid*64+m.h)*128+m.p)*2+(m.t?1:0))*4+Math.ceil(m.name.length/8);
  const unpackM=v=>{const np=v%4;v=Math.floor(v/4);const t=v%2;v=Math.floor(v/2);const p=v%128;v=Math.floor(v/128);const h=v%64,uid=Math.floor(v/64);return h<CHARS.length&&p>0&&p<100&&uid>0?{uid,h,p,t:!!t,np}:null};
  const K=(id,x)=>`t_${id}_${x}`,safe=async f=>{try{return await f()}catch(e){await wait(900);return f()}};
  const old=id=>mem.get("nq_team31_"+id,[]),cached=id=>[...old(id),...mem.get("nq_team4_"+id,[])];
  // черты: два знака на каждую
  const hexT=z=>z.map(x=>Math.round((lim(x,-3,3)+3)/6*255).toString(16).padStart(2,"0")).join(""),unT=s=>[...Array(N)].map((_,i)=>parseInt(s.slice(i*2,i*2+2),16)/255*6-3);
  const head=async(id,slot,pr)=>{const v=await safe(()=>Stats.get(K(id,slot),pr)),m=v?unpackM(v):null;return m&&{...m,slot}};
  async function person(id,m,pr){
    const u=m.uid.toString(36),part=(k,on)=>on?safe(()=>Stats.get(K(id,u+k),pr)):0,[z,a,b]=await Promise.all([part("_p",1),part("_a",m.np>0),part("_b",m.np>1)]);
    return{slot:m.slot,uid:m.uid,h:m.h,p:m.p,t:m.t,z:unpackZ(z),name:cap(unpackN(a)+unpackN(b))};
  }
  // Места занимают по порядку, а занятое не меняется: спрашиваем только следующие свободные.
  // early получает сущностей сразу, пока имена и черты ещё в пути. quiet: проверка в фоне, она никого не обгоняет.
  async function readOld(id,early,quiet){
    const out=[...old(id)],n=legacy(id),raw=[],step=out.length?1:2;
    for(let s=out.length+1;s<=n;s+=step){
      const got=await Promise.all([...Array(Math.min(step,n-s+1))].map((_,i)=>head(id,s+i,quiet?2:0)));
      for(const m of got){if(!m)break;raw.push(m)}
      if(got.some(m=>!m))break;
    }
    if(!raw.length)return out;
    if(early)early([...out,...raw.map(m=>({...m,z:CHARS[m.h].s.map(x=>x*.9),name:"",draft:true}))]);
    // сохраняем каждого по очереди: если связь оборвётся, в следующий раз продолжим с того же места
    const jobs=raw.map(m=>person(id,m,quiet?2:1));jobs.forEach(j=>j.catch(()=>{}));
    for(const j of jobs){const m=await j;if(old(id).length===out.length)mem.set("nq_team31_"+id,[...out,m]);out.push(m)}
    return out;
  }
  async function read(id,early,quiet){
    const cl=safe(()=>Cloud.team(id));cl.catch(()=>{});
    if(legacy(id))try{await readOld(id,early,quiet)}catch(e){if(!old(id).length)throw e}
    const t=await cl,b=old(id).length,L=Object.keys(t).map(k=>[+k.slice(1),t[k]]).filter(([s,v])=>s>0&&v&&CHARS[v.h]&&/^[0-9a-f]{24}$/.test(v.z)).sort((x,y)=>x[0]-y[0]).map(([s,v])=>({slot:b+s,at:s,o:v.o,uid:v.i,h:v.h,p:v.p,t:false,z:unT(v.z),name:nameOk(v.n)}));
    mem.set("nq_team4_"+id,L);return cached(id);
  }
  const own=m=>!!(m&&m.at&&m.o===Cloud.uid()),pack=(r,i,n)=>({i,h:CHARS.indexOf(byId(r.id)),p:r.p,z:hexT(r.z),n});
  // новый результат в компании, где уже есть место, и выход из неё
  async function renew(id,r){const m=cached(id).find(x=>x.uid===me(id));if(!own(m)||!await safe(()=>Cloud.put(id,m.at,pack(r,m.uid,m.name))))throw new Error("not mine");return read(id)}
  async function leave(id){const m=cached(id).find(x=>x.uid===me(id));if(!own(m)||!await safe(()=>Cloud.put(id,m.at,null)))throw new Error("not mine");const a={...all()};delete a[id];mem.set("nq_teams",a);await read(id).catch(()=>{})}
  const all=()=>mem.get("nq_teams",{}),me=id=>{const t=all()[id];return t?t.cur:null};
  const put=(id,x)=>mem.set("nq_teams",{...all(),[id]:{...all()[id],...x}});
  const setMe=(id,uid)=>{put(id,{cur:uid,ts:Date.now(),hide:0});drop(id)};
  // свои компании: сверху та, куда заходили последней. n: сколько людей человек там уже видел
  const list=()=>Object.entries(all()).filter(([id,t])=>okId(id)&&t.cur&&!t.hide).sort((x,y)=>y[1].ts-x[1].ts).map(x=>x[0]);
  const seen=(id,n)=>{if(all()[id])put(id,{ts:Date.now(),n,hide:0})},hide=id=>put(id,{hide:1});
  const fresh=id=>{const t=all()[id];return t&&t.n?Math.max(0,cached(id).length-t.n):0};
  const latest=()=>list()[0]||null;
  // приглашения, которые человек открыл, но ещё не принял
  const inv=()=>mem.get("nq_inv",{}),ask=id=>mem.set("nq_inv",{...inv(),[id]:Date.now()});
  function drop(id){const o={...inv()};if(id in o){delete o[id];mem.set("nq_inv",o)}}
  const calls=()=>Object.entries(inv()).filter(([id,ts])=>okId(id)&&!(all()[id]||{}).cur&&Date.now()-ts<30*864e5&&cached(id).length&&cached(id).length<size(id)).sort((a,b)=>b[1]-a[1]).map(x=>x[0]);
  const name=id=>mem.get("nq_names",{})[id]||"",rename=(id,s)=>mem.set("nq_names",{...mem.get("nq_names",{}),[id]:s});
  // как назвать компанию: своё имя или люди в ней
  const label=id=>{if(name(id))return name(id);const L=cached(id).filter(m=>m.uid!==me(id)).map(who);return!cached(id).length?me(id)?"Компания":"Приглашение":!L.length?"Пока только ты":L.length<3?L.join(" и "):`${L[0]}, ${L[1]} и ещё ${L.length-2}`};
  // Занять место: его номер или 0, если свободных нет.
  async function join(id,r,name,asNew){
    const run=async()=>{
      const now=await read(id),was=now.find(m=>m.uid===me(id));if(!asNew&&was)return was.slot;
      if(now.length>=size(id))return 0;
      const uid=rnd(1)[0]%1073741823+1,v=pack(r,uid,nameOk(name)),b=old(id).length,busy=new Set(now.filter(m=>m.at).map(m=>m.at));
      for(let s=1;s<=size(id)-b;s++)if(!busy.has(s)&&await safe(()=>Cloud.put(id,s,v))){if(!asNew||!me(id))setMe(id,uid);await read(id).catch(()=>{});return b+s}
      return 0;
    };
    return navigator.locks?navigator.locks.request("nq_"+id,run):run();
  }
  return{own,renew,leave,safe,packZ,unpackZ,size,newId,okId,read,cached,join,me,setMe,latest,clean,list,seen,hide,fresh,ask,drop,calls,name,rename,label,last:()=>{const l=mem.get("nq_last",null);return l&&l.z&&l.v!==2?{...l,z:fromOld(l.z),v:2}:l},setLast:v=>mem.set("nq_last",v),link:id=>BASE+"t.html?t="+id+(name(id)?"#c="+encodeURIComponent(name(id)):"")};
})();

// ——— совместимость ———
const HEART=[1,2,5,7,8,11],WORK=[0,3,4,6,9,10],lim=(v,a,b)=>Math.max(a,Math.min(b,v));
const PAIRS={"fire+fire": "Два огня. Жарко, ярко, и кто-то один должен следить, чтобы дом остался цел.", "fire+storm": "Искра и сухой лес. Вместе вы начинаете то, на что поодиночке не решились бы.", "fire+light": "Один греет, другой освещает. Рядом с вами людям хочется быть смелее.", "fire+water": "Пар. Вы гасите друг друга в ссоре и двигаете поезда, когда заодно.", "fire+stone": "Кузница. Жар одного и терпение другого превращают идею в вещь.", "fire+ice": "Оттепель. Один учится остывать, другой учится таять.", "fire+wind": "Ветер раздувает пламя. С вами весело, пока кто-то помнит, где огнетушитель.", "fire+void": "Звезда в темноте. Один горит, другой даёт этому огню глубину.", "storm+storm": "Две грозы. Тихо не будет никогда, скучно тоже.", "storm+light": "Вспышка и сияние. Один удивляет, другой помогает это запомнить.", "storm+water": "Проводник и ток. Любое чувство между вами проходит мгновенно и сильно.", "storm+stone": "Громоотвод. Один бьёт, другой заземляет, и оба целы.", "storm+ice": "Град. Вместе вы решительны до резкости, поэтому договоритесь о мягких словах.", "storm+wind": "Штормовой фронт. Вы меняете планы на ходу и почему-то всюду успеваете.", "storm+void": "Молния в космосе. Странный дуэт, который видит то, чего другие ещё не ждут.", "light+light": "Полдень. С вами тепло всем, только не забудьте о тени для отдыха.", "light+water": "Солнце на воде. Один радует, другой чувствует, и вместе получается покой.", "light+stone": "Нагретый камень. Доброта одного держится на надёжности другого.", "light+ice": "Свет сквозь грань. Холодная ясность одного раскладывает тепло другого на цвета.", "light+wind": "Летний день. Легко начать, легко продолжить, трудно разойтись по домам.", "light+void": "Созвездие. Свету нужна темнота, чтобы его увидели, а темноте нужен свет.", "water+water": "Две реки. Понимаете друг друга без слов и рискуете разлиться.", "water+stone": "Берег. Один течёт, другой держит форму.", "water+ice": "Одно вещество, два состояния. Вы ближе, чем кажетесь со стороны.", "water+wind": "Волна. Один даёт глубину, другой движение.", "water+void": "Отражение ночного неба. Разговоры у вас длинные и не для всех.", "stone+stone": "Фундамент. На вас можно строить, только иногда открывайте окна.", "stone+ice": "Высокогорье. Надёжно, строго, и кому-то пора принести чай.", "stone+wind": "Дюны. Один хранит, другой меняет, и вместе вы не застываете.", "stone+void": "Планета. Один даёт опору под ногами, другой напоминает о небе.", "ice+ice": "Полярная станция. Дело будет сделано, а тёплые слова придётся записать в график.", "ice+wind": "Свежий воздух. Ясная голова одного и свобода другого хорошо чистят лишнее.", "ice+void": "Абсолютный ноль. Огромные замыслы и мало сантиментов: берегите живых людей рядом.", "wind+wind": "Два ветра. Полная свобода, и встретиться вы сможете, только если назначите время.", "wind+void": "Звёздный ветер. Одному легко улетать, другому есть куда.", "void+void": "Двойная звезда. Вы кружитесь вокруг одной идеи, и остальные видят только сияние.", "fire+gravity": "Ракета. Один толкает вверх, другой не даёт улететь слишком далеко.", "storm+gravity": "Магнитная буря. Искрит, гудит, зато небо над вами самое красивое.", "light+gravity": "Свет огибает тяжёлое. Рядом с вами даже прямые дороги становятся интереснее.", "water+gravity": "Луна и приливы. Один тянет, другой откликается, и у вас появляется свой ритм.", "stone+gravity": "Ядро планеты. Вас трудно сдвинуть с места и невозможно растащить.", "ice+gravity": "Кольца Сатурна. Держите дистанцию, и именно она делает вас красивыми.", "wind+gravity": "Атмосфера. Один не даёт другому разлететься по космосу.", "void+gravity": "Две силы, которых не видно, но все их чувствуют. Говорите вслух: мысли читать никто не умеет.", "gravity+gravity": "Двойная планета. Каждый на своей орбите, но центр у вас общий."};
// общее у двоих: [правый полюс, левый полюс]
const COMMON=[
 ["Оба загораетесь с полуслова: скучно не будет, тормозить будет некому.","Никто никого не торопит. С вами можно полчаса молча пить чай."],
 ["Оба замечаете, когда другому плохо. Объяснять ничего не надо.","Оба говорите прямо и не обижаетесь на прямоту. Редкая удача."],
 ["Оба не бросаете своих. На этом держится всё остальное.","Можете пропасть на месяц и продолжить с того же слова."],
 ["Обоим нужно куда-то расти. Вы тянете друг друга вверх.","Вам не нужно ничего друг другу доказывать. Хорошо и так."],
 ["Оба сначала думаете. Глупостей сделаете мало.","Оба решаете чутьём. Приключений будет больше, чем планов."],
 ["Обоим нужно своё пространство, и никто на это не обижается.","Обоих тянет к людям. Ваш вечер редко бывает на двоих."],
 ["Оба доводите до конца. Договорились, значит будет.","Опоздаете оба и потому не поссоритесь."],
 ["Смеётесь над одним и тем же, даже когда всё плохо.","С вами можно говорить всерьёз и не ждать шутки в ответ."],
 ["Оба видите хорошее первым. Рядом с вами отпускает и остальных.","Оба знаете, что такое тёмный день. Притворяться друг перед другом не надо."],
 ["Паники не будет. Даже если горит.","Оба волнуетесь заранее. Зато понимаете это без слов."],
 ["Оба придумываете миры. Разговор уходит далеко от темы, и это лучшее в нём.","Оба стоите на земле. Обещанная полка будет прибита."],
 ["Чувствуете друг друга по одному «привет».","Вас трудно задеть, поэтому можно спорить в полный голос."]];
const DIFF=["Один уже бежит, другой ещё обувается. Договоритесь о темпе.","Один греет, другой колется. Чаще всего за колючками то же самое тепло.","Одному нужно быть рядом, другому нужен воздух. Договоритесь, сколько тишины это ещё не «пропал».","Одному нужна вершина, другому хватает хорошего вида. Не меряйте друг друга своей целью.","Один строит план, другой его не читает. Зато план есть.","Одному нужно побыть отдельно, другой принимает это на свой счёт. Не принимайте.","Один приходит вовремя, другой «почти выехал». Называйте второму время на полчаса раньше.","Один шутит там, где другому больно. Предупреждайте, когда вы серьёзно.","Одному светло, другому сейчас темнее. Не надо чинить, достаточно быть рядом.","Один уже десять раз всё представил, другой ещё не начал волноваться. Вместе выходит нормально.","Один улетает в идеи, другой спрашивает, сколько это стоит. Вам обоим повезло.","Одного легко задеть, другой этого не замечает. Говорите вслух, что задело."];
const SQUAD=[
 [["Спичка в сене","Сорваться в поездку, решив это за час до выезда."],["Клуб медленных","Провести выходные так, что в понедельник никто не устал."]],
 [["Тёплый плед","Вытащить друга из худшей недели, просто приехав."],["Ёжики в тумане","Сказать друг другу правду, которую больше никто не скажет."]],
 [["Спина к спине","Переезд. Вы те, кто правда придёт таскать коробки."],["Вольные орбиты","Встретиться раз в полгода так, будто расстались вчера."]],
 [["Выше крыши","Запустить общее дело и спорить не о том, стоит ли, а о том, когда."],["Нам и тут хорошо","Лучший вечер года на обычной кухне."]],
 [["Три хода вперёд","Квест-комната. Выйдете первыми и найдёте ошибку в сценарии."],["Куда вывезет","Поездка без маршрута, о которой потом рассказывают годами."]],
 [["Сами разберёмся","Поход, где каждый идёт своей тропой, а к костру приходят все."],["Полный дом","Праздник, на который позвали десять человек, а пришло тридцать."]],
 [["Ровно в девять","Ремонт в срок и в рамках бюджета. Да, так бывает."],["Почти выехали","Опоздать на всё и всё равно оказаться в нужном месте."]],
 [["Смех в лифте","Превратить застрявший лифт в лучшее событие недели."],["Без шуток","Разговор до утра о том, что действительно важно."]],
 [["Солнечная сторона","Заразить хорошим настроением целый вагон."],["Ночная смена","Быть рядом в три часа ночи, когда остальные спят."]],
 [["Тихая гавань","Спокойно довести до конца то, от чего другие паникуют."],["Дежурные по тревоге","Предусмотреть всё. Вообще всё. И один раз это спасёт."]],
 [["Другая планета","Придумать то, чего ещё нет, и дать этому смешное имя."],["Крепкая полка","Собрать шкаф без лишних деталей и криков."]],
 [["Без кожи","Услышать друг друга там, где другие слышат «всё нормально»."],["Бронепоезд","Пережить самый громкий спор и пойти есть."]]];
const HOLE={0:"Некому поджечь. Начинать будете долго: назначьте того, кто говорит «поехали».",3:"Никто не тянет вверх. Уютно, но цель лучше записать на бумаге.",4:"Плана нет ни у кого. Перед важным делом потратьте десять минут на «а что, если».",6:"С дедлайнами беда. Ставьте срок на день раньше настоящего.",9:"Волнуются все. Введите правило: спорим пять минут, потом бросаем монетку.",10:"Новое придумывать некому. Зовите в гости людей с безумными идеями."};
// роль: какие черты и в какую сторону
const ROLES=[["Искра",[[0,1],[5,-1]],"делает первый шаг, пока остальные думают"],["Навигатор",[[4,1],[6,1]],"держит план и видит, где он треснет"],["Сердце",[[1,1],[11,1]],"следит, чтобы всем внутри было нормально"],["Якорь",[[2,1],[9,1]],"держит всех вместе и не паникует"],["Настроение",[[7,1],[8,1]],"спасает вечер, когда всё пошло не так"],["Генератор",[[3,1],[10,1]],"приносит идеи, от которых не отвертеться"],["Свобода",[[2,-1],[6,-1]],"напоминает, что любой план можно отменить"],["Тихая гавань",[[5,1],[8,-1]],"слышит то, о чём остальные промолчали"],["Тормоза",[[0,-1],[9,-1]],"вовремя спрашивает, точно ли это хорошая идея"],["Честность",[[1,-1],[7,-1]],"говорит вслух то, что все подумали"]];
const ASK=[[0,1,"Кто первым скажет «поехали»"],[0,-1,"Кого придётся ждать у подъезда"],[1,1,"Кому писать, когда совсем плохо"],[1,-1,"Кто скажет правду про твою причёску"],[2,1,"Кто приедет в три часа ночи"],[2,-1,"Кто может пропасть на месяц и вернуться как ни в чём не бывало"],[3,1,"Чьё имя однажды узнают все"],[4,1,"У кого есть план Б, В и Г"],[4,-1,"Кто купит билеты, не посмотрев дату"],[5,1,"Кто уйдёт с вечеринки не прощаясь"],[5,-1,"Кто знает по имени всех в этом баре"],[6,1,"Кто придёт вовремя"],[6,-1,"Кто потеряет ключи, найдя их"],[7,1,"Кто рассмешит в самый неподходящий момент"],[8,1,"Кто скажет «всё получится», и ему поверят"],[8,-1,"С кем можно помолчать о грустном"],[9,1,"Кому доверить кнопку «запуск»"],[9,-1,"Кто трижды проверит, выключен ли утюг"],[10,1,"Чья идея окажется самой безумной"],[11,1,"Кто заметит, что ты не в порядке"]];
const bandT=v=>v>=80?"Редкая сборка. Берегите её.":v>=70?"Сильная компания: есть и тепло, и толк.":v>=60?"Держитесь крепко. Паре связей нужно внимание.":v>=50?"Компания на характере: будет громко, но интересно.":"Вы очень разные. Тем ценнее, что вы вместе.";
const who=m=>m.name||(m.draft?ent(m).n:`Гость ${m.slot}`),ent=m=>CHARS[m.h];
// сходство шести душевных черт и то, как двое прикрывают друг друга в деле, сложены в один процент
function pairFit(a,b){
  const all=[...Array(N).keys()],d=Math.sqrt(HEART.reduce((s,i)=>s+(a.z[i]-b.z[i])**2,0)/HEART.length),friend=Math.round(lim(103-22*d,10,99));
  const work=Math.round(lim(WORK.reduce((s,i)=>s+lim((Math.max(a.z[i],b.z[i])+1)/2.3,0,1),0)/WORK.length*99,10,99));
  const com=all.map(i=>[a.z[i]*b.z[i]>0?Math.min(Math.abs(a.z[i]),Math.abs(b.z[i])):0,i]).sort((x,y)=>y[0]-x[0])[0],df=all.map(i=>[Math.abs(a.z[i]-b.z[i]),i]).sort((x,y)=>y[0]-x[0])[0];
  const lack=WORK.map(i=>[Math.max(a.z[i],b.z[i]),i]).sort((x,y)=>x[0]-y[0])[0];
  return{a,b,friend,work,total:Math.round(friend*.6+work*.4),common:com[0]>.3?com[1]:null,diff:df[0]>1.1?df[1]:null,lack:lack[0]<-.4?lack[1]:null};
}
function groupFit(ms){
  const pairs=[];ms.forEach((a,i)=>ms.slice(i+1).forEach((b,j)=>pairs.push({...pairFit(a,b),i,j:i+1+j})));pairs.sort((x,y)=>y.total-x.total);
  const mean=[...Array(N).keys()].map(i=>[ms.reduce((s,m)=>s+m.z[i],0)/ms.length,i]).sort((x,y)=>Math.abs(y[0])-Math.abs(x[0]));
  // роли: перебираем расстановки и берём ту, где каждый ближе всего к своей
  let best=null;const fit=ms.map(m=>ROLES.map(r=>r[1].reduce((s,[i,k])=>s+m.z[i]*k,0)/2));
  let lay=new Map([[0,{s:0,o:[]}]]);
  ms.forEach((_,k)=>{const nx=new Map();lay.forEach((v,u)=>ROLES.forEach((_,r)=>{if(u>>r&1)return;const w=u|1<<r,s=v.s+fit[k][r],q=nx.get(w);if(!q||s>q.s)nx.set(w,{s,o:[...v.o,r]})}));lay=nx});lay.forEach(v=>{if(!best||v.s>best.s)best=v});
  const lack=WORK.map(i=>[Math.max(...ms.map(m=>m.z[i])),i]).sort((x,y)=>x[0]-y[0])[0];
  // «кто из вас»: сначала по одному пункту на каждого, потом самые явные
  const ask=ASK.map(([i,k,q])=>{const s=[...ms].sort((a,b)=>(b.z[i]-a.z[i])*k);return{q,m:s[0],gap:(s[0].z[i]-(s[1]?s[1].z[i]:0))*k}}).sort((a,b)=>b.gap-a.gap),pick=[];
  for(const m of ms){const a=ask.find(x=>x.m===m&&!pick.includes(x));if(a)pick.push(a)}
  for(const a of ask)if(pick.length<Math.max(4,Math.min(6,ms.length))&&!pick.includes(a))pick.push(a);
  return{pairs,total:pairs.length?Math.round(pairs.reduce((s,p)=>s+p.total,0)/pairs.length):0,top:SQUAD[mean[0][1]][mean[0][0]>0?0:1],roles:best.o.map((r,k)=>[ROLES[r],ms[k]]),lack:lack[0]<0?lack[1]:null,ask:pick};
}
// десятая часть, пятая и так далее: проценты 60 000 случайных пар в расчёте
const USUAL=[56,59,62,64,66,68,70,73,76];
const bond=v=>v>=76?"Свои с первого слова":v>=70?"Вам хорошо вместе":v>=62?"Есть контакт":v>=54?"Разные, и это интересно":"Противоположности";
const rare=v=>{const k=USUAL.filter(x=>v>x).length;return k>=6?`Это больше, чем у ${k} случайных пар из 10.`:k>=2?"Как у большинства: обычно выходит от 59 до 73%.":"Это меньше обычного. Скучно вам точно не будет."};
const together=f=>f.friend>=68&&f.work>=68?"Всё подряд: и отдыхать, и затевать общее дело. Вы и ладите, и прикрываете слабые места друг друга.":f.friend>=f.work+6?"Болтать, гулять, ездить куда глаза глядят. Рядом вам легче, чем за общей работой.":f.work>=f.friend+6?"Делать что-то общее. Один проект сблизит вас быстрее десяти вечеринок.":"Начать с малого: один вечер, одно дело на двоих. Дальше станет понятно.";
function countUp(n,v){
  if(RM||!("IntersectionObserver" in window))return;n.textContent="0%";
  const io=new IntersectionObserver(e=>{if(!e[0].isIntersecting)return;io.disconnect();const t0=performance.now(),f=t=>{const k=Math.min(1,Math.max(0,(t-t0)/900));n.textContent=Math.round(v*(1-(1-k)**3))+"%";if(k<1)requestAnimationFrame(f)};requestAnimationFrame(f)});io.observe(n);
}
function pairView(a,b,f=pairFit(a,b)){
  const A=ent(a),B=ent(b),ix=[A,B].map(c=>ELS.indexOf(elOf(c))).sort((x,y)=>x-y),[p,q]=ix.map(i=>ELS[i]),ord=[...Array(N).keys()].sort((x,y)=>Math.abs(b.z[y]-a.z[y])-Math.abs(b.z[x]-a.z[x]));
  const side=(m,c)=>el("button",{type:"button",className:"mid",style:`--k:${c.col}`,onclick:()=>open3D(c,A===B?[A]:[A,B])},el("img",{src:`ents/big/${c.id}.webp`,alt:"",loading:"lazy"}),el("b",{},who(m)),el("span",{className:"note"},c.n));
  const num=el("div",{className:"score",role:"img","aria-label":`Совместимость ${f.total}%`},f.total+"%"),card=(k,t,x)=>el("div",{style:`--k:${k}`},el("b",{},t),el("p",{},x));countUp(num,f.total);
  return el("div",{className:"pv"},el("div",{className:"vs duo",style:`--a:${A.col};--b:${B.col}`},side(a,A),num,side(b,B)),
    el("p",{className:"bond"},bond(f.total)),el("p",{className:"mid note"},rare(f.total)),
    el("p",{className:"mid chem"},PAIRS[p[0]+"+"+q[0]]),
    el("div",{className:"facts"},
      f.common!=null?card("var(--acid)","Что вас сближает",COMMON[f.common][a.z[f.common]>0?0:1]):null,
      f.diff!=null?card("var(--pink)","Где искрит",DIFF[f.diff]):null,
      card("var(--cyan)","Что делать вместе",together(f)),
      f.lack!=null?card("#a58bff","Чего не хватает",HOLE[f.lack].replace("Волнуются все","Волнуетесь оба")):null),
    el("details",{},el("summary",{},"Ваши 12 черт рядом"),el("div",{},legend(who(a),who(b)),el("div",{className:"traits"},ord.map(i=>traitRow(i,pos(a.z[i]*15.5),pos(b.z[i]*15.5),Math.abs(a.z[i]-b.z[i])<.6?"рядом":""))))));
}

// ——— карта связей ———
function netMap(ms,fit,o={}){
  const n=ms.length,free=n<o.size&&!o.closed?1:0,k=n+free,H=k<3?50:k<5?100:120,big=k>6,box=el("div",{className:"net"+(big?" big":"")}),P=[...Array(k)].map((_,i)=>{const a=-Math.PI/2+(k===2?Math.PI/2:0)+i/k*2*Math.PI;return[50+Math.cos(a)*37,48+Math.sin(a)*(k===2?0:37)]});
  if(H!==100)box.style.aspectRatio=100+"/"+H;
  const f=v=>v.toFixed(2),X=i=>P[i][0],Y=i=>P[i][1]*H/100-(k<3?3:4),svg=el("div",{className:"wires"});box.append(svg);
  const hi=fit.pairs[0]?.total,lo=fit.pairs[fit.pairs.length-1]?.total,ties=[];
  if(n<=4)fit.pairs.forEach(p=>{const cross=n===4&&!free&&(p.j-p.i)===2,t=cross?(p.i?.34:.34):.5,b=btn("tie",p.total+"%",()=>o.pick(p));b.setAttribute("aria-label",`${who(p.a)} и ${who(p.b)}: ${p.total}%`);b.style.left=X(p.i)+(X(p.j)-X(p.i))*t+"%";b.style.top=(Y(p.i)+(Y(p.j)-Y(p.i))*t)*100/H+"%";box.append(b);ties.push(b)});
  // виды связей: без списка рисуем проценты, со списком стрелки
  box.wire=(L,list)=>{
    const c=L.c;let s=`<svg viewBox="0 0 100 ${H}" aria-hidden="true"><defs><marker id="ar" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto" markerUnits="userSpaceOnUse"><path d="M0 0l10 5-10 5 2.5-5z" fill="${c}"/></marker></defs>`;
    if(free)ms.forEach((_,i)=>{s+=`<line x1="${f(X(i))}" y1="${f(Y(i))}" x2="${f(X(n))}" y2="${f(Y(n))}" stroke-dasharray="3 7" style="--l:#54459a;--w:1.5"/>`});
    const hit=(d,q)=>`<path class="hit" data-q="${q}" d="${d}"/>`;
    if(!list)fit.pairs.forEach((p,q)=>{const v=fit.pairs.length<3?.7:(p.total-lo)/(hi-lo||1),d=`M${f(X(p.i))} ${f(Y(p.i))}L${f(X(p.j))} ${f(Y(p.j))}`;s+=`<path class="draw" pathLength="1" d="${d}" style="--w:${f(big?.7+v*v*4:1.5+v*5)};--l:color-mix(in srgb,#ff4c9a ${Math.round(10+v*90)}%,#54459a);--d:${f(q*.05)}s"/>`+hit(d,q)});
    else list.forEach((r,q)=>{const i=ms.indexOf(r.a),j=ms.indexOf(r.b),dx=X(j)-X(i),dy=Y(j)-Y(i),D=Math.hypot(dx,dy)||1,ux=dx/D,uy=dy/D,R=k<3?12:k<5?14:big?9:13,w=L.both?0:Math.min(9,D*.14),mx=X(i)+dx/2-uy*w,my=Y(i)+dy/2+ux*w,d=`M${f(X(i)+ux*R-uy*w*.35)} ${f(Y(i)+uy*R+ux*w*.35)}Q${f(mx)} ${f(my)} ${f(X(j)-ux*(R+1)-uy*w*.35)} ${f(Y(j)-uy*(R+1)+ux*w*.35)}`;
      s+=`<path class="draw arr" pathLength="1" d="${d}" style="--w:3;--l:${c};--d:${f(q*.07)}s"${L.both?"":' marker-end="url(#ar)"'}/>${L.both?`<path d="M${f(mx-1)} ${f(my-5)}l4 0-2 4 3 0-6 7 1.5-5-3 0z" fill="#ffd23e" stroke="#0c0922" stroke-width=".7"/>`:RM?"":`<circle r="1.3" fill="#fff"><animateMotion dur="${f(2.2+q*.17)}s" repeatCount="indefinite" path="${d}"/></circle>`}`+hit(d,q)});
    svg.innerHTML=s+"</svg>";ties.forEach(t=>t.hidden=!!list);
    svg.querySelectorAll(".hit").forEach(h=>h.addEventListener("click",()=>{const x=(list||fit.pairs)[+h.dataset.q];o.pick(x.p||x)}));
  };
  box.wire({c:"#ff4c9a"});
  ms.forEach((m,i)=>{const c=ent(m),b=el("button",{type:"button",className:"node"+(m.uid===o.me?" me":"")+(m.slot===o.fresh?" new":""),style:`left:${P[i][0]}%;top:${P[i][1]}%;--k:${c.col}`,onclick:()=>o.person?o.person(m):open3D(c,ms.map(ent).filter((x,q,a)=>a.indexOf(x)===q))},el("span",{className:"ring"},pic(c)),el("b",{},who(m)),el("small",{},c.n));box.append(b)});
  if(free)box.append(el(o.call?"button":"div",{className:"node",type:"button",onclick:o.call,style:`left:${P[n][0]}%;top:${P[n][1]}%`},el("span",{className:"pic free"},"+"),el("b",{},o.call?"Позвать":"Твоё место")));
  return box;
}
const pn=p=>`${who(p.a)} и ${who(p.b)}, ${p.total}%`;
let pollT=0;
// всё, что можно узнать о компании: карта с видами связей и вкладки
function inside({ms,fit,size,me,fresh,call}){
  const n=ms.length,rs=SCENES.map(S=>scene(ms,S)).sort((a,b)=>b.p-a.p),best=rs[0],worst=rs[rs.length-1],W=whoCards(ms),D=duos(fit),L0=LINES.map(L=>L.id==="spark"?{...L,both:1}:L),lines=L0.map(L=>L.id==="bond"?null:arrows(ms,fit,L));
  rs.sort((a,b)=>(b.S.id==="walk")-(a.S.id==="walk")||b.p-a.p); // прогулка всегда первая, дальше от лучшего к рискованному
  const two=(a,b)=>el("span",{className:"twop"},pic(ent(a)),pic(ent(b)));
  const pair=p=>{
    const rows=L0.flatMap((L,i)=>lines[i]?lines[i].filter(r=>r.p===p).map(r=>el("div",{style:`--k:${L.c}`},el("b",{},`${L.n}: ${who(r.a)} ${L.both?"и":"→"} ${who(r.b)}`),el("p",{},r.x))):[]),aw=D.filter(d=>d.p===p);
    sheet(`${who(p.a)} и ${who(p.b)}`,pairView(p.a,p.b,p),aw.length?el("div",{className:"sec"},el("h3",{},"Награды пары"),aw.map(d=>el("p",{},el("b",{},d.t+". "),d.x))):null,rows.length?el("div",{className:"sec"},el("h3",{},"Линии между вами"),el("div",{className:"facts"},rows)):null);
  };
  const person=m=>{
    const c=ent(m),i=strong(m.z)[0],up=m.z[i]>0,mine=fit.pairs.filter(p=>p.a===m||p.b===m),ot=p=>p.a===m?p.b:p.a,rest=ms.filter(x=>x!==m),wins=W.flat().filter(q=>q.m===m).sort((a,b)=>b.gap-a.gap).slice(0,4),role=fit.roles.find(r=>r[1]===m);
    const card=(k,t,x)=>el("div",{style:`--k:${k}`},el("b",{},t),el("p",{},x));let lose=null;
    if(rest.length>1){const d=rs.map(r=>[r.p-scene(rest,r.S).p,r]).sort((a,b)=>b[0]-a[0])[0];if(d[0]>3)lose=card("#ff8a3c","Без этого человека",`«${d[1].S.n}» упадёт с ${d[1].p} до ${d[1].p-d[0]}%.`)}
    const s=sheet(who(m),el("div",{className:"vs one"},el("img",{src:`ents/big/${c.id}.webp`,alt:""})),el("p",{className:"mid"},el("b",{},c.n),role?`. Роль: ${low(role[0][0])}, ${role[0][2]}`:""),
      el("div",{className:"facts"},card("var(--acid)","Суперсила",ABOUT[i][up?1:0]),card("var(--pink)","Обратная сторона",ABOUT[i][up?3:2]),mine[0]?card("var(--cyan)","Ближе всех",`${who(ot(mine[0]))}, ${mine[0].total}%. ${bond(mine[0].total)}.`):null,mine.length>1?card("#ff5a4a","Искрит чаще всего",`${who(ot(mine[mine.length-1]))}, ${mine[mine.length-1].total}%.`):null,lose),
      wins.length?el("div",{className:"sec"},el("h3",{},"В этой компании первое место за"),el("ul",{className:"wins"},wins.map(q=>el("li",{},q.q)))):null,
      el("div",{className:"row"},btn("btn","Рассмотреть в 3D",()=>open3D(c,ms.map(ent).filter((x,q,a)=>a.indexOf(x)===q)))));
  };
  const map=netMap(ms,fit,{size,me,fresh,pick:pair,person,call}),say=el("p",{className:"note mid"}),list=el("div",{className:"chips lines"});
  const bar=(items,on,cur)=>{const b=el("div",{className:"filters"},items.map(([t,e],i)=>el("button",{type:"button",style:e?`--e:${e}`:"","aria-pressed":i===cur,onclick:x=>{[...b.children].forEach((q,j)=>q.setAttribute("aria-pressed",j===i));const t=x.currentTarget;b.scrollTo({left:t.offsetLeft-b.offsetLeft-b.clientWidth/2+t.offsetWidth/2,behavior:RM?"auto":"smooth"});on(i)}},t)));on(cur);return b};
  const row=(p,t,s)=>el("button",{type:"button",className:"who",onclick:()=>pair(p)},two(p.a,p.b),el("span",{},t,el("small",{},s)));
  const kinds=bar(L0.map(L=>[L.n,L.c]),i=>{
    const L=L0[i],A=lines[i];map.wire(L,A);say.textContent=L.t;let head=null;
    if(!A){const P=fit.pairs,r=p=>row(p,`${who(p.a)} и ${who(p.b)}`,`${p.total}%. ${bond(p.total)}`);if(P.length<4)list.replaceChildren(...P.map(r));else list.replaceChildren(r(P[0]),r(P[P.length-1]),el("details",{},el("summary",{},`Все связи: ${P.length}`),el("div",{className:"chips"},P.slice(1,-1).map(r))));return}
    if(L.top&&n>2){const c=new Map();A.forEach(r=>{const h=L.from?r.a:r.b;c.set(h,(c.get(h)||0)+1)});const t=[...c].sort((a,b)=>b[1]-a[1])[0];if(t[1]>1&&t[1]*2>=n)head=el("p",{className:"lead2"},L.top+": ",el("b",{},who(t[0])))}
    list.replaceChildren(...[head,...A.map(r=>row(r.p,`${who(r.a)} ${L.both?"и":"→"} ${who(r.b)}`,r.x))].filter(Boolean));
  },0);
  // вкладки
  const hold=el("div",{className:"tab"});
  const scen=()=>{const card=el("div",{className:"scen"});
    const b=bar(rs.map(r=>[el("span",{},r.S.n," ",el("i",{},r.p+"%"))]),i=>{const r=rs[i],lines=story(ms,r),end=r.S.e[r.p>=72?0:r.p>=50?1:2];
      card.replaceChildren(...[el("div",{className:"shead"},el("b",{className:"num"},r.p+"%"),el("div",{},el("h3",{},nice(r.p)),el("p",{className:"note"},r===best?"Лучшее, что вы можете сделать вместе":r===worst?"Самое рискованное из всего списка":r.S.n))),
        el("ul",{className:"why"},r.good.slice(0,r.p>=50?3:1).map(g=>el("li",{className:"plus"},NEED[g.k][1])),r.bad.slice(0,r.p>=72?1:3).map(g=>el("li",{className:"minus"},NEED[g.k][2]))),
        el("ol",{className:"tl"},lines.map(l=>el("li",{},el("time",{},l.t),el("p",{},l.A?tell(l.x,l.A,l.B):l.x)))),el("p",{className:"fin"},end),
        r.bad.length?el("p",{className:"fix"},el("b",{},"Чтобы было круче. "),NEED[r.bad[0].k][3]):null].filter(Boolean))},0);
    return[el("p",{className:"lead2"},"Лучше всего вам подойдёт: ",el("b",{},best.S.n),`, ${best.p}%. Рискованнее всего: `,el("b",{},worst.S.n),`, ${worst.p}%.`),b,card]};
  const whoTab=()=>{const g=el("div",{className:"qs"});let k=0;const more=btn("btn","Ещё вопросы",()=>add()),add=()=>{W.slice(k,k+5).forEach(c=>g.append(el("div",{className:"qpair"},c.map(q=>el("div",{},pic(ent(q.m)),el("p",{},q.q,el("b",{},who(q.m))))))));k+=5;more.hidden=k>=W.length};add();return[g,el("div",{className:"row"},more)]};
  const places=()=>{const g=el("div",{className:"rank"});return[bar(PLACES.map(p=>[p[0]]),i=>{const [t,k,a,b]=PLACES[i],Q=ladder(ms,k);g.replaceChildren(...Q.map((x,j)=>el("div",{style:`--k:${ent(x.m).col}`},el("i",{className:"pl"},j+1),pic(ent(x.m)),el("div",{},el("p",{},el("b",{},who(x.m)),el("span",{},placePct(x.v)+"%")),el("div",{className:"bar2"},el("i",{style:`width:${placePct(x.v)}%`})),j===0?el("small",{},x.v>0?a:"Первое место, но рекордов тут нет."):j===Q.length-1?el("small",{},x.v<0?b:"Последнее место, но и это много."):null))))},0),g]};
  const duoTab=()=>{const t=n>3?bestTrio(ms,fit):null;return[el("div",{className:"chips"},D.map(d=>el("button",{type:"button",className:"who duoc",onclick:()=>pair(d.p)},two(d.p.a,d.p.b),el("span",{},d.t,el("small",{},el("b",{},`${who(d.p.a)} и ${who(d.p.b)}. `),d.x))))),t?el("p",{className:"lead2"},"Самая крепкая тройка: ",el("b",{},t.t.map(who).join(", ")),`, ${t.v}%.`):null]};
  const roleTab=()=>{const G=glue(ms,fit),x=n<10&&isOpen()?missing(ms):null;return[el("div",{className:"asks"},fit.roles.map(([r,m])=>el("div",{},pic(ent(m)),el("span",{},el("b",{},`${who(m)}: ${low(r[0])}`),r[2])))),n>2?el("p",{className:"lead2"},"Всё держится на одном человеке: ",el("b",{},who(G[0].m)),". Связи отсюда самые крепкие."):null,el("p",{className:"lead2"},fit.top[1]),fit.lack!=null?el("p",{className:"lead2"},el("b",{},"Чего не хватает. "),HOLE[fit.lack]):null,
      x&&x.v>0?el("div",{className:"need"},el("img",{src:`ents/big/${x.c.id}.webp`,alt:"",loading:"lazy"}),el("div",{},el("p",{className:"note"},"Вам бы пригодилась сущность"),el("h3",{},x.c.n),el("p",{},`«${x.up[1].S.n}» выросло бы с ${x.up[2].p} до ${x.up[1].p}%. Знаете кого-то похожего?`),call?btn("link","Позвать",call):null)):null]};
  const nums=()=>[el("div",{className:"nums"},numbers(ms).map(([v,t])=>el("div",{},el("b",{},v),el("p",{},t)))),el("p",{className:"note",style:"margin-top:14px"},"Цифры шуточные, но считаются из ваших характеров.")];
  const T=[["Если вместе",scen],["Кто из вас",whoTab],["Места",places],["Парочки",duoTab],["Роли",roleTab],["В цифрах",nums]];
  const tabs=bar(T.map(t=>[t[0]]),i=>{view.tab=i;hold.replaceChildren(...T[i][1]().filter(Boolean))},Math.min(T.length-1,view.tab||0));tabs.classList.add("tabs");
  return[el("div",{className:"sec"},el("h3",{},"Линии между вами"),kinds,map,say,list),el("div",{className:"sec"},el("h3",{},"Вы как компания"),tabs,hold)];
}
const slowNote=(b,out)=>{out.textContent="Подключаем…";setTimeout(()=>{if(b.isConnected&&b.disabled&&out.textContent==="Подключаем…")out.textContent="Подключаем… Связь медленная, ещё несколько секунд."},4000)};
function openGroup(id,seen){nav("?t="+id);group(id,seen)}
// строка сверху: быстро перейти в другую свою компанию или к приглашению
function hop(id){
  const L=Team.list(),C=Team.calls(),A=[...L,...C.filter(x=>!L.includes(x))];if(!A.includes(id))A.unshift(id);if(A.length<2)return null;
  const row=el("nav",{className:"hop","aria-label":"Мои компании"},el("button",{type:"button",className:"all",onclick:companies},"Все"),
    A.map(x=>{const k=Team.fresh(x),b=el("button",{type:"button",onclick:()=>{if(x!==id)openGroup(x)}},el("span",{},Team.label(x)),x!==id&&k?el("i",{},"+"+k):!L.includes(x)&&x!==id?el("i",{},"зовут"):null);b.setAttribute("aria-pressed",x===id);return b}));
  requestAnimationFrame(()=>{const b=row.querySelector("[aria-pressed=true]");if(b)row.scrollLeft=b.offsetLeft-row.offsetLeft-60});return row;
}
const faces=(ms,k)=>el("span",{className:"faces"},ms.map(m=>el("span",{},el("img",{src:`ents/thumb/${ent(m).id}.jpg`,alt:"",width:44,height:44}))),k?el("i",{className:"new"},`+${k}`):null);
// карточка приглашения
function callCard(id){
  const ms=Team.cached(id),left=Team.size(id)-ms.length,box=el("div",{className:"crew"},el("button",{type:"button",className:"go",onclick:()=>openGroup(id)},faces(ms),el("b",{},Team.label(id)),el("small",{},`Свободных мест: ${left}. Открыть`)),
    btn("link","Не сейчас",()=>{Team.drop(id);paintMe();const s=box.closest(".sec");box.remove();if(s&&!s.querySelector(".crew"))s.remove()}));box.classList.add("call");return box;
}
const callsBox=not=>{const C=Team.calls().filter(x=>x!==not);return C.length?el("div",{className:"sec"},el("h3",{},C.length>1?"Тебя зовут в компании":"Тебя зовут в компанию"),el("div",{className:"crews"},C.map(callCard))):null};
let sweepT=0;
// новые люди в своих компаниях: проверяем в фоне и не чаще раза в минуту
async function sweep(on){
  if(Date.now()-sweepT<6e4)return;sweepT=Date.now();
  for(const id of [...Team.list(),...Team.calls()].slice(0,8)){const n=Team.cached(id).length;if(n>=Team.size(id))continue;try{if((await Team.read(id,null,true)).length>n){paintMe();on()}}catch(e){return}}
}
function companies(){
  nav("?my=1");view={my:1};root.style.setProperty("--c","#ff4c9a");
  const host=el("div",{className:"page mycos"});show("page",host);Scene.to(.72);
  const draw=()=>{
    const L=Team.list(),C=Team.calls(),my=myLast(),fresh=()=>{if(my)return form(null);callFriends()};
    const card=id=>{const ms=Team.cached(id),me=ms.find(m=>m.uid===Team.me(id)),n=ms.length,k=Team.fresh(id);
      return el("div",{className:"crew"},el("button",{type:"button",className:"go",onclick:()=>openGroup(id)},faces(ms,k),el("b",{},Team.label(id)),
        el("small",{},n?`${n} из ${Team.size(id)}${n>1?`, связь ${groupFit(ms).total}%`:""}${me?`. Ты здесь ${ent(me).n}`:""}`:"Открыть")),btn("link","Изменить",()=>edit(id)))};
    host.replaceChildren(panel(el("h1",{className:"mid ask"},"Мои компании"),
      el("p",{className:"mid"},L.length||C.length?"Можно быть сразу в нескольких. Тест проходить заново не нужно: в новую компанию входишь с готовой сущностью.":"Здесь появятся все компании, где у тебя есть место."),
      callsBox(),L.length?el("div",{className:"sec"},C.length?el("h3",{},"Ты уже внутри"):null,el("div",{className:"crews"},L.map(card))):null,
      el("div",{className:"row"},btn("btn main",my?"Собрать новую компанию":"Пройти тест и собрать компанию",fresh)),
      el("div",{className:"foot",style:"margin-top:22px"},my?btn("link","Моя сущность",mineView):null,btn("link","На главную",home))));
  };
  const edit=id=>{
    let sure=false;const out=btn("btn","Выйти из компании",async()=>{if(!sure){sure=true;out.textContent="Точно выйти? Место освободится";return}out.disabled=true;try{await Team.leave(id);paintMe();shut();draw();toast("Тебя больше нет в этой компании.")}catch(e){out.disabled=false;toast("Нет связи. Попробуй ещё раз.")}});
    const inp=el("input",{type:"text",maxLength:20,id:"crewname",placeholder:"Например, Работа",autocomplete:"off",enterKeyHint:"done",value:Team.name(id)});let s=null;const shut=()=>s&&s.m.querySelector(".x").click();
    const save=()=>{Team.rename(id,nameOk(inp.value,20));shut();draw()};inp.addEventListener("keydown",e=>{e.stopPropagation();if(e.key==="Enter")save()});
    s=sheet("Как назвать компанию",el("div",{className:"join"},el("label",{htmlFor:"crewname"},"Название"),inp,el("p",{className:"note",style:"margin-top:8px"},"Его увидят те, кого ты позовёшь по ссылке после этого. Остальные могут назвать компанию по-своему."),el("div",{className:"row"},btn("btn main","Сохранить",save),btn("btn","Убрать из моего списка",()=>{Team.hide(id);paintMe();shut();draw();toast("Убрали из списка. Место за тобой, вернуться можно по ссылке.")}),Team.own(Team.cached(id).find(m=>m.uid===Team.me(id)))?out:null)));
  };
  draw();sweep(()=>{if(host.isConnected&&!document.querySelector(".modal"))draw()});
}
function group(id,seen,asNew){
  if(Team.me(id))Team.seen(id,Team.cached(id).length);
  view={group:id,tab:view.group===id?view.tab:0};root.style.setProperty("--c","#ff4c9a");
  const host=el("div",{className:"page"}),SIZE=Team.size(id);show("page",host);Scene.to(.72);
  const alive=()=>host.isConnected&&view.group===id,put=(...k)=>{host.querySelector(".ywrap")?.end();host.replaceChildren(...[hop(id),panel(...k)].filter(Boolean))};
  const take=()=>{session={got:[],invite:id,asNew:!!asNew};startQuiz(true)};
  const alone=t=>{session={got:[]};startQuiz()};
  const draw=(ms,fresh)=>{
    const n=ms.length,left=SIZE-n,fit=n?groupFit(ms):null,mine=!asNew&&ms.find(m=>m.uid===Team.me(id)),out=el("p",{className:"ok mid","aria-live":"polite"});
    if(!n)return put(el("h2",{},"Такой компании нет"),el("p",{className:"big"},"Ссылка могла обрезаться при пересылке. Попроси отправить её ещё раз или собери свою."),el("div",{className:"row"},btn("btn main","Пройти тест",alone),btn("btn","На главную",home)));
    const names=ms.map(who).join(", "),text=n<2?"Собираю компанию. Пройди тест, и сайт покажет, кто мы друг другу:":`Нас уже ${n}: ${names}. Связь ${fit.total}%. ${left?"Пройди тест и займи место:":"Смотри карту:"}`;
    const call=()=>share({title:"Наша компания",text,url:Team.link(id)},out);
    if(!asNew){if(mine)Team.seen(id,n);else if(left&&!Team.me(id))Team.ask(id);else if(!left)Team.drop(id);paintMe()}
    if(!mine&&left){
      // войти можно сразу, если сущность и имя уже есть. Начатый тест продолжается и по новому приглашению
      const last=!asNew&&Team.last(),lc=last&&last.z&&byId(last.id),nick=mem.get("nq_nick4",""),run=!asNew&&!lc&&Run.read(),going=run&&!run.done&&!run.asNew&&run.got.length;
      const enter=btn("btn main",`Войти: ${nick}, ${lc&&lc.n}`,async()=>{
        if(enter.disabled)return;enter.disabled=true;slowNote(enter,out);
        try{const s=await Team.join(id,last,nick);if(!alive())return;if(!s){toast("Все места уже заняли.");return group(id)}if(!Run.read()?.got.length||Run.read().done)Run.clear();group(id,s)}
        catch(e){enter.disabled=false;out.textContent="Нет связи с базой. Нажми ещё раз через несколько секунд."}
      });
      const on=()=>{Run.resume(run);session.invite=id;session.asNew=false;session.want=false;session.versus=null;quiz()};
      put(el("h2",{className:"mid"},asNew?"Место для друга":Team.name(id)?`«${Team.name(id)}» зовёт тебя`:n===1&&!ms[0].draft?`${who(ms[0])} зовёт тебя`:"Тебя ждут свои"),
        el("p",{className:"mid big"},`${lc?"Войди":"Пройди тест"}, и увидишь, как ты сочетаешься ${n===1?"с этим человеком":"с каждым"}. Свободных мест: ${left}.`),
        el("div",{className:"row enter"},lc?nick?enter:btn("btn main","Войти с моей сущностью: "+lc.n,()=>form(id)):going?btn("btn main",`Продолжить тест с вопроса ${done(run.got)+1}`,on):btn("btn main",`Пройти тест, ${LEN} вопросов`,take),out),
        yard(ms),
        lc||going?el("div",{className:"foot",style:"margin-top:14px"},lc&&nick?btn("link","Войти под другим именем",()=>form(id)):null,btn("link",going?"Начать тест сначала":"Пройти тест заново",take)):null,
        netMap(ms,fit,{size:SIZE,pick(){}}),
        asNew?el("div",{className:"mid"},btn("link","Назад к компании",()=>group(id))):known(ms));
      return;
    }
    const all={ms,fit,size:SIZE,me:Team.me(id),fresh,call:left?call:null};
    const invite=left?el("div",{className:"row"},btn("btn main","Позвать в компанию",call),el("div",{className:"mid"},btn("link","Скопировать ссылку",()=>copy(Team.link(id),out)),btn("link","Пройти на этом устройстве",()=>group(id,0,true))),out,el("p",{className:"note mid"},n>1?`Ещё ${left} ${plural(left,"место","места","мест")}. Ссылка одна на всех, место занимает тот, кто прошёл тест.`:"Отправь ссылку в общий чат. Она одна на всех, а место занимает тот, кто прошёл тест. Страница обновится сама.")):null;
    const foot=el("div",{className:"foot",style:"margin-top:26px"},mine?null:btn("link","Собрать свою компанию",()=>{const l=Team.last();l&&l.z?form(null):alone()}),mine?btn("link","Новая компания",()=>form(null)):null,mine?btn("link","Мои компании",companies):null,btn("link","На главную",home));
    const was=mine&&Team.last(),nc=was&&was.z&&byId(was.id),upd=btn("btn",`Стать здесь: ${nc&&nc.n}`,async()=>{upd.disabled=true;try{const L=await Team.renew(id,was);if(alive())draw(L)}catch(e){upd.disabled=false;toast("Нет связи. Попробуй ещё раз.")}}),
      old=nc&&CHARS.indexOf(nc)!==mine.h?Team.own(mine)?el("div",{className:"row",style:"margin-top:18px"},el("p",{className:"note mid"},`Здесь ты ${ent(mine).n}, а последний тест показал: ${nc.n}.`),upd):el("p",{className:"note mid",style:"margin-top:18px"},`Здесь ты ${ent(mine).n}: такой была твоя сущность, когда собиралась эта компания. Новый результат, ${nc.n}, появится в компаниях, куда войдёшь теперь.`):null;
    if(n===1)put(el("h2",{className:"mid"},Team.name(id)?`«${Team.name(id)}» открыта`:"Твоя компания открыта"),yard(ms),netMap(ms,fit,{...all,pick(){}}),invite,old,foot);
    else put(el("p",{className:"mid note"},Team.name(id)||(mine?"Ваша компания":"Компания собрана")),el("h2",{className:"mid"},`«${fit.top[0]}»`),el("div",{className:"score",style:"margin-top:10px"},fit.total+"%"),el("p",{className:"mid"},bandT(fit.total)),
      yard(ms),invite||el("div",{className:"row"},btn("btn main","Поделиться компанией",call),out),
      ...inside(all),
      ms.some(m=>m.t)?el("p",{className:"note",style:"margin-top:18px"},"Кто-то проходил прежний короткий тест, поэтому цифры примерные."):null,
      mine?null:el("div",{style:"margin-top:26px"},known(ms)),old,foot);
    if(mine)poll(ms);
  };
  const known=ms=>el("details",{},el("summary",{},"Я уже в этой компании"),el("div",{},el("p",{},"Так бывает, если открыть ссылку в другом браузере. Выбери себя, второе место не займётся."),el("div",{className:"chips"},ms.map(m=>el("button",{type:"button",className:"who",onclick:()=>{Team.setMe(id,m.uid);group(id)}},pic(ent(m)),el("span",{},who(m),el("small",{},ent(m).n)))))));
  const poll=was=>{clearTimeout(pollT);pollT=setTimeout(async()=>{
    if(!alive())return;if(document.hidden||document.querySelector(".v3,.modal"))return poll(was);
    let ms=null;try{ms=await Team.read(id)}catch(e){}
    if(!alive())return;if(!ms||sig(ms)===sig(was)||document.querySelector(".v3,.modal"))return poll(was);
    const m=ms.find(x=>!was.some(y=>y.uid===x.uid)),y=scrollY;draw(ms,m&&m.slot);scrollTo(0,y);if(m)toast(`${who(m)} теперь с вами: ${ent(m).n}.`);
  },12000)};
  const sig=L=>L.map(m=>[m.uid,m.h,m.p,m.name].join()).join("|");
  const c=Team.cached(id),find=el("p",{className:"mid"},"Ищем твоих…");let drafts=false;if(c.length)draw(c,seen);else host.append(panel(find));
  // сущности видно сразу, имена и цифры подтянутся следом
  const early=ms=>{if(c.length||!alive())return;if(ms.length<SIZE&&!Team.me(id)){drafts=true;draw(ms)}else find.textContent=`Нашли: ${ms.length}. Узнаём, кто это…`};
  Team.read(id,early).then(ms=>{if(alive()&&(!c.length||sig(ms)!==sig(c)))draw(ms,seen)}).catch(()=>{if(alive()&&drafts)return void setTimeout(()=>{if(alive()&&!document.querySelector(".v3,.modal"))group(id)},6000);if(alive()&&!c.length)put(el("h2",{},"Нет связи"),el("p",{className:"big"},"Не получилось загрузить компанию. Проверь интернет и попробуй ещё раз."),el("div",{className:"row"},btn("btn main","Попробовать ещё раз",()=>group(id)),btn("btn","Пройти тест пока так",take)))});
}
// имя и кнопка: войти в компанию друга или открыть свою
function joinBox(r,id){
  const asNew=!!session.asNew,out=el("p",{className:"ok","aria-live":"polite"}),inp=el("input",{type:"text",maxLength:14,placeholder:"Имя или ник",autocomplete:"off",id:"nick",enterKeyHint:"done",value:asNew?"":mem.get("nq_nick4","")});
  const title=el("h3",{},id?asNew?"Впиши имя друга":"Тебя ждут":"Теперь позови своих"),go=btn("btn main",id?"Войти в компанию":"Получить ссылку для друзей",async()=>{
    if(go.disabled)return;if(inp.value.trim()&&!Team.clean(inp.value)){out.textContent="В имени можно буквы, цифры, пробел и дефис.";return}
    go.disabled=true;slowNote(go,out);const gid=id||Team.newId(),cur=view;
    try{
      const s=await Team.join(gid,r,inp.value,asNew);
      if(!s){out.textContent="Пока шёл тест, все места заняли. Можно открыть свою компанию.";id=null;session.invite=null;title.textContent="Собери свою компанию";go.textContent="Получить ссылку для друзей";go.disabled=false;return}
      if(!asNew)mem.set("nq_nick4",inp.value.trim());
      Run.clear();session={got:[]};if(view===cur)openGroup(gid,s);
    }catch(e){go.disabled=false;out.textContent="Нет связи с базой. Результат сохранён, нажми ещё раз через несколько секунд."}
  });
  inp.addEventListener("keydown",e=>{e.stopPropagation();if(e.key==="Enter")go.click()});
  return el("div",{className:"join"},title,el("p",{},id?"Впиши имя, чтобы тебя узнали, и увидишь вашу карту связей.":"Кинь одну ссылку в чат. Каждый пройдёт тест, и появится карта: кто с кем совпал и где искрит. До десяти человек."),
    el("label",{htmlFor:"nick"},"Как тебя подписать"),inp,el("div",{className:"row",style:"margin-top:12px"},go,out),el("p",{className:"note"},"Имя, сущность и черты увидит любой, у кого есть ссылка."));
}
function form(id){
  const r=Team.last(),c=byId(r.id);view={};session.asNew=false;root.style.setProperty("--c",c.col);
  show("page",el("div",{className:"page"},panel(stage(c,beads(r.z)),el("h2",{className:"mid"},`${c.n}, ${r.p}%`),el("div",{className:"sec"},joinBox(r,id)),el("div",{className:"foot",style:"margin-top:14px"},btn("link","Пройти тест заново",()=>{session={got:[],invite:id};startQuiz(true)}),btn("link","Назад",()=>id?group(id):Team.list().length?companies():home())))));Scene.to(.4);
}

// ——— компания изнутри: связи, сценарии, «кто из вас», парочки и цифры ———
// Всё считается из двенадцати черт каждого. Случайности нет: у всех участников на экране одно и то же.
const AX="TWBARSOHMCIF",mean=a=>a.reduce((s,x)=>s+x,0)/a.length,sdev=a=>{const m=mean(a);return Math.sqrt(mean(a.map(x=>(x-m)**2)))};
const keyOf=k=>k.match(/[A-Z][+-]/g).map(x=>[AX.indexOf(x[0]),x[1]==="+"?1:-1]);
const sc=(m,k)=>{const a=keyOf(k);return a.reduce((s,[i,d])=>s+m.z[i]*d,0)/Math.sqrt(a.length)};
const hashOf=s=>{let h=7;for(const c of s)h=(h*31+c.charCodeAt(0))>>>0;return h};
const seedOf=ms=>hashOf(ms.map(m=>m.h+":"+m.z.map(x=>x.toFixed(1)).join()).join("|"));
// имя всегда в именительном падеже: ники не склоняются
const tell=(t,A,B)=>t.split(/(\{[AB]\})/).filter(Boolean).map(x=>x==="{A}"?el("b",{},who(A)):x==="{B}"?el("b",{},who(B)):x);

// чего требует ситуация: как считать, почему хорошо, почему плохо, что поможет
const peak=(k,a=.6,b=2.6)=>ms=>lim((Math.max(...ms.map(m=>sc(m,k)))+a)/b,0,1),avg=k=>ms=>lim((mean(ms.map(m=>sc(m,k)))+1.4)/2.8,0,1),even=i=>ms=>1-lim((sdev(ms.map(m=>m.z[i]))-.35)/1.5,0,1);
const NEED={
 start:[peak("T+S-"),"Есть кому сказать «поехали».","Все ждут, что начнёт кто-то другой.","Назначьте того, кто говорит «поехали», и слушайтесь его один день."],
 plan:[peak("O+R+"),"Есть человек с планом, и план рабочий.","Плана нет ни у кого.","Потратьте десять минут на план. Один лист, три пункта."],
 calm:[avg("C+"),"Когда всё идёт не так, вы не паникуете.","Тревога у вас общая и передаётся быстро.","Договоритесь: волнуемся пять минут, потом делаем."],
 warm:[avg("W+"),"Вы бережёте друг друга.","Скажут прямо, а обидятся потом.","Перед «я просто честно» посчитайте до трёх."],
 laugh:[peak("H+"),"Есть кому рассмешить всех в плохую минуту.","Шуток маловато, и разговоры быстро становятся серьёзными.","Возьмите с собой колонку и самую глупую настолку."],
 light:[avg("M+"),"Настроение держится почти само.","Если станет грустно, то сразу всем.","Закончите раньше, чем устанете."],
 loyal:[avg("B+"),"Своих вы не бросаете.","Каждый легко уйдёт по своим делам.","Сразу договоритесь, когда встречаетесь снова."],
 ideas:[peak("I+"),"Идей хватит на весь двор.","Новое придумать некому.","Берите чужую идею и меняйте одну деталь."],
 care:[peak("W+F+"),"Кто-то обязательно заметит, если тебе плохо.","О том, что устали, придётся говорить вслух.","Раз в час спрашивайте друг друга: «Ты как?»"],
 tempo:[even(0),"Вы живёте в одном темпе.","Одни уже бегут, другие ещё обуваются.","Тем, кто собирается долго, называйте время на полчаса раньше."],
 space:[even(5),"Тишины и людей всем нужно одинаково.","Одним мало людей, другим их уже слишком много.","Разрешите уходить без объяснений. И возвращаться тоже."],
 order:[even(6),"На порядок вы смотрите одинаково.","У одних список, у других «само как-нибудь».","Поделите дела сразу, пока никто не обиделся."],
 want:[avg("A+"),"Вам всем это надо, и никто не тащит в одиночку.","Хочется, но не настолько, чтобы вставать рано.","Поставьте маленькую цель на одну неделю."],
 lead:[ms=>[.6,1,.4,.15,0,0,0][ms.filter(m=>sc(m,"A+W-")>.75).length],"Командует кто-то один, и всех это устраивает.","С главным не определились.","Меняйте главного каждый час. Серьёзно, это работает."]
};
// время, чья это черта, что будет, если такой человек есть, что будет, если такого нет, и второй участник
const SCENES=[
 {id:"walk",n:"Гуляем весь день",w:{start:2,tempo:2,warm:2,laugh:2,space:2,light:1},k:[.585,.108],b:[
  ["11:00","O+T+","{A} уже на месте и ждёт всех с кофе.","Договорились на одиннадцать. На месте никого."],
  ["11:40","O-T-","{A} пишет «выезжаю». На фоне шумит душ.","Все в сборе почти вовремя. Это подозрительно."],
  ["12:30","S-T+","{A} сворачивает не туда, и так находится лучшее место дня.","Полчаса решаете, куда идти. Побеждает ближайшая лавочка."],
  ["14:00","H+","{A} шутит, {B} смеётся так, что оборачивается вся улица.","Разговор становится серьёзным. И неожиданно хорошим.","M+"],
  ["16:30","S+","{A} тихо устаёт от людей и идёт чуть позади. Пять минут тишины, и всё снова хорошо.","Сил столько, что прохожие уступают дорогу."],
  ["19:00","W+F+","{A} замечает, что кто-то замёрз, и отдаёт свой шарф.","Все замёрзли, но никто в этом не признаётся."]],
  e:["Прощаетесь у метро ещё час.","Хороший день. Повторите через месяц, когда снова все совпадут.","К вечеру каждый гуляет в своём темпе. Зато есть что вспомнить."]},
 {id:"trip",n:"Уезжаем на выходные",w:{plan:3,calm:2,tempo:1,order:2,laugh:1,care:1},k:[.621,.119],b:[
  ["За неделю","O+R+","{A} присылает таблицу. В ней есть вкладка «Если всё пойдёт не так».","Билеты куплены в последнюю ночь. Кажется, в тот город."],
  ["Утро","O-","{A} забывает зарядку, носки и сам список вещей.","Никто ничего не забыл. Так не бывает, но у вас бывает."],
  ["В дороге","H+S-","{A} уже знает имя попутчика, его кота и планы на пенсию.","Едете молча, в наушниках. Всем отлично."],
  ["На месте","T+I+","{A} тянет всех туда, где «местные говорят, красиво». {B} проверяет, ловит ли там связь.","Идёте по главной улице туда и обратно. Два раза.","C-R+"],
  ["Вечер","C+","Жильё не такое, как на фото. {A} пожимает плечами, и все успокаиваются.","Жильё не такое, как на фото. Обсуждаете это до полуночи."],
  ["Ночь","B+W+","{A} говорит: «Давайте так каждый год». Никто не спорит.","Засыпаете, не договорившись, во сколько подъём."]],
  e:["Обратно едете с общим чатом «Поездка 2» и уже без вопроса, поедете ли.","Вернулись целыми и с двумя историями, которые будете рассказывать годами.","Обратно едете в разных концах вагона. Через неделю уже смешно."]},
 {id:"party",n:"Вечеринка дома",w:{laugh:3,start:3,warm:1,space:2,light:2},k:[.618,.149],b:[
  ["18:00","O+","{A} приходит раньше всех и режет салат.","Гости приходят раньше, чем вы успели убраться."],
  ["19:30","S-","{A} знакомит тех, кто и так знаком, и всем от этого лучше.","Первый час все сидят в телефонах. Потом кто-то находит настолку."],
  ["21:00","H+T+","{A} придумывает игру, правила которой понимает только {B}.","Играете в ту же игру, что всегда. И снова спорите о правилах.","I+"],
  ["22:30","S+","{A} уходит «подышать» и находится на кухне с котом.","На кухне собираются все. Как всегда."],
  ["00:00","M-F+","{A} и {B} на балконе говорят о том, о чём днём молчат.","Соседи стучат в стену. Вы стучите в ответ, в ритм.","F+W+"],
  ["02:00","B+O+","{A} моет посуду, хотя все просили оставить.","Посуду оставляете на утро. Утро об этом ещё не знает."]],
  e:["Соседи не ругаются. Соседи пришли.","Хорошо посидели. Кто-то уснул на куртках.","В одиннадцать все вдруг вспоминают, что завтра рано вставать."]},
 {id:"flat",n:"Живём в одной квартире",w:{order:3,space:2,calm:2,warm:2,lead:1,loyal:1},k:[.507,.136],b:[
  ["Понедельник","O+","{A} вешает график уборки. С магнитами и цветами.","График уборки обсуждаете. Решаете обсудить позже."],
  ["Вторник","O-","{A} «замачивает» сковородку. Теперь она живёт в раковине.","Раковина пустая. Друзья вам не верят."],
  ["Среда","S+","{A} закрывает дверь и вешает табличку «меня нет». {B} стучит спросить, всё ли хорошо.","Дверей никто не закрывает. Тишины нет, зато весело.","B+W+"],
  ["Пятница","S-","{A} приводит гостей. Сначала двоих.","Гостей нет третью неделю. Все довольны."],
  ["Суббота","W-","{A} прямо говорит, кто съел чужой йогурт. {B} смотрит в окно.","Йогурт пропал. Все вежливо молчат и всё понимают.","O-H+"],
  ["Воскресенье","W+B+","{A} жарит блины на всех, и неделя прощена.","Каждый ест своё. Но за одним столом."]],
  e:["Через год продлеваете договор не читая.","Жить можно. Но у каждого должна быть своя полка в холодильнике.","Любите друг друга. Лучше через стенку, а ещё лучше через улицу."]},
 {id:"zombie",n:"Зомби-апокалипсис",w:{calm:3,plan:2,loyal:2,start:2,lead:1},k:[.624,.123],b:[
  ["Минута 1","C-","{A} давно говорит, что так и будет. Рюкзак собран.","Новости никто не читал. Выходите за хлебом."],
  ["Минута 10","R+O+","{A} чертит план отхода на обороте чека.","План такой: бежать. Куда, решите по дороге."],
  ["Час 1","T+","{A} бежит впереди всех. Сторона правильная, но это везение.","Идёте так медленно, что зомби принимают вас за своих."],
  ["Час 3","A+W-","{A} командует. {B} командует тоже. Зомби ждут, чем кончится.","Главного нет. Голосуете за каждый поворот.","A+"],
  ["День 2","W+F+","{A} хочет оставить одного зомби: «Он же просто грустный».","Жалости нет ни у кого. Зомби это чувствуют."],
  ["День 30","H+","{A} шутит про мозги. Снова. На этом все и держатся.","Говорите мало. Зато живы."]],
  e:["Через год у вас своё поселение, огород и турнир по настолкам.","Выжили. Не все кастрюли, но все люди.","Зомби победили. Но сначала вы успели поспорить, кто виноват."]},
 {id:"biz",n:"Открываем своё дело",w:{plan:3,ideas:2,want:3,lead:2,calm:1,loyal:1},k:[.641,.129],b:[
  ["День 1","I+","{A} приносит идею, из-за которой никто не спит.","Идея простая. Зато понятная."],
  ["Неделя 1","R+","{A} считает деньги и портит всем настроение. Очень вовремя.","Деньги никто не посчитал. «Там вроде нормально»."],
  ["Месяц 1","O-T+","{A} начинает пять задач и бросает каждую на самом интересном месте.","Задачи закрываются по списку. Скучно и прекрасно."],
  ["Месяц 3","S-W+","{A} уговаривает клиента, который уже уходил.","Клиенту пишете письмо. Вежливое, на три абзаца."],
  ["Месяц 6","W-","{A} говорит, что половину надо переделать. {B} обижается, а через день соглашается.","Все видят, что что-то не так, и ждут, кто скажет.","F+"],
  ["Год","A+B+","{A} не даёт всё бросить. И не зря.","Решаете, что это было хобби. Хорошее хобби."]],
  e:["Про вас пишут статью. Фото неудачное, но вы его повесите в рамку.","Дело живёт. Денег пока на пиццу, зато на всех.","Закрылись через полгода. Логотип был отличный."]},
 {id:"lift",n:"Застряли в лифте",w:{calm:3,laugh:3,warm:2,space:1},k:[.57,.16],b:[
  ["Минута 1","T+","{A} нажимает все кнопки сразу.","Минуту все ждут, что лифт поедет сам."],
  ["Минута 5","C-","{A} уже прикидывает, на сколько хватит воздуха.","Паники нет. Есть лёгкое любопытство."],
  ["Минута 15","R+C+","{A} спокойно говорит с диспетчером и узнаёт, когда приедут.","Диспетчер говорит «ждите». Ждёте."],
  ["Минута 30","H+","{A} объявляет конкурс на лучший звук лифта. {B} побеждает.","Читаете вслух правила пользования лифтом. Неплохой слог.","I+H+"],
  ["Час 1","F+","{A} говорит вслух то, что давно держит в себе. Лифт слушает.","О чувствах никто не говорит. Зато о еде говорят все."],
  ["Час 2","B+","Двери открываются. {A} предлагает не выходить ещё минуту.","Двери открываются. Выходите быстрее, чем заходили."]],
  e:["Лучший вечер месяца прошёл между четвёртым и пятым этажом.","Нормально посидели. Домой пойдёте пешком.","Теперь у вас есть общая тайна и нелюбовь к лифтам."]},
 {id:"camp",n:"Поход с палатками",w:{plan:2,calm:2,loyal:2,care:1,start:1,tempo:2},k:[.614,.112],b:[
  ["Сборы","R+O+","{A} берёт аптечку, верёвку и лишний фонарик для тех, кто не взял.","Спичек нет ни у кого. Это выяснится вечером."],
  ["Тропа","T+","{A} уходит вперёд. {B} фотографирует каждый гриб.","Идёте так неспешно, что вас обгоняет ёж.","T-I+"],
  ["Развилка","R-T+","{A} чувствует, что налево. Налево болото. Красивое.","На развилке достаёте карту и идёте правильно."],
  ["Лагерь","A+O+","{A} ставит палатку по инструкции. Остаются две лишние детали.","Палатка стоит. Лучше её не трогать."],
  ["Костёр","I+H+","{A} рассказывает страшную историю, и {B} теперь не пойдёт за дровами.","Молча смотрите на огонь. Лучший разговор за год.","C-"],
  ["Ночь","C+B+","Снаружи кто-то шуршит. {A} идёт проверить. Это снова ёж.","Снаружи кто-то шуршит. До утра не спит никто."]],
  e:["Возвращаетесь грязные, счастливые и с датой следующего похода.","Вернулись. Комаров накормили, себя почти тоже.","В следующий раз поход будет до ближайшего кафе."]},
 {id:"quest",n:"Квест-комната",w:{ideas:2,plan:3,tempo:1,lead:2,calm:2,start:1},k:[.667,.12],b:[
  ["60 минут","T+","{A} дёргает всё, что не прибито. Один ящик открывается.","Сначала читаете правила. Все. До конца."],
  ["50 минут","R+","{A} складывает три подсказки и молча набирает код. Подходит.","Код подбираете с 0001."],
  ["35 минут","I+","{A} видит шифр в узоре ковра. Это просто ковёр.","Странных версий ни у кого нет. Жаль, одна бы пригодилась."],
  ["25 минут","A+W-","{A} раздаёт задания. {B} уже делает другое.","Все вежливо уступают друг другу единственный ключ.","O-"],
  ["10 минут","C-","{A} смотрит на таймер каждые семь секунд.","На таймер никто не смотрит. А зря."],
  ["1 минута","F+","{A} замечает то, мимо чего все прошли пять раз.","Последний замок открывается от отчаяния."]],
  e:["Вышли раньше времени и нашли ошибку в сценарии.","Вышли на последней минуте. Так даже интереснее.","Вас выпустил администратор. Очень вежливо."]},
 {id:"cook",n:"Готовим ужин",w:{order:2,laugh:1,warm:2,lead:2,ideas:1,plan:1,care:1},k:[.638,.12],b:[
  ["17:00","O+R+","{A} читает рецепт целиком, прежде чем начать.","Рецепт открываете, когда лук уже горит."],
  ["17:30","I+O-","{A} заменяет половину продуктов на «похожие».","Всё строго по рецепту. До грамма."],
  ["18:00","A+W-","{A} объясняет, как правильно резать. {B} режет как раньше.","Советов никто не даёт. Кухня не верит своему счастью.","O-W-"],
  ["18:40","T+C-","{A} открывает духовку каждые две минуты. Быстрее не становится.","Про духовку вспоминаете по запаху."],
  ["19:30","W+B+","{A} раскладывает на всех, а себе берёт подгоревший кусок.","Лучший кусок исчезает раньше, чем накрыли стол."],
  ["20:30","H+","{A} придумывает блюду название. Оно переживёт рецепт.","Едите молча. Значит, вкусно."]],
  e:["Рецепт просят все. Повторить его невозможно.","Съедобно, местами вкусно. Посуду мыть не вам. Или вам.","Пицца приехала через сорок минут. Тоже ужин."]}
];
const NICE=[[85,"Супер круто"],[70,"Круто"],[55,"Нормально, местами смешно"],[40,"На характере"],[0,"Лучше не надо. Но хочется"]],nice=v=>NICE.find(x=>v>=x[0])[1];
function scene(ms,S){
  const parts=Object.entries(S.w).map(([k,w])=>({k,w,v:NEED[k][0](ms)})),raw=parts.reduce((s,p)=>s+p.v*p.w,0)/parts.reduce((s,p)=>s+p.w,0);
  const good=[...parts].sort((a,b)=>b.v*b.w-a.v*a.w).filter(p=>p.v>.55).slice(0,3),bad=[...parts].sort((a,b)=>(1-b.v)*b.w-(1-a.v)*a.w).filter(p=>p.v<.5).slice(0,3);
  return{S,p:Math.round(lim(63+(raw-S.k[0])/S.k[1]*13,9,98)),raw,good,bad};
}
function story(ms,r){
  const used=new Map(),pick=(k,not)=>{const s=ms.filter(m=>m!==not).map(m=>[sc(m,k)-(used.get(m)||0)*.35,m,sc(m,k)]).sort((a,b)=>b[0]-a[0])[0];return s};
  return r.S.b.map(([t,k,yes,no,k2])=>{const a=pick(k),ok=a[2]>.45;if(!ok)return{t,x:no};used.set(a[1],(used.get(a[1])||0)+1);let b=null;if(k2){b=pick(k2,a[1])[1];used.set(b,(used.get(b)||0)+.5)}return{t,x:yes,A:a[1],B:b}});
}

// «кто из вас»: два вопроса на карточке, у каждого свои черты
const WHO=`O-T-|Кто проспит|O+T+|Кто разбудит остальных
O+B+|На кого можно положиться всегда|O-R-|Кто пообещает и забудет
O-|Кто потеряет ключи|O+F+|Кто знает, где они лежат
T+S-|Кто первым скажет «поехали»|T-C+|Кого придётся ждать у подъезда
B+W+|Кто приедет в три часа ночи|B-S+|Кто прочитает сообщение утром
H+T+|Кто рассмешит в самый неподходящий момент|H-|Кто скажет «а если серьёзно»
S-W+|Кто знает здесь всех|S+B-|Кто уйдёт не прощаясь
R+|У кого есть план Б, В и Г|R-T+|Кто купит билеты, не посмотрев дату
C+|Кому доверить красную кнопку|C-|Кто трижды проверит утюг
I+|Чья идея окажется самой безумной|I-R+|Кто спросит «а зачем»
F+|Кто заметит, что ты не в порядке|F-|Кто не заметит новую стрижку
W-|Кто скажет правду про твою причёску|W+|Кто скажет, что тебе очень идёт
M+|Кто скажет «всё получится», и все поверят|M-R+|Кто скажет «я же говорил»
A+|Чьё имя однажды узнают все|A-M+|Кому хорошо и без всяких побед
W+C+|Кто помирит поссорившихся|W-T+|Из-за кого они поссорились
F+M-|Кто заплачет на мультике|F-H+|Кто в этот момент пошутит
R-T+|Кто сделает татуировку на спор|R+O+|Кто прочитает договор целиком
H+O-|Кто опоздает с лучшей отговоркой|O+C-|Кто придёт за полчаса до начала
B-|Кто пропадёт на месяц и вернётся как ни в чём не бывало|B+F+|Кто напишет «как ты?» без повода
A+O+|Кто доведёт общее дело до конца|T+O-|Кто начнёт пять дел сразу
C-F+|Кто перечитает своё сообщение десять раз|O-H+|Кто отправит не в тот чат
S+|Кому лучше всех в выходной без людей|S-T+|Кто позовёт гостей в понедельник
I+H+|Кто придумает всем прозвища|O+W+|Кто помнит все дни рождения
O+C-|Кто возьмёт с собой воду, пластырь и дождевик|R-C+|Кто попросит всё это через час
A+W-|Кто выиграет любой спор|W+R-|Кто уступит, лишь бы не спорить
S-H+|Кто затеет караоке|S+C-|Кто спрячется от микрофона
R+A+|Кто не простит проигрыш в настолку|H+A-|Кто играет ради смеха
B+M-|Кто хранит старые переписки|B-T+|Кто удаляет чаты не глядя
I+S+|Кто может весь день молчать и быть счастливым|S-|Кто не выдержит и часа тишины
F+B+|Кто сохранит любой секрет|S-H+|Кто проболтается случайно
C+T-|Кто уснёт в самолёте до взлёта|T+C-|Кто встанет в проход, как только он сел
A+R+|Кто первым откроет своё дело|A-H+|Кто уволится, чтобы выспаться
W+O+|Кто накормит всех|O-A-|Кто съест последний кусок и не признается
I+M-|Кто напишет об этом песню|H+M+|Кто сделает из этого мем`.split("\n").map(l=>{const[a,q,b,p]=l.split("|");return[[a,q],[b,p]]});
const ladder=(ms,k)=>[...ms].map(m=>({m,v:sc(m,k)})).sort((a,b)=>b.v-a.v);
// сначала карточки, где ответ очевиден, и так, чтобы каждому досталось поровну
function whoCards(ms){
  const all=WHO.map(p=>p.map(([k,q])=>{const L=ladder(ms,k);return{k,q,L,m:L[0].m,gap:L[0].v-L[1].v}})),n=new Map(ms.map(m=>[m,0])),out=[];
  // второй ответ не должен повторять первый
  all.forEach(c=>{if(c[1].m===c[0].m){c[1].m=c[1].L[1].m;c[1].gap=.05}});
  while(all.length){all.sort((x,y)=>s(y)-s(x));const c=all.shift();c.forEach(q=>n.set(q.m,n.get(q.m)+1));out.push(c)}
  function s(c){return c.reduce((t,q)=>t+Math.min(1.2,q.gap)-n.get(q.m)*.55,0)}
  return out;
}

// стрелки: у каждой карты своё правило, от каждого уходит одна линия
const by=(m,L)=>{const a=L.map(([k,t])=>[sc(m,k),t]).sort((a,b)=>b[0]-a[0]),ok=a.filter(x=>x[0]>-.1);return ok.length?ok:a.slice(0,1)};
const TEACH=[["Не бежать, когда никто не гонится.","Делать сразу, а не думать неделю."],["Говорить «нет» без трёх извинений.","Говорить приятное вслух."],["Отпускать.","Не пропадать."],["Отдыхать без чувства вины.","Хотеть большего и не стыдиться."],["Доверять чутью.","Считать до покупки, а не после."],["Начинать разговор с незнакомцем.","Быть наедине с собой и не скучать."],["Жить дальше, когда план рухнул.","Заканчивать начатое."],["Говорить о важном без шуток.","Смеяться над собой."],["Не делать вид, что всё отлично.","Видеть хорошее раньше плохого."],["Замечать беду заранее.","Не спасать мир до завтрака."],["Доделывать, а не только мечтать.","Придумывать лишнее. Оно и пригодится."],["Не принимать всё на свой счёт.","Слышать то, что стоит за словами."]];
const LINES=[
 {id:"bond",n:"Связь",c:"#ff4c9a",t:"Чем толще линия, тем крепче связь. Нажми на линию или процент."},
 {id:"laugh",n:"Смех",c:"#ffd23e",t:"От кого каждый смеётся сильнее всего.",from:1,v:(a,b,f)=>a.z[7]+b.z[7]*.35+b.z[8]*.2+f.friend/60,x:a=>[["W-H+","Шутит едко и точно в цель."],["I+H+","Несёт чушь, от которой невозможно остановиться."],["C-H+","Паникует так смешно, что паника проходит."],["M+H+","Начинает смеяться раньше, чем дошутит."],["S+H+","Одна тихая реплика, и всё, до слёз."],["H-","Шутит раз в год. Зато попадает."]],top:"Главный источник смеха"},
 {id:"night",n:"Опора",c:"#56e4ff",t:"К кому каждый пойдёт, когда плохо.",v:(a,b,f)=>sc(b,"W+B+")*.8+sc(b,"C+F+")*.4+f.friend/28,to:1,x:(a,b)=>[["F+","Услышит то, что не сказано."],["C+","Рядом сразу становится тише."],["W-","Скажет прямо, и полегчает."],["H+","Через минуту уже смешно."],["B+","Просто приедет."],["R+","Разложит беду на три шага."]],top:"Сюда идут за поддержкой"},
 {id:"lure",n:"Авантюры",c:"#ff8a3c",t:"Кто кого втянет в историю.",from:1,v:(a,b)=>sc(a,"T+I+")*.8+sc(a,"S-")*.4+a.z[10]*b.z[10]*.15+a.z[0]*b.z[0]*.1,x:a=>[["T+","«Выходи, я внизу». И всё."],["I+","Звучит безумно. Отказаться не получается."],["S-","«Там будут все». Значит, и ты."],["R+","Приносит план, где место уже занято тобой."],["H+","«Будет смешно». Будет."],["T-S+","Зовёт раз в сезон, поэтому отказать нельзя."]],top:"Все истории начинаются здесь"},
 {id:"calm",n:"Тишина",c:"#7fe0b0",t:"Рядом с кем каждому спокойнее всего.",from:1,v:(a,b,f)=>a.z[9]*.9+a.z[1]*.4+f.friend/35,x:a=>[["C+","Говорит «разберёмся», и вы правда разбираетесь."],["O+","Раскладывает панику по пунктам."],["H+","Сбивает тревогу одной шуткой."],["W+","Обнимает раньше, чем спрашивает."],["C-","Садится рядом и волнуется за компанию. Помогает."],["F-","Спрашивает «и что?». Действительно, и что."]],top:"Главный источник спокойствия"},
 {id:"teach",n:"Уроки",c:"#b79bff",t:"Чему один может научить другого.",v:(a,b)=>Math.max(...a.z.map((x,i)=>Math.abs(x)>.6?Math.abs(x-b.z[i])*(Math.abs(x)>Math.abs(b.z[i])?1:.6):0)),top:"Больше всего уроков достаётся"},
 {id:"spark",n:"Искры",c:"#ff5a4a",t:"Где чаще всего заискрит и как это погасить."}
];
function arrows(ms,fit,L){
  const P=(a,b)=>fit.pairs.find(p=>p.a===a&&p.b===b||p.a===b&&p.b===a);
  if(L.id==="spark")return[...fit.pairs].map(p=>{const d=[0,1,4,5,6,7,9].map(i=>[Math.abs(p.a.z[i]-p.b.z[i])*(i===1||i===6?1.15:1),i]).sort((x,y)=>y[0]-x[0])[0];return{a:p.a,b:p.b,p,v:d[0]+(100-p.friend)/60,x:DIFF[d[1]]}}).sort((x,y)=>y.v-x.v).slice(0,Math.max(1,Math.min(ms.length,Math.ceil(fit.pairs.length*.6))));
  const said=new Map();
  return ms.map(me=>{
    const other=ms.filter(m=>m!==me).map(m=>[L.from?L.v(m,me,P(m,me)):L.v(me,m,P(me,m)),m]).sort((x,y)=>y[0]-x[0])[0][1],a=L.from?other:me,b=L.from?me:other;let x;
    if(L.id==="teach"){const i=[...Array(N).keys()].map(i=>[Math.abs(a.z[i]-b.z[i])*(Math.abs(a.z[i])>Math.abs(b.z[i])?1:.6)-(said.get(i)||0),i]).sort((p,q)=>q[0]-p[0])[0][1];said.set(i,(said.get(i)||0)+1.5);x=TEACH[i][a.z[i]>b.z[i]?1:0]}
    else{const t=by(L.to?b:a,L.x(a,b)).map(([v,t])=>[v-(said.get(t)||0),t]).sort((p,q)=>q[0]-p[0])[0][1];said.set(t,(said.get(t)||0)+1.4);x=t}
    return{a,b,p:P(a,b),x};
  });
}

// награды парочкам
const DUO=[
 ["Нельзя оставлять без присмотра","Через час у них есть план и билеты. Обратных билетов нет.",(a,b)=>Math.min(sc(a,"T+I+"),sc(b,"T+I+"))],
 ["Могут молчать часами","И обоим кажется, что вечер удался.",(a,b)=>Math.min(a.z[5],b.z[5])],
 ["Поспорят из-за посуды","Одному важно помыть сразу. Другой уверен, что она отмокает.",(a,b)=>Math.abs(a.z[6]-b.z[6])*.55],
 ["Смеются, а никто не понял над чем","Объяснить не могут. Пробовали, стало ещё смешнее.",(a,b)=>Math.min(a.z[7],b.z[7])],
 ["Приедут раньше скорой","Если беда, звоните кому угодно из них. Приедут оба.",(a,b)=>Math.min(sc(a,"B+W+"),sc(b,"B+W+"))],
 ["Будут спорить до утра","Оба правы. Оба это знают. Поэтому и не заканчивают.",(a,b)=>Math.min(sc(a,"W-A+"),sc(b,"W-A+"))+.4],
 ["Клуб «а вдруг»","Вдвоём у них продумано всё, включая метеорит.",(a,b)=>Math.min(-a.z[9],-b.z[9])],
 ["Ушли за водой и пропали","Встретили знакомых. Потом знакомых этих знакомых.",(a,b)=>Math.min(sc(a,"S-T+"),sc(b,"S-T+"))],
 ["Один придумал, другой сделал","Поодиночке это мечта и список дел. Вместе это готовая вещь.",(a,b)=>Math.max(Math.min(a.z[10],b.z[6]),Math.min(b.z[10],a.z[6]))],
 ["Плед и чай","Если грустно, садитесь между ними.",(a,b)=>Math.min(sc(a,"W+F+"),sc(b,"W+F+"))],
 ["Один газ, другой тормоз","Поэтому вы до сих пор целы.",(a,b)=>(Math.abs(a.z[0]-b.z[0])+Math.abs(a.z[4]-b.z[4]))*.32],
 ["Двое из ночной смены","После полуночи с ними говорят о настоящем.",(a,b)=>Math.min(-a.z[8],-b.z[8])],
 ["Сделают в срок","И за остальных тоже. Но припомнят.",(a,b)=>Math.min(sc(a,"O+A+"),sc(b,"O+A+"))],
 ["Солнце и плащ от дождя","Один видит радугу, другой заранее взял зонт.",(a,b)=>Math.abs(a.z[8]-b.z[8])*.5]
];
function duos(fit){
  const use=new Map(),out=[],all=DUO.map(d=>({d,L:fit.pairs.map(p=>[d[2](p.a,p.b),p]).sort((x,y)=>y[0]-x[0])})).sort((x,y)=>y.L[0][0]-x.L[0][0]);
  for(const x of all){const s=x.L.map(([v,p])=>[v-(use.get(p)||0)*.6,p,v]).sort((a,b)=>b[0]-a[0])[0];if(s[2]<.7)continue;use.set(s[1],(use.get(s[1])||0)+1);out.push({t:x.d[0],x:x.d[1],p:s[1]});if(out.length===8)break}
  return out;
}
// шуточная статистика
function numbers(ms){
  const n=ms.length,A=k=>mean(ms.map(m=>sc(m,k))),T=k=>Math.max(...ms.map(m=>sc(m,k))),pl=(v,a,b,c)=>[v.toLocaleString("ru-RU"),plural(v,a,b,c)],late=Math.round(ms.reduce((s,m)=>s+lim(9-sc(m,"O+")*8-sc(m,"T+")*2,0,40),0)),end=lim(22.5+A("S-")*1.3+A("T+")*.5+A("B+")*.5+n*.2,20.5,29),hh=Math.floor(end)%24,mm=Math.floor(end*2)%2?30:0;
  const q=(v,t)=>[v[0],v[1]+" "+t];
  return[
   q(pl(late,"минута","минуты","минут"),"вы опоздаете на встречу, если сложить всех"),
   q(pl(Math.round(lim(Math.exp(3.4+A("S-")*.45+A("H+")*.3)*n*.8,4,990)),"сообщение","сообщения","сообщений"),"в день будет в общем чате"),
   [Math.round(lim(46+A("O+")*15+T("O+R+")*7-(n-2)*5+A("B+")*6,4,97))+"%","шанс, что «надо бы встретиться» закончится встречей"],
   q(pl(Math.round(lim(24+A("W+")*9+A("C+")*6-sdev(ms.map(m=>m.z[0]))*6,2,70)),"минута","минуты","минут"),"до первого спора, куда пойти поесть"),
   [`${String(hh).padStart(2,"0")}:${String(mm).padStart(2,"0")}`,"закончится вечер, на который вышли «на часик»"],
   q(pl(Math.round(lim(n*.5-A("O+")*1.7*n*.5+.6,0,14)),"вещь","вещи","вещей"),"потеряете в одной поездке"),
   q(pl(Math.round(lim(5+A("H+")*5+A("I+")*3+A("B+")*2+n,1,40)),"шутка","шутки","шуток"),"поймёте только вы"),
   q(pl(Math.round(lim(3+A("C-")*3+A("F+")*2,0,14)*n/2),"раз","раза","раз"),"за вечер кто-то спросит «точно всё нормально?»"),
   q(pl(Math.round(lim(2.4+A("T-")*1.3+A("B+")+n*.4,1,11)),"раз","раза","раз"),"скажете «ну всё, идём», прежде чем выйти"),
   q(pl(Math.round(lim(2+T("S-F+")*3+A("B+")*2,0,20)),"голосовое","голосовых","голосовых"),"длиннее трёх минут придёт за неделю")];
}
// на ком всё держится: насколько слабее связи без каждого
const glue=(ms,fit)=>ms.map(m=>({m,d:fit.pairs.filter(p=>p.a===m||p.b===m).reduce((s,p)=>s+p.total,0)/(ms.length-1)})).sort((a,b)=>b.d-a.d);
function bestTrio(ms,fit){let b=null;for(let i=0;i<ms.length;i++)for(let j=i+1;j<ms.length;j++)for(let k=j+1;k<ms.length;k++){const t=[ms[i],ms[j],ms[k]],v=Math.round(mean(fit.pairs.filter(p=>t.includes(p.a)&&t.includes(p.b)).map(p=>p.total)));if(!b||v>b.v)b={t,v}}return b}
function missing(ms){
  const now=SCENES.map(S=>scene(ms,S)),have=new Set(ms.map(m=>m.h));let b=null;
  CHARS.forEach((c,h)=>{if(have.has(h))return;const x=[...ms,{h,z:c.s,name:c.n}],d=SCENES.map((S,i)=>{const r=scene(x,S);return[r.p-now[i].p,r,now[i]]}),v=mean(d.map(q=>q[0]));if(!b||v>b.v)b={c,v,up:d.sort((p,q)=>q[0]-p[0])[0]}});
  return b;
}

// места: все на одной шкале, у первого и последнего своя подпись
const PLACES=[
 ["Надёжность","O+B+","Сказано, значит сделано.","Обещает искренне. В этом вся беда."],
 ["Подъём утром","O+T+","Уже на ногах и уже бодро поёт.","Будильник слышат все, кроме хозяина."],
 ["Деньги","R+O+","Знает, сколько стоит всё, и помнит, кто кому должен.","Деньги были. Куда делись, загадка."],
 ["Драма","F+C-","Из лифта сделает сериал на три сезона.","Драма? Где? А, это."],
 ["Храбрость","C+T+","Сначала прыгнет, потом посмотрит вниз.","Подержит ваши куртки."],
 ["Ответы в чате","B+S-","Отвечает, пока ты ещё печатаешь.","Прочитает. Подумает. Забудет."],
 ["Секреты","F+S+","Сейф. С хорошей охраной.","Уже знают двое. По секрету."],
 ["Упрямство","A+W-","Спорит даже с навигатором.","«Как скажете». И правда как скажете."],
 ["Еда для всех","W+O+","С этим человеком никто не останется голодным.","Приносит с собой только аппетит."],
 ["Безумные идеи","I+T+","Каждая вторая фраза начинается с «а что если».","Голос разума. Иногда единственный."],
 ["Смех","H+","Смешит, даже когда просто читает меню.","Улыбнётся один раз. Но вы запомните."],
 ["Терпение","T-C+","Дождётся автобуса, который отменили.","Ждёт уже целую минуту. Невыносимо."]
];
const placePct=v=>Math.round(lim(50+v*17,5,99));
// то же о человеке со стороны: [сила −, сила +, обратная −, обратная +]
const ABOUT=[
["Не спешит и поэтому замечает больше остальных.","Начинает раньше, чем остальные договорились.","Собирается так долго, что можно успеть поесть.","Прибегает на финиш раньше, чем узнаёт, куда все шли."],
["Говорит правду, даже когда все вежливо кивают.","Рядом сразу тепло, даже если молчать.","Иногда правда прилетает раньше, чем «привет».","Терпит до последнего, а потом обижается сразу за всё."],
["Не держит и не давит. Рядом легко дышать.","Своих не бросает. Совсем.","Может исчезнуть на неделю и не понять, что такого.","Переживает, если вы не написали, что доехали."],
["Умеет радоваться тому, что уже есть.","Видит цель и идёт, даже когда скучно.","Хорошая возможность может пройти мимо под тёплый чай.","Отдыхает так же серьёзно, как работает."],
["Чует верный ход раньше, чем находит причину.","Считает на три шага вперёд.","Решает быстро, объясняет потом. Если вспомнит.","Может час выбирать чайник по отзывам."],
["Находит общий язык даже с автоответчиком.","Слушает так, что рядом хочется договорить.","В тишине начинает переставлять мебель.","Пропадает с вечеринки, и никто не видел когда."],
["Не теряется, когда всё пошло не так.","У этого человека всё на своих местах, и люди тоже.","Ключи, телефон и паспорт живут своей жизнью.","Чужой беспорядок ощущает физически."],
["С важным сюда можно прийти без опаски.","Из любой беды делает анекдот.","Шутку приходится объяснять. С примерами.","Шутит и там, где стоило помолчать."],
["Не врёт, что всё хорошо, и от этого легче.","Приносит с собой хорошую погоду.","Видит тучу там, где ещё только облачко.","Верит, что всё само наладится. Иногда зря."],
["Замечает проблему раньше, чем она случилась.","Когда всё горит, спрашивает, где вода.","Проверяет утюг из другого города.","Может спокойно проспать настоящую беду."],
["Стоит на земле. На такую опору можно поставить дом.","Видит то, чего ещё нет.","Странные идеи отменяет, не дослушав.","Может уйти в мысли и пропустить свою остановку."],
["Чужие слова отскакивают, и это бережёт нервы всем.","Слышит то, что вы не сказали.","Намёк поймёт, если его объяснить.","Одно слово может звенеть в голове неделю."]];

// ——— двор: сущности компании живут рядом и дурачатся ———
// Двигаются только transform и opacity. Когда двора не видно, всё стоит.
const FX={heart:'<path d="M12 21C5 15 2 12 2 8a5 5 0 0 1 10-2 5 5 0 0 1 10 2c0 4-3 7-10 13z" fill="#ff4c9a"/>',note:'<path d="M9 18V4l11-2v13" fill="none" stroke="#56e4ff" stroke-width="2.6"/><circle cx="6" cy="18" r="3.4" fill="#56e4ff"/><circle cx="17" cy="16" r="3.4" fill="#56e4ff"/>',bang:'<path d="M10 2h5l-1 13h-3zM10.5 18h4v4h-4z" fill="#ffd23e"/>',zzz:'<path d="M4 6h10L4 18h10M16 3h5l-5 6h5" fill="none" stroke="#c9c0f5" stroke-width="2.4"/>',star:'<path d="M12 1l3 8 8 3-8 3-3 8-3-8-8-3 8-3z" fill="#d7ff3e"/>',drop:'<path d="M12 2c5 7 7 10 7 13a7 7 0 0 1-14 0c0-3 2-6 7-13z" fill="#6fb6ff"/>',crumb:'<circle cx="12" cy="12" r="5" fill="#ffe2b8"/>',puff:'<circle cx="12" cy="12" r="8" fill="#8f80cf" opacity=".6"/>'};
// значок каждой стихии: им сущности обмениваются, когда встречаются
const EFX={fire:'<path d="M12 2c1 5 6 7 6 13a6 6 0 0 1-12 0c0-3 2-4 2-7 2 1 3 2 3 4 1-3 1-6 1-10z" fill="#ff7a2f"/>',storm:'<path d="M13 1L4 14h6l-1 9 10-14h-7z" fill="#b58cff"/>',light:'<circle cx="12" cy="12" r="5" fill="#ffd45e"/><path d="M12 1v4M12 19v4M1 12h4M19 12h4M4 4l3 3M17 17l3 3M20 4l-3 3M7 17l-3 3" stroke="#ffd45e" stroke-width="2.4"/>',water:'<path d="M12 2c5 7 7 10 7 13a7 7 0 0 1-14 0c0-3 2-6 7-13z" fill="#37b3e6"/>',stone:'<path d="M4 17l3-9 7-3 6 6-1 8H6z" fill="#c79a63"/>',ice:'<path d="M12 1v22M2.5 6.5l19 11M21.5 6.5l-19 11" stroke="#8fd8f5" stroke-width="2.6"/>',wind:'<path d="M2 9h12a4 4 0 1 0-4-4M2 14h16a4 4 0 1 1-4 4" fill="none" stroke="#7fd9b4" stroke-width="2.6"/>',void:'<path d="M12 0l2.5 9.5L24 12l-9.5 2.5L12 24l-2.5-9.5L0 12l9.5-2.5z" fill="#8a6bff"/>',gravity:'<circle cx="12" cy="12" r="6" fill="#ff7d9c"/><ellipse cx="12" cy="12" rx="11" ry="3.5" fill="none" stroke="#ffd0dc" stroke-width="1.8"/>'};
const THING={
 ball:'<svg viewBox="0 0 40 40"><circle cx="20" cy="20" r="18" fill="#ff4c9a"/><path d="M20 2a18 18 0 0 1 0 36c7-10 7-26 0-36zM3 14c10 6 24 6 34 0v12c-10-6-24-6-34 0z" fill="#fff" opacity=".85"/><circle cx="20" cy="20" r="18" fill="none" stroke="#170d3c" stroke-width="2"/></svg>',
 bun:'<svg viewBox="0 0 60 44"><path d="M4 34C4 14 18 4 30 4s26 10 26 30c0 5-6 8-26 8S4 39 4 34z" fill="#fff3df" stroke="#170d3c" stroke-width="2"/><path d="M30 6c-3 5-3 9 0 13M30 6c5 3 8 7 9 12M30 6c-5 3-8 7-9 12" fill="none" stroke="#e3b98a" stroke-width="2.5" stroke-linecap="round"/><circle cx="30" cy="8" r="3" fill="#ff4c9a"/></svg>',
 speaker:'<svg viewBox="0 0 44 60"><rect x="2" y="2" width="40" height="56" rx="6" fill="#241a4c" stroke="#d7ff3e" stroke-width="2.5"/><circle cx="22" cy="18" r="8" fill="#0c0922" stroke="#56e4ff" stroke-width="2.5"/><circle cx="22" cy="41" r="12" fill="#0c0922" stroke="#ff4c9a" stroke-width="2.5"/><circle cx="22" cy="41" r="4" fill="#ff4c9a"/></svg>',
 brolly:'<svg viewBox="0 0 120 90"><path d="M60 14v62a8 8 0 0 0 16 0" fill="none" stroke="#f4f1ff" stroke-width="4" stroke-linecap="round"/><path d="M4 52C6 22 32 8 60 8s54 14 56 44c-8-7-18-7-28 0-8-7-18-7-28 0-10-7-20-7-28 0-10-7-20-7-28 0z" fill="#d7ff3e" stroke="#170d3c" stroke-width="2.5"/></svg>',
 bush:'<svg viewBox="0 0 110 60"><path d="M6 58c-8-16 4-28 16-26C22 14 42 6 54 16c12-12 34-4 34 14 14-2 22 14 14 28z" fill="#1f8a5b" stroke="#0c2b22" stroke-width="2.5"/><g fill="#ff8fc4"><circle cx="30" cy="38" r="3.5"/><circle cx="56" cy="28" r="3.5"/><circle cx="80" cy="42" r="3.5"/></g></svg>',
 cat:'<svg viewBox="0 0 60 50"><path d="M14 48c-6-14 0-26 10-28L20 6l10 7h8l9-8-1 15c7 6 6 20 2 28z" fill="#0c0922" stroke="#ff4c9a" stroke-width="1.5"/><path d="M48 46c12 0 12-12 6-16" fill="none" stroke="#0c0922" stroke-width="5" stroke-linecap="round"/><circle cx="28" cy="24" r="3.5" fill="#d7ff3e"/><circle cx="40" cy="24" r="3.5" fill="#d7ff3e"/></svg>'};
const WISH=[["Чтобы никто никуда не спешил.","Чтобы завтра началось сегодня."],["Чтобы все говорили прямо.","Чтобы всем было тепло."],["Дорогу. И чтобы без вопросов.","Чтобы мы не потерялись."],["А мне и так хорошо.","Не скажу. Но вы увидите."],["Что-нибудь. Сюрприз!","Чтобы план сработал."],["Ещё больше гостей!","Один тихий вечер."],["Найти второй носок.","Чтобы все пришли вовремя."],["Это личное.","Такую же звезду, но с пультом."],["Чтобы ночь была длиннее.","Чтобы у всех сбылось!"],["Чтобы это была не комета.","Да всё уже есть."],["Новую крышу. Старая течёт.","Дракона. Маленького."],["Поесть.","Чтобы никто не грустил."]];
// что скажет, если нажать: по самой яркой черте, [минус, плюс]
const QUIP=[["Я не медленно. Я красиво.","Ну что, побежали?"],["Скажу честно. Садись.","Чай будешь?"],["Я скоро вернусь. Наверное.","Никуда без вас."],["Лежать тоже достижение.","А давайте на время?"],["Сердце сказало прыгать.","Высота прыжка рассчитана."],["О, люди! Ещё люди!","Я здесь, просто тихо."],["Где мой хвост? А, вот.","У меня тут всё по местам."],["Это был серьёзный прыжок.","Щекотно!"],["Красиво темнеет.","Какой хороший день!"],["А двор точно не упадёт?","Всё под контролем. Чьим-то."],["Это просто двор.","А если это палуба корабля?"],["Нормально всё.","Кто-то сейчас загрустил. Чувствую."]];
// кто кого: оценка пары, подпись, сама сценка
const SKITS=[
 {id:"ride",f:(a,b)=>sc(a,"T+H+")+sc(b,"C+")*.5,cap:"{A} запрыгивает на голову. {B} и ухом не ведёт.",async go(S,a,b){await S.near(a,b,120);await S.leap(a,b.x,S.h*.78,70);S.squash(b);S.say(a,"Отсюда видно всё!");await S.wait(1500);S.look(b,1);await S.wait(700);await S.wobble(a,b);S.look(b,0);await S.leap(a,b.x+S.side(a,b)*S.w*.95,0,30);S.fx(a,"puff",3);S.squash(a)}},
 {id:"chase",f:(a,b)=>sc(a,"T+")+sc(b,"T+")*.7+sc(b,"H+")*.4,cap:"{A} догоняет, {B} убегает. Зачем, уже никто не помнит.",async go(S,a,b){S.say(b,"Не поймаешь!");await S.wait(700);const l=S.w*.6,r=S.W-S.w*.6;let to=b.x<S.W/2?r:l;for(let i=0;i<3;i++){const p=S.run(b,to,900);await S.wait(170);await S.run(a,to+(to===r?-1:1)*S.w*.8,900);await p;to=to===r?l:r}S.fx(a,"drop",2);S.say(a,"Перерыв.");S.squash(b);await S.wait(1300)}},
 {id:"joke",f:(a,b)=>sc(a,"H+")*1.2+sc(b,"M+H+")*.6,cap:"{A} шутит. {B} сейчас упадёт от смеха.",async go(S,a,b){await S.near(a,b,30);S.look(a,2);S.say(a,["Заходит кот в интернет…","И тут я понимаю: это не мой зонт!","А он ей: «Мяу». Представляете?"][S.turn%3]);await S.wait(1700);S.look(b,1);S.fx(b,"note",4);await Promise.all([S.laugh(b,6),S.laugh(a,3)]);await S.roll(b);S.look(a,0);S.look(b,0)}},
 {id:"five",f:(a,b)=>2.2-Math.abs(a.z[0]-b.z[0])*.6+sc(b,"W+")*.3,cap:"{A} и {B}: «Дай пять!» С первого раза мимо.",async go(S,a,b){await S.near(a,b,34);await Promise.all([S.leap(a,a.x+S.side(b,a)*14,0,60),S.leap(b,b.x+S.side(a,b)*14,0,90)]);S.say(b,"Ещё раз!");await S.wait(900);const p=S.calm(Promise.all([S.leap(a,a.x,0,96),S.leap(b,b.x,0,96)]));await S.wait(260);S.fx(a,"star",6,S.side(b,a)*S.w*.4);await p}},
 {id:"wake",f:(a,b)=>sc(b,"T-O-")+sc(a,"T+")*.7,cap:"{B} спит. {A} знает, что делать.",async go(S,a,b){S.look(b,1);S.fx(b,"zzz",2);await S.wait(1200);S.fx(b,"zzz",2);await S.near(a,b,40);for(let i=0;i<3;i++){await S.leap(a,a.x,0,40+i*26);S.squash(a);S.jolt(b,8+i*8)}S.look(b,2);S.fx(b,"bang",1);S.say(b,"Я не сплю!");await S.wait(1400);S.look(b,0)}},
 {id:"boo",f:(a,b)=>sc(a,"H+T+")*.8-b.z[9],cap:"{A} подкрадывается. {B} пока не знает.",async go(S,a,b){S.face(b,S.side(a,b)*-1);await S.run(a,b.x+S.side(b,a)*-S.w*.9,1700,true);S.say(a,"БУ!");S.fx(b,"bang",3);S.look(b,2);await S.leap(b,b.x+S.side(a,b)*50,0,130);S.squash(b);S.laugh(a,4);await S.wait(900);S.toward(b,a);S.look(b,0);S.say(b,"Очень смешно.");await S.wait(1200)}},
 {id:"argue",f:(a,b)=>sc(a,"W-A+")+sc(b,"W-A+")+.6,cap:"{A} и {B} выясняют, кто выше.",async go(S,a,b){await S.near(a,b,16);for(let i=0;i<3;i++){S.fx(a,"bang",1);await S.leap(a,a.x,0,46+i*18);S.fx(b,"bang",1);await S.leap(b,b.x,0,56+i*18)}const c=S.other(a,b,"W+C+");if(c){await S.run(c,(a.x+b.x)/2,900);S.jolt(a,10);S.jolt(b,10);S.say(c,"Одинаковые. Идём есть.")}else S.say(b,"Ладно. Ничья.");await S.wait(1500);S.fx(c||a,"heart",3)}},
 {id:"comfort",f:(a,b)=>-b.z[8]+sc(a,"W+F+")*.8,cap:"{B} грустит. {A} просто садится рядом.",async go(S,a,b){S.look(b,1);S.fx(b,"drop",2);await S.wait(900);await S.near(a,b,6);S.lean(a,S.side(b,a)*7);S.lean(b,S.side(a,b)*7);await S.wait(700);S.fx(b,"heart",3);S.look(b,2);S.say(b,"Спасибо.");await S.wait(1500);S.lean(a,0);S.lean(b,0);S.look(b,0)}},
 {id:"late",f:(a,b)=>sc(a,"O-")*1.2+sc(b,"O+")*.6,cap:"{A} «уже почти на месте». {B} смотрит на часы.",async go(S,a,b){const x=a.x,e=x<S.W/2?-S.w:S.W+S.w;await S.run(a,e,700);S.look(b,2);S.say(b,"И где?");await S.wait(1500);S.look(b,1);await S.wait(900);await S.run(a,x,900);S.fx(a,"puff",4);S.say(a,"Пробки! Во дворе!");S.look(b,0);await S.wait(1500)}},
 {id:"over",f:(a,b)=>sc(a,"T+S-")*1.1,all:1,cap:"{A} прыгает через всех подряд.",async go(S,a){const r=S.L.filter(x=>x!==a).sort((p,q)=>p.x-q.x);await S.run(a,S.w*.45,600);for(const o of r){S.look(o,2);await S.leap(a,Math.min(S.W-S.w*.5,o.x+S.w*.55),0,S.h*1.15,440);S.squash(o);S.fx(a,"star",1)}S.say(a,"Ещё круг?");await S.wait(1200);r.forEach(o=>S.look(o,0))}},
 {id:"tower",f:(a,b)=>sc(a,"C+B+")*.7+sc(b,"T+H+")*.7+.7,all:1,cap:"Башня! Внизу {A}, на самом верху {B}.",async go(S,a,b){const mid=S.L.filter(x=>x!==a&&x!==b).slice(0,S.L.length>4?1:2),t=[a,...mid,b],X=S.W/2;await S.run(a,X,700);const st=S.h*Math.min(.62,(S.H-S.h-34)/(S.h*(t.length-1||1)));for(let i=1;i<t.length;i++){await S.leap(t[i],X,st*i,46,520);t.slice(0,i).forEach(x=>S.squash(x))}S.say(b,"Не дышите.");await Promise.all(t.map((x,i)=>S.sway(x,i*3)));const n=t.length;await Promise.all(t.map((x,i)=>i?S.leap(x,S.lim(X+(i%2?1:-1)*S.w*(.7+i*.25)),0,24,560):S.wait(500)));t.forEach(x=>{S.fx(x,"puff",2);S.squash(x)});S.say(a,"Две секунды. Рекорд!");await S.wait(1400)}},
 {id:"wave",f:(a,b)=>.9+sc(b,"T-")*.5,all:1,cap:"Все делают волну. {B}, как всегда, чуть позже.",async go(S,a,b){const o=[...S.L].sort((p,q)=>p.x-q.x);for(let k=0;k<2;k++){for(const x of o)if(x!==b){S.leap(x,x.x,0,62,480);await S.wait(150)}await S.wait(380);await S.leap(b,b.x,0,62,480)}S.fx(b,"note",3);S.say(b,"А я с вами!");await S.wait(1100)}}
];
// встреча двух стихий: у каждой пары стихий своя подпись
const elPair=(a,b)=>{const [p,q]=[a,b].map(x=>ELS.indexOf(elOf(ent(x.m)))).sort((x,y)=>x-y);return PAIRS[ELS[p][0]+"+"+ELS[q][0]]};
const CHEM={id:"chem",cap:"",async go(S,a,b){const A=ent(a.m).el,B=ent(b.m).el;await S.near(a,b,44);S.fx(a,A,5,0,EFX);await S.jolt(a,18);S.fx(b,B,5,0,EFX);await S.jolt(b,18);await Promise.all([S.leap(a,a.x,0,84),S.leap(b,b.x,0,84),S.wait(230).then(()=>{const m=S.side(a,b)*S.w*.5;S.fx(a,A,4,m,EFX);S.fx(b,B,4,-m,EFX)})]);const v=pairFit(a.m,b.m).total;await S.wait(300);if(v>=70){S.fx(a,"heart",3);S.fx(b,"heart",3);S.say(b,"Мы сработаемся.")}else if(v>=56){S.look(a,2);S.look(b,2);S.fx(a,"star",3);S.say(b,"Интересно с тобой.")}else{S.fx(a,"bang",2);S.fx(b,"bang",2);S.say(b,"Ты всегда так?")}await S.wait(1900)}};
const most=(L,k,not=[])=>L.filter(x=>!not.includes(x)).sort((a,b)=>sc(b,k)-sc(a,k))[0];
const TOYS=[
 {id:"ball",n:"Мяч",i:"ball",async go(S){
   const L=S.L,go=most(L,"T+H+"),shy=L.length>2?most(L,"T-C-",[go]):null,b=S.thing("ball",.36);let cur=go;
   S.tell("{A} первым делом бежит за мячом."+(shy?" {B} болеет сидя.":""),go,shy);
   await b.fly(S.lim(go.x),0,S.H*.6,600,-S.w,S.H*.7);await S.run(go,b.x-S.w*.3,420);
   if(shy)S.say(shy,"Я лучше тут.");
   for(let i=0;i<Math.min(6,L.length+3);i++){const to=L.filter(x=>x!==cur&&x!==shy)[i%Math.max(1,L.length-(shy?2:1))]||cur;S.jolt(cur,14);S.fx(cur,"star",1);if(to===cur){await b.fly(b.x,0,S.h*1.5,700);continue}await b.fly(to.x,S.h*.72,S.h*.9,560);S.squash(to);if(i%2)S.laugh(to,1).catch(()=>{});await b.fly(to.x+S.side(cur,to)*S.w*.34,0,20,240);S.toward(to,cur);cur=to}
   S.say(cur,"Ой.");await b.fly(S.W+80,S.h*2,S.h,900);S.L.forEach(x=>S.look(x,2));await S.wait(500);S.say(most(L,"O+",[cur])||cur,"И кто пойдёт за мячом?");await S.wait(1700)}},
 {id:"bun",n:"Еда",i:"bun",async go(S){
   const L=S.L,fast=most(L,"T+O-"),kind=L.length>1?most(L,"W+O+",[fast]):fast,b=S.thing("bun",.62);
   S.tell(L.length>1?"{A} прибегает к еде раньше всех. {B} следит, чтобы хватило каждому.":"{A} и целый пирожок. Идеальный вечер.",fast,kind);
   await b.fly(S.W/2,0,30,700,S.W/2,S.H+60);S.L.forEach(x=>S.look(x,2));await S.run(fast,S.W/2-S.w*.72,480);S.say(fast,"Моё!");await S.wait(900);
   if(kind!==fast){await S.run(kind,S.W/2+S.w*.72,700);S.say(kind,"Делим на всех.");await S.wait(1300)}
   b.gone();for(const x of L){S.look(x,1);S.fx(x,"crumb",3);S.jolt(x,8)}await S.wait(700);L.forEach(x=>S.fx(x,"heart",1));const last=most(L,"T-",[fast,kind]);if(last){await S.wait(500);S.look(last,2);S.say(last,"А добавка будет?")}await S.wait(1600);L.forEach(x=>S.look(x,0))}},
 {id:"music",n:"Музыка",i:"speaker",async go(S){
   const L=S.L,star=most(L,"S-H+"),calm=L.length>1?most(L,"S+",[star]):null,b=S.thing("speaker",1.15,5);
   S.tell("{A} танцует так, будто никто не смотрит."+(calm?" {B} качается в своём ритме.":""),star,calm);
   await b.fly(S.W/2,0,20,420,S.W/2,S.H*.8);S.box.classList.add("disco");S.say(star,"Это моя песня!");
   const p=L.map((x,i)=>{const t=460-Math.max(-2,Math.min(2,x.z[0]))*60;S.fx(x,"note",2);
     if(sc(x,"S+")>.7){S.look(x,1);return S.dance(x,[{transform:"rotate(-6deg)"},{transform:"rotate(6deg)"},{transform:"rotate(-6deg)"}],t*3,2)}
     if(sc(x,"H+")>.6)return S.dance(x,[{transform:"scaleX(1)"},{transform:"translateY(-24px) scaleX(-1)"},{transform:"scaleX(1)"}],t*1.3,6);
     return S.dance(x,[{transform:"translate(-7px,0) rotate(-7deg)"},{transform:"translateY(-15px)"},{transform:"translate(7px,0) rotate(7deg)"},{transform:"translateY(-15px)"},{transform:"translate(-7px,0) rotate(-7deg)"}],t*2,3)});p.forEach(x=>x.catch(()=>{}));
   for(let i=0;i<4;i++){await S.wait(850);S.fx(L[(i*2)%L.length],"note",2);b.beat()}await Promise.all(p);S.box.classList.remove("disco");L.forEach(x=>S.look(x,0));await S.wait(300)}},
 {id:"rain",n:"Дождь",i:"brolly",async go(S){
   const L=S.L,own=most(L,"O+R+"),wild=L.length>1?most(L,"H+T+",[own]):null,wet=L.filter(x=>x!==own&&x!==wild);
   S.tell(wild?"{A} всегда носит с собой зонт. {B} прыгает по лужам.":"{A} всегда носит с собой зонт.",own,wild);
   S.box.classList.add("rainy");await S.wait(500);const u=S.wear(own,"brolly");S.say(own,"Ко мне, у меня зонт!",S.h*.72);
   await Promise.all(wet.slice(0,2).map((x,i)=>S.run(x,own.x+(i?-1:1)*S.w*.42,700)));wet.slice(0,2).forEach(x=>S.fx(x,"heart",1));
   if(wild)for(let i=0;i<4;i++){await S.leap(wild,S.lim(wild.x+(i%2?-1:1)*S.w*.5),0,56,430);S.squash(wild);S.fx(wild,"drop",4)}else await S.wait(1800);
   if(wild)S.say(wild,"Тёплая!");await S.wait(1300);u.remove();S.box.classList.remove("rainy");await S.wait(300)}},
 {id:"noise",n:"Шорох",i:"bush",async go(S){
   const L=S.L,brave=most(L,"C+T+"),fear=L.length>1?most(L,"C-",[brave]):null,X=S.W-S.w*.45,b=S.thing("bush",1.05);
   S.tell(fear?"В кустах кто-то есть. {A} идёт проверить, {B} прячется за спинами.":"В кустах кто-то есть. {A} идёт проверить.",brave,fear);
   await b.fly(X,0,0,10,X,0);b.beat();await S.wait(350);L.forEach(x=>{S.look(x,2);S.face(x,1)});b.beat();if(fear){S.fx(fear,"bang",2);const d=L.filter(x=>x!==fear&&x!==brave).sort((p,q)=>p.x-q.x)[0];fear.node.style.zIndex=5;await S.run(fear,(d?d.x:brave.x)-S.w*.3,520);S.say(fear,"Это точно не ветер.");fear.node.classList.remove("on")}
   await S.wait(900);await S.run(brave,X-S.w*.95,1500,true);b.beat();await S.wait(500);const c=S.thing("cat",.62);await c.fly(X-S.w*.3,0,S.h*.9,520,X,10);S.squash(brave);S.say(brave,"Это просто кот!");L.forEach(x=>{S.look(x,0);S.fx(x,"heart",1)});await S.wait(1500);await c.fly(-60,0,16,1500);S.say(most(L,"W+",[brave])||brave,"Приходи ещё!");await S.wait(1200)}},
 {id:"star",n:"Звезда",i:null,async go(S){
   const L=S.L;S.tell("Падает звезда. Все загадывают желание, и каждый своё.");S.comet();await S.wait(700);for(const x of L)S.look(x,1);await S.wait(700);
   for(const x of [...L].sort((p,q)=>p.x-q.x)){const i=[...Array(N).keys()].sort((p,q)=>Math.abs(x.z[q])-Math.abs(x.z[p]))[0];S.look(x,2);S.say(x,WISH[i][x.z[i]>0?1:0]);S.fx(x,"star",2);await S.wait(1500)}L.forEach(x=>S.look(x,0))}}
];
function yard(ms){
  const cap=el("p",{className:"ycap","aria-live":"off"},ms.length>1?"Нажми на кого-нибудь, подбрось пальцем или дай им вещь снизу.":"Пока здесь тихо. Позови кого-нибудь."),toys=el("div",{className:"toys"}),count=el("small",{className:"ycount"}),box=el("div",{className:"yard"+(ms.length>6?" many crowd":ms.length>4?" many":ms.length<4?" few":"")}),more=ms.length>1?btn("link","Ещё сценку",()=>{skip()}):null,wrap=el("div",{className:"ywrap"},box,toys,el("div",{className:"yfoot"},cap,el("div",{className:"yside"},more,count)));
  box.innerHTML=`<div class="ysky"></div><picture><source media="(max-width:600px)" srcset="bg/city-m.webp"><img class="ycity" src="bg/city.webp" alt="" decoding="async"></picture><div class="ylights"></div><i class="petal"></i><i class="petal"></i><i class="petal"></i><i class="petal"></i><i class="petal"></i><div class="yrain"></div>`;
  const S={L:[],turn:0,W:0,H:0,w:90,h:90},E="cubic-bezier(.3,0,.3,1)";let dead=false,seen=false,cut=0,next=null,sel=null,order=[],n=0,bag=[],hold=null;const wakes=new Set(),halt=()=>{cut=1;[...wakes].forEach(f=>f());S.L.forEach(x=>x.node.getAnimations({subtree:true}).forEach(k=>k instanceof CSSAnimation||k.cancel()));bag.forEach(e=>e.getAnimations().forEach(k=>k.cancel()))};
  class Stop extends Error{}
  const live=()=>{if(hold||dead||!box.isConnected&&S.on)throw new Stop();if(cut)throw new Stop()};
  const anim=async(node,kf,o)=>{live();if(RM)return;const A=node.animate(kf,{easing:"linear",...o});await A.finished.catch(()=>{});live()};
  const put=a=>{a.node.style.transform=`translate3d(${a.x.toFixed(1)}px,${(-a.y).toFixed(1)}px,0)`};
  S.lim=x=>Math.max(S.w*.5,Math.min(S.W-S.w*.5,x));S.wait=async t=>{live();await new Promise(r=>{const f=()=>{clearTimeout(k);wakes.delete(f);r()},k=setTimeout(f,RM?Math.min(t,300):t);wakes.add(f)});live()};
  S.up=a=>a.node.classList.contains("back")&&!a.node.matches(".on,.held")?S.H*.17:0;S.side=(a,b)=>a.x<=b.x?1:-1; // куда b стоит от a
  S.face=(a,d)=>{a.d=d;a.spr.style.transform=`scaleX(${d>0?-1:1})`};S.toward=(a,b)=>S.face(a,S.side(a,b));S.look=(a,f)=>{a.spr.style.backgroundPositionX=f*50+"%"};
  S.lean=(a,d)=>{a.sq.style.transform=d?`rotate(${d}deg)`:""};
  S.squash=a=>anim(a.sq,[{transform:"scale(1,1)"},{transform:"scale(1.18,.78)"},{transform:"scale(.94,1.08)"},{transform:"scale(1,1)"}],{duration:380,easing:"ease-out"}).catch(()=>{});
  S.jolt=(a,h)=>anim(a.sq,[{transform:"none"},{transform:`translateY(${-h}px) rotate(4deg)`},{transform:"none"}],{duration:240}).catch(()=>{});
  S.laugh=(a,k)=>anim(a.sq,[{transform:"none"},{transform:"translateY(-7px) rotate(-4deg)"},{transform:"none"},{transform:"translateY(-7px) rotate(4deg)"},{transform:"none"}],{duration:340,iterations:k});
  S.roll=a=>anim(a.sq,[{transform:"none"},{transform:"rotate(80deg) translateY(-6px)"},{transform:"rotate(76deg)"},{transform:"rotate(84deg)"},{transform:"rotate(80deg)"},{transform:"none"}],{duration:1500,easing:"ease-in-out"});
  S.sway=(a,d)=>anim(a.node,[-1,1,-1.6,1.6,0].map(k=>({transform:`translate3d(${a.x+k*d}px,${-a.y}px,0)`})),{duration:1900,easing:"ease-in-out"});
  S.wobble=(a,b)=>Promise.all([S.laugh(a,2),anim(b.sq,[{transform:"none"},{transform:"rotate(5deg)"},{transform:"rotate(-5deg)"},{transform:"none"}],{duration:680})]);
  S.run=async(a,x,ms,slow)=>{x=x<0||x>S.W?x:S.lim(x);const from=a.x;if(Math.abs(x-from)<4)return;S.face(a,x>from?1:-1);const k=Math.max(1,Math.round(ms/(slow?420:210)));a.x=x;put(a);
    anim(a.sq,[{transform:"none"},{transform:`translateY(${slow?-3:-11}px) rotate(${slow?2:-6}deg)`},{transform:"none"}],{duration:ms/k,iterations:k}).catch(()=>{});await anim(a.node,[{transform:`translate3d(${from}px,${-a.y}px,0)`},{transform:`translate3d(${x}px,${-a.y}px,0)`}],{duration:ms,easing:slow?"linear":E})};
  S.leap=async(a,x,y,h,ms=520)=>{const x0=a.x,y0=a.y,K=[],pk=Math.max(y0,y)+h-Math.min(y0,y)*0;if(Math.abs(x-x0)>6)S.face(a,x>x0?1:-1);for(let i=0;i<=14;i++){const t=i/14,b=4*t*(1-t);K.push({transform:`translate3d(${(x0+(x-x0)*t).toFixed(1)}px,${(-(y0+(y-y0)*t+(pk-Math.max(y0,y))*b)).toFixed(1)}px,0)`})}a.x=x;a.y=y;a.node.style.zIndex=y?20+Math.round(y):a.zb||10;put(a);await anim(a.node,K,{duration:ms})};
  S.near=async(a,b,gap)=>{const d=S.side(a,b);let x=b.x-d*(S.w*.82+gap);if(x<S.w*.45||x>S.W-S.w*.45){const nx=S.lim(x);await S.run(b,S.lim(nx+d*(S.w*.82+gap)),500);x=nx}if(Math.abs(x-a.x)>10)await S.run(a,x,Math.max(420,Math.min(1200,Math.abs(x-a.x)*3.2)));S.toward(a,b);S.toward(b,a)};
  S.other=(a,b,k)=>S.L.filter(x=>x!==a&&x!==b).sort((p,q)=>sc(q,k)-sc(p,k))[0];
  S.say=(a,t,lift=0)=>{a.bub?.remove();const b=el("div",{className:"ybub"},t);a.bub=b;box.append(b);const w=b.offsetWidth,x=Math.max(6,Math.min(S.W-w-6,a.x-w/2));b.style.left=x+"px";b.style.bottom=Math.min(S.H-b.offsetHeight-6,S.fl+a.y+S.up(a)+S.h+8+lift)+"px";box.querySelectorAll(".ybub").forEach(o=>{if(o===b)return;const p=o.getBoundingClientRect(),q=b.getBoundingClientRect();if(p.left<q.right&&q.left<p.right&&p.top<q.bottom&&q.top<p.bottom)o.remove()});b.style.setProperty("--p",Math.max(12,Math.min(w-12,a.x-x))+"px");setTimeout(()=>b.remove(),1700)};
  S.box=box;S.fx=(a,k,c,dx=0,set=FX)=>{if(RM)return;for(let i=0;i<c;i++){const p=el("i",{className:"yfx"});p.innerHTML=`<svg viewBox="0 0 24 24">${set[k]}</svg>`;p.style.left=a.x+dx+"px";p.style.bottom=S.fl+a.y+S.up(a)+(k==="puff"?0:S.h*.7)+"px";box.append(p);const s=(i-(c-1)/2)*26,up=k==="puff"?10:44+i%3*14;p.animate([{transform:"translate(-50%,0) scale(.3)",opacity:0},{transform:`translate(calc(-50% + ${s*.6}px),${-up*.6}px) scale(1)`,opacity:1,offset:.35},{transform:`translate(calc(-50% + ${s}px),${-up}px) scale(.9)`,opacity:0}],{duration:1100+i*90,delay:i*90,easing:"ease-out",fill:"backwards"}).finished.catch(()=>{}).then(()=>p.remove())}};
  S.tell=(t,a,b)=>caption(t,a,b);
  S.dance=(x,kf,ms,n)=>anim(x.sq,kf,{duration:ms,iterations:n,easing:"ease-in-out"});
  S.wear=(a,k)=>{const e=el("i",{className:"ywear"});e.innerHTML=THING[k];a.node.append(e);bag.push(e);return e};
  S.comet=()=>{const e=el("i",{className:"ycomet"});box.append(e);setTimeout(()=>e.remove(),1500)};
  // вещь: летит по дуге в точку x на высоту y
  S.thing=(k,size,z)=>{const e=el("i",{className:"ything"});if(z)e.style.zIndex=z;e.innerHTML=THING[k];e.style.width=S.w*size+"px";box.append(e);bag.push(e);const o={x:0,y:0,gone:()=>e.remove(),beat:()=>{if(!RM)e.firstChild.animate([{transform:"none"},{transform:"scale(1.12,.9)"},{transform:"scale(.95,1.08)"},{transform:"none"}],{duration:320})}};
    o.fly=async(x,y,h,ms,x0=o.x,y0=o.y)=>{const K=[],pk=h;for(let i=0;i<=14;i++){const t=i/14;K.push({transform:`translate3d(${(x0+(x-x0)*t).toFixed(1)}px,${(-(y0+(y-y0)*t+pk*4*t*(1-t))).toFixed(1)}px,0) translateX(-50%) rotate(${k==="ball"?Math.round((x-x0)*t*1.5):0}deg)`})}o.x=x;o.y=y;e.style.transform=K[14].transform;await anim(e,K,{duration:ms})};return o};
  // прерванная сценка не должна сыпать ошибками: у каждого движения есть тихий конец
  S.calm=p=>{p.catch(()=>{});return p};for(const k of ["wait","run","leap","roll","sway","laugh","wobble","dance","near"]){const f=S[k];S[k]=(...a)=>S.calm(f(...a))}
  const homes=()=>S.L.map((_,i)=>S.L.length>6?S.W*(.09+.82*i/(S.L.length-1)):S.W*(i+.5)/S.L.length);
  const measure=()=>{S.W=box.clientWidth;S.H=box.clientHeight;S.w=S.h=S.L[0].node.offsetWidth;S.fl=parseFloat(getComputedStyle(S.L[0].node).bottom)||30};
  const settle=async()=>{const h=homes();await Promise.all(S.L.map(async(a,i)=>{a.y=0;a.node.style.zIndex=a.zb||10;S.look(a,0);S.lean(a,0);if(Math.abs(a.x-h[i])>6)await S.run(a,h[i],520);S.face(a,a.x<S.W/2?1:-1)}))};
  // кому какая сценка подходит: лучшая пара, но так, чтобы участвовали все
  const plan=()=>{const used=new Map();order=SKITS.filter(s=>S.L.length>1&&(S.L.length>2||!["over","tower"].includes(s.id))).map(s=>{let b=null;for(const x of S.L)for(const y of S.L)if(x!==y){const v=s.f(x,y)-(used.get(x)||0)*.7-(used.get(y)||0)*.7;if(!b||v>b.v)b={v,x,y,s}}used.set(b.x,(used.get(b.x)||0)+1);used.set(b.y,(used.get(b.y)||0)+1);return b});const k=seedOf(ms);order=order.map((o,i)=>[hashOf(k+o.s.id),o]).sort((a,b)=>a[0]-b[0]).map(x=>x[1])};
  function skip(){halt();sel=null}
  // сколько сценок компания уже показала
  const all=[...SKITS.filter(s=>ms.length>1&&(ms.length>2||!["over","tower"].includes(s.id))),...(ms.length>1?[CHEM]:[]),...TOYS].map(s=>s.id),had=new Set((mem.get("nq_yard")||[]).filter(x=>all.includes(x)));
  const mark=id=>{const k=had.size;had.add(id);if(had.size!==k)mem.set("nq_yard",[...new Set([...(mem.get("nq_yard")||[]),id])]);count.textContent=had.size>=all.length?`Вы видели все ${all.length} сценок`:`Сценки: ${had.size} из ${all.length}`};
  const tidy=()=>{bag.splice(0).forEach(e=>e.remove());box.classList.remove("rainy","disco")};
  const caption=(t,a,b)=>{S.L.forEach(q=>{const on=q===a||q===b;q.zb=on?16:q.bk?8:10;q.node.style.zIndex=q.zb;q.node.classList.toggle("on",on)});cap.replaceChildren(...tell(t,a&&a.m,b&&b.m))};
  const idle=async()=>{for(let i=0;i<9;i++){if(next||cut)break;const a=S.L[(S.turn*3+i*5)%S.L.length];if(i%3===1){S.look(a,1);setTimeout(()=>S.look(a,0),160)}await S.wait(170)}};
  async function loop(){
    if(S.on)return;S.on=true;measure();homes().forEach((x,i)=>{const a=S.L[i];a.x=x;put(a);S.face(a,x<S.W/2?1:-1)});if(S.L.length>1)plan();
    while(!dead&&box.isConnected){
      if(hold||toss||!seen||document.hidden||document.querySelector(".v3,.modal")){await new Promise(r=>setTimeout(r,hold?80:400));continue}
      tidy();try{cut=0;await settle();await idle();let o=next;next=null;if(!o){if(!order.length){await S.wait(600);continue}o=order[n++%order.length]}S.turn++;mark(o.s.id);if(o.s===CHEM)cap.replaceChildren(el("b",{},`${who(o.x.m)} и ${who(o.y.m)}, ${pairFit(o.x.m,o.y.m).total}%. `),elPair(o.x,o.y)),S.L.forEach(q=>q.node.classList.toggle("on",q===o.x||q===o.y));else if(o.s.cap)caption(o.s.cap,o.x,o.y);await S.wait(350);await o.s.go(S,o.x,o.y);await S.wait(500)}
      catch(e){if(!(e instanceof Stop)){console.error(e);await new Promise(r=>setTimeout(r,1500))}else S.L.forEach(a=>{if(a===hold)return;a.sq.getAnimations().forEach(x=>x.cancel());a.y=0;a.x=Math.max(0,Math.min(S.W,a.x));put(a)})}
    }
  }
  const tap=a=>{
    if(!S.on||hold||toss||Date.now()-(a.skip||0)<400)return;const i=[...Array(N).keys()].sort((p,q)=>Math.abs(a.z[q])-Math.abs(a.z[p]))[S.turn%2];
    if(!RM)a.tap.animate([{transform:"none"},{transform:"translateY(-26px) scale(.96,1.06)"},{transform:"none"}],{duration:420,easing:"ease-out"});
    if(sel&&sel.a!==a&&Date.now()-sel.t<6000){const x=sel.a,key=[x.m.uid,a.m.uid].sort().join(),k=met.get(key)||0;met.set(key,k+1);const s=k?[...SKITS].filter(q=>!q.all).sort((p,q)=>q.f(x,a)-p.f(x,a))[(k-1)%6]:CHEM;next={s,x,y:a};sel=null;S.L.forEach(q=>q.node.classList.remove("sel"));halt();return}
    S.L.forEach(q=>q.node.classList.toggle("sel",q===a));a.node.classList.add("on");sel={a,t:Date.now()};setTimeout(()=>{if(sel&&sel.a===a&&Date.now()-sel.t>5900){sel=null;a.node.classList.remove("sel")}},6000);S.say(a,QUIP[i][a.z[i]>0?1:0]);
    // остальные показывают, как к нему относятся
    if(S.L.length>1){const F=S.L.filter(q=>q!==a).map(q=>[pairFit(a.m,q.m).total,q]).sort((p,q)=>q[0]-p[0]);F.forEach(([v,q])=>{S.toward(q,a);S.fx(q,v>=70?"heart":v>=62?"note":v>=54?"star":"bang",v>=78?3:1)});cap.replaceChildren("Ближе всех: ",el("b",{},who(F[0][1].m)),`, ${F[0][0]}%. `,...(S.L.length>2?["Сложнее всего: ",el("b",{},who(F[F.length-1][1].m)),`, ${F[F.length-1][0]}%. `]:[]),"Теперь нажми на второго.");}
  };const met=new Map();
  // взять и подбросить: сцена замирает, пока сущность в руке
  const grab=a=>{
    let sx=0,sy=0,id=null,pts=[],moved=false;const n=a.node;
    n.addEventListener("pointerdown",e=>{if(!S.on||hold||id!==null)return;id=e.pointerId;sx=e.clientX;sy=e.clientY;moved=false;pts=[]});
    n.addEventListener("pointermove",e=>{if(e.pointerId!==id)return;const dx=e.clientX-sx,dy=e.clientY-sy;
      if(!moved){if(Math.hypot(dx,dy)<9)return;moved=true;hold=a;n.setPointerCapture(id);const r=box.getBoundingClientRect(),q=n.getBoundingClientRect();halt();tidy();a.ox=q.left+q.width/2-r.left-dx;a.oy=r.bottom-S.fl-q.bottom+dy;n.style.zIndex=120;n.classList.add("held");S.look(a,2);S.L.forEach(x=>{if(x!==a){x.y=0;put(x);S.look(x,2)}});cap.replaceChildren(el("b",{},who(a.m)),sc(a,"C+")>0?" летит и наслаждается видом.":" летит и держится за воздух.")}
      a.x=Math.max(0,Math.min(S.W,a.ox+dx));a.y=Math.max(0,Math.min(S.H-S.h*.6,a.oy-dy));put(a);S.lean(a,Math.max(-24,Math.min(24,(pts.length?e.clientX-pts[pts.length-1][0]:0)*2)));pts.push([e.clientX,e.clientY,e.timeStamp]);if(pts.length>6)pts.shift()});
    const up=async e=>{if(e.pointerId!==id)return;id=null;if(!moved)return;a.skip=Date.now();const p=pts[0],q=pts[pts.length-1],t=Math.max(16,q[2]-p[2]),vx=e.type==="pointercancel"?0:(q[0]-p[0])/t,vy=(p[1]-q[1])/t;hold=null;cut=0;
      const x=S.lim(a.x+Math.max(-1,Math.min(1,vx))*S.W*.45),on=S.L.find(o=>o!==a&&Math.abs(o.x-x)<S.w*.4),up=Math.max(0,Math.min(S.H*.5,vy*110));toss=true;
      try{S.lean(a,0);await S.leap(a,x,on?S.h*.72:0,up+6,Math.min(1100,380+up*2.4+a.y));if(on){S.squash(on);S.fx(on,"bang",2);S.say(on,sc(on,"H+")>0?"Мягкая посадка!":"Я вообще-то сижу.");await S.wait(800);await S.leap(a,S.lim(on.x+(on.x<S.W/2?1:-1)*S.w),0,26)}S.squash(a);S.fx(a,"puff",3);await S.leap(a,a.x,0,20,260);S.say(a,sc(a,"H+T+")>.3?"Ещё! Выше!":sc(a,"C-")>.4?"Земля! Родная земля!":"Предупреждать надо.");await S.wait(1500)}catch(_){if(hold!==a){a.y=0;put(a)}}
      if(hold===a)return;toss=false;n.classList.remove("held");n.style.zIndex="";S.L.forEach(o=>S.look(o,0))};
    n.addEventListener("pointerup",up);n.addEventListener("pointercancel",up);
  };let toss=false;
  ms.forEach((m,i)=>{const c=ent(m),spr=el("i",{className:"yspr"});spr.style.backgroundImage=`url(ents/pose/${c.id}.webp)`;const sq=el("span",{className:"ysq"},spr),tp=el("span",{className:"ytap"},sq),a={m,z:m.z,x:0,y:0,spr,sq,tap:tp};a.node=el("button",{type:"button",className:"yact","aria-label":`${who(m)}, ${c.n}`,onclick:()=>tap(a)},tp,el("b",{},who(m)));box.append(a.node);S.L.push(a);if(ms.length>6&&i%2){a.node.classList.add("back");a.bk=true;a.zb=8};tp.style.animationDelay=-i*.7+"s";grab(a)});
  TOYS.forEach(t=>{const b=el("button",{type:"button",className:"toy",onclick:()=>{if(!S.on||toss)return;next={s:t,x:S.L[0],y:S.L[0]};halt();sel=null}});b.innerHTML=t.i?THING[t.i]:`<svg viewBox="0 0 24 24">${FX.star}</svg>`;b.append(t.n);toys.append(b)});
  const io=new IntersectionObserver(e=>{seen=e[e.length-1].isIntersecting;if(seen&&!S.on)loop()},{threshold:.25});io.observe(box);
  const ro=new ResizeObserver(()=>{if(S.on&&box.clientWidth&&Math.abs(box.clientWidth-S.W)>2){measure();homes().forEach((x,i)=>{S.L[i].x=x;put(S.L[i])});halt()}});ro.observe(box);
  wrap.end=()=>{dead=true;io.disconnect();ro.disconnect()};
  return wrap;
}

// ——— каким тебя видят друзья: друг описывает тебя двенадцатью парами, сайт сравнивает это с тестом ———
const LOOK=[["Сначала думает","Сразу делает"],["Режет правду","Говорит мягко"],["Живёт своей жизнью","Всегда со своими"],["Хватает того, что есть","Всегда хочет большего"],["Решает сердцем","Решает головой"],["Оживает в компании","Отдыхает в тишине"],["В делах весёлый хаос","Всё по полочкам"],["Говорит всерьёз","Шутит без остановки"],["Часто бывает грустно","Почти всегда в хорошем настроении"],["Волнуется заранее","Спокойствие в любой буре"],["Твёрдо стоит на земле","Витает в облаках"],["Слова отскакивают","Чувствует каждую мелочь"]];
const SEEN=[["Тебе кажется, что ты медлишь, а друзья видят ракету.","Тебе кажется, что ты летишь, а друзья видят, как ты сначала думаешь."],
 ["Друзья считают тебя мягче, чем ты о себе думаешь.","Твоя прямота слышна громче, чем тебе кажется."],
 ["Друзья чувствуют, что ты рядом, даже когда тебе кажется, что ты далеко.","Друзьям кажется, что ты держишься дальше, чем есть на самом деле. Напиши им."],
 ["Друзья видят в тебе больше амбиций, чем ты признаёшь.","Друзья не догадываются, как много ты хочешь."],
 ["Снаружи кажется, что у тебя всё просчитано. Ты знаешь, что нет.","Друзья думают, что ты решаешь сердцем. Расчёт ты прячешь хорошо."],
 ["Друзья заметили, что тишина тебе нужнее, чем ты говоришь.","Для друзей ты душа компании. Как ты потом отдыхаешь, они не видят."],
 ["Со стороны у тебя порядок. Где лежит хаос, знаешь только ты.","Тебе кажется, что всё под контролем. Друзья видели твой стол."],
 ["Друзья запоминают твои шутки лучше, чем ты.","Ты шутишь чаще, чем до них доходит. Или шутишь про себя."],
 ["Друзья видят тебя светлее, чем бывает внутри. Может, стоит рассказать об этом кому-то одному.","Друзьям кажется, что тебе грустнее, чем на самом деле. Возможно, у тебя просто такое лицо."],
 ["Снаружи ты само спокойствие. Как внутри трясёт, знаешь только ты.","Друзья замечают твоё волнение раньше, чем ты."],
 ["Друзья считают, что ты чаще в облаках, чем на земле.","О твоих внутренних мирах друзья пока не знают."],
 ["Друзья видят, как много ты замечаешь, даже когда молчишь.","Друзья думают, что тебя трудно задеть. Они ошибаются."]];
const Mirror=(()=>{
  const MAX=12,K=(id,n)=>`m_${id}_${n}`,key=id=>"nq_mir_"+id,cached=id=>mem.get(key(id),[]),{safe,packZ,unpackZ}=Team;
  const own=()=>{const m=mem.get("nq_mirror",null);return m&&Team.okId(m.id)?m.id:null};
  const myId=()=>{let id=own();if(!id){id=Team.newId();mem.set("nq_mirror",{id,ts:Date.now()})}return id};
  // ответы лежат по порядку: дочитываем до первого пустого места
  async function read(id){
    const out=[...cached(id)],had=out.length;
    while(out.length<MAX){const v=await safe(()=>Stats.get(K(id,out.length+1)));if(!v)break;out.push(unpackZ(v))}
    if(out.length>had)mem.set(key(id),out);return out;
  }
  async function send(id,z){
    const run=async()=>{
      const v=packZ(z);
      for(let s=(await read(id)).length+1;s<=MAX;s++)if(await safe(()=>Stats.create(K(id,s),v))||(await safe(()=>Stats.get(K(id,s))))===v)return s;
      return 0;
    };
    return navigator.locks?navigator.locks.request("nq_m_"+id,run):run();
  }
  return{MAX,own,myId,cached,read,send,link:(id,l,n)=>`${BASE}w.html?w=${id}&e=${l.id}&k=${hexZ(l.z)}${n?"#n="+encodeURIComponent(n):""}`};
})();
const apart=(a,b)=>{const u=unit(a),v=unit(b);return{u,v,d:u.map((x,i)=>v[i]-x),p:pctOf(dot(u,v)),ord:[...Array(N).keys()].sort((i,j)=>Math.abs(v[j]-u[j])-Math.abs(v[i]-u[i]))}};
// фраза о расхождении: взгляды противоположны, друзья видят больше или друзья не замечают
const gapSay=(i,u,v)=>{const pole=x=>TRAITS[i][x>0?2:1];return u*v<0&&Math.abs(u)>=.12&&Math.abs(v)>=.12?SEEN[i][v>u?0:1]:Math.abs(v)>Math.abs(u)?`Друзья видят: ${pole(v)}. ${Math.abs(u)<.12?"Ты этого в себе почти не замечаешь.":"Сильнее, чем кажется тебе."}`:`Ты знаешь за собой: ${pole(u)}. Друзьям это почти не видно.`};
const faceOff=(a,la,b,lb,same)=>el("div",{className:"versus face",style:`--k:${a.col}`},...[[a,la],[b,lb]].map(([c,t])=>el("button",{type:"button",className:"side",style:`--k:${c.col}`,onclick:()=>open3D(c,a===b?[a]:[a,b])},el("small",{},t),el("img",{src:`ents/big/${c.id}.webp`,alt:"",width:720,height:720}),el("b",{},c.n))),el("i",{"aria-hidden":"true"},same?"=":"≠"));
const twoRows=(m,ix)=>el("div",{className:"traits"},ix.map(i=>traitRow(i,pos(m.u[i]*78),pos(m.v[i]*78),"")));

// страница владельца: собираем ответы и показываем взгляд со стороны
function openMirror(){
  const l=myLast();if(!l){toast("Сначала твоя сущность, потом взгляд друзей.");return startQuiz(true)}
  Run.clear();session={got:[]};const id=Mirror.myId(),me=byId(l.id);nav("?w="+id);view={mirror:id};root.style.setProperty("--c",me.col);
  const host=el("div",{className:"page"});show("page",host);Scene.to(.3);
  const alive=()=>host.isConnected&&view.mirror===id;
  const draw=rs=>{
    const n=rs.length,out=el("p",{className:"ok mid","aria-live":"polite"});
    const ask=()=>askNick("Друг откроет ссылку и увидит: «Имя хочет увидеть себя со стороны».",nm=>share({title:"Каким ты меня видишь?",text:"Опиши меня за минуту: двенадцать пар, просто выбирай, что ближе. А сайт покажет, кого ты во мне видишь.",url:Mirror.link(id,l,nm)},out));
    const row=el("div",{className:"row"},btn("btn main",n?"Спросить ещё друзей":"Спросить друзей",ask)),foot=el("div",{className:"foot",style:"margin-top:26px"},btn("link","Моя сущность",mineView),btn("link","На главную",home));
    if(!n)return host.replaceChildren(panel(el("h1",{className:"mid ask"},"Каким тебя видят друзья"),
      el("div",{className:"versus",style:`--k:${me.col}`},el("div",{className:"side"},el("img",{src:`ents/big/${me.id}.webp`,alt:"",width:720,height:720}),el("b",{},me.n),el("small",{},"Ты о себе")),el("i",{"aria-hidden":"true"},"?"),el("div",{className:"side you"},el("span",{className:"egg-in"},eggSvg()),el("b",{},"?"),el("small",{},"Друзья о тебе"))),
      el("p",{className:"mid big"},"Отправь ссылку. Друг за минуту опишет тебя, и ты увидишь, кого он в тебе видит."),row,out,
      el("p",{className:"note mid gapt"},"Ответы приходят без имён, но если ответит один человек, догадаться нетрудно. Страница обновится сама."),foot));
    const avg=l.z.map((_,i)=>rs.reduce((s,r)=>s+r[i],0)/n),seen=rankOf(avg)[0].c,m=apart(l.z,avg),same=seen===me,votes=new Map();
    rs.forEach(r=>{const c=rankOf(r)[0].c;votes.set(c,(votes.get(c)||0)+1)});
    const gap=m.ord.filter(i=>Math.abs(m.d[i])>.14).slice(0,3),near=[...Array(N).keys()].filter(i=>m.u[i]*m.v[i]>.03&&!gap.includes(i)).sort((a,b)=>m.u[b]*m.v[b]-m.u[a]*m.v[a]).slice(0,2);
    const split=n>1?[...Array(N).keys()].map(i=>[Math.min(rs.filter(r=>r[i]>.5).length,rs.filter(r=>r[i]<-.5).length),i]).sort((a,b)=>b[0]-a[0])[0]:[0];
    host.replaceChildren(panel(el("p",{className:"mid note"},`Тебя описали: ${n} ${plural(n,"человек","человека","человек")}`),
      el("h1",{className:"mid ask"},same?"Друзья видят тебя так же":"Друзья видят тебя иначе"),faceOff(me,"Ты о себе",seen,"Друзья о тебе",same),
      el("p",{className:"mid big"},`Взгляды совпали на ${m.p}%.`,same?" Ты и правда такой человек, каким себя знаешь.":""),el("p",{className:"mid"},seen.d),row,out,
      gap.length?el("div",{className:"sec"},el("h3",{},"Где вы видите разное"),el("div",{className:"seen"},gap.map(i=>el("p",{},el("b",{},TRAITS[i][0]+". "),gapSay(i,m.u[i],m.v[i])))),legend("ты о себе","друзья"),twoRows(m,gap)):null,
      near.length?el("div",{className:"sec"},el("h3",{},"В чём все согласны"),el("p",{},near.map(i=>`${TRAITS[i][0]}: ${TRAITS[i][m.u[i]>0?2:1]}`).join(". ")+".")):null,
      n>1?el("div",{className:"sec"},el("h3",{},"Кого в тебе видят"),el("div",{className:"chips"},[...votes].sort((a,b)=>b[1]-a[1]).map(([c,k])=>el("button",{type:"button",className:"who",onclick:()=>open3D(c,[...votes.keys()])},pic(c),el("span",{},c.n,el("small",{},`${k} ${plural(k,"голос","голоса","голосов")}`))))),split[0]?el("p",{style:"margin-top:14px"},el("b",{},"О чём спорят. "),`Одни видят «${low(LOOK[split[1]][0])}», другие «${low(LOOK[split[1]][1])}».`):null):null,
      el("p",{className:"note",style:"margin-top:22px"},n<3?"Чем больше ответов, тем точнее взгляд со стороны. Трёх уже хватает.":n>=Mirror.MAX?"Собрано двенадцать ответов, больше ссылка не принимает.":"Ответы приходят без имён."),foot));
  };
  let have=Mirror.cached(id);draw(have);
  const poll=async first=>{
    if(!first)await wait(12000);if(!alive())return;
    if(first||!document.hidden&&!document.querySelector(".v3,.modal"))try{const rs=await Mirror.read(id);if(!alive())return;if(rs.length>have.length){const y=scrollY,had=have.length;have=rs;draw(rs);scrollTo(0,had?y:0);if(!first)toast("Пришёл новый ответ о тебе.")}}catch(e){}
    if(have.length<Mirror.MAX)poll();
  };
  poll(true);
}

// страница друга: двенадцать пар и самое заметное
function lookView(id,c,z,name){
  const who=name||"Твой друг",was=mem.get("nq_looked",{})[id];view={};root.style.setProperty("--c",c?c.col:"#ff4c9a");
  if(was)return lookDone(id,c,z,name,was);
  const host=el("div",{className:"page look"}),a=Array(N).fill(null);show("page",host);Scene.to(.12,true);
  const put=(...k)=>{host.replaceChildren(panel(...k));scrollTo(0,0)};
  const intro=()=>put(el("h1",{className:"mid ask"},`${who} хочет увидеть себя со стороны`),el("div",{className:"eggwrap"},eggSvg()),el("p",{className:"mid big"},"Двенадцать пар. В каждой выбери, что ближе к этому человеку. Это меньше минуты."),
    el("div",{className:"row"},btn("btn main","Начать",()=>step(0))),el("p",{className:"note mid gapt"},"Ответы придут без твоего имени. В конце увидишь, кого ты описываешь."));
  const step=k=>{
    if(k>=N)return most();let busy=false;
    const pick=v=>e=>{if(busy)return;busy=true;a[k]=v;e.currentTarget.classList.add("picked");setTimeout(()=>{if(host.isConnected)step(k+1)},RM?0:210)},o=(t,v)=>el("button",{type:"button",className:"opt"+(a[k]===v?" was":""),onclick:pick(v)},t);
    put(el("div",{className:"lookbar",role:"img","aria-label":`${k+1} из ${N}`},LOOK.map((_,i)=>el("i",{className:i<k?"was":i===k?"now":""}))),el("h2",{className:"mid"},`${who}: что ближе?`),
      el("div",{className:"duel"},o(LOOK[k][0],-1),el("i",{},"или"),o(LOOK[k][1],1)),o("И так, и так",0),el("div",{className:"mid"},btn("link","Назад",()=>k?step(k-1):intro())));
  };
  const most=()=>{
    const ix=a.map((v,i)=>v?i:-1).filter(i=>i>=0),top=new Set();
    if(ix.length<3)return put(el("h2",{className:"mid"},"Портрет вышел слишком ровным"),el("p",{className:"mid big"},"Почти везде «и так, и так». Выбери хотя бы три пары точнее, и человек проявится."),el("div",{className:"row"},btn("btn main","Попробовать ещё раз",()=>step(0))));
    const out=el("p",{className:"ok mid","aria-live":"polite"}),go=btn("btn main","Готово",async()=>{
      if(go.disabled)return;go.disabled=true;out.textContent="Отправляем…";const v=a.map((x,i)=>x*(top.has(i)?3:1.6));
      try{const s=await Mirror.send(id,v);mem.set("nq_looked",{...mem.get("nq_looked",{}),[id]:v});if(host.isConnected)lookDone(id,c,z,name,v,s?"":"Ответов уже двенадцать, поэтому твой не добавился. Но увидеть, кого ты описываешь, можно.")}
      catch(e){go.disabled=false;out.textContent="Нет связи. Ответы на месте, нажми ещё раз через несколько секунд."}
    });go.disabled=true;
    put(el("h2",{className:"mid"},"Что заметнее всего?"),el("p",{className:"mid"},"Выбери от одного до трёх."),el("div",{className:"most"},ix.map(i=>el("button",{type:"button",className:"tagb","aria-pressed":"false",onclick:e=>{const b=e.currentTarget;if(top.has(i))top.delete(i);else if(top.size<3)top.add(i);else return toast("Можно не больше трёх.");b.setAttribute("aria-pressed",top.has(i));go.disabled=!top.size}},LOOK[i][a[i]>0?1:0]))),
      el("div",{className:"row"},go),out,el("div",{className:"mid gapt"},btn("link","Назад",()=>step(N-1))));
  };
  intro();
}
function lookDone(id,c,z,name,v,say){
  const seen=rankOf(v)[0].c,who=name||"Твой друг",my=myLast(),vs=c&&z?{id:c.id,p:pctOf(dot(unit(z),c.z)),z,name}:null,m=vs&&apart(v,z),same=seen===c,gap=m?m.ord.filter(i=>Math.abs(m.d[i])>.14).slice(0,3):[];
  root.style.setProperty("--c",seen.col);
  show("page",el("div",{className:"page"},panel(el("h1",{className:"mid ask"},vs?same?"Ты видишь этого человека насквозь":"Ты видишь другого человека":`Ты описываешь: ${seen.n}`),
    vs?faceOff(seen,"Ты видишь",c,`${who} о себе`,same):stage(seen),say?el("p",{className:"note mid"},say):null,
    m?el("p",{className:"mid big"},`Взгляды совпали на ${m.p}%.`):null,el("p",{className:"mid"},seen.d),
    el("div",{className:"row"},btn("btn main",my?"Пусть теперь опишут меня":"А кто живёт во мне?",my?openMirror:()=>{setUrl();session={got:[],versus:vs};startQuiz(true)}),my&&vs?btn("btn","Насколько мы подходим друг другу",()=>duel(my,vs)):null),
    my?null:el("p",{className:"mid note",style:"margin-top:10px"},vs?`${LEN} вопросов. После них увидишь и то, насколько вы подходите друг другу.`:`${LEN} вопросов, около четырёх минут`),
    gap.length?el("div",{className:"sec"},el("h3",{},"Где вы видите разное"),legend("видишь ты",`${who} о себе`),twoRows(m,gap)):null,
    el("div",{className:"foot",style:"margin-top:26px"},btn("link","На главную",()=>{setUrl();home()})))));Scene.to(.12,true);
}
const mirrorBox=()=>{const n=Mirror.own()?Mirror.cached(Mirror.own()).length:0;return el("div",{className:"sec"},el("h3",{},"Каким тебя видят друзья"),el("p",{},n?`Тебя уже описали: ${n} ${plural(n,"человек","человека","человек")}. Посмотри, совпало ли с тестом.`:"Отправь ссылку, и друг за минуту опишет тебя. Увидишь, совпадает ли его взгляд с тестом."),el("div",{className:"row wineglow"},btn("btn wine",n?"Посмотреть":"Узнать",openMirror)))};
// ——— запуск ———
history.scrollRestoration="manual";
$("brand").onclick=()=>{Run.leave();home()};$("statsBtn").onclick=openStats;$("meBtn").onclick=openMe;$("teamsBtn").onclick=()=>{Run.leave();companies()};
try{["nq_col","nq_hunt","nq_sec"].forEach(k=>localStorage.removeItem(k))}catch(e){}
document.addEventListener("touchstart",()=>{},{passive:true}); // без этого Safari не показывает нажатие на кнопках
function route(){
  const q=new URLSearchParams(location.search),c=q.get("r")&&byId(q.get("r")),run=Run.here()&&Run.read();
  if(run){Run.resume(run);return quiz()} // страницу обновили посреди теста или на результате
  if(c){const p=parseInt(q.get("p"),10);return friendView(c,p>=1&&p<=99?p:null,unhexZ(q.get("k"))||(unhexZ(q.get("z"))?fromOld(unhexZ(q.get("z"))):null),nameOk(new URLSearchParams(location.hash.slice(1)).get("n")))}
  if(Team.okId(q.get("w"))){const w=q.get("w");return Mirror.own()===w?openMirror():lookView(w,q.get("e")&&byId(q.get("e")),unhexZ(q.get("k")),nameOk(new URLSearchParams(location.hash.slice(1)).get("n")))}
  if(Team.okId(q.get("t"))){const id=q.get("t"),nm=nameOk(new URLSearchParams(location.hash.slice(1)).get("c"),20);if(nm&&!Team.name(id))Team.rename(id,nm);if(nm)setUrl("?t="+id);return group(id)}
  if(q.get("my"))return companies();
  if(q.get("me")&&myLast())return mineView();
  home();
}
addEventListener("popstate",()=>{document.querySelectorAll(".modal .x,.v3 .x").forEach(b=>b.click());route()});
(async()=>{
  // ждём шрифты не дольше секунды: иначе текст появляется дважды и страница вздрагивает
  try{await Promise.race([Promise.all(["800 40px Tektur","700 20px Tektur","400 17px Onest","600 17px Onest","700 17px Onest"].map(f=>document.fonts.load(f,"Сущность 1"))),wait(1000)])}catch(e){}
  route();
})();
Stats.visit();
