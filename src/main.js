import { h, mount, svg } from './core/dom.js';
import { ICONS } from './core/icons.js';
import { BRANDS } from './ui/brands.js';
import { LOGO } from './assets/brandLogos.js';
import { getState, subscribe, setState } from './core/store.js';
import { appShell } from './ui/layout.js';
import { allowedScreens } from './auth/roles.js';
import { isConfigured } from './core/supabase.js';
import { restoreSession, pantauTabLain } from './auth/session.js';
import { getPref } from './core/prefs.js';
import { t, tr } from './i18n/index.js';
import { startUpdateWatch } from './core/updateCheck.js';
import { startApprovalWatch } from './core/approvalWatch.js';

// PINTU MASUK TETAP STATIS. Login dan ganti-password adalah dua layar yang
// PASTI dibutuhkan setiap sesi, dan kedipan "memuat" di formulir login terbaca
// seperti aplikasi yang rusak, bukan seperti aplikasi yang hemat.
import { loginScreen } from './screens/login.js';
import { changePasswordScreen } from './screens/changePassword.js';

// ---------------------------------------------------------------------------
// SISA LAYARNYA DIAMBIL SAAT DIKLIK, BUKAN SAAT BOOT.
// (Jumlahnya jangan ditulis di sini — angka itu sudah dua kali basi. Hitung
//  dari LAZY di bawah.)
//
// APA YANG SALAH SEBELUMNYA
// Semuanya diimpor di baris paling atas file ini. Sebuah ES module yang diimpor
// statis harus tiba SEBELUM modul yang mengimpornya boleh jalan — jadi sebelum
// formulir login sempat muncul, browser sudah mengunduh 72 berkas, 955 KB
// mentah, sedalam lima tingkat waterfall. Termasuk Payment (84 KB), Label Stock
// (80 KB) dan PPKEK (50 KB), yang mungkin tidak dibuka orangnya hari itu.
//
// Sekarang setiap layar diambil saat pertama kali dituju. Yang tidak pernah
// dibuka tidak pernah diunduh.
//
// KENAPA BUKAN import() LANGSUNG DI render()
// render() sinkron — dia harus mengembalikan sebuah elemen, bukan janji. Jadi
// yang dipanggil di sana adalah fungsiLayar(), yang mengembalikan fungsi
// layarnya kalau modulnya sudah ada, atau null kalau belum. Yang null memicu
// pengambilannya satu kali, lalu setState({}) ketika modulnya tiba.
//
// Specifier-nya ditulis sebagai LITERAL, bukan dirangkai dari variabel. Tanpa
// build step, browser me-resolve string itu apa adanya; '`./screens/${id}.js`'
// bekerja di sini tapi mematikan analisis statis apa pun yang dipakai belakangan.
// ---------------------------------------------------------------------------
const LAZY = {
  dashboard:        () => import('./screens/dashboard.js').then(m => m.dashboardScreen),
  'label-request':  () => import('./screens/labelRequest.js').then(m => m.labelRequestScreen),
  'label-library':  () => import('./screens/labelLibrary.js').then(m => m.labelLibraryScreen),
  'label-stock':    () => import('./screens/labelStock.js').then(m => m.labelStockScreen),
  'urgensi-label':  () => import('./screens/urgensiLabel.js').then(m => m.urgensiLabelScreen),
  'label-artwork':  () => import('./screens/labelArtwork.js').then(m => m.labelArtworkScreen),
  'pola-ban':       () => import('./screens/polaBan.js').then(m => m.polaBanScreen),
  'surat-jalan':    () => import('./screens/suratJalan.js').then(m => m.suratJalanScreen),
  'po-converter':   () => import('./screens/poConverter.js').then(m => m.poConverterScreen),
  'outstanding-po': () => import('./screens/outstandingPo.js').then(m => m.outstandingPoScreen),
  approval:         () => import('./screens/approval.js').then(m => m.approvalScreen),
  // PO Saya: pintu buat pembuat PO yang BUKAN supervisor. Sengaja modul
  // terpisah dan bukan cabang di dalam approval.js — layar itu antrean
  // persetujuan, dan menumpangkan layar kedua di dalamnya berarti setiap
  // perubahan di salah satunya harus dipikirkan untuk keduanya.
  'po-saya':        () => import('./screens/poSaya.js').then(m => m.poSayaScreen),
  // PO Pemasok: satu-satunya layar peran 'supplier'. Modul terpisah dari
  // poSaya.js walaupun bentuknya mirip — poSaya memberi Edit, Hapus dan
  // Request Delete berdasarkan KEPENGARANGAN, dan tidak satu pun dari itu
  // boleh ada di layar pihak luar. Menumpangkannya sebagai cabang berarti
  // setiap perubahan di sana harus dipikirkan ulang untuk pemasok, dan yang
  // terlewat tidak memunculkan error — cuma tombol yang tidak seharusnya ada.
  'po-pemasok':     () => import('./screens/poPemasok.js').then(m => m.poPemasokScreen),
  // Kas Label: sisa PO label yang belum ditarik ke 采购申请. Modul terpisah
  // walaupun jendelanya dipinjam dari approval.js — layar ini dibuka orang
  // yang tidak punya Approval sama sekali.
  'kas-label':      () => import('./screens/kasLabel.js').then(m => m.kasLabelScreen),
  // Komplain gudang. Layar terpisah dan bukan tab di PO Outstanding: yang
  // membukanya sering BUKAN orang yang sama, dan laporannya punya daur hidup
  // sendiri (Open -> In progress -> Closed) yang tidak ada hubungannya dengan
  // sisa PO.
  complaints:       () => import('./screens/complaints.js').then(m => m.complaintsScreen),
  ppkek:            () => import('./screens/ppkek.js').then(m => m.ppkekScreen),
  payment:          () => import('./screens/payment.js').then(m => m.paymentScreen),
  // Modul yang SAMA dengan 'payment' — import() menyimpan hasilnya, jadi
  // berkasnya tetap terunduh sekali walaupun dipetakan dua kali.
  prf:              () => import('./screens/payment.js').then(m => m.prfScreen),
  finance:          () => import('./screens/finance.js').then(m => m.financeScreen),
  'master-data':    () => import('./screens/masterData.js').then(m => m.masterDataScreen),
  reports:          () => import('./screens/reports.js').then(m => m.reportsScreen),
  'log-hapus-po':   () => import('./screens/logHapusPo.js').then(m => m.logHapusPoScreen),
};

