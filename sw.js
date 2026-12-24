/* DARLOG 서비스워커 — 앱 껍데기는 미리, 글꼴·저장 도구는 쓸 때 담아 둔다 */
const VER = 'moon-v2-p2d-151';
const SHELL = ['./', './index.html', './manifest.webmanifest', './icons/icon-192.png', './icons/icon-512.png', './icons/icon-maskable-512.png', './icons/apple-touch-icon.png', './bg/snow-base.png', './bg/snowman.png'];
const RUNTIME = 'moon-v2-rt2';   // 예전 칸(opaque 응답이 담겼을 수 있음)은 activate에서 지운다
const CDN = /(fonts\.googleapis\.com|fonts\.gstatic\.com|cdn\.jsdelivr\.net|fastly\.jsdelivr\.net|cdnjs\.cloudflare\.com|hangeul\.pstatic\.net|spoqa\.github\.io)$/;
self.addEventListener('install', e => { e.waitUntil(caches.open(VER).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VER && k !== RUNTIME).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const req = e.request; if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.pathname.endsWith('.mp3')) return;   // 배경음악은 브라우저가 직접 (구간 요청이라 SW를 거치지 않게)
  if (req.mode === 'navigate') {   // 새 버전을 먼저, 오프라인이면 담아 둔 것
    e.respondWith(fetch(req).then(r => { const c = r.clone(); caches.open(VER).then(x => x.put('./index.html', c)); return r; }).catch(() => caches.match('./index.html')));
    return;
  }
  if (url.origin === location.origin) { e.respondWith(caches.match(req).then(r => r || fetch(req))); return; }
  if (CDN.test(url.hostname)) {    // 글꼴·html2canvas: 담아 둔 것 먼저 주고 뒤에서 새로 받기
    e.respondWith(caches.open(RUNTIME).then(async c => {
      let hit = await c.match(req);
      if (hit && hit.type === 'opaque' && req.mode === 'cors') hit = null;   // cors 요청에 opaque를 주면 실패한다
      const net = fetch(req).then(r => { if (r && r.ok) c.put(req, r.clone()); return r; }).catch(() => hit || Response.error());   // 정상 응답만 담는다
      return hit || net;
    }));
  }
});
