// Raise VERSION with every release, so phones download the new files.
var VERSION="v2",CACHE="lingua1500-"+VERSION;
var FILES=["./","index.html","style.css","words.js","config.js","sync.js","app.js","manifest.webmanifest","fonts/inter.woff2","fonts/space-grotesk.woff2","icons/192.png","icons/512.png","icons/apple.png"];
self.addEventListener("install",function(e){e.waitUntil(caches.open(CACHE).then(function(c){return c.addAll(FILES.map(function(f){return new Request(f,{cache:"reload"})}))}).then(function(){return self.skipWaiting()}))});
self.addEventListener("activate",function(e){e.waitUntil(caches.keys().then(function(ks){return Promise.all(ks.filter(function(k){return k.indexOf("lingua1500-")===0&&k!==CACHE}).map(function(k){return caches.delete(k)}))}).then(function(){return self.clients.claim()}))});
self.addEventListener("fetch",function(e){var u=new URL(e.request.url);if(e.request.method!=="GET"||u.origin!==location.origin)return;
 e.respondWith(caches.open(CACHE).then(function(c){return c.match(e.request,{ignoreSearch:true}).then(function(r){return r||(e.request.mode==="navigate"?c.match("index.html"):null)||fetch(e.request)})}))});
