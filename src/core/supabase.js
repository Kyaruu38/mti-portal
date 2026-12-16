// Supabase client wrapper with graceful DEMO-MODE fallback.
// When SUPABASE_URL/KEY are empty, isConfigured() is false and the app runs
// purely in-memory (seeded). No network calls are made.

import { SUPABASE_URL, SUPABASE_ANON_KEY, FEATURES } from '../config.js';

let client = null;

export function isConfigured() { return FEATURES.useSupabase; }

// Shared test for "this id came from a real Supabase row" vs. a local-only
// placeholder (uid() prefix_timestamp_seq, or a seed literal like po_seed_xxx)
// — used by every *Api.js module's lazy-upsert (INSERT if not yet a UUID,
// UPDATE if it already is) and by fetch-on-login merges (A3's pattern).
export const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// ---------------------------------------------------------------------------
// WHERE THE AUTH TOKEN LIVES — localStorage, shared by the tabs that are open.
//
// Riwayat singkat, karena tiap langkahnya ada alasannya:
//   1. persistSession:false — token cuma di memori, jadi F5 = login lagi.
//   2. sessionStorage — F5 aman, menutup tab/jendela mengakhiri sesi, tidak
//      ada yang tertinggal untuk orang berikutnya di PC kantor yang dipakai
//      bergantian. Tapi sessionStorage itu PER TAB: buka tab baru = login lagi,
//      dan itu yang dikeluhkan (16 Des 2026: "1 browser udah login, tab baru
//      gausah login lg").
//   3. Sekarang: localStorage, supaya semua tab di browser yang sama memakai
//      SATU sesi. supabase-js sendiri mendukung ini: satu kunci, refresh token
//      diatur bergiliran antartab, logout di satu tab terdengar di tab lain.
//
// Yang DIJAGA dari langkah 2: login tidak boleh hidup lebih lama dari tab
// portal yang terbuka. localStorage bertahan walaupun browser ditutup, jadi
// waktu tab baru dibuka, token lama cuma DIPAKAI kalau salah satu ini benar:
//   * tab ini sendiri sudah pernah memuat portal (F5, Ctrl+F5, tab yang
//     dipulihkan browser) — ditandai di sessionStorage tab ini;
//   * ada tab portal lain yang masih terbuka dan menjawab sapaan lewat
//     BroadcastChannel dalam 400 ms.
// Kalau dua-duanya tidak, artinya semua tab portal sudah ditutup: tokennya
// dibuang dan yang membuka harus login. Persis aturan lama, cuma sekarang
// berlaku per BROWSER, bukan per tab.
//
// Tetap cuma token auth yang disimpan. Tidak satu baris pun data PO, supplier,
// PRF atau PPKEK ditulis ke sini, dan token ini sendiri tidak memberi apa-apa
// tanpa RLS, yang menentukan peran dari tabel profiles di server.
const KUNCI_AUTH = 'mti-portal-auth';
const PENANDA_TAB = 'mti-portal-tab-hidup';   // sessionStorage: tab ini pernah memuat portal
const KANAL_TAB = 'mti-portal-tab';
const ID_TAB = Math.random().toString(36).slice(2) + Date.now().toString(36);

function penyimpananMemori() {
  const mem = new Map();
  return {
    getItem: k => (mem.has(k) ? mem.get(k) : null),
    setItem: (k, v) => mem.set(k, String(v)),
    removeItem: k => mem.delete(k),
  };
}

// Tab yang hidup menjawab sapaan tab baru. Sapaan dari tab ini sendiri
// diabaikan: BroadcastChannel mengirim ke SEMUA objek bernama sama, termasuk
// yang ada di tab pengirim.
let penjawabTerpasang = false;
function pasangPenjawab() {
  if (penjawabTerpasang) return;
  penjawabTerpasang = true;
  try {
    const k = new BroadcastChannel(KANAL_TAB);
    k.onmessage = e => {
      const d = e.data || {};
      if (d.tanya && d.dari !== ID_TAB) k.postMessage({ jawab: true, untuk: d.dari });
    };
  } catch { /* browser tanpa BroadcastChannel: tab baru selalu minta login */ }
}

