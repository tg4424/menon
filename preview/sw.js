// MENON 手機網頁版的離線快取：第一次打開後，沒有網路也能玩。
// 外殼（index.html 等）每個版本一份快取；遊戲程式與各語言資料檔名帶雜湊，放在 menon-assets（內容沒變就一直用）；
// 圖片另外放一份長期快取（網址帶雜湊，圖沒變就不重新下載）。
//
// 首頁（index.html）先用快取、不等網路（效能第五輪，docs/perf-2026-11-16.md）。新版怎麼到玩家手上：
//   VERSION 是 index.html 內容的雜湊（build/build.js 填入），所以每次發佈 index.html 有變，sw.js 就跟著變。
//   瀏覽器每次開啟都會繞過 HTTP 快取檢查 sw.js；有新版就在背景安裝（install 先把新版的 index.html、遊戲程式存好），
//   接著立刻接手（skipWaiting＋clients.claim），頁面收到 controllerchange 顯示「有新版本，點這裡重新整理」。
//   玩家不點也沒關係：下一次開啟就是新版。也就是發佈後第二次開啟會在背景更新，最晚第三次開啟一定是新版。
const VERSION = "84e01fad30";
const CACHE = "menonpv-" + VERSION;
const META = "menonpv-meta"; // 記上一版用到的程式／資料檔（清舊檔時保留一代，見 activate）
const IMG_CACHE = "menonpv-img";
const ASSET_CACHE = "menonpv-assets";
const APP = ["app.9c42838c6f.js", "app.61c3e5583d.css"];
const ASSETS = ["app.9c42838c6f.js", "app.61c3e5583d.css", "data.zh.db908d9cd7.js", "late.zh.867f4492dd.js", "data.zhs.70e4cc1ead.js", "late.zhs.06425459f1.js", "data.en.8eb2c9ac34.js", "late.en.3ca8e38a8d.js", "data.ja.9370f44e4b.js", "late.ja.6a3998314f.js", "data.es.2d2c49ea93.js", "late.es.e709a2110a.js", "data.ko.b3a286708f.js", "late.ko.1627baa1c0.js"];
const CORE = ["./", "index.html", "manifest.webmanifest", "icons/icon-180.png", "icons/icon-192.png", "icons/icon-512.png", "icons/maskable-512.png", "icons/favicon-32.png"];
const IMAGES = ["img/agallos.webp?h=1fe95ba4be", "img/agallos_head.webp?h=2455aee7d6", "img/aivenna.webp?h=74e2e768b8", "img/aivenna_head.webp?h=e589cc7ea3", "img/bless_apollo.webp?h=2abb98a443", "img/bless_ares.webp?h=2b8bc51422", "img/bless_athena.webp?h=beaf297886", "img/bless_dionysus.webp?h=269889b47a", "img/bless_eleos.webp?h=9d7019e0b6", "img/bless_hades.webp?h=b51d17c5e2", "img/bless_hephaestus.webp?h=e2822e5ccc", "img/bless_hermes.webp?h=9bc751cb3e", "img/bless_poseidon.webp?h=c0ad919911", "img/bless_prometheus.webp?h=f0e0addee8", "img/bless_zeus.webp?h=34072054e9", "img/card_back.webp?h=d6aa3edc96", "img/cleon.webp?h=65743ca00b", "img/cleon_head.webp?h=4221496c83", "img/descend.webp?h=cd1ce4ce9e", "img/dream_well.webp?h=32ce47569c", "img/e_chariot.webp?h=77ad397d3d", "img/e_chariot_head.webp?h=234be54748", "img/e_cyclops_shepherd.webp?h=acabb1e3b2", "img/e_cyclops_shepherd_head.webp?h=3a442b5135", "img/e_dead_phalanx.webp?h=5310f9521b", "img/e_dead_phalanx_head.webp?h=ba1027ca12", "img/e_dream_beast.webp?h=2a364da740", "img/e_dream_beast_head.webp?h=f0f4333116", "img/e_erinyes.webp?h=51b4b1b9ac", "img/e_erinyes_head.webp?h=19b6530286", "img/e_hector.webp?h=b370e9397c", "img/e_hector_head.webp?h=035174ed65", "img/e_judges.webp?h=94c3a9f941", "img/e_judges_head.webp?h=053cb303cf", "img/e_kerberos.webp?h=a3d3daff58", "img/e_kerberos_head.webp?h=73af4fc2ff", "img/e_lion_gate.webp?h=28177cf4f1", "img/e_lion_gate_head.webp?h=8ea23a2cbf", "img/e_menon_name.webp?h=66605a0a74", "img/e_menon_name_head.webp?h=0c893ef019", "img/e_myrmidons.webp?h=5d4f3c7986", "img/e_myrmidons_head.webp?h=b50b1997b1", "img/e_priestess.webp?h=a74f423c2b", "img/e_priestess_head.webp?h=e6b48e2466", "img/e_sirens.webp?h=4d011a5ed4", "img/e_sirens_head.webp?h=14030ae492", "img/e_sisyphus_stone.webp?h=54f8e6cd84", "img/e_sisyphus_stone_head.webp?h=d9108098a1", "img/e_talos.webp?h=815d072f14", "img/e_talos_head.webp?h=b302596298", "img/eurion.webp?h=9989ebaa6a", "img/eurion_head.webp?h=cfae734e96", "img/frame_s1.webp?h=d30a8e453d", "img/frame_s2.webp?h=c7626b5b60", "img/frame_s3.webp?h=d07b1a36a7", "img/frame_s4.webp?h=c218f66d55", "img/frame_s5.webp?h=351302390e", "img/frame_upg.webp?h=e1bdbcf09c", "img/joker_momus.webp?h=4eb256d4d2", "img/map_bg.webp?h=6b597f791b", "img/map_bg_deep.webp?h=f720f94159", "img/menon.webp?h=a875033f88", "img/menon_head.webp?h=b1da2443d2", "img/nightmare.webp?h=af0ff3347c", "img/nightmare_head.webp?h=1dedbcd507", "img/mnes.webp?h=14901b9355", "img/mnes_head.webp?h=517ef793e4", "img/odysseus.webp?h=cb4935d91b", "img/odysseus_head.webp?h=b62b8640b5", "img/seyagales.webp?h=671edd4f00", "img/seyagales_head.webp?h=ae2ae80789", "img/title_art.webp?h=07fa0cde48", "img/vempolas.webp?h=177cb9d811", "img/vempolas_head.webp?h=2a1a6f5125", "img/e_troy_scout.webp?h=7c17e8e553", "img/e_troy_scout_head.webp?h=345557c79b", "img/e_wall_archer.webp?h=4f59a83aaa", "img/e_wall_archer_head.webp?h=0382ba4ef4", "img/e_bronze_shieldman.webp?h=e7a8d00296", "img/e_bronze_shieldman_head.webp?h=afb2e76c29", "img/e_achaean_deserter.webp?h=7255226cd5", "img/e_achaean_deserter_head.webp?h=49071c6ef6", "img/e_oracle_echo.webp?h=c7835271bf", "img/e_oracle_echo_head.webp?h=c7a10d10ec", "img/e_stray_lamb.webp?h=4c40d8e4da", "img/e_stray_lamb_head.webp?h=152e4b55e9", "img/e_ilion_mourner.webp?h=4c967c0d05", "img/e_ilion_mourner_head.webp?h=00e4cebcae", "img/e_child_soldier.webp?h=08654e1ef0", "img/e_child_soldier_head.webp?h=d936d55ad9", "img/e_dice_player.webp?h=a202afb265", "img/e_dice_player_head.webp?h=e178356613", "img/e_temple_priest.webp?h=3536e33f01", "img/e_temple_priest_head.webp?h=90b946fa51", "img/e_dream_hound.webp?h=daf2840cf0", "img/e_dream_hound_head.webp?h=13723bc6c5", "img/e_fog_shade.webp?h=b03633cfad", "img/e_fog_shade_head.webp?h=630406370d", "img/e_tomb_robber.webp?h=86a7dda020", "img/e_tomb_robber_head.webp?h=bbdc5e53fe", "img/e_bronze_bull.webp?h=8edd8c46f6", "img/e_bronze_bull_head.webp?h=58706bff0a", "img/e_ferryman.webp?h=d629e527bc", "img/e_ferryman_head.webp?h=840f1cda24", "img/e_weeping_statue.webp?h=e46bcef42d", "img/e_weeping_statue_head.webp?h=a65f317f08", "img/e_wandering_soul.webp?h=01b24689f3", "img/e_wandering_soul_head.webp?h=775453fbad", "img/e_lethe_water.webp?h=0933f3b806", "img/e_lethe_water_head.webp?h=b7b5c6042b", "img/e_asphodel_shade.webp?h=17faf632dd", "img/e_asphodel_shade_head.webp?h=e867e949fc", "img/e_danaid.webp?h=7e0b9206a7", "img/e_danaid_head.webp?h=75110eecaf", "img/e_bone_hound.webp?h=8d64b1e4ab", "img/e_bone_hound_head.webp?h=8821c4a56c", "img/e_oath_breaker.webp?h=066281cd9f", "img/e_oath_breaker_head.webp?h=933f76cef3", "img/e_blood_drinker.webp?h=e1f128a4db", "img/e_blood_drinker_head.webp?h=e070be2799", "img/e_unburied.webp?h=942e61ed29", "img/e_unburied_head.webp?h=111a0da3df", "img/e_own_shadow.webp?h=fc5e437b7e", "img/e_own_shadow_head.webp?h=825570437f", "img/e_achilles_shade.webp?h=52ae3f5858", "img/e_achilles_shade_head.webp?h=20eb803814", "img/e_growing_giant.webp?h=aa44bda557", "img/e_growing_giant_head.webp?h=29fa610106", "img/card_aegis_echo.webp?h=6bc6837998", "img/card_hero_charge.webp?h=47f2008650", "img/card_sea_prayer.webp?h=ff00d983f7", "img/card_offering.webp?h=4f41a33d37", "img/card_fishing_net.webp?h=0c6933fac9", "img/card_the_name.webp?h=b8fe7673b2", "img/card_bronze_wrath.webp?h=beff365e60", "img/card_unbroken_wall.webp?h=50f4f27e8a", "img/card_moon_tide.webp?h=ae81abeead", "img/card_prometheus_fire.webp?h=3cb82bcf1f", "img/card_pandora_jar.webp?h=d7d6ee3473", "img/card_athena_owl.webp?h=8614d29d80", "img/card_oizys_tear.webp?h=e544a72ca5", "img/card_oath_stone.webp?h=1fe2f2bffb", "img/card_menon_name.webp?h=08039643ee", "img/card_seyagales_name.webp?h=4cd48a3dcb", "img/card_the_272.webp?h=327909435c", "img/card_kleos.webp?h=0ccb829173", "img/card_r_talos.webp?h=56cf4f7951", "img/card_r_hector.webp?h=3bc5a0b664", "img/card_r_beast.webp?h=1a5c6c9b0e", "img/card_r_myrmidons.webp?h=6bc592841c", "img/card_r_priestess.webp?h=125189864e", "img/card_r_name.webp?h=84d2881387", "img/card_r_cyclops.webp?h=06a9a9fae1", "img/card_ares_a4.webp?h=61e6e122da", "img/card_ares_b4.webp?h=e0ea2b0483", "img/card_erinyes_whip.webp?h=4c9ebc0f88", "img/card_aeolus_bag.webp?h=09c97121b0", "img/card_achilles_wrath.webp?h=12da67ac65", "img/card_golden_fleece.webp?h=525890fce1", "img/card_tiresias.webp?h=f2affbe7d7", "img/card_zeus_bolt.webp?h=8a206aeb9b", "img/card_moirai_thread.webp?h=f3929007e4", "img/card_hestia_hearth.webp?h=ffe20030a7", "img/card_r_boulder.webp?h=b13ce08ca0", "img/card_r_kerberos.webp?h=9530fe2e9a", "img/card_r_judges.webp?h=d7c60c0d1e", "img/card_ody_bow.webp?h=2b17b83db4", "img/card_ody_horse.webp?h=2dde748b57", "img/card_life_workshop.webp?h=85cf6fba9c", "img/card_pankration.webp?h=2ec57a4f2d", "img/card_achilles_shield.webp?h=0a542658d3", "img/card_pierce_seam.webp?h=7b3114e07f", "img/card_thousand_ships.webp?h=8f37627f39", "img/card_funeral_games.webp?h=06a0bd7525", "img/card_ag_continuity.webp?h=bf3ae93586", "img/card_cl_everyone.webp?h=2dc9f2f5c7", "img/card_let_them_go.webp?h=3f72cb8f86", "img/card_troy_walls.webp?h=c138f557fe", "img/card_wooden_horse.webp?h=9526de36e4", "img/card_hector_spear.webp?h=0110d85331", "img/card_mn_no_chase.webp?h=794cc7078f", "img/card_locked_shields.webp?h=73c381fab3", "img/card_shield_shove.webp?h=7477106135", "img/card_ebb_tide.webp?h=0d0f607c1f", "img/card_night_watch.webp?h=df1ffdeb74", "img/card_ajax_shield.webp?h=b0f7b94a4a", "img/card_ios_stands.webp?h=b2c79bf293", "img/card_gates_open.webp?h=26f0ab2776", "img/card_ten_years.webp?h=aa6fea4e7f", "img/card_hades_feast.webp?h=9e2ab895f7", "img/card_last_ship.webp?h=42c8e6b8f4", "img/card_rotating_line.webp?h=dfcb6e8a01", "img/card_nm_swallowed.webp?h=b1f5f12895", "img/card_ody_outis.webp?h=045f2dfac9", "img/card_cl_pension.webp?h=22fa5efb2d", "img/card_mn_no_shout.webp?h=11f7a10a74", "img/card_r_achilles.webp?h=a3ef2fffad", "img/card_mn_one_cut.webp?h=d544eee822", "img/card_ag_second_decree.webp?h=4cadbfd4c3", "img/card_ody_twelve_axes.webp?h=e7e1e10f77", "img/bless_morpheus.webp?h=b2ca359825", "img/bless_calliope.webp?h=220cae4b2c", "img/bless_tyche.webp?h=8ee29d5a6f", "img/bless_hestia.webp?h=39594180f1", "img/bless_hypnos.webp?h=3ed9cdc936", "img/bless_aeolus.webp?h=56a290bca9", "img/bless_mnemosyne.webp?h=c25b0b77b2", "img/bless_hera.webp?h=1f7913490e"];

