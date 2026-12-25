/* Menyimpan berkas tampilan di perangkat supaya aplikasi terbuka seketika.
   Setiap kali mengubah berkas frontend (selain config.js), naikkan angka VERSI. Data transaksi tidak disimpan di sini. */
const VERSI = 'po-1.2.0';
const BERKAS = ['./', 'index.html', 'css/style.css', 'js/tema.js', 'js/ikon.js', 'js/data.js', 'js/ui.js', 'js/ekspor.js', 'js/staff.js', 'js/admin.js', 'js/app.js',
  'js/config.js', 'assets/inter.woff2', 'assets/ikon.svg', 'manifest.json', 'vendor/jspdf.umd.min.js', 'vendor/jspdf.plugin.autotable.min.js'];
self.addEventListener('install', e => e.waitUntil(caches.open(VERSI).then(c => c.addAll(BERKAS.map(b => new Request(b, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('po-') && x !== VERSI).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  if (u.pathname.endsWith('/config.js')) {   // alamat server selalu diambil yang terbaru bila daring
    e.respondWith(fetch(e.request, { cache: 'no-cache' }).then(r => { const s = r.clone(); caches.open(VERSI).then(c => c.put('js/config.js', s)); return r; }).catch(() => caches.match('js/config.js')));
    return;
  }
  e.respondWith(caches.open(VERSI).then(c => c.match(e.request, { ignoreSearch: true })).then(r => r || fetch(e.request)));
});
