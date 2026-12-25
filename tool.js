// FlipFile extension: resize an image to a KB limit or an exam preset, entirely in the browser.
'use strict';

const SITE = 'https://flipfile.cc';
// KB targets: aim under max × 1,000 bytes and over min × 1,024 bytes, so the file passes however the form counts a KB.
// Presets mirror the FlipFile website's tools (sources are cited on each linked page).
const PRESETS = [
  { group: 'Any image', items: [
    { id: 'custom', label: 'My own size (type the KB below)', page: '/image-mb-to-kb/' },
    { id: 'k20', label: 'Under 20 KB', max: 20, page: '/compress-image-to-20kb/' },
    { id: 'k50', label: 'Under 50 KB', max: 50, page: '/compress-image-to-50kb/' },
    { id: 'k100', label: 'Under 100 KB', max: 100, page: '/compress-image-to-100kb/' },
    { id: 'k200', label: 'Under 200 KB', max: 200, page: '/compress-image-to-200kb/' },
  ] },
  { group: 'India exams', items: [
    { id: 'ssc_photo', range: '20–50 KB', label: 'SSC photo · 3.5 × 4.5 cm, 20–50 KB', min: 20, max: 48, px: [413, 531], dpi: 300, photo: true, page: '/ssc-photo-resize/' },
    { id: 'ssc_sign', range: '10–20 KB', label: 'SSC signature · 6 × 2 cm, 10–20 KB', min: 10, max: 19, px: [709, 236], dpi: 300, page: '/ssc-photo-resize/' },
    { id: 'upsc_photo', range: '20–200 KB', label: 'UPSC photo · 3.5 × 4.5 cm, 20–200 KB', min: 20, max: 195, px: [413, 531], dpi: 300, photo: true, page: '/upsc-photo-resize/' },
    { id: 'upsc_sign', range: '20–100 KB', label: 'UPSC signature (signed three times) · 20–100 KB', min: 20, max: 95, long: 500, grow: 1400, dpi: 200, page: '/upsc-photo-resize/' },
    { id: 'neet_photo', range: '10–200 KB', label: 'NEET passport size photo · 10–200 KB', min: 10, max: 195, px: [413, 531], dpi: 300, photo: true, page: '/neet-photo-resize/' },
    { id: 'pan_photo', range: 'under 20 KB', label: 'PAN card photo (Protean) · under 20 KB', min: 0, max: 19, px: [197, 276], dpi: 200, photo: true, page: '/pan-card-photo-resize/' },
    { id: 'pan_sign', range: 'under 10 KB', label: 'PAN card signature (Protean) · under 10 KB', min: 0, max: 9, px: [354, 157], dpi: 200, page: '/pan-card-photo-resize/' },
    { id: 'thumb', range: '20–50 KB', label: 'IBPS / SBI left thumb · 240 × 240 px, 20–50 KB', min: 20, max: 48, aspect: 1, long: 240, grow: 720, dpi: 200, page: '/thumb-impression-resize/' },
  ] },
  { group: 'Passport & visa', items: [
    { id: 'us2x2', range: 'under 240 KB', label: 'US passport / visa photo · 2 × 2 in, 600 × 600 px, under 240 KB', min: 0, max: 240, px: [600, 600], dpi: 300, photo: true, page: '/2x2-photo/' },
  ] },
];
const BY_ID = Object.fromEntries(PRESETS.flatMap((g) => g.items).map((p) => [p.id, p]));

const $ = (id) => document.getElementById(id);
const fmtSize = (b) => (b < 1024 ? b + ' B' : b < 1048576 ? Math.round(b / 1024) + ' KB' : (b / 1048576).toFixed(2) + ' MB');
const baseOf = (n) => (n || 'image').replace(/\.[^.]+$/, '').replace(/[^\w\- ]+/g, '').trim() || 'image';
const tick = () => new Promise((r) => setTimeout(r, 0));
class UserError extends Error {}

let source = null; // { img, name, size }
let outUrl = null;

