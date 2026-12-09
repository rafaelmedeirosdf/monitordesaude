/* Saúde+ Service Worker — v20261207-v26
   Estratégia:
   - index.html / navegação: NETWORK-FIRST (sempre pega a versão nova; cache só se offline)
   - Demais arquivos: cache-first com atualização em segundo plano
*/
var CACHE_NAME = 'saude-plus-v20261207-v26';

self.addEventListener('install', function(e){
  self.skipWaiting(); // ativa imediatamente, sem esperar
});

self.addEventListener('activate', function(e){
  e.waitUntil(
    caches.keys().then(function(keys){
      return Promise.all(keys.map(function(k){
        if(k !== CACHE_NAME) return caches.delete(k); // apaga caches antigos
      }));
    }).then(function(){ return self.clients.claim(); })
  );
});

self.addEventListener('message', function(e){
  if(e.data && e.data.type === 'SKIP_WAITING') self.skipWaiting();
});

self.addEventListener('fetch', function(e){
  var req = e.request;
  if(req.method !== 'GET') return;

  var url = new URL(req.url);
  var ehNavegacao = req.mode === 'navigate' || url.pathname === '/' || url.pathname.endsWith('/index.html');

  if(ehNavegacao){
    // NETWORK-FIRST: sempre tenta a rede primeiro
    e.respondWith(
      fetch(req).then(function(resp){
        var clone = resp.clone();
        caches.open(CACHE_NAME).then(function(c){ c.put(req, clone); });
        return resp;
      }).catch(function(){
        return caches.match(req); // offline → usa cache
      })
    );
    return;
  }

  // Demais recursos: cache-first + atualização em segundo plano
  e.respondWith(
    caches.match(req).then(function(cached){
      var fetchPromise = fetch(req).then(function(resp){
        if(resp && resp.status === 200 && url.origin === location.origin){
          var clone = resp.clone();
          caches.open(CACHE_NAME).then(function(c){ c.put(req, clone); });
        }
        return resp;
      }).catch(function(){ return cached; });
      return cached || fetchPromise;
    })
  );
});