function adaTabLain(ms = 400) {
  return new Promise(selesai => {
    let k;
    try { k = new BroadcastChannel(KANAL_TAB); } catch { return selesai(false); }
    const batas = setTimeout(() => { k.close(); selesai(false); }, ms);
    k.onmessage = e => {
      const d = e.data || {};
      if (d.jawab && d.untuk === ID_TAB) { clearTimeout(batas); k.close(); selesai(true); }
    };
    k.postMessage({ tanya: true, dari: ID_TAB });
  });
}

async function authStorage() {
  let ls;
  try {
    ls = window.localStorage;
    ls.setItem('__mti_probe__', '1');
    ls.removeItem('__mti_probe__');
  } catch {
    // Private mode, storage disabled by policy, or an embedded webview. Fall
    // back to memory — refresh logs you out, but the app still starts.
    console.warn('localStorage unavailable — session will not survive refresh.');
    return penyimpananMemori();
  }
  let ss = null;
  try { ss = window.sessionStorage; } catch { /* tanpa penanda tab: diperlakukan sebagai tab baru */ }

  const tabLama = !!(ss && ss.getItem(PENANDA_TAB));
  if (!tabLama && !(await adaTabLain())) ls.removeItem(KUNCI_AUTH);

  // Pindahan dari versi sessionStorage (v31.3 ke bawah): tab yang sedang login
  // waktu portal diperbarui tidak perlu login ulang. Token yang sudah ada di
  // localStorage (dari tab lain) menang, karena dialah yang paling baru.
  try {
    const lama = ss && ss.getItem(KUNCI_AUTH);
    if (lama) {
      if (!ls.getItem(KUNCI_AUTH)) ls.setItem(KUNCI_AUTH, lama);
      ss.removeItem(KUNCI_AUTH);
    }
    if (ss) ss.setItem(PENANDA_TAB, '1');
  } catch { /* abaikan */ }

  pasangPenjawab();
  return ls;
}

// Satu janji untuk semua pemanggil. Dulu `initTried` membuat pemanggil KEDUA
// yang datang sebelum yang pertama selesai menerima null, dan sekarang jedanya
// lebih panjang (sapaan antartab sampai 400 ms).
let janjiClient = null;
export async function getClient() {
  if (!isConfigured()) return null;
  if (client) return client;
  if (!janjiClient) janjiClient = buatClient();
  return janjiClient;
}

async function buatClient() {
  try {
    // Salinan lokal lewat importmap (vendor/, lihat index.html).
    const { createClient } = await import('@supabase/supabase-js');
    client = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        // No magic-link / OAuth flow in this app, so there is never a token in
        // the URL to detect — and leaving it on would make the router's own
        // #/screen hash something the auth library tries to interpret.
        detectSessionInUrl: false,
        storageKey: KUNCI_AUTH,
        storage: await authStorage(),
      },
    });
    return client;
  } catch (e) {
    console.warn('Supabase init failed — staying in demo mode.', e);
    return null;
  }
}

// The session left over from before a page reload, or null. Never throws:
// a failure here must land on the login screen, not on a blank page.
export async function currentSession() {
  if (!isConfigured()) return null;
  try {
    const c = await getClient();
    if (!c) return null;
    const { data, error } = await c.auth.getSession();
    if (error) { console.warn('getSession failed', error); return null; }
    return (data && data.session) || null;
  } catch (e) {
    console.warn('getSession threw', e);
    return null;
  }
}

// Auth: sign in with email/password (email derived from username upstream).
export async function signIn(email, password) {
  const c = await getClient();
  if (!c) return { demo: true };
  const { data, error } = await c.auth.signInWithPassword({ email, password });
  if (error) throw error;
  return data;
}

export async function signOut() {
  const c = await getClient();
  if (c) await c.auth.signOut();
}

// Force-change-password gate. Fails CLOSED: if the read errors, or the
// profiles row is missing, this returns true (force the change screen)
// rather than silently letting a temp-password account through — the worst
// case is a user who already changed their password sees the screen once
// more, which is harmless (see changePassword.js's retry path).
export async function fetchMustChangePassword(username) {
  if (!isConfigured()) return false; // demo mode: no real Auth passwords to rotate
  const c = await getClient();
  if (!c) return true;
  const { data, error } = await c.from('profiles').select('must_change_password').eq('username', username).maybeSingle();
  if (error) { console.error('fetchMustChangePassword failed — forcing change screen', error); return true; }
  if (!data) { console.warn('No profiles row for', username, '— forcing change screen'); return true; }
  return !!data.must_change_password;
}