// Ganti password TIDAK ikut LAZY: modulnya sudah statis di atas, dan layar ini
// bisa muncul sebagai GERBANG WAJIB sebelum apa pun. Gerbang yang menunggu
// unduhan adalah gerbang yang bisa gagal terbuka.
const STATIS = {
  'change-password': () => changePasswordScreen({ voluntary: true }),
};

const siap = {};      // id -> fungsi layar yang sudah tiba
const jalan = {};     // id -> janji yang sedang berjalan
const gagal = {};     // id -> error terakhir

function fungsiLayar(id) {
  if (STATIS[id]) return STATIS[id];
  if (siap[id]) return siap[id];
  // Id yang tidak terdaftar di LAZY ditangani DI render(), bukan di sini.
  //
  // Sengaja tidak menulis ke gagal[] dari fungsi ini: render() membaca gagal[]
  // SEBELUM memanggil fungsiLayar(), jadi bendera yang dipasang di sini baru
  // terbaca satu render kemudian — dan sampai saat itu layarnya tetap memutar
  // spinner. render() bisa memutuskannya seketika; lihat cabangnya di sana.
  if (!LAZY[id]) return null;
  if (!jalan[id]) {
    delete gagal[id];
    jalan[id] = LAZY[id]()
      .then(fn => { siap[id] = fn; delete jalan[id]; setState({}); })
      .catch(e => {
        // Gagal sekali TIDAK boleh permanen — janjinya dibuang supaya percobaan
        // berikutnya benar-benar mencoba lagi, bukan mengembalikan kegagalan
        // yang sama selamanya. Koneksi kantor putus sebentar tidak boleh
        // mematikan satu layar sampai halaman di-reload.
        delete jalan[id]; gagal[id] = e;
        console.error(`Layar "${id}" gagal dimuat:`, e);
        setState({});
      });
  }
  return null;
}

