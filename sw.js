/* ObraNote — service worker. Cachea SOLO el shell (index.html).
   Las fotos y notas de voz viven en IndexedDB y NO pasan por aquí.
   Al desplegar una versión nueva: sube el número de VERSION. */
var VERSION = "obranote-shell-v3";
var SHELL = ["./", "./index.html"];

self.addEventListener("install", function(e){
  self.skipWaiting();
  e.waitUntil(
    caches.open(VERSION).then(function(c){ return c.addAll(SHELL); })["catch"](function(){})
  );
});

self.addEventListener("activate", function(e){
  e.waitUntil(
    caches.keys().then(function(ks){
      return Promise.all(ks.map(function(k){ return k === VERSION ? null : caches["delete"](k); }));
    }).then(function(){ return self.clients.claim(); })["catch"](function(){})
  );
});

self.addEventListener("message", function(e){
  if (e.data !== "unregister") return;
  self.registration.unregister().then(function(){
    return caches.keys().then(function(ks){
      return Promise.all(ks.map(function(k){ return caches["delete"](k); }));
    });
  })["catch"](function(){});
});

self.addEventListener("fetch", function(e){
  var req = e.request;
  if (req.method !== "GET") return;
  var url;
  try { url = new URL(req.url); } catch(err){ return; }
  if (url.origin !== self.location.origin) return;   /* fuentes externas: no las tocamos */
  e.respondWith(
    fetch(req).then(function(res){
      if (res && res.ok && res.type === "basic"){
        var copia = res.clone();
        caches.open(VERSION).then(function(c){ c.put(req, copia); })["catch"](function(){});
      }
      return res;
    })["catch"](function(){
      return caches.match(req).then(function(hit){
        if (hit) return hit;
        return caches.match("./index.html").then(function(h2){
          return h2 || caches.match("./");
        });
      });
    })
  );
});
