/* ui.js — alat bantu tampilan. Semua data dari pengguna WAJIB lewat e() sebelum masuk HTML. */
'use strict';
const e = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const $ = (s, r) => (r || document).querySelector(s), $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
const ik = (n, k) => `<svg class="i ${k || ''}" viewBox="0 0 24 24" aria-hidden="true">${IKON[n] || ''}</svg>`;
const ribu = n => String(Math.abs(Math.round(n))).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
const rp = n => (n < 0 ? '−' : '') + 'Rp' + ribu(n);
const rpw = (n, tanda) => `<span class="angka ${n < 0 ? 'neg' : tanda && n > 0 ? 'pos' : ''}">${tanda && n > 0 ? '+' : ''}${rp(n)}</span>`;
const rpSingkat = n => { const a = Math.abs(n), t = n < 0 ? '−' : ''; const f = x => String(Math.round(x * 10) / 10).replace('.', ','); return t + 'Rp' + (a >= 1e9 ? f(a / 1e9) + 'M' : a >= 1e6 ? f(a / 1e6) + 'jt' : a >= 1e3 ? f(a / 1e3) + 'rb' : a); };
const BLN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'], BLNP = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
const tgl = (s, jam) => s ? `${+s.slice(8, 10)} ${BLN[+s.slice(5, 7) - 1]} ${s.slice(0, 4)}${jam ? ', ' + s.slice(11, 16) + ' WIB' : ''}` : '–';
const bulan = s => `${BLNP[+s.slice(5, 7) - 1]} ${s.slice(0, 4)}`;
/* Hari ini menurut WIB, apa pun zona waktu perangkat. */
const hariIni = (geser) => new Date(Date.now() + 7 * 3600000 + (geser || 0) * 86400000).toISOString().slice(0, 10);
const inisial = n => String(n || '?').trim().split(/\s+/).slice(0, 2).map(x => x[0]).join('').toUpperCase();
const ava = (id, nama) => { let h = 0; for (const c of String(id)) h = (h * 31 + c.charCodeAt(0)) >>> 0; return `<span class="ava ${['', 'p', 'h', 'm'][h % 4]}" aria-hidden="true">${e(inisial(nama))}</span>`; };
const NAMA_STATUS = { MENUNGGU: 'Menunggu', DISETUJUI: 'Disetujui', REVISI: 'Revisi', DITOLAK: 'Ditolak', BELUM: 'Belum Dilaporkan', SUDAH: 'Sudah Dilaporkan' };
const statusPj = p => p.status === 'DISETUJUI' ? (p.status_laporan === 'SUDAH' ? 'SUDAH' : 'BELUM') : p.status;
const lencana = (s, t) => `<span class="lb ${s}">${e(t || NAMA_STATUS[s] || s)}</span>`;
const lencanaPj = p => p._sementara ? lencana('', 'Menyimpan…') : statusPj(p) === 'BELUM' && laporanPj(p.id_pengajuan).length ? lencana('BELUM', 'Dilaporkan Sebagian') : lencana(statusPj(p));
const NAMA_JENIS = { OPERASIONAL: 'Operasional', SEWA: 'Sewa' };
const periode = p => `${tgl(p.mulai_sewa)} – ${tgl(p.akhir_sewa)}`;

function toast(m, salah) {
  const d = document.createElement('div'); d.textContent = m; if (salah) { d.className = 'salah'; d.setAttribute('role', 'alert'); }
  const w = $('#toast'); while (w.children.length > 2) w.firstChild.remove(); w.append(d); setTimeout(() => d.remove(), salah ? 6000 : 3200);
}
/* Dialog: mengembalikan nilai isian saat disetujui, atau null saat dibatalkan. */
function dialog(o) {
  return new Promise(res => {
    const d = document.createElement('dialog'); if (o.besar) d.className = 'besar';
    d.setAttribute('aria-label', o.judul);
    d.innerHTML = `<form method="dialog" novalidate><h2>${e(o.judul)}</h2>${o.isi || ''}<div class="galat" hidden></div><div class="aksi">${o.batal === '' ? '' : `<button type="button" class="t x" value="batal">${e(o.batal || 'Batal')}</button>`}${o.ya ? `<button type="submit" class="t ${o.kelas || ''}">${e(o.ya)}</button>` : ''}</div></form>`;
    document.body.append(d);
    const tutup = v => { if (!d.isConnected) return; d.close(); d.remove(); res(v); };
    const b = $('[value=batal]', d); if (b) b.onclick = () => tutup(null);
    d.addEventListener('cancel', x => { x.preventDefault(); tutup(null); });
    d.addEventListener('mousedown', x => { if (x.target === d && !o.ya) tutup(null); });
    $('form', d).onsubmit = async x => {
      x.preventDefault(); const v = Object.fromEntries(new FormData(x.target)), g = $('.galat', d);
      const salah = o.periksa && o.periksa(v); if (salah) { g.textContent = salah; g.hidden = false; const i = $('textarea,input', d); if (i) i.focus(); return; }
      tutup(v);
    };
    d.showModal(); if (o.siap) o.siap(d, tutup);
    const f = $('[autofocus]', d) || (o.ya && $('[type=submit]', d)); if (f) f.focus();
  });
}
const konfirmasi = (judul, isi, ya, kelas) => dialog({ judul, isi: `<div class="t2">${isi}</div>`, ya, kelas });