/* ---------- UI setup ---------- */
function fillPresets() {
  const sel = $('preset');
  for (const g of PRESETS) {
    const og = document.createElement('optgroup'); og.label = g.group;
    for (const p of g.items) { const o = document.createElement('option'); o.value = p.id; o.textContent = p.label; og.append(o); }
    sel.append(og);
  }
  sel.value = 'k50';
  applyPreset();
  sel.addEventListener('change', applyPreset);
}
function applyPreset() {
  const p = BY_ID[$('preset').value];
  const fixed = p.id !== 'custom';
  if (p.max) $('maxkb').value = p.max;
  $('minkb').value = p.min ? p.min : '';
  document.querySelector('.row').hidden = fixed;
  const parts = [];
  if (p.px) parts.push(`Output: ${p.px[0]} × ${p.px[1]} px JPG, cropped from the centre of your picture.`);
  else if (p.aspect) parts.push('Output: a square JPG cropped from the centre.');
  else parts.push('Output: JPG, same shape as your picture.');
  if (p.photo) parts.push('No mark on photos.');
  $('presetNote').textContent = parts.join(' ');
}

function setSource(img, name, size) {
  if (source && source.img._url) URL.revokeObjectURL(source.img._url);
  source = { img, name, size };
  $('loaded').hidden = false;
  $('loaded').textContent = `Loaded: ${name} · ${img.naturalWidth} × ${img.naturalHeight} px · ${fmtSize(size)}`;
  $('go').disabled = false;
  $('result').hidden = true;
}
async function loadBlob(blob, name) {
  if (!blob.type.startsWith('image/')) throw new UserError('That file is not an image.');
  const url = URL.createObjectURL(blob);
  const img = new Image(); img.src = url;
  try { await img.decode(); } catch { URL.revokeObjectURL(url); throw new UserError('Chrome cannot open this image. Try a JPG, PNG or WebP file.'); }
  img._url = url;
  setSource(img, name, blob.size);
}
const showError = (e) => { $('status').textContent = e instanceof UserError ? e.message : 'Something went wrong: ' + (e && e.message ? e.message : e); };

function wireInputs() {
  const drop = $('drop'), file = $('file');
  drop.addEventListener('click', (e) => { if (e.target.tagName !== 'LABEL') file.click(); });
  drop.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); file.click(); } });
  file.addEventListener('change', () => { const f = file.files[0]; if (f) loadBlob(f, f.name).catch(showError); file.value = ''; });
  ['dragenter', 'dragover'].forEach((t) => drop.addEventListener(t, (e) => { e.preventDefault(); drop.classList.add('over'); }));
  ['dragleave', 'drop'].forEach((t) => drop.addEventListener(t, (e) => { e.preventDefault(); drop.classList.remove('over'); }));
  drop.addEventListener('drop', (e) => { const f = e.dataTransfer.files[0]; if (f) loadBlob(f, f.name).catch(showError); });
  document.addEventListener('paste', (e) => {
    const it = [...(e.clipboardData ? e.clipboardData.items : [])].find((i) => i.type.startsWith('image/'));
    if (it) loadBlob(it.getAsFile(), 'pasted-image.png').catch(showError);
  });
  $('go').addEventListener('click', run);
}

