(function(){
"use strict";
/* Never rename KEY and never reset it: progress lives there. Word ids are permanent too. */
var KEY="lingua1500-v1",INT=[1,2,4,7,12,20,35],KNOWN_STAGE=4,GOAL=3;
var LANGS=["es","pt","it"],NAME={es:"Spanish",pt:"Portuguese",it:"Italian"};
var ART={es:"el la los las un una unos unas",pt:"o a os as um uma uns umas",it:"il lo la l i gli le un uno una"};
Object.keys(ART).forEach(function(l){ART[l]=ART[l].split(" ")});
var W=window.WORDS.map(function(r){return{id:r[0],cat:r[1],en:r[2],hint:r[3],es:r[4],pt:r[5],it:r[6]}}),BY={};W.forEach(function(w,i){w.i=i;BY[w.id]=w});
var M=document.getElementById("main"),Q=null,VIEW="today",memoryOnly=false;

/* ---------- state ----------
 S = {v, e: restore time, set: {langs:{es:"r"|"n"|""}, pace, t}, c: {"w0001:es": card}}
 card = [stage, due day, changed at (s), day started, 1 = shown but not tested, mistake streak or -1, streak changed at (s)]
 Every card carries its own times, so two devices can be merged card by card. */
function blank(){return{v:1,e:0,set:null,c:{}}}
function isState(o){return!!o&&typeof o==="object"&&o.v===1&&!!o.c&&typeof o.c==="object"&&!Array.isArray(o.c)&&(!o.set||(!!o.set.langs&&o.set.pace>0))&&Object.keys(o.c).every(function(k){var c=o.c[k];return/^w\d{4}:(es|pt|it)$/.test(k)&&Array.isArray(c)&&c.length===7&&c.every(function(x){return typeof x==="number"&&isFinite(x)})})}
var S=blank();
function load(){try{var s=localStorage.getItem(KEY);if(s){var o=JSON.parse(s);if(isState(o))S=o;else localStorage.setItem(KEY+"-unreadable",s)}}catch(e){memoryOnly=true}}
function store(){try{localStorage.setItem(KEY,JSON.stringify(S));memoryOnly=false}catch(e){memoryOnly=true}}
function save(){store();Sync.soon()}
function secs(old){return Math.max(Math.floor(Date.now()/1000),(old||0)+1)}
function day(d){d=d||new Date();return Math.floor(Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())/864e5)}
function card(id,l){return S.c[id+":"+l]}
function setCard(id,l,stage,due,pend){var k=id+":"+l,c=S.c[k];S.c[k]=[stage,due,secs(c&&c[2]),c?c[3]:day(),pend?1:0,c?c[5]:-1,c?c[6]:0]}
function setMiss(id,l,n){var c=card(id,l);c[5]=n;c[6]=secs(c[6])}
function langs(){return LANGS.filter(function(l){return S.set&&S.set.langs[l]})}
function mergeCard(a,b){if(!a)return b;if(!b)return a;
 var x=a[2]!==b[2]?(a[2]>b[2]?a:b):(JSON.stringify(a)>JSON.stringify(b)?a:b),m=a[6]!==b[6]?(a[6]>b[6]?a:b):(a[5]>b[5]?a:b);
 return[x[0],x[1],x[2],Math.min(a[3],b[3]),x[4],m[5],m[6]]}
function merge(a,b){if((a.e||0)!==(b.e||0))return JSON.parse(JSON.stringify((a.e||0)>(b.e||0)?a:b));
 var r={v:1,e:a.e||0,set:null,c:{}},k;
 r.set=!a.set?b.set:!b.set?a.set:a.set.t!==b.set.t?(a.set.t>b.set.t?a.set:b.set):(JSON.stringify(a.set)>JSON.stringify(b.set)?a.set:b.set);
 for(k in a.c)r.c[k]=mergeCard(a.c[k],b.c[k]);for(k in b.c)if(!r.c[k])r.c[k]=b.c[k];return JSON.parse(JSON.stringify(r))}
function same(s){return JSON.stringify([s.e||0,s.set&&[s.set.langs.es,s.set.langs.pt,s.set.langs.it,s.set.pace,s.set.t],Object.keys(s.c).sort().map(function(k){return[k,s.c[k]]})])}

/* ---------- lists ---------- */
function dueItems(){var T=day(),L=langs(),o=[];W.forEach(function(w){var d=L.filter(function(l){var c=card(w.id,l);return c&&!c[4]&&c[1]<=T});if(d.length)o.push({id:w.id,langs:d,due:Math.min.apply(null,d.map(function(l){return card(w.id,l)[1]}))})});return o.sort(function(a,b){return a.due-b.due||BY[a.id].i-BY[b.id].i})}
function pendItems(){var L=langs(),o=[];W.forEach(function(w){var d=L.filter(function(l){var c=card(w.id,l);return c&&c[4]});if(d.length)o.push({id:w.id,langs:d})});return o}
function newPool(){var L=langs(),o=[];W.forEach(function(w){var d=L.filter(function(l){return!card(w.id,l)});if(d.length)o.push({id:w.id,langs:d})});return o}
function newLeft(){if(!S.set)return 0;var T=day(),L=langs(),n=0;W.forEach(function(w){var cs=L.map(function(l){return card(w.id,l)}).filter(Boolean);if(cs.some(function(c){return c[3]===T||c[4]}))n++});return Math.max(0,S.set.pace-n)}
function missItems(only){return W.map(function(w){return{id:w.id,langs:langs().filter(function(l){var c=card(w.id,l);return(!only||l===only)&&c&&c[5]>=0})}}).filter(function(x){return x.langs.length})}
function learned(){var L=langs(),r={all:0};L.forEach(function(l){r[l]=0});W.forEach(function(w){var n=0;L.forEach(function(l){var c=card(w.id,l);if(c&&c[0]>=1){r[l]++;n++}});if(L.length&&n===L.length)r.all++});return r}
function count(items){return items.reduce(function(n,x){return n+x.langs.length},0)}
function shuffle(a){for(var i=a.length-1;i>0;i--){var j=Math.floor(Math.random()*(i+1)),t=a[i];a[i]=a[j];a[j]=t}return a}

/* ---------- checking answers ---------- */
function bare(s){return s.normalize("NFD").replace(/[\u0300-\u036f]/g,"").normalize("NFC")}
function tidy(s){return String(s).normalize("NFC").toLowerCase().replace(/[’‘`´ʼ]/g,"'").replace(/['\-–—\/]/g," ").replace(/[^\p{L}\p{N} ]/gu,"").replace(/\s+/g," ").trim()}
function noArt(s,l){var p=s.split(" ");return p.length>1&&ART[l].indexOf(p[0])>=0?p.slice(1).join(" "):s}
function forms(a,l){var t=tidy(a.replace(/^~/,"")),o=[t,noArt(t,l)];if(/['’]/.test(a)){var j=tidy(a.replace(/^~/,"").replace(/['’]/g,""));o.push(j,noArt(j,l))}return o}
/* Pairs that differ only by an accent: everything in the list, plus common ones that are not in it. */
var MANUAL={es:{ano:"anus",papa:"potato or pope",esta:"this","está":"is","tú":"you",tu:"your",el:"the","él":"he",mi:"my","mí":"me",si:"if","sí":"yes",te:"you (object)","té":"tea",se:"oneself","sé":"I know",de:"of",mas:"but (old-fashioned)","más":"more"},
 pt:{e:"and","é":"is",pais:"parents","país":"country",esta:"this","está":"is",por:"for, by","pôr":"to put","avó":"grandmother","avô":"grandfather",coco:"coconut","cocô":"poo",para:"for",nos:"us","nós":"we"},
 it:{e:"and","è":"is",la:"the","là":"there",li:"them","lì":"there",si:"oneself","sì":"yes",da:"from","dà":"gives",ne:"of it","né":"nor",te:"you (object)","tè":"tea",papa:"pope","papà":"dad",meta:"goal","metà":"half",pero:"pear tree","però":"however"}};
var TWIN={};LANGS.forEach(function(l){var t=TWIN[l]={};function add(x,en){var b=bare(x);t[b]=t[b]||{};if(!t[b][x])t[b][x]=en}
 Object.keys(MANUAL[l]).forEach(function(x){add(x,MANUAL[l][x])});
 W.forEach(function(w){if(w.cat!=="Phrases")w[l].forEach(function(a){if(a[0]!=="~"){add(noArt(tidy(a),l),w.en)}})})});
function judge(w,l,typed){
 var t=tidy(typed);if(!t)return{ok:false,blank:true};
 var n=noArt(t,l),best=null;
 w[l].forEach(function(a){var f=forms(a,l),r;if(f.indexOf(t)>=0||f.indexOf(n)>=0)r=2;else if(f.some(function(x){return bare(x)===bare(t)||bare(x)===bare(n)}))r=1;else return;if(!best||r>best.r)best={r:r,a:a.replace(/^~/,"")}});
 if(best){var full=tidy(best.a),core=noArt(full,l),notes=[],tw=TWIN[l][bare(n)]||{};
  if(best.r===1){var other=Object.keys(tw).filter(function(x){return x===n&&x!==core})[0];
   if(other&&bare(n)!==n&&bare(core)!==core)return{ok:false,note:"“"+n+"” means “"+tw[other]+"”. Only the accent is different."};
   notes.push("Mind the spelling: "+best.a+(other?". Without that accent, “"+n+"” means “"+tw[other]+"”":""))}
  else{var o2=Object.keys(tw).filter(function(x){return x!==n&&tw[x]!==w.en})[0];if(o2&&tw[n])notes.push("Don't confuse it with “"+o2+"” ("+tw[o2]+")")}
  /* Wrong article: accepted, because articles are optional, but worth showing. */
  if(w.cat!=="Phrases"&&n!==t&&full!==core&&bare(t)!==bare(full)&&!w[l].some(function(a){return forms(a,l).map(bare).indexOf(bare(t))>=0&&noArt(tidy(a),l)!==tidy(a)}))notes.push("Check the article: "+best.a);
  return{ok:true,a:best.a,note:notes.join(". ")}}
 var mix=LANGS.filter(function(x){return x!==l&&w[x].some(function(a){return forms(a,x).some(function(f){return bare(f)===bare(t)||bare(f)===bare(noArt(t,x))})})});
 return{ok:false,mix:mix}}

/* ---------- small helpers ---------- */
function esc(s){return String(s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;")}
function $(id){return document.getElementById(id)}
function on(id,f){var e=$(id);if(e)e.onclick=f}
function pl(n,a,b){return n+" "+(n===1?a:b||a+"s")}
function andList(a){return a.length<2?a.join(""):a.slice(0,-1).join(", ")+" and "+a[a.length-1]}
function forvo(w,l){var a=w[l][0],ph=w.cat==="Phrases",s=ph?a.replace(/[¿?¡!.…]/g,"").trim():a.replace(/^(el|la|los|las|un|una|o|a|os|as|um|uma|il|lo|i|gli|le|uno) (?=\S)/,"").replace(/^l'(?=\S)/,"").replace(/\.+/g,"").trim();
 return'<a class="lk" target="_blank" rel="noopener noreferrer" aria-label="Hear '+esc(a)+' on Forvo" href="https://forvo.com/'+(ph?"search/"+encodeURIComponent(s)+"/"+l+"/":"word/"+encodeURIComponent(s)+"/#"+l)+'">Forvo ↗</a>'}
function en(w){return esc(w.en)+(w.hint?' <span class="hint">('+esc(w.hint)+')</span>':"")}
function rowTr(w,l,right){return'<div class="tr"><span class="lg">'+NAME[l]+'</span><span class="t" lang="'+l+'">'+esc(w[l][0])+'</span>'+(right||"")+'</div>'}
function draw(html,cls){document.body.className=cls||"";M.innerHTML=html;if(!cls){M.style.height="";M.style.top="";window.scrollTo(0,0)}}
var UA=navigator.userAgent,IOS=/iPhone|iPad|iPod/.test(UA)||(/Macintosh/.test(UA)&&navigator.maxTouchPoints>1),ANDROID=/Android/.test(UA);
function installed(){return navigator.standalone===true||matchMedia("(display-mode: standalone)").matches}
var installEvt=null;window.addEventListener("beforeinstallprompt",function(e){e.preventDefault();installEvt=e;var b=$("inst");if(b)b.hidden=false});

/* ---------- first open ---------- */
function installHtml(){
 var i='<h2>iPhone (Safari)</h2><ol><li>Tap the Share button (a square with an arrow). If you don’t see it, tap <b>•••</b> first.</li><li>Choose <b>Add to Home Screen</b>. You may need to scroll down or tap <b>View More</b>.</li><li>If you see <b>Open as Web App</b>, leave it on, then tap <b>Add</b>.</li></ol>',
 a='<h2>Android (Chrome)</h2><ol><li>Tap the <b>⋮</b> menu at the top right.</li><li>Choose <b>Add to Home screen</b> or <b>Install app</b>, then confirm.</li></ol>',
 d='<h2>On a laptop</h2><p>You can use it right here in the browser, so bookmark this page. In Chrome or Edge you can also click the install icon in the address bar.</p>';
 return IOS?i:ANDROID?a:d+'<details><summary>On a phone</summary>'+i+a+'</details>'}
function welcome(){VIEW="welcome";var phone=IOS||ANDROID,ins=installed();
 draw('<header><h1>Lingua 1500</h1></header><div class="card"><h2>Welcome</h2><p>1500 useful words and 80 everyday phrases in Spanish, Portuguese and Italian. You see the English, you type the answer, and each word comes back just before you would forget it.</p></div>'+
 (ins?"":'<div class="card">'+(phone?'<p><b>Add the app to your home screen before you start.</b> Progress made in the browser may not carry over to the installed app.</p>':"")+installHtml()+'<button class="g wide" id="inst"'+(installEvt?"":" hidden")+'>Install the app</button></div>')+
 '<button class="'+(phone&&!ins?"":"p ")+'wide" id="go">'+(ins||!phone?"Start":"Continue in browser")+'</button>'+
 (Sync.available()?'<div class="card" style="margin-top:14px"><h2>Already using it on another device?</h2><p class="mut">Enter the sync code shown in Settings on that device.</p>'+codeBox()+'</div>':""));
 on("go",function(){setup(1)});on("inst",function(){if(installEvt){installEvt.prompt();installEvt=null;$("inst").hidden=true}});bindCode()}
var D=null;
function sugg(){var r=LANGS.some(function(l){return D.langs[l]==="r"});return r?[20]:[5,10]}
function langHtml(){return LANGS.map(function(l){var v=D.langs[l];return'<div class="lang"><label class="sw"><input type="checkbox" data-l="'+l+'"'+(v?" checked":"")+'>'+NAME[l]+'</label>'+(v?'<div class="seg" role="group" aria-label="'+NAME[l]+'"><button data-k="n" data-l="'+l+'" aria-pressed="'+(v==="n")+'">New to me</button><button data-k="r" data-l="'+l+'" aria-pressed="'+(v==="r")+'">I want to refresh it</button></div>':"")+'</div>'}).join("")}
function bindLang(redraw){M.querySelectorAll("input[data-l]").forEach(function(x){x.onchange=function(){D.langs[x.dataset.l]=x.checked?(D.last&&D.last[x.dataset.l])||D.dflt:"";redraw()}});
 M.querySelectorAll("button[data-k]").forEach(function(b){b.onclick=function(){D.langs[b.dataset.l]=b.dataset.k;D.last=D.last||{};D.last[b.dataset.l]=b.dataset.k;redraw()}})}
function paceHtml(){var s=sugg(),n=LANGS.filter(function(l){return D.langs[l]}).length,std=[5,10,20,30],cu=D.custom||std.indexOf(D.pace)<0;
 return'<div class="seg" role="group" aria-label="New words per day">'+std.map(function(p){return'<button data-p="'+p+'" aria-pressed="'+(!cu&&D.pace===p)+'">'+p+(s.indexOf(p)>=0?" · suggested":"")+'</button>'}).join("")+'<button data-p="c" aria-pressed="'+cu+'">Other</button></div>'+
 (cu?'<p><label for="cp">Your number (1 to 100)</label><input id="cp" type="number" inputmode="numeric" min="1" max="100" value="'+(D.pace||"")+'"></p>':"")+
 '<p class="mut" id="calc">'+calc(n)+'</p>'}
function calc(n){return"Each word is answered once per language. "+pl(D.pace||0,"word")+" in "+pl(n,"language")+" means "+pl((D.pace||0)*n,"answer")+" a day, plus reviews."}
function bindPace(redraw,changed){M.querySelectorAll("button[data-p]").forEach(function(b){b.onclick=function(){D.touched=true;if(b.dataset.p==="c")D.custom=true;else{D.custom=false;D.pace=+b.dataset.p}redraw();if(D.custom&&$("cp"))$("cp").focus()}});
 var c=$("cp");if(c)c.oninput=function(){D.pace=Math.max(0,Math.min(100,Math.floor(+c.value||0)));$("calc").textContent=calc(LANGS.filter(function(l){return D.langs[l]}).length);if(changed)changed()}}
function setup(step){VIEW="setup";if(!D)D={langs:{es:"n",pt:"n",it:"n"},pace:10,dflt:"n"};
 if(step===1){draw('<header><h1>Your languages</h1></header><div class="card"><p>Choose at least one. For each, say if it is new or if you want to refresh it.</p>'+langHtml()+'</div><p class="mut">New to me: you see the words first, then the test. Refresh: you are tested first, and only see what you forgot. You can change this later in Settings.</p><button class="p wide" id="nx">Next</button>');
  $("nx").disabled=!LANGS.some(function(l){return D.langs[l]});bindLang(function(){setup(1)});on("nx",function(){if(!D.touched)D.pace=sugg()[0]===20?20:10;setup(2)});return}
 draw('<header><h1>New words per day</h1></header><div class="card">'+paceHtml()+'</div><div class="sp two"><button id="bk">Back</button><button class="p" id="ok">Start</button></div>');
 function chk(){$("ok").disabled=!(D.pace>0)}chk();bindPace(function(){setup(2)},chk);on("bk",function(){setup(1)});
 on("ok",function(){S.set={langs:D.langs,pace:D.pace,t:secs()};D=null;save();if(navigator.storage&&navigator.storage.persist)navigator.storage.persist().catch(function(){});today()})}

/* ---------- Today ---------- */
function today(){Q=null;VIEW="today";if(!S.set){welcome();return}
 var due=dueItems(),nd=count(due),pend=pendItems(),left=newLeft(),pool=newPool(),nn=Math.min(left,pool.length),k=learned(),L=langs(),miss=missItems();
 var h='<header><h1>Lingua 1500</h1><button class="icon" id="set" aria-label="Settings"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M4 7h9M19 7h1M4 17h1M11 17h9"/><circle cx="16" cy="7" r="3"/><circle cx="8" cy="17" r="3"/></svg></button></header>';
 if(memoryOnly)h+='<div class="card err">This browser is not letting the app save. Your progress will be lost when you close it. Turn off private browsing, or free some space.</div>';
 h+='<div class="card"><div class="stats"><div><div class="big" id="sdue">'+nd+'</div><div class="lbl">reviews due'+(nd?" ("+pl(due.length,"word")+")":"")+'</div></div><div><div class="big" id="snew">'+nn+'</div><div class="lbl">new words left today</div></div><div><div class="big" id="sknow">'+k.all+'</div><div class="lbl">'+(L.length>1?"learned in "+(L.length===2?"both":"all "+L.length)+" languages":"words learned")+'</div></div></div>'+
 '<div class="bar" style="margin-top:14px" role="img" aria-label="'+k.all+' of '+W.length+' learned"><i style="width:'+100*k.all/W.length+'%"></i></div><div class="mut" style="margin-top:6px">'+k.all+' of '+W.length+(L.length>1?". "+L.map(function(l){return NAME[l]+" "+k[l]}).join(", "):"")+'</div>'+
 '<div class="sp two"><button class="p" id="rev"'+(nd?"":" disabled")+'>Review'+(nd?" "+nd:"")+'</button><button class="'+(nd?"":"g")+'" id="lrn"'+(nn?"":" disabled")+'>Learn '+(nn?pl(nn,"new word"):"new words")+'</button></div>'+
 '<p class="mut">'+(nd?"Do your reviews first. They keep what you already learned.":pend.length?"Next, test the words you started.":nn?"No reviews waiting. Good moment for new words.":pool.length?"All done for today. Come back tomorrow.":"You have started every word. Keep up the reviews.")+'</p>'+
 (Sync.code()?'<div class="mut" id="sync"></div>':"")+'</div>';
 if(pend.length)h+='<div class="card"><h2>New words to learn ('+pend.length+')</h2><p class="mut">Started but not tested yet. They use up places in your daily number until you take the test.</p><button class="g wide" id="tst">Take the test</button><details><summary>See the words</summary><div class="list">'+pend.map(function(x){return sheetRow(x)}).join("")+'</div></details></div>';
 h+='<div class="card"><h2>My mistakes'+(miss.length?" ("+count(miss)+")":"")+'</h2>';
 if(!miss.length)h+='<p class="mut">Nothing here. Words you get wrong will show up here to practise.</p>';
 else{h+='<p class="mut">A word leaves after '+GOAL+' right answers in a row, one per round. This practice does not change your reviews.</p>';
  h+=(L.length>1?'<button class="p wide" id="mall">Practise all ('+count(miss)+')</button>':"")+L.map(function(l){var m=missItems(l);if(!m.length)return"";return'<div class="lang"><div class="sp" style="margin:0;justify-content:space-between"><b>'+NAME[l]+' ('+m.length+')</b><button data-m="'+l+'">Practise '+NAME[l]+'</button></div><details><summary>See the words</summary>'+m.map(function(x){var w=BY[x.id],n=card(w.id,l)[5];return'<div class="tr"><span class="t"><b lang="'+l+'">'+esc(w[l][0])+'</b><br><span class="mut">'+en(w)+'</span></span><span class="dots" role="img" aria-label="'+n+' of '+GOAL+' right">'+"●".repeat(n)+"○".repeat(GOAL-n)+'</span>'+forvo(w,l)+'</div>'}).join("")+'</details></div>'}).join("")}
 h+='</div>';draw(h);syncText();
 on("set",settings);on("rev",function(){start("rev",dueItems())});on("lrn",learn);on("tst",function(){start("new",shuffle(pendItems()))});on("mall",function(){start("miss",shuffle(missItems()))});
 M.querySelectorAll("button[data-m]").forEach(function(b){b.onclick=function(){start("miss",shuffle(missItems(b.dataset.m)))}})}
function sheetRow(x){var w=BY[x.id];return'<div class="it"><b>'+en(w)+'</b>'+x.langs.map(function(l){return S.set.langs[l]==="n"?rowTr(w,l,forvo(w,l)):'<div class="tr"><span class="lg">'+NAME[l]+'</span><span class="t mut">test first</span></div>'}).join("")+'</div>'}
function learn(){var b=newPool().slice(0,newLeft());if(!b.length){today();return}
 b.forEach(function(x){x.langs.forEach(function(l){setCard(x.id,l,0,day(),true)})});save();
 var fresh=b.filter(function(x){return x.langs.some(function(l){return S.set.langs[l]==="n"})});
 if(!fresh.length){start("new",shuffle(b));return}
 VIEW="sheet";
 draw('<header><h1>New words ('+b.length+')</h1></header><p class="mut">Read each one aloud. The Forvo links play native speakers. Then you are tested on all of them.</p><div class="list">'+b.map(sheetRow).join("")+'</div><div class="sp two"><button id="bk">Later</button><button class="g" id="go">Start the test</button></div>');
 on("bk",today);on("go",function(){start("new",shuffle(pendItems()))})}

/* ---------- practice ---------- */
function start(mode,items){if(!items.length){today();return}Q={mode:mode,queue:items,total:items.length,done:0,first:{},fb:null};VIEW="quiz";ask()}
function head(){return'<div class="qh"><button class="icon" id="x" aria-label="Stop and go back">✕</button><div class="bar"><i style="width:'+100*Q.done/Q.total+'%"></i></div><span class="mut">'+Q.done+'/'+Q.total+'</span></div>'}
function prompt_(w,it){var full=w.en+(w.hint?w.hint:"");return'<div class="q"><div class="w'+(full.length>34?" long":"")+'">'+esc(w.en)+'</div>'+(w.hint?'<div class="hint">'+esc(w.hint)+'</div>':"")+(it.retry?'<div class="mut">Once more</div>':"")+'</div>'}
function ask(){var it=Q.queue[0];if(!it){summary();return}var w=BY[it.id],n=it.langs.length;Q.fb=null;
 draw(head()+'<div class="qb">'+prompt_(w,it)+'<form id="f" autocomplete="off">'+it.langs.map(function(l,i){return'<div class="f"><label for="a_'+l+'">'+NAME[l]+'</label><input id="a_'+l+'" lang="'+l+'" type="text" autocomplete="off" autocorrect="off" autocapitalize="none" spellcheck="false" enterkeyhint="'+(i<n-1?"next":"done")+'"></div>'}).join("")+'</form>'+(n>1?'<div class="mut">Leave a box empty if you don’t know that one.</div>':"")+'</div><div class="qf"><button id="idk">I don’t know</button><button class="p" id="chk" disabled>Check</button></div>',"quiz");
 var ins=it.langs.map(function(l){return $("a_"+l)});
 ins.forEach(function(x,i){x.oninput=function(){$("chk").disabled=!ins.some(function(y){return y.value.trim()})};
  x.onkeydown=function(e){if(e.key!=="Enter"||e.isComposing)return;e.preventDefault();if(i<ins.length-1)ins[i+1].focus();else if(!$("chk").disabled)check()}});
 $("f").onsubmit=function(e){e.preventDefault()};on("chk",check);on("idk",check);on("x",stop);
 /* Keep the keyboard open when the buttons are tapped. */
 [$("chk"),$("idk")].forEach(function(b){b.onpointerdown=function(e){e.preventDefault()}});
 ins[0].focus({preventScroll:true});fit()}
function check(){if(!Q||Q.fb)return;var it=Q.queue[0],w=BY[it.id],T=day(),wrong=[],res=it.langs.map(function(l){var v=$("a_"+l).value.trim(),r=judge(w,l,v);r.l=l;r.v=v;if(!r.ok)wrong.push(l);record(it,w,l,r,T);return r});
 Q.fb=res;save();
 Q.queue.shift();Q.done++;if(wrong.length){Q.queue.push({id:it.id,langs:wrong,retry:true});Q.total++}
 draw(head()+'<div class="qb">'+prompt_(w,it)+'<div role="status">'+res.map(function(r){return fbHtml(w,r)}).join("")+'</div></div><div class="qf"><button class="p" id="nx">'+(Q.queue.length?"Next":"Finish")+'</button></div>',"quiz");
 on("nx",ask);on("x",stop);$("nx").focus({preventScroll:true});fit()}
function record(it,w,l,r,T){
 if(!it.retry){var f=Q.first[l]=Q.first[l]||{ok:0,no:0};r.ok?f.ok++:f.no++}
 var c=card(w.id,l);if(!c)return;
 if(Q.mode==="miss"){if(!r.ok){setMiss(w.id,l,0);r.streak=0}else if(!it.retry&&c[5]>=0){var n=c[5]+1;setMiss(w.id,l,n>=GOAL?-1:n);r.streak=n}return}
 if(it.retry)return;
 if(!r.ok){setCard(w.id,l,0,T+1,false);setMiss(w.id,l,0);return}
 var s=Q.mode==="new"&&S.set.langs[l]==="r"?KNOWN_STAGE:Math.min(INT.length,c[0]+1);setCard(w.id,l,s,T+INT[s-1],false)}
function fbHtml(w,r){var l=r.l,main=w[l][0],shown=w[l].filter(function(a){return a[0]!=="~"}),also=shown.filter(function(a){return a!==(r.ok?r.a:main)}).slice(0,3);
 var h='<div class="fb '+(r.ok?"ok":"no")+'"><div class="top"><span><b>'+(r.ok?"✓ ":"✗ ")+NAME[l]+'</b>'+(r.ok?"":r.blank?" · the answer is":" · you wrote <s>"+esc(r.v)+"</s>")+'</span>'+forvo(w,l)+'</div><div class="a" lang="'+l+'">'+esc(r.ok?r.a:main)+'</div>';
 if(also.length)h+='<div class="n">Also: <span lang="'+l+'">'+also.map(esc).join(", ")+'</span></div>';
 if(r.mix&&r.mix.length)h+='<div class="n x">That’s '+andList(r.mix.map(function(x){return NAME[x]}))+'. In '+NAME[l]+' it’s <b>'+esc(main)+'</b>.</div>';
 if(r.note)h+='<div class="n x">'+esc(r.note)+(/[.!?]$/.test(r.note)?"":".")+'</div>';
 if(r.streak!==undefined)h+='<div class="n">'+(r.streak>=GOAL?GOAL+" in a row. Off your list.":r.streak+" of "+GOAL+" in a row")+'</div>';
 return h+'</div>'}
function stop(){if(Q&&Object.keys(Q.first).length)summary();else today()}
function summary(){var F=Q.first,m=Q.mode,L=LANGS.filter(function(l){return F[l]}),ok=0,no=0;L.forEach(function(l){ok+=F[l].ok;no+=F[l].no});Q=null;VIEW="summary";Sync.now();
 var lm=missItems();
 draw('<header><h1>Session finished</h1></header><div class="card"><div class="big" id="pct">'+Math.round(100*ok/(ok+no))+'%</div><p>right on the first try, '+ok+' of '+(ok+no)+' answers.</p><div class="bar"><i style="width:'+100*ok/(ok+no)+'%"></i></div></div>'+
 '<div class="card">'+L.map(function(l){var f=F[l],r=S.set.langs[l]==="r"||m!=="new";return'<div class="res"><b>'+NAME[l]+'</b><b>'+Math.round(100*f.ok/(f.ok+f.no))+'%</b><span class="mut">'+(r?pl(f.ok,"word")+" you still knew":pl(f.ok,"word")+" remembered")+'</span><span></span><span class="mut">'+(f.no?pl(f.no,"word")+(f.no===1?" needs":" need")+" practice":"Nothing to practise")+'</span></div>'}).join("")+'</div>'+
 '<div class="sp two">'+(lm.length?'<button id="pm">Practise my mistakes</button>':"")+'<button class="p" id="bk">Back to Today</button></div>');
 on("bk",today);on("pm",function(){start("miss",shuffle(missItems()))})}

/* Size the practice screen to the part of the page the keyboard leaves free. */
function fit(){if(!document.body.classList.contains("quiz"))return;var v=window.visualViewport;if(!v||matchMedia("(min-width:700px) and (min-height:560px)").matches){M.style.height=M.style.top="";return}
 M.style.height=v.height+"px";M.style.top=v.offsetTop+"px";document.body.classList.toggle("kb",window.innerHeight-v.height>120)}
if(window.visualViewport){visualViewport.addEventListener("resize",fit);visualViewport.addEventListener("scroll",fit)}

/* ---------- settings ---------- */
function settings(){VIEW="settings";var s=S.set;D={langs:Object.assign({},s.langs),pace:s.pace,dflt:"n",custom:[5,10,20,30].indexOf(s.pace)<0};drawSet()}
function apply(){if(!LANGS.some(function(l){return D.langs[l]})||!(D.pace>0))return;S.set={langs:{es:D.langs.es,pt:D.langs.pt,it:D.langs.it},pace:D.pace,t:secs(S.set.t)};save()}
function drawSet(keep){var y=window.scrollY,none=!LANGS.some(function(l){return D.langs[l]});
 draw('<header><h1>Settings</h1><button id="bk"'+(none?" disabled":"")+'>Done</button></header><div class="card"><h2>Languages</h2>'+(none?'<p class="err">Choose at least one language.</p>':"")+langHtml()+'<p class="mut">Changing New or Refresh affects new words only. A language you turn off keeps its progress.</p></div>'+
 '<div class="card"><h2>New words per day</h2>'+paceHtml()+'</div>'+
 (Sync.available()?'<div class="card" id="sy">'+syncHtml()+'</div>':"")+
 '<div class="card"><h2>Backup</h2><p class="mut">Your progress as text. Copy it and keep it somewhere safe, such as an email to yourself.</p><div class="sp two"><button id="bcp">Copy my backup</button></div><textarea id="btx" rows="3" aria-label="Backup text" readonly hidden></textarea><p id="bms" class="mut" role="status"></p><details id="rd"><summary>Restore from a backup</summary><textarea id="rtx" rows="3" aria-label="Paste your backup" placeholder="Paste your backup here" autocapitalize="none" autocorrect="off" spellcheck="false"></textarea><div class="sp two"><button id="rst">Restore</button></div><div id="rms" role="status"></div></details></div>'+
 (installed()?"":'<div class="card"><h2>Install the app</h2>'+installHtml()+'</div>'));
 if(keep)window.scrollTo(0,y);
 function redraw(){apply();drawSet(true)}
 on("bk",function(){D=null;today()});bindLang(redraw);bindPace(redraw,function(){apply()});bindSync();
 on("bcp",function(){var t=JSON.stringify({app:"lingua1500",state:S}),x=$("btx");x.value=t;function manual(){x.hidden=false;x.focus();x.select();$("bms").textContent="Select all the text above and copy it."}
  if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(t).then(function(){$("bms").textContent="Copied. Paste it somewhere safe."},manual);else manual()});
 on("rst",function(){var o=null;try{o=JSON.parse($("rtx").value.trim())}catch(e){}o=o&&o.app==="lingua1500"?o.state:null;
  if(!isState(o)||!o.set){$("rms").innerHTML='<p class="err">That is not a complete Lingua 1500 backup. Nothing was changed.</p>';return}
  var n=Object.keys(o.c).length,c=Object.keys(S.c).length;
  $("rms").innerHTML='<p>The backup has '+n+' answers saved. You have '+c+' now. Restoring replaces them'+(Sync.code()?" on all your synced devices":"")+'.</p><div class="sp two"><button id="rno">Cancel</button><button class="p" id="ryes">Replace my progress</button></div>';
  on("rno",function(){$("rms").innerHTML=""});on("ryes",function(){o.e=secs(Math.max(S.e||0,o.e||0));S=o;store();D=null;Sync.now();today()})})}

/* ---------- sync screens ---------- */
var STX={ok:"Synced",busy:"Syncing…",wait:"Can’t reach sync right now. Everything is saved here and will sync later.",off:""};
function syncText(){var t=STX[Sync.status()]||(Sync.code()?"Not synced yet":"");["sync","syst"].forEach(function(i){var e=$(i);if(e)e.textContent=t})}
function codeBox(){return'<input id="ci" aria-label="Sync code" placeholder="XXXX-XXXX-XXXX-XXXX-XXXX" autocomplete="off" autocorrect="off" autocapitalize="characters" spellcheck="false"><div class="sp two"><button id="cg">Use this code</button></div><div id="cm" role="status"></div>'}
function syncHtml(){var c=Sync.code();return'<h2>Phone and laptop</h2>'+(c?'<p class="mut">Your private sync code. Enter it on your other device. Anyone with this code can see and change your progress, so keep it to yourself, and save it somewhere safe.</p><div class="code" id="cd">'+c+'</div><p class="mut" id="syst"></p><div class="sp two"><button id="cc">Copy code</button><button id="sn">Sync now</button></div><button class="link" id="so">Stop syncing on this device</button>':
 '<p class="mut">Keep the same progress on your phone and your laptop. No account needed, just a private code.</p><button class="g wide" id="sb">Turn on sync</button><p id="sbm" class="err" role="status"></p><details><summary>I already have a code</summary>'+codeBox()+'</details>')}
function reSync(){var e=$("sy");if(e){e.innerHTML=syncHtml();bindSync()}}
function bindSync(){syncText();bindCode();on("sb",function(){$("sb").disabled=true;Sync.start().then(reSync,function(){if($("sb"))$("sb").disabled=false;if($("sbm"))$("sbm").textContent="Could not reach sync. Check your connection and try again."})});
 on("cc",function(){var b=$("cc");navigator.clipboard.writeText(Sync.code()).then(function(){b.textContent="Copied"},function(){b.textContent="Select it above"})});
 on("sn",function(){Sync.now()});on("so",function(){Sync.stop();reSync()})}
function bindCode(){on("cg",function(){var c=$("ci").value,m=$("cm");if(!Sync.valid(c)){m.innerHTML='<p class="err">That code is not complete. It has 20 letters and numbers.</p>';return}
 $("cg").disabled=true;m.innerHTML='<p class="mut">Looking for your progress…</p>';
 Sync.find(c).then(function(r){if(!r||!isState(r)){m.innerHTML='<p class="err">No progress found for that code. Check it and try again.</p>';$("cg").disabled=false;return}
  /* Joining: keep what was done on both devices. */
  S.e=r.e=Math.max(S.e||0,r.e||0);S=merge(S,r);store();D=null;Sync.link(c);today()},function(){m.innerHTML='<p class="err">Could not reach sync. Check your connection and try again.</p>';$("cg").disabled=false})})}

/* ---------- start ---------- */
load();var shownDay=day();
Sync.init({get:function(){return S},set:function(s){if(!isState(s))return;S=s;store();if(VIEW==="today"||VIEW==="welcome")today()},merge:merge,same:same},syncText);
today();Sync.now();
document.addEventListener("visibilitychange",function(){if(document.visibilityState==="hidden"){if(Sync.pending())Sync.now();return}if(VIEW==="today"&&day()!==shownDay)today();shownDay=day();Sync.now()});
window.addEventListener("online",function(){Sync.now()});
/* Another tab of the app saved something: take it in, so tabs never overwrite each other. */
window.addEventListener("storage",function(e){if(e.key!==KEY||!e.newValue)return;try{var o=JSON.parse(e.newValue);if(isState(o)){S=merge(S,o);if(VIEW==="today")today()}}catch(x){}});
setInterval(function(){if(day()!==shownDay){shownDay=day();if(VIEW==="today")today()}},60000);
if("serviceWorker"in navigator&&location.protocol!=="file:")navigator.serviceWorker.register("sw.js").catch(function(){});
window.LINGUA={judge:judge,by:BY,merge:merge,forvo:forvo};
})();
