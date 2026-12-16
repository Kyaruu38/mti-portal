# vendor/ — salinan library yang dipakai portal

Portal ini tanpa build step. Library dipanggil lewat importmap di `index.html`,
dan sejak 16 Des 2026 semuanya menunjuk ke salinan DI FOLDER INI, bukan ke CDN.

Kenapa: tanggal itu esm.sh sempat tidak terjangkau dari jaringan kantor dan
upload Excel di Label Request gagal ("Failed to fetch dynamically imported
module: https://esm.sh/xlsx@0.18.5"). Salinan di sini di-host di server yang
sama dengan portalnya, jadi kalau portalnya kebuka, library-nya pasti kebuka.

| Specifier | Berkas | Versi | Asal | Lisensi |
|---|---|---|---|---|
| `@supabase/supabase-js` | `supabase/supabase-js-2.45.4.mjs` | 2.45.4 | npm, dibundel esbuild | MIT |
| `xlsx` | `xlsx/xlsx-0.18.5.mjs` | 0.18.5 | npm, dibundel esbuild | Apache-2.0 |
| `pdf-lib` | `pdf-lib/pdf-lib-1.17.1.mjs` | 1.17.1 | npm, dibundel esbuild | MIT |
| `pdfjs-dist` | `pdfjs-4.7.76/pdf.min.mjs` (+ `pdf.worker.min.mjs`, `cmaps/`) | 4.7.76 | npm `build/`, disalin apa adanya | Apache-2.0 |
| `jszip` | `jszip/jszip-3.10.1.mjs` | 3.10.1 | npm, dibundel esbuild (default export) | MIT / GPLv3 |
| `libarchive.js` | `libarchive/libarchive-2.0.2.mjs` (+ worker, wasm) | 2.0.2 | npm `dist/`, disalin apa adanya | MIT |

Versinya SAMA PERSIS dengan yang dulu dipakai dari esm.sh. Nomor versi ada di
nama berkas supaya importmap dan berkasnya tidak bisa diam-diam beda versi.

`pdf.min.mjs` dan `pdf.worker.min.mjs` HARUS satu versi. `src/parsers/pdf.js`
menghitung alamat worker dan cmaps dari letaknya sendiri, ke folder ini.

## Membuat ulang (kalau mau naik versi)

```sh
mkdir /tmp/v && cd /tmp/v && npm init -y
npm i esbuild@0.24.0 xlsx@0.18.5 pdf-lib@1.17.1 pdfjs-dist@4.7.76 jszip@3.10.1 libarchive.js@2.0.2 @supabase/supabase-js@2.45.4
# entri: export * from '<paket>'   (jszip: import J from 'jszip'; export default J)
npx esbuild entri.js --bundle --format=esm --platform=browser --target=es2020 --minify \
  --legal-comments=inline --define:process.env.NODE_ENV='"production"' --define:global=globalThis \
  --outfile=<berkas>.mjs
# pdfjs-dist: salin build/pdf.min.mjs, build/pdf.worker.min.mjs, cmaps/
# libarchive.js: salin dist/libarchive.js, dist/worker-bundle.js, dist/libarchive.wasm
```

Naik versi = ganti nama berkas DAN baris importmap-nya di commit yang sama.
