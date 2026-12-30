/* Sync between devices. Progress is encrypted with the private code before it leaves the device;
   the storage only sees scrambled text under a name derived from the code. */
var Sync=(function(){
 var KEY="lingua1500-sync",ABC="ABCDEFGHJKMNPQRSTUVWXYZ23456789",N=20;
 var code=null,busy=null,again=false,timer=null,status="off",onStatus=function(){},io=null;
 try{code=localStorage.getItem(KEY)||null}catch(e){}
 function base(){return window.SYNC_BASE||(window.SYNC_PROJECT?"https://firestore.googleapis.com/v1/projects/"+encodeURIComponent(window.SYNC_PROJECT)+"/databases/(default)/documents":"")}
 function set(s){status=s;onStatus(s)}
 function clean(c){return String(c||"").toUpperCase().replace(/[^A-Z0-9]/g,"")}
 function valid(c){c=clean(c);return c.length===N&&c.split("").every(function(x){return ABC.indexOf(x)>=0})}
 function show(c){return clean(c).replace(/(.{4})(?=.)/g,"$1-")}
 function make(){var o="",b=new Uint8Array(1);while(o.length<N){crypto.getRandomValues(b);if(b[0]<ABC.length*8)o+=ABC[b[0]%ABC.length]}return o}
 function enc(s){return new TextEncoder().encode(s)}
 function hash(s){return crypto.subtle.digest("SHA-256",enc(s))}
 function docId(c){return hash("lingua1500-id:"+c).then(function(h){return Array.from(new Uint8Array(h)).map(function(x){return x.toString(16).padStart(2,"0")}).join("")})}
 function aes(c){return hash("lingua1500-key:"+c).then(function(h){return crypto.subtle.importKey("raw",h,"AES-GCM",false,["encrypt","decrypt"])})}
 function b64(u){var s="";for(var i=0;i<u.length;i+=8192)s+=String.fromCharCode.apply(null,u.subarray(i,i+8192));return btoa(s)}
 function un64(s){return Uint8Array.from(atob(s),function(c){return c.charCodeAt(0)})}
 function pipe(u,T,how){return new Response(new Blob([u]).stream().pipeThrough(new T(how))).arrayBuffer().then(function(b){return new Uint8Array(b)})}
 function seal(c,txt){var iv=crypto.getRandomValues(new Uint8Array(12)),zip=typeof CompressionStream!=="undefined"&&typeof DecompressionStream!=="undefined";
  return(zip?pipe(enc(txt),CompressionStream,"gzip"):Promise.resolve(enc(txt))).then(function(u){return aes(c).then(function(k){return crypto.subtle.encrypt({name:"AES-GCM",iv:iv},k,u)})}).then(function(x){return(zip?"z":"p")+b64(iv)+"."+b64(new Uint8Array(x))})}
 function open(c,s){var p=s.slice(1).split(".");return aes(c).then(function(k){return crypto.subtle.decrypt({name:"AES-GCM",iv:un64(p[0])},k,un64(p[1]))}).then(function(b){b=new Uint8Array(b);return s[0]==="z"?pipe(b,DecompressionStream,"gzip"):b}).then(function(u){return JSON.parse(new TextDecoder().decode(u))})}
 function req(u,o){o=o||{};var a=new AbortController(),t=setTimeout(function(){a.abort()},20000);o.signal=a.signal;o.cache="no-store";return fetch(u,o).then(function(r){clearTimeout(t);return r},function(e){clearTimeout(t);throw e})}
 function get(c){return docId(c).then(function(id){return req(base()+"/progress/"+id)}).then(function(r){
   if(r.status===404)return null;if(!r.ok)throw new Error("get "+r.status);
   return r.json().then(function(d){return open(c,d.fields.d.stringValue).then(function(st){return{state:st,n:+d.fields.n.integerValue}})})})}
 /* n counts the versions. The storage rules only accept the next number, so two devices cannot overwrite each other. */
 function put(c,st,n){return Promise.all([docId(c),seal(c,JSON.stringify(st))]).then(function(x){
   return req(base()+"/progress/"+x[0],{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify({fields:{d:{stringValue:x[1]},n:{integerValue:String(n+1)}}})})}).then(function(r){
   if(r.ok)return true;if(r.status===403||r.status===409)return false;throw new Error("put "+r.status)})}
 /* Read, merge, write. If the other device wrote in between, start again. */
 function round(c,n){return get(c).then(function(r){var local=io.get();
   if(!r)return put(c,local,0).then(function(ok){if(!ok&&n)return round(c,n-1);if(!ok)throw new Error("conflict")});
   var m=io.merge(local,r.state),ms=io.same(m);
   if(ms!==io.same(local))io.set(m);
   if(ms===io.same(r.state))return;
   return put(c,m,r.n).then(function(ok){if(!ok&&n)return round(c,n-1);if(!ok)throw new Error("conflict")})})}
 function now(){if(!code||!base())return Promise.resolve(false);if(busy){again=true;return busy}
  clearTimeout(timer);timer=null;set("busy");var c=code;
  busy=round(c,4).then(function(){busy=null;if(c===code)set("ok");if(again){again=false;return now()}return true},function(){busy=null;again=false;if(c===code)set("wait");return false});return busy}
 function soon(ms){if(!code||!base())return;if(timer)return;timer=setTimeout(function(){timer=null;now()},ms||15000)}
 function keep(c){code=c;try{if(c)localStorage.setItem(KEY,c);else localStorage.removeItem(KEY)}catch(e){}}
 return{init:function(o,cb){io=o;onStatus=cb},available:function(){return!!base()&&!!(window.crypto&&crypto.subtle)},code:function(){return code?show(code):null},status:function(){return status},valid:valid,now:now,soon:soon,
  pending:function(){return!!timer||!!busy},
  start:function(){var c=make();return put(c,io.get(),0).then(function(ok){if(!ok)throw new Error("start");keep(c);set("ok")})},
  /* Resolves to the saved progress, or null when the code has none. The caller merges it, then calls link. */
  find:function(c){return get(clean(c)).then(function(r){return r&&r.state})},
  link:function(c){keep(clean(c));return now()},
  stop:function(){keep(null);clearTimeout(timer);timer=null;set("off")}}
})();
