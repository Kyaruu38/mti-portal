// PDF text extraction via pdf.js (salinan lokal di vendor/, lewat importmap).
// Provides text lines with rough layout so downstream parsers can work by name.

let pdfjsLib = null;
// Folder salinan pdf.js di repo ini, dihitung dari letak berkas ini sendiri
// (src/parsers/), jadi tetap benar di GitHub Pages maupun di server lokal.
const PDFJS_BASE = new URL('../../vendor/pdfjs-4.7.76/', import.meta.url).href;

async function lib() {
  if (pdfjsLib) return pdfjsLib;
  pdfjsLib = await import('pdfjs-dist');
  // Worker dari salinan lokal yang sama (vendor/), bukan CDN: worker dan
  // pustakanya harus satu versi persis, dan CDN yang putus berarti semua baca
  // PDF ikut mati walaupun portalnya sendiri kebuka.
  try {
    pdfjsLib.GlobalWorkerOptions.workerSrc = PDFJS_BASE + 'pdf.worker.min.mjs';
  } catch { /* ignore */ }
  return pdfjsLib;
}

// ITEM TEKS MENTAH halaman pertama, LENGKAP dengan matriksnya.
//
// extractPdf() di bawah membuang transform, width dan height karena yang
// dibutuhkannya cuma baris teks. Jalur sulih artwork butuh ketiganya: matriks
// untuk tahu teksnya diputar atau tidak, dan ukuran untuk tahu kotak mana
// yang harus ditimpa. Kotak yang dikira-kira dari ukuran huruf akan
// kependekan pada tulisan yang panjang, dan meninggalkan potongan huruf lama
// di tepinya — sisa yang terlihat seperti cetakan kotor, bukan seperti salah.
export async function itemTeks(fileOrBuffer) {
  const L = await lib();
  const data = fileOrBuffer instanceof ArrayBuffer ? fileOrBuffer : await fileOrBuffer.arrayBuffer();
  const doc = await L.getDocument({
    data,
    cMapUrl: PDFJS_BASE + 'cmaps/',
    cMapPacked: true,
  }).promise;
  const page = await doc.getPage(1);
  // UKURAN YANG DIPULANGKAN HARUS UKURAN TANPA PUTARAN, dan ini bukan
  // kehati-hatian berlebihan.
  //
  // getViewport({scale:1}) sudah MENERAPKAN /Rotate halamannya, jadi pada
  // halaman ber-/Rotate 90 atau 270 lebar dan tingginya TERTUKAR. Sementara
  // itu matriks tiap potong teks dari getTextContent() tetap di ruang PDF
  // yang BELUM diputar. keMedanSumber() membalik sumbu Y dengan tinggi yang
  // dikirim ke sini -- jadi mengirim tinggi yang sudah diputar membuat
  // seluruh y-nya NEGATIF, dan di sulih() kotaknya mendarat di LUAR halaman.
  //
  // Akibatnya tidak terlihat seperti kesalahan: teks lamanya terhapus dengan
  // benar (penghapusan memakai matriks mentah, jadi tidak terpengaruh), lalu
  // nilai barunya digambar di luar halaman. Yang keluar adalah label yang
  // medannya KOSONG -- bukan galat, bukan peringatan. Ketangkap waktu 6
  // artwork ber-/Rotate 270 memberi 'tersulih 5 medan' tapi nol nilai baru
  // terbaca di keluarannya.
  const vp = page.getViewport({ scale: 1, rotation: 0 });
  const content = await page.getTextContent();
  return { items: content.items || [], lebarPt: vp.width, tinggiPt: vp.height,
           putaran: page.rotate || 0, halaman: doc.numPages };
}

// Returns { pages: [{ lines: [{ str, x, y }] }], text, isScanned }.
export async function extractPdf(fileOrBuffer) {
  const L = await lib();
  const data = fileOrBuffer instanceof ArrayBuffer
    ? fileOrBuffer
    : await fileOrBuffer.arrayBuffer();
  const doc = await L.getDocument({
    data,
    cMapUrl: PDFJS_BASE + 'cmaps/',
    cMapPacked: true,
  }).promise;
  const pages = [];
  let allText = '';
  for (let p = 1; p <= doc.numPages; p++) {
    const page = await doc.getPage(p);
    const content = await page.getTextContent();
    // Group items into lines by y position.
    const rows = {};
    for (const it of content.items) {
      const y = Math.round(it.transform[5]);
      const x = it.transform[4];
      (rows[y] = rows[y] || []).push({ str: it.str, x });
    }
    const ys = Object.keys(rows).map(Number).sort((a, b) => b - a);
    const lines = ys.map(y => {
      const parts = rows[y].sort((a, b) => a.x - b.x);
      return { y, x: parts[0].x, str: parts.map(z => z.str).join(' ').replace(/\s+/g, ' ').trim(), parts };
    }).filter(l => l.str);
    pages.push({ lines });
    allText += lines.map(l => l.str).join('\n') + '\n';
  }
  const isScanned = allText.replace(/\s/g, '').length < 20; // almost no text => scan
  return { pages, text: allText, isScanned, numPages: doc.numPages };
}

// Renders page 1 of a PDF (or an image file, straight through) to a JPEG data
// URL for use as a persisted thumbnail (see screens/labelLibrary.js). Reuses
// the same pdfjs loader as extractPdf() above — same cMapUrl/cMapPacked, since
// label PDFs carry Chinese text pdf.js needs the CJK cmaps to lay out/render
// correctly even just for a raster thumbnail.
export async function renderThumb(fileOrBuf, maxW = 300) {
  const isFile = typeof File !== 'undefined' && fileOrBuf instanceof File;
  const isPdf = !isFile || fileOrBuf.type === 'application/pdf' || /\.pdf$/i.test(fileOrBuf.name || '');

  if (!isPdf) {
    const bitmap = await createImageBitmap(fileOrBuf);
    const scale = maxW / bitmap.width;
    const cv = document.createElement('canvas');
    cv.width = maxW; cv.height = Math.round(bitmap.height * scale);
    cv.getContext('2d').drawImage(bitmap, 0, 0, cv.width, cv.height);
    return cv.toDataURL('image/jpeg', 0.72);
  }

  const L = await lib();
  const data = fileOrBuf instanceof ArrayBuffer ? fileOrBuf : await fileOrBuf.arrayBuffer();
  const doc = await L.getDocument({
    data,
    cMapUrl: PDFJS_BASE + 'cmaps/',
    cMapPacked: true,
  }).promise;
  const page = await doc.getPage(1);
  const base = page.getViewport({ scale: 1 });
  const vp = page.getViewport({ scale: maxW / base.width });
  const cv = document.createElement('canvas');
  cv.width = vp.width; cv.height = vp.height;
  await page.render({ canvasContext: cv.getContext('2d'), viewport: vp }).promise;
  return cv.toDataURL('image/jpeg', 0.72);
}
