let SW_NAME = 'sw_itakeo_mirror_20261209b';
self.addEventListener('fetch', function (event) {
	event.respondWith(
	  caches.match(event.request).then(res => {
		return res ||
		  fetch(event.request).then(responese => {
			  const responeseClone = responese.clone();
			  caches.open(SW_NAME).then(cache => {
				cache.put(event.request, responeseClone);
			  });
			  return responese;
			}).catch(err => {
			  return new Response(null, {status:503, statusText:'Service Unavailable'});
			});
	  })
	)
});

self.addEventListener('activate', event => {
	event.waitUntil(
		caches.keys().then(cacheNames => {
		return Promise.all(
			cacheNames.filter(cacheName => {
			return cacheName !== SW_NAME;
			}).map(cacheName => {
			return caches.delete(cacheName); 
			})
		);
		}).then(()=>{
			return self.clients.claim();
		})
	);
});
self.addEventListener('install', function (event) {
	event.waitUntil(
        Promise.resolve().then(() => self.skipWaiting())
    );
});