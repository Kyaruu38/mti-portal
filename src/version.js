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

export const VERSION = 'v31.3';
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
  id: "LIBRARY PORTAL TIDAK LAGI DIAMBIL DARI CDN. 16 Des 2026 upload Excel di Label Request gagal dengan 'Failed to fetch dynamically imported module: https://esm.sh/xlsx@0.18.5'. Kodenya tidak salah: portal memang memanggil SEMUA library-nya (Supabase, Excel, pdf-lib, pdf.js, jszip, libarchive) dari esm.sh dan jsdelivr, jadi begitu CDN itu tidak terjangkau dari jaringan kantor, upload Excel, baca PDF, dan login ikut mati walaupun portalnya sendiri kebuka. Sekarang keenamnya disalin ke vendor/ di repo ini, versi sama persis, dan importmap serta worker/cmaps pdf.js menunjuk ke situ. Kalau portalnya kebuka, library-nya pasti kebuka. Diuji di Chromium dengan SEMUA jaringan ke luar diblok: halaman login tampil, Supabase createClient jalan, Excel BIFF8 ditulis dan dibaca lagi (kode ERP tetap teks), readWorkbook portal membaca berkasnya, pdf-lib membuat PDF, extractPdf dan renderThumb portal membacanya lewat worker lokal, jszip dan extractArchive portal membuka zip, libarchive (worker + wasm) membuka arsip. Satu-satunya permintaan ke luar yang tersisa: Google Fonts, yang kalau putus cuma mengganti huruf. Cara membuat ulang salinannya ada di vendor/README.md.",
  en: "PORTAL LIBRARIES ARE NO LONGER FETCHED FROM A CDN. On 16 Dec 2026 Excel upload in Label Request failed with 'Failed to fetch dynamically imported module: https://esm.sh/xlsx@0.18.5'. The code was not wrong: the portal loaded ALL of its libraries (Supabase, Excel, pdf-lib, pdf.js, jszip, libarchive) from esm.sh and jsdelivr, so once those CDNs were unreachable from the office network, Excel upload, PDF reading and login went down even though the portal itself loaded. All six are now copied into vendor/ in this repo at the exact same versions, and the importmap plus pdf.js worker/cmaps point there. If the portal loads, its libraries load. Tested in Chromium with ALL outbound network blocked: login screen renders, Supabase createClient works, a BIFF8 Excel file is written and read back (ERP codes stay text), the portal's readWorkbook reads it, pdf-lib builds a PDF, the portal's extractPdf and renderThumb read it through the local worker, jszip and the portal's extractArchive open a zip, libarchive (worker + wasm) opens an archive. The only outbound request left is Google Fonts, whose loss only changes the typeface. How to rebuild the copies is in vendor/README.md.",
  zh: "门户的程序库不再从 CDN 加载。2026 年 12 月 16 日，Label Request 上传 Excel 失败，报错 'Failed to fetch dynamically imported module: https://esm.sh/xlsx@0.18.5'。代码本身没有错：门户的全部程序库（Supabase、Excel、pdf-lib、pdf.js、jszip、libarchive）都从 esm.sh 和 jsdelivr 加载，所以一旦公司网络连不上这些 CDN，上传 Excel、读取 PDF 和登录都会失效，即使门户本身能打开。现在六个程序库都以完全相同的版本复制到本仓库的 vendor/，importmap 以及 pdf.js 的 worker/cmaps 都指向那里。门户能打开，程序库就一定能打开。在屏蔽全部外网的 Chromium 中测试：登录页正常显示，Supabase createClient 可用，BIFF8 Excel 写入后可再读回（ERP 编号仍为文本），门户的 readWorkbook 能读取，pdf-lib 能生成 PDF，门户的 extractPdf 与 renderThumb 通过本地 worker 读取，jszip 与门户的 extractArchive 能打开 zip，libarchive（worker + wasm）能打开压缩包。唯一剩下的外部请求是 Google Fonts，断开只会换字体。重新生成这些副本的方法见 vendor/README.md。",
};