// 這一版的首頁：一定要繞過 HTTP 快取拿（GitHub Pages 的 max-age=600 可能還留著舊版），
// 並確認內容就是這一版（雜湊等於 VERSION）。CDN 還沒更新完、拿到舊的時，再試一次；還是對不上就不存首頁，
// 開啟時改走網路（和第四輪以前一樣），不會把舊首頁存成新版、卡在舊版。
const hex10 = async (buf) => [...new Uint8Array(await crypto.subtle.digest("SHA-256", buf))].map((b) => b.toString(16).padStart(2, "0")).join("").slice(0, 10);
async function cacheShell(c) {
  for (const mode of ["reload", "no-store"]) {
    try {
      const r = await fetch(new Request("index.html", { cache: mode }));
      if (r.ok && (await hex10(await r.clone().arrayBuffer())) === VERSION) return Promise.all([c.put("index.html", r.clone()), c.put("./", r)]);
    } catch (err) {}
  }
}
const isShell = (req, url) => req.mode === "navigate" && (url.pathname === SCOPE.pathname || url.pathname === SCOPE.pathname + "index.html");
const SCOPE = new URL(self.registration.scope);

self.addEventListener("install", (e) => {
  // 外殼與遊戲程式先存好；語言資料由頁面告訴我們用哪一種（message: cache）
  e.waitUntil(Promise.all([
    caches.open(CACHE).then((c) => Promise.all([cacheShell(c), c.addAll(CORE.filter((u) => u !== "./" && u !== "index.html").map((u) => new Request(u, { cache: "reload" })))])),
    caches.open(ASSET_CACHE).then(async (c) => { for (const u of APP) if (!(await c.match(u))) await c.add(u); }),
  ]).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (e) => {
  e.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((k) => k !== CACHE && k !== IMG_CACHE && k !== ASSET_CACHE && k !== META && k.startsWith("menonpv-")).map((k) => caches.delete(k)));
    // 舊版的程式與資料檔：這一版和上一版都沒用到的就刪掉。
    // 上一版留一代：新版接手時，還開著的舊版分頁可能還要讀舊的語言資料或 late 檔（伺服器上已經換掉了）。
    const mc = await caches.open(META), prevRes = await mc.match("assets");
    let prev = [];
    try { prev = prevRes ? await prevRes.json() : []; } catch (err) {}
    const abs = (u) => new URL(u, self.registration.scope).href;
    const ac = await caches.open(ASSET_CACHE), keep = new Set([...ASSETS, ...(Array.isArray(prev) ? prev : [])].map(abs));
    for (const req of await ac.keys()) if (!keep.has(req.url)) await ac.delete(req);
    await mc.put("assets", new Response(JSON.stringify(ASSETS), { headers: { "content-type": "application/json" } }));
    // 圖片快取：拿掉這一版已經不用的舊網址，背景慢慢補齊缺的（不擋住遊戲）
    const ic = await caches.open(IMG_CACHE), want = new Set(IMAGES.map((u) => new URL(u, self.registration.scope).href));
    for (const req of await ic.keys()) if (!want.has(req.url)) await ic.delete(req);
    await self.clients.claim();
    // 省流量模式或 2G：不在背景下載圖片，用到才下載
    const conn = self.navigator && self.navigator.connection;
    const thrifty = conn && (conn.saveData || /2g/.test(conn.effectiveType || ""));
    if (!thrifty) (async () => { await new Promise((r) => setTimeout(r, 15000)); for (const u of want) { if (!(await ic.match(u))) { try { const r = await fetch(u); if (r.ok) await ic.put(u, r); } catch (err) { break; } } } })();
  })());
});
// 網路慢的時候不要一直等：超過幾秒就先用快取
const timeout = (p, ms) => Promise.race([p, new Promise((_, rej) => setTimeout(() => rej(new Error("timeout")), ms))]);
self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  // 字型：先用快取，背景再更新
  if (url.hostname.endsWith("fonts.googleapis.com") || url.hostname.endsWith("fonts.gstatic.com")) {
    e.respondWith(caches.open(CACHE).then(async (c) => {
      const hit = await c.match(req);
      // 跨網域的字型 CSS 是 opaque 回應（看不到狀態碼），只能照存；看得到狀態的只存成功的
      const net = fetch(req).then((r) => { if (r.ok || (r.type === "opaque" && !hit)) c.put(req, r.clone()); return r; }).catch(() => hit);
      return hit || net;
    }));
    return;
  }
  if (url.origin !== location.origin) return;
  // 音樂檔：交給瀏覽器自己處理（播放時會分段下載，不能整段放進快取）
  if (url.pathname.includes("/music/")) return;
  // 首頁：先用這一版存好的（不等網路）；新版靠 sw.js 更新帶進來（見檔頭）。沒存到才走下面的網路優先。
  // 只認這個 Service Worker 自己範圍的首頁（正式版的 sw.js 範圍也包含 preview/，不能拿正式版的首頁回給預覽版）
  if (isShell(req, url)) {
    e.respondWith(caches.open(CACHE).then((c) => c.match("index.html")).then((hit) => hit || shellFromNet(req)));
    return;
  }
  // 程式與語言資料：檔名帶雜湊，快取優先
  if (/\/(app|data|late)\.[\w.-]+\.(js|css)$/.test(url.pathname)) {
    e.respondWith(caches.open(ASSET_CACHE).then(async (c) => {
      const hit = await c.match(req, { ignoreSearch: true }); if (hit) return hit;
      const r = await fetch(req); if (r.ok) c.put(req, r.clone()); return r;
    }));
    return;
  }
  // 圖片：快取優先（網址帶雜湊，不會拿到舊圖）
  if (url.pathname.includes("/img/")) {
    e.respondWith(caches.open(IMG_CACHE).then(async (c) => {
      const hit = await c.match(req); if (hit) return hit;
      const r = await fetch(req); if (r.ok) c.put(req, r.clone()); return r;
    }));
    return;
  }
  // 其他（隱私權頁面、圖示…）：先用網路拿最新版；網路太慢（4 秒）或沒網路就用快取
  e.respondWith(netFirst(req));
});
// 只快取成功的回應：404／500 之類的錯誤頁不能蓋掉快取裡好的那一份
const netFirst = (req) => timeout(fetch(req), 4000).then((r) => { if (r.ok) { const copy = r.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); } return r; })
  .catch(() => caches.match(req).then((hit) => hit || caches.match("index.html")).then((hit) => hit || fetch(req)));
