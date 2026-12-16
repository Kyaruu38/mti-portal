// =============================================================================
// VERSION — one number, bumped on every release, printed where you can see it.
//
// This exists because of a concrete afternoon: three finished commits sat
// unpushed, the live site kept serving the old build, and the only way to find
// out was reading raw.githubusercontent.com. The screen said "v2.0" both before
// and after, so it could not have told anyone.
//
// THE RULE (Kyaruu's):
//   MAJOR — the digit BEFORE the dot — goes up when the app can do something it
//           could not do before, or does something in a way that changes how you
//           work. New capability. New screen. A different answer to "what
//           happens when I do X".
//   MINOR — the digit AFTER the dot — goes up for everything else: bug fixes,
//           parser corrections, copy, layout, anything you would describe as
//           "same thing, but right this time".
//
// One bump per RELEASE, not per commit — a release is what you push, and it is
// the push that changes what anyone actually sees.
//
// HOW TO USE IT: after a push, wait for GitHub Pages to rebuild, hard-refresh
// (Ctrl+Shift+R), and read the number in the sidebar footer. If it has not
// moved, you are still looking at the old build — the browser cache or the
// deploy, not the code.
// =============================================================================

export const VERSION = 'v32.0';
export const VERSION_DATE = '16 Des 2026';

// Newest first. Kept short on purpose: this is the "did my thing land?" list,
// not a changelog. The commit messages carry the reasoning.
// Ringkasan rilis TERBARU saja.
//
// layout.js cuma memakai CHANGELOG[0].what — satu entri — untuk tooltip nomor
// versi di sidebar. Tapi mengimpor CHANGELOG berarti menyeret SELURUH riwayat
// rilis, 40 KB teks tiga bahasa, ke dalam unduhan pertama setiap orang. Jadi
// entri teratas disalin ke sini, dan riwayat lengkapnya pindah ke changelog.js
// yang tidak diimpor siapa pun saat boot.
//
// Waktu menaikkan versi: perbarui VERSION, VERSION_DATE, LATEST di sini, dan
// tambahkan entri lengkapnya di changelog.js.
export const LATEST = {
  id: "SATU LOGIN UNTUK SEMUA TAB DI BROWSER YANG SAMA. Diminta 16 Des 2026: \"1 browser udah login, tab baru gausah login lg\". Sesi login dulu disimpan di sessionStorage, yang memang per tab, jadi setiap tab baru minta password. Sekarang sesinya di localStorage dan dipakai bersama semua tab portal di browser itu. Yang TETAP dijaga dari aturan lama: login tidak hidup lebih lama dari tab portal yang terbuka. Tab baru cuma memakai sesi yang ada kalau tab itu sendiri pernah memuat portal (F5) atau ada tab portal lain yang masih terbuka dan menjawab dalam 400 ms. Kalau semua tab portal sudah ditutup, tab berikutnya minta login, sama seperti sebelumnya, jadi PC kantor yang dipakai bergantian tidak meninggalkan login untuk orang berikutnya. Logout di satu tab sekarang membawa tab lain ke layar login, dan login di satu tab membuat tab lain yang masih di layar login ikut masuk. Tab yang sedang login waktu pembaruan ini datang tidak perlu login ulang: tokennya dipindah otomatis. Diuji dengan 11 skenario di Chromium (Supabase ditiru): tab baru masuk tanpa login, F5 tetap masuk, semua tab ditutup lalu tab baru minta login, login di satu tab menular, logout di satu tab menular ke dua tab lain, dan pindahan dari versi lama. Ujian pertama menangkap satu cacat: penahan muat ulang dipakai bersama untuk login dan logout, sehingga logout yang datang 6 detik sesudah tab itu dimuat ulang karena login tertelan. Penahannya sekarang per jenis kejadian dan yang tertahan dicoba lagi.",
  en: "ONE LOGIN FOR EVERY TAB IN THE SAME BROWSER. Asked for on 16 Dec 2026: \"once I'm logged in, a new tab shouldn't ask again\". The session used to live in sessionStorage, which is per tab, so every new tab asked for the password. It now lives in localStorage and is shared by every portal tab in that browser. What the old rule protected is KEPT: a login does not outlive the open portal tabs. A new tab only reuses the session if it has loaded the portal before (F5) or another portal tab is still open and answers within 400 ms. Once every portal tab is closed, the next one asks for the password as before, so a shared office PC does not leave a login behind for the next person. Logging out in one tab now sends the other tabs to the login screen, and logging in on one tab signs in the other tabs still sitting on the login screen. Tabs that were logged in when this update arrived do not need to log in again: their token is moved over automatically. Tested with 11 scenarios in Chromium (Supabase mocked): new tab enters without login, F5 stays in, all tabs closed then a new tab asks for login, login spreads across tabs, logout spreads to two other tabs, and migration from the old version. The first run caught one defect: the reload throttle was shared between login and logout, so a logout arriving 6 seconds after that tab had reloaded for a login was swallowed. The throttle is now per event type and a throttled reload is retried.",
  zh: "同一浏览器的所有标签页共用一次登录。2026 年 12 月 16 日提出：“浏览器里已经登录了，新开标签页就别再要求登录”。登录会话以前存放在 sessionStorage，它是按标签页隔离的，所以每开一个新标签页都要输入密码。现在会话存放在 localStorage，由该浏览器中所有门户标签页共用。原有规则所保护的仍然保留：登录的有效期不会超过打开着的门户标签页。新标签页只有在它自己曾加载过门户（F5），或另一个门户标签页仍打开并在 400 毫秒内应答时，才会沿用现有会话。所有门户标签页都关闭后，下一个标签页仍会像以前一样要求登录，因此多人共用的办公电脑不会把登录留给下一个人。在一个标签页退出登录，其他标签页现在会回到登录页；在一个标签页登录，仍停留在登录页的其他标签页也会随之登录。此次更新到来时已经登录的标签页无需重新登录：令牌会自动迁移。在 Chromium 中以 11 个场景测试（模拟 Supabase）：新标签页免登录进入、F5 保持登录、关闭全部标签页后新标签页要求登录、登录在标签页间同步、退出登录同步到另外两个标签页，以及从旧版本迁移。第一次测试发现一个缺陷：刷新节流在登录与退出之间共用，导致某标签页因登录刷新 6 秒后到来的退出事件被吞掉。现在节流按事件类型区分，被节流的刷新会重试。",
};