const kosong = (ikon, judul, teks, tombol) => `<div class="kosong"><span class="kotak">${ik(ikon)}</span><b>${e(judul)}</b><span>${e(teks || '')}</span>${tombol || ''}</div>`;
/* Tabel dengan paginasi; di ponsel berubah menjadi daftar kartu. */
function tabel(o) {
  const per = o.per || 10, n = o.baris.length, maks = Math.max(1, Math.ceil(n / per)), h = Math.min(S.hal[o.id] || 1, maks), dari = (h - 1) * per;
  if (!n) return `<div class="tbl">${o.kosong || kosong('search', 'Tidak ada data', 'Coba ubah pencarian atau filter.')}</div>`;
  const no = []; for (let i = Math.max(1, h - 1); i <= Math.min(maks, Math.max(h + 1, 3)); i++) no.push(i);
  return `<div class="tbl ${o.kelas || ''}"><div class="gulir"><table><thead><tr>${o.kolom.map(k => `<th class="${k.k || ''}">${e(k.j)}</th>`).join('')}</tr></thead><tbody>${o.baris.slice(dari, dari + per).map(b => `<tr ${o.aksi ? `data-a="${o.aksi}" data-x="${e(o.kunci(b))}" tabindex="0"` : ''} class="${o.pilih && o.pilih === o.kunci(b) ? 'pilihan' : ''}">${o.kolom.map(k => `<td class="${k.k || ''}" ${k.l ? `data-l="${e(k.l)}"` : ''}>${k.f(b)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>
  <div class="kaki"><span>Menampilkan ${dari + 1}–${Math.min(n, dari + per)} dari ${n} ${e(o.sebut || 'data')}</span>${maks > 1 ? `<span class="hal"><button class="u" data-a="hal" data-x="${o.id}|${h - 1}" ${h < 2 ? 'disabled' : ''}>Sebelumnya</button>${no.map(i => `<button data-a="hal" data-x="${o.id}|${i}" ${i === h ? 'aria-current="page"' : ''}>${i}</button>`).join('')}<button class="u" data-a="hal" data-x="${o.id}|${h + 1}" ${h >= maks ? 'disabled' : ''}>Berikutnya</button></span>` : ''}</div></div>`;
}
const opsi = (daftar, nilai) => daftar.map(([v, t]) => `<option value="${e(v)}" ${v === nilai ? 'selected' : ''}>${e(t)}</option>`).join('');
const pilihS = (kunci, label, daftar, kelas) => `<select class="${kelas || 'in'}" data-s="${kunci}" aria-label="${e(label)}">${opsi(daftar, S[kunci] || '')}</select>`;
const cariS = (kunci, teks) => `<label class="cari">${ik('search')}<input type="search" data-s="${kunci}" placeholder="${e(teks)}" aria-label="${e(teks)}" value="${e(S[kunci])}" autocomplete="off"></label>`;
const chip = (kunci, daftar) => `<div class="chip">${daftar.map(([v, t]) => `<button data-a="atur" data-x="${kunci}|${v}" aria-pressed="${(S[kunci] || '') === v}">${e(t)}</button>`).join('')}</div>`;
const isian = (nama, label, html, bantu) => `<div class="f"><label for="i-${nama}">${label}</label>${html}${bantu ? `<span class="kecil t2">${bantu}</span>` : ''}<span class="salah" data-salah="${nama}"></span></div>`;
const inp = (nama, nilai, attr) => `<input id="i-${nama}" name="${nama}" value="${e(nilai)}" ${attr || ''}>`;
const rpin = (nama, nilai, attr) => `<div class="rpin"><span>Rp</span><input id="i-${nama}" name="${nama}" inputmode="numeric" autocomplete="off" data-rp placeholder="0" value="${nilai ? ribu(nilai) : ''}" ${attr || ''}></div>`;
const angka = s => Number(String(s || '').replace(/\D/g, '')) || 0;
function tandaiSalah(form, o) { $$('[data-salah]', form).forEach(x => { const m = o[x.dataset.salah] || '', i = $('#i-' + x.dataset.salah, form); x.textContent = m; if (i) i.setAttribute('aria-invalid', !!m); }); const p = Object.keys(o)[0]; if (p) { const i = $('#i-' + p, form); if (i) { i.focus(); i.scrollIntoView({ block: 'center' }); } } return !p; }

/* ---------- Grafik ---------- */
function halus(t) {   // kurva monoton: tidak pernah melewati nilai asli
  if (t.length < 3) return 'M' + t.map(p => p.join(' ')).join('L');
  const n = t.length, d = [], m = []; for (let i = 0; i < n - 1; i++) d[i] = (t[i + 1][1] - t[i][1]) / (t[i + 1][0] - t[i][0]);
  m[0] = d[0]; m[n - 1] = d[n - 2]; for (let i = 1; i < n - 1; i++) m[i] = d[i - 1] * d[i] <= 0 ? 0 : 2 * d[i - 1] * d[i] / (d[i - 1] + d[i]);
  let s = 'M' + t[0].join(' '); for (let i = 0; i < n - 1; i++) { const h = (t[i + 1][0] - t[i][0]) / 3; s += `C${t[i][0] + h} ${t[i][1] + m[i] * h} ${t[i + 1][0] - h} ${t[i + 1][1] - m[i + 1] * h} ${t[i + 1].join(' ')}`; } return s;
}
function garisMini(v, warna) {
  if (!v.some(x => x)) return '<svg class="garis" viewBox="0 0 140 36" preserveAspectRatio="none" aria-hidden="true"></svg>';
  const a = Math.min(...v), b = Math.max(...v), t = v.map((x, i) => [4 + i * 132 / (v.length - 1), b === a ? 18 : 32 - (x - a) / (b - a) * 28]);
  return `<svg class="garis" viewBox="0 0 140 36" preserveAspectRatio="none" aria-hidden="true"><path d="${halus(t)}" fill="none" stroke="${warna || 'currentColor'}" stroke-width="2" stroke-linecap="round" vector-effect="non-scaling-stroke"/></svg>`;
}
const _grafik = {};
const grafik = (id, data) => { _grafik[id] = data; return `<div class="grafik" data-grafik="${id}"></div>`; };
function lukisGrafik() {
  $$('[data-grafik]').forEach(el => {
    const g = _grafik[el.dataset.grafik], W = el.clientWidth, H = el.clientHeight; if (!W || (el._g === g && el._w === W)) return; el._g = g; el._w = W;
    const maks = Math.max(1, ...g.a, ...g.b), p10 = Math.pow(10, Math.floor(Math.log10(maks / 3))), lk = [1, 2, 2.5, 5, 10].map(x => x * p10).find(x => x * 3 >= maks) || maks / 3, atas = lk * 3;
    const L = 58, R = 14, T = 14, B = 28, n = g.l.length, x = i => L + (W - L - R) * (n < 2 ? .5 : i / (n - 1)), y = v => T + (H - T - B) * (1 - v / atas), tk = v => v.map((q, i) => [x(i), y(q)]), loncat = Math.ceil(n / Math.max(2, Math.floor((W - L) / 62)));
    el.innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${e(g.judul)}: total disetujui ${rp(g.a.reduce((p, q) => p + q, 0))}, total terpakai ${rp(g.b.reduce((p, q) => p + q, 0))}">${[0, 1, 2, 3].map(i => `<line x1="${L}" x2="${W - R}" y1="${y(i * lk)}" y2="${y(i * lk)}" stroke="var(--garis)" ${i ? 'stroke-dasharray="4 4"' : ''}/><text x="0" y="${y(i * lk) + 4}">${rpSingkat(i * lk)}</text>`).join('')}${g.l.map((t, i) => (n - 1 - i) % loncat ? '' : `<text x="${x(i)}" y="${H - 6}" text-anchor="${i === n - 1 && n > 1 ? 'end' : i ? 'middle' : 'start'}">${e(t)}</text>`).join('')}<path d="${halus(tk(g.b))}" fill="none" stroke="var(--grafik2)" stroke-width="2" stroke-dasharray="5 4"/><path d="${halus(tk(g.a))}" fill="none" stroke="var(--teks)" stroke-width="2.4" stroke-linecap="round"/><g class="tk"></g></svg>`;
    const lihat = ev => { const q = el.getBoundingClientRect(), i = Math.max(0, Math.min(n - 1, Math.round((ev.clientX - q.left - L) / Math.max(1, W - L - R) * (n - 1)))); const t = $('.tip', el) || el.appendChild(Object.assign(document.createElement('div'), { className: 'tip' })); t.innerHTML = `<b>${rp(g.a[i])}</b> disetujui<br>${rp(g.b[i])} terpakai<br>${e(g.p[i])}`; t.style.left = Math.max(80, Math.min(W - 80, x(i))) + 'px'; t.style.top = Math.max(60, y(Math.max(g.a[i], g.b[i])) - 10) + 'px'; $('.tk', el).innerHTML = `<circle cx="${x(i)}" cy="${y(g.b[i])}" r="4" fill="var(--kartu)" stroke="var(--grafik2)" stroke-width="2"/><circle cx="${x(i)}" cy="${y(g.a[i])}" r="4.5" fill="var(--kartu)" stroke="var(--teks)" stroke-width="2"/>`; };
    el.onpointermove = lihat; el.onpointerdown = lihat; el.onpointerleave = () => { const t = $('.tip', el); if (t) t.remove(); const k = $('.tk', el); if (k) k.innerHTML = ''; };
  });
}
addEventListener('resize', () => requestAnimationFrame(lukisGrafik));
