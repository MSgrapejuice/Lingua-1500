// Runs the real app in Chromium at phone and laptop size. Part C (sync) needs the Firestore emulator on port 8085 with firebase/firestore.rules and project demo-l.
const {chromium}=require(process.env.PW||'playwright');const fs=require('fs'),path=require('path'),http=require('http');
const APP=path.join(__dirname,'../docs'),SHOT=process.env.SHOTS||'/tmp/shots';fs.mkdirSync(SHOT,{recursive:true});
const T={'.html':'text/html','.js':'text/javascript','.css':'text/css','.webmanifest':'application/manifest+json','.woff2':'font/woff2','.png':'image/png'};
const BASE=`http://localhost:${+process.env.PORT||8099}/lingua/`;
const DOCS=process.env.DOCS||'http://127.0.0.1:8085/v1/projects/demo-l/databases/(default)/documents'; // set DOCS to test against the real storage
const run=s=>!process.env.ONLY||process.env.ONLY.includes(s),PORT=+process.env.PORT||8099; // ONLY=AC runs parts A and C
const srv=http.createServer((q,r)=>{let p=decodeURIComponent(q.url.split('?')[0]).replace(/^\/lingua\//,'')||'index.html';const f=path.join(APP,p);
 if(!fs.existsSync(f)){r.writeHead(404);return r.end()}let b=fs.readFileSync(f);if(p==='config.js')b='window.SYNC_PROJECT="";window.SYNC_BASE="'+DOCS+'";';
 r.writeHead(200,{'content-type':T[path.extname(f)]||'text/plain'});r.end(b)});
let pass=0,fail=0;const ok=(c,m)=>{c?pass++:fail++;console.log((c?'ok   ':'FAIL ')+m)};
const day=n=>new Date(2027,0,4+n,10,0,0);
const st=p=>p.evaluate(()=>JSON.parse(localStorage.getItem('lingua1500-v1')));
const cur=p=>p.evaluate(()=>{const en=document.querySelector('.q .w').textContent,h=(document.querySelector('.q .hint')||{}).textContent||'';const w=WORDS.find(r=>r[2]===en&&r[3]===h);return{id:w[0],es:w[4],pt:w[5],it:w[6],boxes:[...document.querySelectorAll('.f input')].map(i=>i.lang)}});
async function round(p,fn){let n=0;while(await p.$('.q')){const w=await cur(p);for(const l of w.boxes){const v=fn(w,l,n);if(v)await p.fill('#a_'+l,v)}n++;
  if(await p.isEnabled('#chk'))await p.click('#chk');else await p.click('#idk');await p.click('#nx')}return n}
const right=(w,l)=>w[l][0];
async function first(p,kinds,pace){await p.click('#go');for(const l of ['es','pt','it']){if(!kinds[l])await p.uncheck(`input[data-l=${l}]`);else if(kinds[l]==='r')await p.click(`button[data-l=${l}][data-k=r]`)}await p.click('#nx');if(pace)await p.click(`button[data-p="${pace}"]`);await p.click('#ok')}
(async()=>{await new Promise(r=>srv.listen(PORT,r));
const b=await chromium.launch(process.env.PROXY?{proxy:{server:process.env.PROXY,bypass:'localhost,127.0.0.1'}}:{});const phone={viewport:{width:390,height:844},deviceScaleFactor:2,hasTouch:true,isMobile:true,userAgent:'Mozilla/5.0 (iPhone; CPU iPhone OS 19_0 like Mac OS X) AppleWebKit/605.1.15 Version/19.0 Mobile Safari/604.1'};
const errs=[];const mk=async(o,d)=>{const c=await b.newContext(o),p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>m.type()==='error'&&errs.push(m.text()));await p.clock.setFixedTime(day(d||0));await p.goto(BASE);return[c,p]};
const shot=(p,n)=>p.screenshot({path:SHOT+'/'+n+'.png'});
const wide=async(p,n)=>ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'no sideways scroll: '+n);
if(run("A")){ // A: first open, all new, 5 words
 const [c,p]=await mk(phone);await shot(p,'01-welcome');ok(await p.isVisible('text=Add to Home Screen')&&await p.isVisible('text=Continue in browser'),'welcome shows install steps and Continue in browser');await wide(p,'welcome');
 await p.click('#go');for(const l of ['es','pt','it'])await p.uncheck(`input[data-l=${l}]`);ok(await p.isDisabled('#nx'),'at least one language is required');for(const l of ['es','pt','it'])await p.check(`input[data-l=${l}]`);await shot(p,'02-langs');await wide(p,'languages');
 await p.click('#nx');ok((await p.textContent('.seg')).includes('5 · suggested10 · suggested'),'all new: 5 or 10 suggested');await p.click('button[data-p="5"]');ok((await p.textContent('#calc')).includes('5 words in 3 languages means 15 answers'),'pace explained');await p.click('button[data-p=c]');await p.fill('#cp','4');await shot(p,'03-pace');await p.click('#ok');
 ok(await p.textContent('#snew')==='4'&&await p.textContent('#sdue')==='0','Today counters at start');
 await p.click('#lrn');await shot(p,'04-new-sheet');ok((await p.$$('.it')).length===4&&(await p.$$('.it a.lk')).length===12,'new words shown first with a Forvo link each');await wide(p,'sheet');
 await p.click('#bk');ok(await p.isVisible('text=New words to learn (4)')&&await p.textContent('#snew')==='0','untested words wait on Today and use up the pace');await shot(p,'05-today-pending');
 await p.clock.setFixedTime(day(1));await p.reload();ok(await p.textContent('#snew')==='0'&&await p.isVisible('text=New words to learn (4)'),'still so the next day');await p.clock.setFixedTime(day(0));await p.reload();
 await p.click('#tst');
 const w1=await cur(p);await p.fill('#a_es',w1.es[0].toUpperCase()+' !');await p.fill('#a_pt',w1.pt[0]);await p.fill('#a_it','zzz');await p.click('#chk');await shot(p,'06-wrong-one');
 ok((await p.$$('.fb.ok')).length===2&&(await p.$$('.fb.no')).length===1&&(await p.textContent('.fb.no')).includes('zzz'),'one wrong language marked alone, typed answer shown');
 let s=await st(p);const D=s.c[w1.id+':it'][3];ok(s.c[w1.id+':es'][0]===1&&s.c[w1.id+':es'][1]===D+1&&s.c[w1.id+':it'][0]===0&&s.c[w1.id+':it'][1]===D+1&&s.c[w1.id+':it'][5]===0,'right: stage 1 tomorrow; wrong: only Italian reset, tomorrow, in My mistakes');
 await p.click('#nx');let retry=null;while(await p.$('.q')){const w=await cur(p);if(w.id===w1.id)retry=w.boxes;for(const l of w.boxes)await p.fill('#a_'+l,w[l][0]);await p.click('#chk');await p.click('#nx')}
 ok(JSON.stringify(retry)==='["it"]','asked again in the same session, Italian only');s=await st(p);ok(s.c[w1.id+':it'][0]===0,'the repeat does not count');
 const t=await p.textContent('#main');ok(t.includes('92%')&&t.includes('Italian75%')&&t.includes('Spanish100%')&&t.includes('1 word needs practice'),'session end: overall and per language on first tries');await shot(p,'07-summary');
 await p.click('#bk');ok(await p.textContent('#sknow')==='3','learned counts words right in all languages');await shot(p,'08-today');
 // mistakes practice: 3 rounds, schedule untouched
 const before=(await st(p)).c[w1.id+':it'].slice(0,3);for(let i=0;i<3;i++){await p.click('button[data-m=it], #mall');await round(p,right);await p.click('#bk')}
 s=await st(p);ok(s.c[w1.id+':it'][5]===-1&&JSON.stringify(s.c[w1.id+':it'].slice(0,3))===JSON.stringify(before),'mistake leaves after 3 right in a row, schedule unchanged');
 // reopen
 await p.close();const p2=await c.newPage();await p2.clock.setFixedTime(day(0));await p2.goto(BASE);ok(await p2.textContent('#sknow')==='3','close and reopen keeps progress');
 // later dates: follow the intervals for a right-only word
 let d=0;const seen=[];const w2=Object.keys(s.c).map(k=>k.split(':')[0]).find(i=>i!==w1.id);
 for(const gap of [1,2,4,7,12,20,35,35]){d+=gap;await p2.clock.setFixedTime(day(d-1));await p2.reload();const early=(await st(p2)).c[w2+':es'][1]<=D+d-1;await p2.clock.setFixedTime(day(d));await p2.reload();
  const due=+(await p2.textContent('#sdue'));await p2.click('#rev');await round(p2,right);await p2.click('#bk');seen.push(!early&&due>0)}
 ok(seen.every(Boolean),'reviews come after 1, 2, 4, 7, 12, 20, 35, 35 days and not before');
 // overdue
 await p2.clock.setFixedTime(day(d+60));await p2.reload();ok(+(await p2.textContent('#sdue'))===12,'overdue reviews stay due after missed days');
 // review shows only due languages
 await p2.evaluate(id=>{const k='lingua1500-v1',s=JSON.parse(localStorage.getItem(k));s.c[id+':es'][1]+=500;localStorage.setItem(k,JSON.stringify(s))},w2);await p2.reload();await p2.click('#rev');let bx;while(await p2.$('.q')){const w=await cur(p2);if(w.id===w2)bx=w.boxes;for(const l of w.boxes)await p2.fill('#a_'+l,w[l][0]);await p2.click('#chk');await p2.click('#nx')}ok(JSON.stringify(bx)==='["pt","it"]','a review asks only the languages due');await p2.click('#bk');
 // backup / restore
 await p2.click('#set');await shot(p2,'09-settings');await wide(p2,'settings');await p2.evaluate(()=>{navigator.clipboard.writeText=()=>Promise.reject()});await p2.click('#bcp');await p2.waitForSelector('#btx:visible');const bk=await p2.inputValue('#btx');
 const [c3,p3]=await mk(phone,d+60);await first(p3,{es:'n',pt:'n',it:'n'});await p3.click('#set');await p3.click('#rd summary');await p3.fill('#rtx','{"bad":1}');await p3.click('#rst');ok(await p3.isVisible('text=Nothing was changed'),'bad backup refused');
 await p3.fill('#rtx',bk);await p3.click('#rst');await p3.click('#ryes');ok(JSON.stringify((await st(p3)).c)===JSON.stringify((await st(p2)).c)&&await p3.textContent('#sknow')==='4','backup restored on a fresh phone');
 await c3.close();
 // offline
 await p2.evaluate(()=>navigator.serviceWorker.ready.then(()=>new Promise(r=>setTimeout(r,500))));await c.setOffline(true);await p2.close();const p4=await c.newPage();await p4.clock.setFixedTime(day(d+61));srv.closeAllConnections();await p4.goto(BASE);ok(await p4.textContent('#sknow')==='4','opens offline with progress');
 ok(await p4.evaluate(()=>document.fonts.load('16px "Space Grotesk"').then(f=>f.length>0)),'fonts load offline');await p4.click('#lrn');await p4.click('#go');await round(p4,right);await p4.click('#bk');ok(await p4.textContent('#sknow')==='8','learning works offline');await c.close();
}
if(run("B")){ // B: refresh
 const [c,p]=await mk(phone);await p.click('#go');for(const l of ['es','it'])await p.click(`button[data-l=${l}][data-k=r]`);await p.click('#nx');ok((await p.textContent('.seg')).includes('20 · suggested')&&await p.getAttribute('button[data-p="20"]','aria-pressed')==='true','a refresh language: 20 suggested');await p.click('button[data-p="5"]');await p.click('#ok');
 await p.click('#lrn');const tx=await p.textContent('.it');ok(tx.includes('test first')&&(await p.$$('.it a.lk')).length===5,'mixed: only the New language is shown before the test');await shot(p,'10-mixed-sheet');await p.click('#go');
 const w=await cur(p);await p.setViewportSize({width:390,height:430});await p.waitForTimeout(100);await p.fill('#a_es',w.es[0]);await shot(p,'11-quiz-keyboard');
 const vis=await p.evaluate(()=>{const h=innerHeight;return[...document.querySelectorAll('.f input,#chk')].every(e=>{const r=e.getBoundingClientRect();return r.top>=0&&r.bottom<=h})});ok(vis,'3 boxes and Check visible in the 430px left above a keyboard');
 await p.setViewportSize({width:320,height:300});await p.waitForTimeout(100);await p.focus('#a_it');ok(await p.evaluate(()=>{const a=document.querySelector('#a_it').getBoundingClientRect(),q=document.querySelector('#chk').getBoundingClientRect();return a.bottom<=q.top&&q.bottom<=innerHeight}),'small phone: focused box and Check still visible');await p.setViewportSize({width:390,height:844});
 await p.click('#chk');const s=await st(p),D=s.c[w.id+':es'][3];ok(s.c[w.id+':es'][0]===4&&s.c[w.id+':es'][1]===D+7,'refresh, right first time: back in 7 days');ok(s.c[w.id+':it'][0]===0&&s.c[w.id+':it'][1]===D+1&&s.c[w.id+':it'][5]===0,"refresh, don't know: tomorrow and My mistakes");
 await p.click('#nx');await round(p,right);ok((await p.textContent('#main')).includes('5 words you still knew'),'end of session: words still known');await p.click('#bk');
 await p.clock.setFixedTime(day(7));await p.reload();await p.click('#rev');await round(p,right);const s2=await st(p);ok(s2.c[w.id+':es'][1]===D+7+12,'then 12 days');await c.close();
 const [c2,p2]=await mk({viewport:{width:1366,height:768}});await shot(p2,'12-laptop-welcome');await first(p2,{es:'r',pt:'r',it:'r'});await p2.click('#lrn');ok(await p2.$('.q')!==null,'all refresh: straight to the test');
 const x=await cur(p2);for(const l of x.boxes){await p2.keyboard.type(x[l][0]);await p2.keyboard.press('Enter')}ok((await p2.$$('.fb.ok')).length===3,'keyboard only: Enter moves on and checks');await shot(p2,'13-laptop-answer');await p2.keyboard.press('Enter');ok((await p2.$$('.f')).length===3,'Enter goes to the next word');await shot(p2,'14-laptop-quiz');await c2.close();
}
if(run("C")){ // C: sync between two devices, against the real Firestore emulator and rules
 const [c1,p1]=await mk(phone);await first(p1,{es:'r',pt:'n',it:'r'},'5');await p1.click('#set');await p1.click('#sb');await p1.waitForSelector('#cd');const code=await p1.textContent('#cd');await shot(p1,'15-sync');await p1.click('#bk');await p1.click('#lrn');await p1.click('#go');await round(p1,right);await p1.click('#bk');await p1.waitForFunction(()=>document.getElementById('sync').textContent==='Synced');
 const [c2,p2]=await mk({viewport:{width:1366,height:768}});await p2.fill('#ci','ABCD-EFGH-JKMN-PQRS-TUVW');await p2.click('#cg');await p2.waitForSelector('text=No progress found');ok(true,'wrong code refused');await p2.fill('#ci',code.toLowerCase());await p2.click('#cg');await p2.waitForSelector('#sknow');ok(await p2.textContent('#sknow')==='5','laptop gets the phone progress with the code');
 // both devices change things while offline, then meet
 for(const p of [p1,p2]){await p.clock.setFixedTime(day(1));await p.evaluate(()=>navigator.serviceWorker.ready.then(()=>new Promise(r=>setTimeout(r,500))));await p.reload()}
 await c1.setOffline(true);await c2.setOffline(true);
 const missed={};await p1.click('#rev');await round(p1,(w,l)=>{const k=w.id+l;if(missed[k])return w[l][0];missed[k]=1;return'zzz'});await p1.click('#bk');ok((await p1.textContent('#sync')).includes('will sync later'),'offline: says it will sync later');
 await p2.click('#lrn');await p2.click('#go');await round(p2,right);await p2.click('#bk');
 const a=await st(p1),z=await st(p2);
 await c1.setOffline(false);await p1.evaluate(()=>window.dispatchEvent(new Event('online')));await p1.waitForFunction(()=>document.getElementById('sync').textContent==='Synced');
 await c2.setOffline(false);await p2.evaluate(()=>window.dispatchEvent(new Event('online')));await p2.waitForFunction(()=>document.getElementById('sync').textContent==='Synced');
 await p1.reload();await p1.waitForFunction(()=>document.getElementById('sync').textContent==='Synced');
 const f1=await st(p1),f2=await st(p2);const norm=s=>JSON.stringify(Object.keys(s.c).sort().map(k=>[k,s.c[k]]));
 ok(norm(f1)===norm(f2)&&Object.keys(f1.c).length===30,'both devices end up the same, with the new words from the laptop');
 ok(Object.keys(missed).length===5&&Object.keys(missed).every(k=>{const id=k.slice(0,5)+':'+k.slice(5);return f2.c[id][0]===0&&f2.c[id][5]===0}),'and the mistakes made on the phone');
 // restore spreads to the other device
 await p1.click('#set');await p1.click('#rd summary');await p1.fill('#rtx',JSON.stringify({app:'lingua1500',state:a}));await p1.click('#rst');await p1.click('#ryes');await p1.waitForFunction(()=>document.getElementById('sync')&&document.getElementById('sync').textContent==='Synced');await p2.reload();await p2.waitForFunction(()=>document.getElementById('sync').textContent==='Synced');
 ok(Object.keys((await st(p2)).c).length===15,'a restored backup reaches the other device');
 // what the storage sees, and the rules
 const U=DOCS+'/progress';
 const id=await p1.evaluate(async c=>{const h=await crypto.subtle.digest('SHA-256',new TextEncoder().encode('lingua1500-id:'+c.replace(/-/g,'')));return[...new Uint8Array(h)].map(x=>x.toString(16).padStart(2,'0')).join('')},code);
 const doc=await(await fetch(U+'/'+id)).json();ok(!doc.fields.d.stringValue.includes('w0001'),'stored progress is unreadable without the code');
 ok((await fetch(U)).status===403,'rules: nobody can list');ok((await fetch(U+'/'+id,{method:'DELETE'})).status===403,'rules: nobody can delete');
 ok((await fetch(U+'/abc',{method:'PATCH',body:'{"fields":{"d":{"stringValue":"x"},"n":{"integerValue":"1"}}}'})).status===403,'rules: other names refused');ok((await fetch(U+'/'+'a'.repeat(64),{method:'PATCH',body:'{"fields":{"d":{"stringValue":"x"},"n":{"integerValue":"1"},"x":{"stringValue":"x"}}}'})).status===403,'rules: other fields refused');ok((await fetch(U+'/'+id,{method:'PATCH',body:'{"fields":{"d":{"stringValue":"x"},"n":{"integerValue":"1"}}}'})).status===403,'rules: an old version cannot overwrite a newer one');
 // size after years of use
 const big=await p2.evaluate(async()=>{const s=JSON.parse(localStorage.getItem('lingua1500-v1'));WORDS.forEach((w,i)=>['es','pt','it'].forEach((l,j)=>s.c[w[0]+':'+l]=[1+(i*7+j)%7,20800+(i*31+j*7)%60,1798000000+(i*7919+j*104729)%90000000,20457+i%300,0,(i+j)%4-1,1798000000+(i*6007)%90000000]));localStorage.setItem('lingua1500-v1',JSON.stringify(s));return JSON.stringify(s).length});
 await p2.reload();await p2.waitForFunction(()=>document.getElementById('sync').textContent==='Synced',null,{timeout:20000});const d2=await(await fetch(U+'/'+id)).json();ok(d2.fields.d.stringValue.length<450000,'full progress ('+Math.round(big/1024)+' KB) syncs as '+Math.round(d2.fields.d.stringValue.length/1024)+' KB, limit 879');
 const t0=Date.now();await p2.evaluate(()=>document.getElementById('set').click());await p2.click('#bk');ok(Date.now()-t0<1500,'Today still opens fast with every word started ('+(Date.now()-t0)+' ms)');
 await c1.close();await c2.close();
}
if(run("D")){ // D: answer checking
 const [c,p]=await mk(phone);await first(p,{es:'r',pt:'r',it:'r'});
 const j=(en,l,v,h)=>p.evaluate(([en,l,v,h])=>{const r=WORDS.find(r=>r[2]===en&&(h===undefined||r[3]===h));if(!r)throw Error('no '+en);return LINGUA.judge(LINGUA.by[r[0]],l,v)},[en,l,v,h]);
 const yes=[['house','es','CASA'],['house','es','la casa'],['house','es','  casa. '],['water','it',"l'acqua"],['water','it','l’acqua'],['water','it','lacqua'],['water','it','acqua'],['tired','es','cansada'],['coffee','es','cafe'],['there is, there are','it',"c'è"],['there is, there are','it','ce'],['a little','it','un po'],['when','it','quando'],['How do you say that?','es','como se dice'],['The bill, please','pt','a conta por favor'],['Monday','pt','segunda feira'],['Monday','pt','segunda'],['friend','it',"l'amica"],['I miss you','pt','estou com saudades de você']];
 for(const [e,l,v] of yes){const r=await j(e,l,v);ok(r.ok,'accepts '+l+' "'+v+'" for '+e+(r.note?'  ['+r.note+']':''))}
 let r=await j('house','it','la maison');ok(!r.ok,'rejects a wrong word');r=await j('window','es','la finestra');ok(!r.ok&&r.mix[0]==='it','spots Italian typed in the Spanish box');
 r=await j('grandmother','pt','avô');ok(!r.ok&&r.note.includes('grandfather'),'avô for grandmother is wrong, with the reason');r=await j('grandmother','pt','avo');ok(r.ok&&r.note.includes('avó'),'avo accepted, spelling shown');r=await j('year','es','ano');ok(r.ok&&r.note.includes('anus'),'ano for año pointed out');r=await j('problem','es','la problema');ok(r.ok&&/article/.test(r.note),'wrong article pointed out: '+r.note);
 const bad=await p.evaluate(()=>{const o=[];WORDS.forEach(w=>['es','pt','it'].forEach((l,i)=>w[4+i].forEach(a=>{const r=LINGUA.judge(LINGUA.by[w[0]],l,a.replace('~',''));if(!r.ok||/spelling|article/.test(r.note))o.push(w[2]+' '+a+' '+r.note);const n=LINGUA.judge(LINGUA.by[w[0]],l,a.replace('~','').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase());if(!n.ok)o.push('noaccent '+w[2]+' '+a)})));return o});ok(!bad.length,'every listed answer is accepted, with and without accents '+bad.slice(0,8).join(' | '));
 const long=await p.evaluate(()=>WORDS.map(w=>w[2]+w[3]).sort((a,b)=>b.length-a.length).slice(0,4));console.log('longest prompts',long);
 await c.close();
 const [cd,pd]=await mk({...phone,colorScheme:'dark'});await first(pd,{es:'r',pt:'n',it:'r'});await pd.click('#lrn');await pd.click('#go');const w=await cur(pd);await pd.fill('#a_es',w.it[0]);await pd.click('#chk');await shot(pd,'16-dark-answer');await pd.click('#x');await pd.click('#bk');await shot(pd,'17-dark-today');await cd.close();
}
ok(!errs.filter(e=>!/ERR_INTERNET|Failed to load resource|ERR_/.test(e)).length,'no script errors '+errs.filter(e=>!/ERR_|Failed to load/.test(e)).slice(0,3));
await b.close();srv.close();srv.closeAllConnections();console.log(pass+' passed, '+fail+' failed');process.exit(fail?1:0)})().catch(e=>{console.log('CRASH',e.message);process.exit(2)});
