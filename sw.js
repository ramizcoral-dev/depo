// DEPO DEFTERİ: internet yokken uygulama açılabilsin.
// Yalnız uygulama sayfası saklanır; defter verisi telefonda ayrıca durur, buradan geçmez.
// İnternet varsa her zaman yeni sayfa alınır; 3 saniyede gelmezse saklanan gösterilir.
// Aynı sitede başka uygulamalar da var: yalnız "depo-defteri-" adlı depolara dokunulur.
var KASA = "depo-defteri-1";
var SAYFA = "./";

self.addEventListener("install", function (e) {
  e.waitUntil(caches.open(KASA)
    .then(function (c) { return c.add(new Request(SAYFA, { cache: "reload" })); })
    .then(function () { return self.skipWaiting(); }));
});

self.addEventListener("activate", function (e) {
  e.waitUntil(caches.keys()
    .then(function (adlar) {
      return Promise.all(adlar
        .filter(function (a) { return a.indexOf("depo-defteri-") === 0 && a !== KASA; })
        .map(function (a) { return caches.delete(a); }));
    })
    .then(function () { return self.clients.claim(); }));
});

self.addEventListener("fetch", function (e) {
  var istek = e.request;
  if (istek.mode !== "navigate" || !/\/(index\.html)?$/.test(new URL(istek.url).pathname)) return;

  var ag = fetch(istek.url, { cache: "no-cache" }).then(function (y) {
    if (!y.ok) throw new Error("http " + y.status);
    var kopya = y.clone();
    return caches.open(KASA)
      .then(function (c) { return c.put(SAYFA, kopya); })
      .then(function () { return y; });
  });
  e.waitUntil(ag.catch(function () {}));

  e.respondWith(new Promise(function (ver) {
    var bitti = false;
    function sonuc(y) { if (!bitti) { bitti = true; ver(y); } }
    function sakli() { return caches.open(KASA).then(function (c) { return c.match(SAYFA); }); }
    var sure = setTimeout(function () { sakli().then(function (s) { if (s) sonuc(s); }); }, 3000);
    ag.then(function (y) { clearTimeout(sure); sonuc(y); })
      .catch(function () { clearTimeout(sure); sakli().then(function (s) { sonuc(s || Response.error()); }); });
  }));
});
