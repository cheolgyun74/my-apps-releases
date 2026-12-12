// YesanCalendar Mobile — iOS/Android PWA Service Worker
// 전략: HTML/JS/CSS는 Network-First (항상 최신 자동 반영, 오프라인 시 캐시 폴백)
//       외부 Google API 및 버전 체크 요청은 절대 캐시하지 않고 직통

const CACHE_NAME = 'yesancal-pwa-v1';

self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) =>
      cache.addAll(['./', './index.html', './manifest.webmanifest', './icon-calendar.svg', './apple-touch-icon.png']).catch(() => {})
    )
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  // Google API / OAuth / GitHub versions.json은 항상 네트워크 직접 호출
  if (
    url.hostname.includes('googleapis.com') ||
    url.hostname.includes('google.com') ||
    url.hostname.includes('githubusercontent.com')
  ) {
    return;
  }

  // 동일 출처 앱 리소스: Network-First -> 오프라인 폴백
  if (url.origin === self.location.origin) {
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res && res.status === 200) {
            const clone = res.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(req, clone)).catch(() => {});
          }
          return res;
        })
        .catch(() => caches.match(req).then((cached) => cached || caches.match('./index.html')))
    );
  }
});