// Real Supabase Auth password change — never a manual hash write.
export async function updatePassword(newPassword) {
  const c = await getClient();
  if (!c) throw new Error('Supabase client unavailable');
  const { error } = await c.auth.updateUser({ password: newPassword });
  if (error) throw error;
}

// Only door that can clear must_change_password (see the RPC's own comment
// in supabase_migration_force_password_change.sql for the trust boundary).
// Callers must invoke this ONLY after updatePassword() has already resolved.
export async function clearMustChangePassword() {
  const c = await getClient();
  if (!c) throw new Error('Supabase client unavailable');
  const { error } = await c.rpc('clear_must_change_password');
  if (error) throw error;
}

// ---------------------------------------------------------------------------
// fetchAllPaged — read an ENTIRE table, not just its first page.
//
// PostgREST caps every response at the project's `max-rows` (Supabase's default
// is 1000) and returns HTTP 200 with NO error. The truncation is completely
// invisible to `if (error)`, and `grep -rn "\.range(\|\.limit("` over this repo
// found exactly one hit in the whole codebase — so every fetch* treated its
// first page as the complete table.
//
// The worst case was surat_jalan. receivedQty() (core/outstanding.js) derives
// shipped quantity SOLELY by summing st.suratJalan, and fetchSuratJalan orders
// by created_at DESC — so the rows silently dropped were the OLDEST, i.e.
// exactly the historical shipments the calculation needs. A PO ordered 1,000
// and fully shipped two years ago would read received 0 / outstanding 1,000 and
// reappear on the Surat Jalan screen as ready to ship again.
//
// Pass a factory that applies .range(from, to) to your query; this walks pages
// until a short one comes back.
// ---------------------------------------------------------------------------
export const PAGE_SIZE = 1000;

export async function fetchAllPaged(makeQuery, pageSize = PAGE_SIZE) {
  const out = [];
  for (let from = 0; ; from += pageSize) {
    const { data, error } = await makeQuery(from, from + pageSize - 1);
    if (error) return { data: null, error };
    if (!data || !data.length) break;
    out.push(...data);
    if (data.length < pageSize) break;
    // Runaway guard. If this ever trips, the table is far larger than this
    // app's in-memory store was designed for — log it rather than silently
    // truncating, which is the exact failure mode this helper exists to fix.
    if (out.length >= 100000) { console.error('fetchAllPaged: 100k row cap hit — result IS truncated'); break; }
  }
  return { data: out, error: null };
}

// ---------------------------------------------------------------------------
// PENOLAKAN RLS TERBACA SEBAGAI KEBERHASILAN — kecuali baris yang kena dihitung.
//
// PostgREST mengembalikan 204 TANPA error ketika RLS menyaring habis baris
// kandidat sebuah UPDATE atau DELETE. Tidak ada `error`, tidak ada isi. Jadi
//
//     const { error } = await c.from('pos').update(row).eq('id', id);
//     if (error) throw error;                    // <- tidak pernah menyala
//
// membaca penolakan total persis seperti keberhasilan. Enam belas dari tujuh
// belas operasi tulis di repo ini berbentuk begitu, dan akibat terburuknya bukan
// datanya tidak tersimpan — tapi lapisan di atasnya melanjutkan ke jalur sukses:
// approve PO tetap membubuhkan cap perusahaan dan mengirim PDF bercap ke
// supplier untuk PO yang di database masih "Menunggu Approval"; pembatalan PRF
// melaporkan sukses lalu PRF-nya kembali besok, sesudah penggantinya dibuat.
//
// Dengan .select('id'), PostgREST mengembalikan baris yang BENAR-BENAR tersentuh.
// Nol baris berarti RLS menolak, atau id-nya tidak ada. Keduanya kegagalan, dan
// keduanya harus melempar supaya pemanggilnya masuk ke catch yang sudah ditulis.
//
// SENGAJA melempar, bukan mengembalikan false: tiap pemanggil sudah punya blok
// catch yang menampilkan pesan dan menahan modalnya tetap terbuka. Nilai balik
// baru berarti menambah cabang yang harus diingat orang, dan yang lupa
// mengingatnya kembali ke perilaku hari ini.
// ---------------------------------------------------------------------------
export function assertWrote({ data, error }, apa) {
  if (error) throw error;
  if (!data || !data.length) {
    throw new Error(`${apa}: server menolak — 0 baris tersentuh (kemungkinan besar hak akses, atau barisnya sudah tidak ada).`);
  }
  return data;
}