const root = document.getElementById('app');

// ---------------------------------------------------------------------------
// THE URL IS THE CURRENT SCREEN.
//
// Being logged in again after a refresh is only half of it — landing on the
// Dashboard when you were mid-way through PPKEK still costs you the click and
// the scroll. The screen is written to the hash on every navigation, so the
// reload has somewhere to read it back from, and Back/Forward start working as
// a side effect.
//
// Deliberately NOT stored: the hash is visible, editable, and shareable, and
// none of that matters because it is only ever a REQUEST. hydrate() and the
// guard below both re-check it against allowedScreens() for the actual role, so
// typing #/master-data as sona gets you sona's first allowed screen, exactly as
// clicking would.
// ---------------------------------------------------------------------------
function hashScreen() {
  try { return String(location.hash || '').replace(/^#\/?/, '').trim(); }
  catch { return ''; }
}
function syncHash(screen) {
  const want = '#/' + screen;
  // replaceState, not location.hash =, so navigating inside the app does not
  // stack a history entry per click AND does not re-fire hashchange below.
  if (location.hash !== want) {
    try { history.replaceState(null, '', want); } catch { location.hash = want; }
  }
}
window.addEventListener('hashchange', () => {
  const st = getState();
  if (!st.user || st.user.mustChangePassword) return;
  const want = hashScreen();
  if (want && want !== st.screen && allowedScreens(st.user.role).includes(want)) setState({ screen: want });
});

// True only while the app is asking Supabase whether a session survived the
// reload. Without it the login form paints for a beat and then vanishes, which
// looks exactly like being logged out and back in again.
let restoring = false;

function render() {
  const st = getState();
  document.documentElement.setAttribute('data-theme', st.theme);
  document.documentElement.setAttribute('data-density', st.density);

  let view;
  if (!st.user && restoring) {
    view = bootSplash();
  } else if (!st.user) {
    view = loginScreen();
  } else if (st.user.mustChangePassword) {
    // Hard gate, checked BEFORE st.screen is ever consulted — manipulating
    // st.screen (console, stale link, whatever) can't reach any other
    // screen while this is true. Only changePasswordScreen()'s own success
    // path (clearMustChangePassword(), see core/supabase.js) can clear it.
    view = changePasswordScreen();
  } else {
    // RLS-mirroring guard: if current screen not allowed for role, redirect.
    const allowed = allowedScreens(st.user.role);
    // FAIL CLOSED on an unknown role.
    //
    // This used to be `if (allowed.length && !allowed.includes(...))`, which
    // FAILS OPEN: a role missing from ACCESS produced an empty `allowed`, the
    // guard was skipped entirely, and that account got EVERY screen — approval,
    // master data, finance. It was unreachable while ACCESS covered all five
    // built-in accounts, but it is a one-character-class trap for whoever adds
    // the sixth. An account with no configured screens must get NOTHING, not
    // everything.
    if (!allowed.length) {
      console.error(`Role "${st.user.role}" tidak ada di ACCESS (auth/roles.js) — akses ditolak.`);
      view = errorBox(new Error(tr({
        id: `Akun "${st.user.username}" belum punya hak akses layar apa pun.\n` +
          `Role "${st.user.role}" belum didaftarkan di ACCESS. Hubungi wilbert.`,
        en: `Account "${st.user.username}" does not have access to any screen yet.\n` +
          `Role "${st.user.role}" is not registered in ACCESS. Contact wilbert.`,
        zh: `账号 "${st.user.username}" 尚未获得任何屏幕的访问权限。\n` +
          `角色 "${st.user.role}" 未在 ACCESS 中登记。请联系 wilbert。`,
      })));
      mount(root, view);
      return;
    }
    // Ganti password TIDAK ikut daftar ACCESS. Itu layar tentang akunnya
    // sendiri, bukan tentang pekerjaan — setiap orang yang bisa login harus
    // bisa mengganti passwordnya, dan mendaftarkannya per role berarti suatu
    // saat ada akun yang tidak bisa. Tidak ada data siapa pun di sana.
    const SELF_SERVICE = ['change-password'];
    if (!allowed.includes(st.screen) && !SELF_SERVICE.includes(st.screen)) { setState({ screen: allowed[0] }); return; }
    // TAB DIPANGKAS KE HAK AKSES, DI SATU TEMPAT.
    //
    // Peran bisa berubah di tengah sesi (ganti akun tanpa reload), dan tab yang
    // tertinggal dari peran sebelumnya adalah pintu ke layar yang seharusnya
    // tidak dia punya. Dipangkas di sini, bukan di layout.js, karena di sinilah
    // `allowed` sudah dihitung dan di sinilah st.screen sudah dipaksa masuk ke
    // dalamnya beberapa baris di atas.
    {
      const tabsLama = Array.isArray(st.tabs) ? st.tabs : [];
      let tabs = tabsLama.filter(id => allowed.includes(id));
      if (st.screen && allowed.includes(st.screen) && !tabs.includes(st.screen)) tabs = [...tabs, st.screen];
      // Ditulis LANGSUNG ke state, bukan lewat setState: setState di dalam
      // render() memicu render berikutnya, dan render yang memanggil dirinya
      // sendiri setiap kali adalah putaran tanpa ujung.
      if (tabs.length !== tabsLama.length || tabs.some((x, i) => x !== tabsLama[i])) st.tabs = tabs;
    }
    syncHash(st.screen);
    let screenEl;
    // gagal[] DIBACA DULU, sebelum fungsiLayar() menghapusnya.
    //
    // fungsiLayar() melakukan `delete gagal[id]` sebelum memulai percobaan baru
    // (baris ~78). Waktu pemanggilannya berdiri di ATAS pemeriksaan ini,
    // benderanya selalu sudah terhapus sebelum sempat dibaca: kartu "Layar gagal
    // dimuat" beserta tombol Coba lagi jadi kode mati, dan tiap kegagalan
    // langsung memicu import ulang yang barusan gagal — tanpa batas. Koneksi
    // kantor putus dua detik berarti layarnya berputar selamanya dan cuma F5
    // yang keluar.
    const errorSebelumnya = gagal[st.screen];
    const buat = errorSebelumnya ? null : fungsiLayar(st.screen);
    if (errorSebelumnya) {
      screenEl = gagalMuat(st.screen, errorSebelumnya);
    } else if (!buat && !LAZY[st.screen] && !STATIS[st.screen]) {
      // ID LAYAR YANG TIDAK PERNAH DIDAFTARKAN. Ini dulu jatuh ke cabang
      // "sedang memuat" di bawah dan memutar spinner SELAMANYA — tanpa throw,
      // tanpa satu baris pun di console. Layar yang ada di ACCESS tapi lupa
      // ditambahkan ke LAZY jadi spinner abadi, yang LEBIH sulit dilacak
      // daripada menu yang hilang sama sekali.
      //
      // Sebuah id layar dikunci di delapan tempat. Ini satu-satunya dari
      // kedelapannya yang bisa dibikin berisik dari dalam kode; tujuh sisanya
      // cuma bisa ditemukan dengan MEMBUKA layarnya sebagai peran yang dituju.
      const e = new Error(`Layar "${st.screen}" ada di ACCESS tapi tidak terdaftar di LAZY (src/main.js)`);
      console.error(e);
      screenEl = gagalMuat(st.screen, e);
    } else if (!buat) {
      // Cangkangnya tetap terpasang — sidebar, header, menu akun semuanya hidup.
      // Yang menunggu cuma isi layarnya, dan cuma sekali per layar per sesi.
      screenEl = sedangMemuat();
    } else {
      try { screenEl = buat(); }
      catch (e) { console.error('Screen render error:', e); screenEl = errorBox(e); }
    }
    view = appShell(st, [
      isConfigured() ? null : demoBanner(),
      screenEl,
    ]);
  }

  mount(root, view, st.toast ? toastEl(st.toast) : null);
}

function sedangMemuat() {
  return h('div.card', { style: { padding: '48px', textAlign: 'center', color: 'var(--text-3)', fontSize: '12.5px' } },
    tr({ id: 'Memuat layar…', en: 'Loading screen…', zh: '正在加载…' }));
}

// Kegagalan memuat layar TIDAK boleh berupa halaman kosong. Yang tersisa harus
// menyebut apa yang gagal dan menawarkan jalan keluar, karena satu-satunya
// penyebab yang masuk akal di sini adalah koneksi yang putus sebentar.
function gagalMuat(id, e) {
  return h('div.card', { style: { padding: '26px' } }, [
    h('div', { style: { fontWeight: 700, color: 'var(--st-red-tx)', marginBottom: '6px' } }, tr({
      id: `Layar "${id}" gagal dimuat.`,
      en: `Screen "${id}" failed to load.`,
      zh: `屏幕 "${id}" 加载失败。`,
    })),
    h('div', { style: { fontSize: '12px', color: 'var(--text-2)', marginBottom: '12px' } }, tr({
      id: 'Biasanya koneksi terputus sebentar. Data Anda tidak ada yang hilang.',
      en: 'Usually a brief connection drop. None of your data is lost.',
      zh: '通常是网络短暂中断，您的数据不会丢失。',
    })),
    h('button.btn.btn-primary', {
      onClick: () => { delete gagal[id]; setState({}); },
    }, tr({ id: 'Coba lagi', en: 'Try again', zh: '重试' })),
    h('pre', { style: { fontSize: '10.5px', color: 'var(--text-3)', whiteSpace: 'pre-wrap', marginTop: '12px' } }, String(e && e.message || e)),
  ]);
}

// Layar boot: nama portal, keterangan sedang memulihkan sesi, dan pita merek
// yang MENGELILINGI layar — atas ke kanan, kanan ke bawah, bawah ke kiri, kiri
// ke atas. Satu putaran searah jarum jam.
//
// KENAPA MENGELILINGI, BUKAN DUA PITA BERSILANGAN
// -----------------------------------------------------------------------------
// Versi bersilangan menaruh dua pita di tengah layar, tepat di tempat tulisan
// "memulihkan sesi" berada — jadi hiasannya berebut perhatian dengan satu-satunya
// kalimat yang perlu dibaca. Dipindahkan ke tepi, dia membingkai: tengahnya
// tenang, pinggirnya hidup. Yang perlu dibaca tetap yang paling mudah dibaca.
//
// LOGO, BUKAN TULISAN. Yang lewat adalah banner merek dari lembar standar resmi
// (assets/brandLogos.js) — bentuk yang sama persis dengan yang tercetak di label
// yang keluar dari gudang ini. Nama merek dalam huruf biasa terbaca sebagai
// daftar; logonya terbaca sebagai barangnya.
//
// SAMBUNGANNYA MULUS. Isi tiap sisi ditulis DUA KALI lalu digeser tepat setengah
// lebarnya, jadi salinan kedua mendarat persis di posisi salinan pertama dan
// lompatan kembali ke awal tidak pernah terlihat. Ditulis sekali lalu digeser
// penuh akan meninggalkan celah kosong sepanjang sisi itu setiap satu putaran.
//
// HANYA MEREK YANG PUNYA LOGO ASLI YANG TAMPIL DI SINI.
// Sempat ada versi yang menampilkan merek tanpa logo (TIANLI) sebagai tulisan
// biasa berlatar warna, supaya daftarnya lengkap. Hasilnya justru sebaliknya:
// satu kotak tulisan di antara enam logo cetakan terbaca seperti gambar yang
// gagal dimuat, bukan seperti merek yang memang belum punya berkas logo.
// Pita ini pajangan, bukan daftar merek — daftar merek yang lengkap ada di
// ui/brands.js dan di layar Design Library, dan TIANLI tetap utuh di sana.
// Begitu berkas logo TIANLI ada dan masuk ke assets/brandLogos.js, dia ikut
// tampil di sini dengan sendirinya — tanpa satu baris pun diubah di berkas ini.
function bootSplash() {
  const berlogo = BRANDS.filter(b => LOGO[b.nama]);

  const sisi = (arah) => {
    const isi = [];
    // Diulang cukup banyak supaya barisannya melebihi sisi terpanjang layar
    // mana pun. Barisan yang lebih pendek dari sisinya meninggalkan lubang yang
    // ikut berjalan.
    for (let u = 0; u < 6; u++) for (const b of berlogo) {
      const lg = LOGO[b.nama];
      isi.push(h('img.pita-logo', { src: lg.src, alt: b.nama, width: lg.w, height: lg.h, draggable: false }));
    }
    return h(`div.tepi.tepi-${arah}`, h('div.tepi-jalan', [
      h('div.tepi-set', isi),
      h('div.tepi-set', isi.map(x => x.cloneNode(true))),
    ]));
  };

  return h('div.boot', [
    h('div.boot-bingkai', [sisi('atas'), sisi('kanan'), sisi('bawah'), sisi('kiri')]),
    h('div.boot-inti', [
      h('div.boot-title', 'MTI PURCHASING PORTAL'),
      h('div.boot-sub', t('restoring')),
    ]),
  ]);
}

function demoBanner() {
  return h('div.cfg-banner', { style: { marginBottom: '14px' } }, [
    svgIcon('warn'), h('span', t('demo_mode')),
  ]);
}
function svgIcon(name) { return svg(ICONS[name], 14); }

function toastEl(msg) {
  // msg is either a string (legacy call sites) or {id, en, zh}. Resolved HERE,
  // on every render, so switching language re-words a toast that is already up.
  const text = (msg && typeof msg === 'object') ? tr(msg) : msg;
  return h('div.toast', [svg(ICONS.check, 15, { stroke: '#4ADE80', strokeWidth: 2.5 }), h('span', text)]);
}

function errorBox(e) {
  return h('div.card', { style: { padding: '20px' } }, [
    h('div', { style: { fontWeight: 700, color: 'var(--st-red-tx)' } }, tr({
      id: 'Terjadi kesalahan di layar ini',
      en: 'Something went wrong on this screen',
      zh: '此屏幕发生错误',
    })),
    h('pre', { style: { fontSize: '11px', color: 'var(--text-3)', whiteSpace: 'pre-wrap' } }, String(e && e.stack || e)),
  ]);
}

subscribe(render);

// Preferences come back before the first paint, so the app never flashes light
// mode at someone who works in dark, or Indonesian at someone reading English.
setState({ theme: getPref('theme', getState().theme), lang: getPref('lang', getState().lang) });

// Boot: if a session survived the reload, pick it up before painting anything.
// Demo mode has no session to restore, so it goes straight to the login form.
restoring = isConfigured();
render();
if (restoring) {
  restoreSession()
    .catch(e => { console.warn('Session restore failed', e); return false; })
    .then(() => { restoring = false; setState({}); pantauTabLain(); });
}

// Pengawas versi. Dimulai setelah render pertama, dan pemeriksaan pertamanya
// sendiri masih ditunda 30 detik — boot tidak boleh ikut menanggung ini.
startUpdateWatch();
startApprovalWatch();

// Debug handle — READ-ONLY SNAPSHOT, and only on localhost.
//
// This used to be `window.__MTI__ = { getState }`, and getState() returns the
// LIVE state object. Any logged-in user could run
//     __MTI__.getState().user.role = 'wilbert'
// and get the full menu (Approval, Master Data, Finance) on the next render,
// then invoke those screens' handlers under their own JWT. RLS still decides
// whether a WRITE lands (current_role() reads the profiles table, not client
// state), but client-rendered artifacts — the PO chop, the PRF paper — are
// outside RLS's reach entirely, and any policy that forgets to constrain a
// value becomes reachable that way (see pos_insert / status).
//
// A shallow frozen copy keeps the handle useful for debugging while making
// `__MTI__.snapshot().user.role = …` a no-op on the real store.
if (location.hostname === 'localhost' || location.hostname === '127.0.0.1') {
  window.__MTI__ = { snapshot: () => Object.freeze({ ...getState() }) };
}