// 首頁沒存到（安裝時拿到的版本對不上）：照舊網路優先。
// 拿到的內容是這一版就存成 index.html（之後就先用快取）；不是這一版只存成離線備用，不會被當成這一版一直用下去。
// （no-cache：GitHub Pages 的 max-age=600 不能讓這裡拿到 10 分鐘前的舊首頁；沒變時伺服器只回 304）
const shellFromNet = (req) => timeout(fetch(new Request(req.url, { cache: "no-cache", credentials: "same-origin" })), 4000)
  .then(async (r) => {
    if (r.ok) {
      const copy = r.clone(), ok = (await hex10(await r.clone().arrayBuffer())) === VERSION;
      caches.open(CACHE).then((c) => c.put(ok ? "index.html" : "index.html?offline", copy));
    }
    return r;
  })
  .catch(() => caches.open(CACHE).then(async (c) => (await c.match("index.html")) || (await c.match("index.html?offline")) || fetch(req)));

// 頁面要求先存好某些檔案（例如目前語言的資料、切換語言前先確認拿得到）
self.addEventListener("message", (e) => {
  const d = e.data || {};
  if (d.type === "cache" && Array.isArray(d.urls)) {
    e.waitUntil(caches.open(ASSET_CACHE).then(async (c) => { for (const u of d.urls) { if (!(await c.match(u))) { try { await c.add(u); } catch (err) {} } } }));
  }
});