/* ---------- Right-clicked image ---------- */
async function setupRemote() {
  const src = new URLSearchParams(location.search).get('src');
  if (!src) return;
  const name = decodeURIComponent((src.split(/[?#]/)[0].split('/').pop() || 'image')).slice(0, 80);
  if (src.startsWith('data:image/')) {
    try { await loadBlob(await (await fetch(src)).blob(), 'image'); } catch (e) { showError(e); }
    return;
  }
  let u;
  try { u = new URL(src); } catch { return; }
  if (!/^https?:$/.test(u.protocol)) {
    $('status').textContent = 'This image can\u2019t be read directly. Save it to your computer, then drop it here.';
    return;
  }
  const origins = [u.origin + '/*'];
  const fetchIt = async () => {
    const r = await fetch(src, { credentials: 'include' });
    if (!r.ok) throw new UserError('The image could not be downloaded. Save it to your computer, then drop it here.');
    await loadBlob(await r.blob(), name);
    $('remote').hidden = true;
  };
  if (await chrome.permissions.contains({ origins })) { fetchIt().catch(showError); return; }
  $('remoteHost').textContent = u.hostname;
  $('remote').hidden = false;
  $('loadRemote').addEventListener('click', async () => {
    const ok = await chrome.permissions.request({ origins });
    if (!ok) { $('status').textContent = 'No problem: save the image to your computer and drop it here instead.'; return; }
    fetchIt().catch(showError);
  });
}

/* ---------- Image core (same approach as flipfile.cc) ---------- */
const WM_TEXT = 'FlipFile.cc';
function watermark(ctx, w, h) {
  const fs = Math.max(11, Math.round(Math.min(w, h) * 0.035));
  ctx.save();
  ctx.font = `700 ${fs}px system-ui, -apple-system, Segoe UI, Roboto, Arial, sans-serif`;
  const pad = Math.round(fs * 0.45), tw = ctx.measureText(WM_TEXT).width;
  const x = w - tw - pad * 3, y = h - fs - pad * 3;
  ctx.globalAlpha = 0.55; ctx.fillStyle = '#000'; ctx.fillRect(x - pad, y - pad, tw + pad * 2, fs + pad * 2);
  ctx.globalAlpha = 0.95; ctx.fillStyle = '#fff'; ctx.textBaseline = 'top'; ctx.fillText(WM_TEXT, x, y + fs * 0.05);
  ctx.restore();
}
async function encode(img, W, H, crop, q, mark) {
  W = Math.max(1, Math.round(W)); H = Math.max(1, Math.round(H));
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, W, H);
  ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
  if (crop) ctx.drawImage(img, crop.sx, crop.sy, crop.sw, crop.sh, 0, 0, W, H); else ctx.drawImage(img, 0, 0, W, H);
  if (mark) watermark(ctx, W, H);
  const b = await new Promise((res) => c.toBlob(res, 'image/jpeg', q));
  c.width = c.height = 0;
  if (!b) throw new UserError('This image is too large for Chrome to process.');
  return b;
}
function setDpi(u8, dpi) { // write print resolution into the JPEG's JFIF header (pixels unchanged)
  dpi = Math.max(1, Math.min(65535, Math.round(dpi)));
  if (!(u8[0] === 0xFF && u8[1] === 0xD8)) return new Blob([u8], { type: 'image/jpeg' });
  if (u8[2] === 0xFF && u8[3] === 0xE0 && String.fromCharCode(u8[6], u8[7], u8[8], u8[9]) === 'JFIF') {
    const c = u8.slice(); c[13] = 1; c[14] = dpi >> 8; c[15] = dpi & 255; c[16] = dpi >> 8; c[17] = dpi & 255;
    return new Blob([c], { type: 'image/jpeg' });
  }
  const app0 = new Uint8Array([0xFF, 0xE0, 0, 16, 0x4A, 0x46, 0x49, 0x46, 0, 1, 1, 1, dpi >> 8, dpi & 255, dpi >> 8, dpi & 255, 0, 0]);
  return new Blob([u8.subarray(0, 2), app0, u8.subarray(2)], { type: 'image/jpeg' });
}
function centreCrop(img, aspect) {
  const iw = img.naturalWidth, ih = img.naturalHeight;
  if (!aspect) return null;
  let sw = iw, sh = Math.round(iw / aspect);
  if (sh > ih) { sh = ih; sw = Math.round(ih * aspect); }
  return { sx: Math.round((iw - sw) / 2), sy: Math.round((ih - sh) / 2), sw, sh };
}

async function fit(img, d, progress) {
  const target = d.max * 1000, minB = (d.min || 0) * 1024, minAim = Math.min(target * 0.97, minB * 1.05);
  const mark = !d.photo;
  const aspect = d.px ? d.px[0] / d.px[1] : d.aspect || null;
  const crop = centreCrop(img, aspect);
  let w, h;
  if (d.px) [w, h] = d.px;
  else {
    w = crop ? crop.sw : img.naturalWidth; h = crop ? crop.sh : img.naturalHeight;
    const L = d.long || 3000;
    if (Math.max(w, h) > L) { const k = L / Math.max(w, h); w = Math.round(w * k); h = Math.round(h * k); }
  }
  const enc = (q, W, H) => encode(img, W, H, crop, q, mark);
  async function under(W, H) { // best quality that stays under the maximum
    let lo = 0.15, hi = 0.92, best = null;
    const top = await enc(hi, W, H);
    if (top.size <= target) return top;
    for (let s = 0; s < 7; s++) { const q = (lo + hi) / 2, b = await enc(q, W, H); if (b.size <= target) { best = b; lo = q; } else hi = q; await tick(); }
    return best;
  }
  async function reachMin(W, H, from) { // lowest quality above the minimum, still under the maximum
    const hiB = await enc(0.95, W, H);
    if (hiB.size < minAim) return hiB.size > from.size && hiB.size <= target ? hiB : from;
    let lo = 0.5, hi = 0.95, best = hiB.size <= target ? hiB : null;
    for (let s = 0; s < 6; s++) { const q = (lo + hi) / 2, b = await enc(q, W, H); if (b.size >= minAim && b.size <= target) { best = b; hi = q; } else if (b.size < minAim) lo = q; else hi = q; }
    return best || from;
  }
  progress('Fitting under ' + d.max + ' KB…');
  let best = await under(w, h);
  if (!best) {
    if (d.px) throw new UserError(`This picture has too much detail to fit under ${d.max} KB at ${w} × ${h} px. Crop closer or use a plainer background.`);
    for (let r = 0; r < 10 && !best; r++) { w = Math.max(16, Math.round(w * 0.8)); h = Math.max(16, Math.round(h * 0.8)); best = await under(w, h); }
    if (!best) throw new UserError(`This picture could not be made smaller than ${d.max} KB.`);
  }
  let note = '';
  if (minB && best.size < minB) {
    progress('Reaching the ' + d.min + ' KB minimum…');
    best = await reachMin(w, h, best);
    if (best.size < minB && !d.px) {
      const G = d.grow || 6000;
      for (let r = 0; r < 8 && best.size < minAim && Math.max(w, h) < G; r++) {
        const k = Math.min(1.6, Math.max(1.15, Math.sqrt(minAim / best.size)), G / Math.max(w, h));
        const nw = Math.round(w * k), nh = Math.round(h * k);
        let b = await under(nw, nh);
        if (b && b.size < minB) b = await reachMin(nw, nh, b);
        if (!b) break;
        best = b; w = nw; h = nh;
      }
    }
    if (best.size < minB) note = ` · still under ${d.min} KB: try a sharper photo with more detail`;
  }
  if (d.dpi) best = setDpi(new Uint8Array(await best.arrayBuffer()), d.dpi);
  return { blob: best, w, h, note, mark };
}

async function run() {
  if (!source) return;
  const p = BY_ID[$('preset').value];
  const d = { ...p };
  if (p.id === 'custom') {
    d.max = Math.max(5, Math.min(5000, parseInt($('maxkb').value, 10) || 50));
    d.min = Math.max(0, parseInt($('minkb').value, 10) || 0);
    if (d.min && d.min >= d.max) { $('status').textContent = 'The minimum size must be smaller than the maximum size.'; return; }
  }
  $('go').disabled = true; $('result').hidden = true;
  try {
    const r = await fit(source.img, d, (t) => { $('status').textContent = t; });
    if (outUrl) URL.revokeObjectURL(outUrl);
    outUrl = URL.createObjectURL(r.blob);
    $('preview').src = outUrl;
    const range = d.range || (d.min ? `${d.min}–${d.max} KB` : `under ${d.max} KB`);
    $('info').textContent = `${fmtSize(r.blob.size)} · ${r.w} × ${r.h} px · JPG (${range})${r.note}`;
    const dl = $('download');
    dl.href = outUrl;
    dl.download = `${baseOf(source.name)}-${p.id === 'custom' ? d.max + 'kb' : p.id.replace(/_/g, '-')}.jpg`;
    const more = $('more'); more.textContent = '';
    more.append('Need to place the crop yourself, or other sizes? Use the full tool on ');
    const a = document.createElement('a'); a.href = SITE + p.page; a.target = '_blank'; a.rel = 'noopener'; a.textContent = 'flipfile.cc' + p.page;
    more.append(a, '.');
    $('result').hidden = false;
    $('status').textContent = '';
  } catch (e) { showError(e); } finally { $('go').disabled = false; }
}

fillPresets();
wireInputs();
setupRemote();
