/* app.js — kerangka, perpindahan menu, dan penanganan klik/ketik. */
'use strict';
const S = { hal: {}, draf: {}, drafId: '', jenis: 'OPERASIONAL', staff: '', bulan: hariIni().slice(0, 7), rentang: '8', mode: 'form', pj: '', lap: '', lapJenis: '', rw: 'mutasi', rwJenis: '', rinci: '', pjOPERASIONAL: { q: '', st: '', bl: '' }, pjSEWA: { q: '', st: '', bl: '' },
  st: { q: '', staff: '', jenis: '', kat: '', status: '', dari: '', sampai: '' }, dl: { q: '', staff: '', jenis: '', bl: '' }, pjStatus: 'MENUNGGU', pjJenis: '', pjCari: '', ssCari: '', pilihStaff: '', ugCari: '', ug: '', kt: '', nt: 'antrean', ntSt: '', bl: { seg: '', tag: '', judul: '', pesan: '', batch: '20' }, kkCari: '', kkSeg: '', kkF: '', kk: '', pg: 'umum', lgG: '', lgCari: '', sumber: '' };
Object.keys(S).filter(k => S[k] && typeof S[k] === 'object' && !['hal', 'draf'].includes(k)).forEach(k => Object.keys(S[k]).forEach(f => Object.defineProperty(S, k + '.' + f, { get: () => S[k][f], set: v => { S[k][f] = v; } })));
const MENU = {
  STAFF: [['dashboard', 'layout-dashboard', 'Dashboard'], ['pengajuan-operasional', 'receipt', 'Pengajuan Operasional'], ['pengajuan-sewa', 'car', 'Pengajuan Sewa'], ['pelaporan', 'file-check-2', 'Pelaporan'], ['riwayat', 'history', 'Riwayat & Saldo'], ['laporan', 'bar-chart-3', 'Laporan'], ['profil', 'circle-user-round', 'Profil']],
  ADMIN: [['dashboard', 'layout-dashboard', 'Dashboard'], ['persetujuan', 'square-check', 'Persetujuan'], ['data-laporan', 'file-text', 'Data Laporan'], ['saldo-staff', 'users', 'Saldo Staff'], ['statistik', 'bar-chart-3', 'Statistik & Ekspor'], ['pengguna', 'user-cog', 'Pengguna'], ['kategori', 'tag', 'Kategori'], ['notifikasi', 'message-circle', 'Notifikasi'], ['kontak', 'contact', 'Kontak'], ['pengaturan', 'settings', 'Pengaturan']]
};
const NAV = { STAFF: [['dashboard', 'house', 'Beranda'], ['pengajuan-operasional', 'circle-plus', 'Ajukan'], ['pelaporan', 'file-check-2', 'Lapor'], ['riwayat', 'history', 'Riwayat'], ['*', 'ellipsis', 'Lainnya']], ADMIN: [['dashboard', 'house', 'Beranda'], ['persetujuan', 'square-check', 'Setujui'], ['data-laporan', 'file-text', 'Laporan'], ['saldo-staff', 'users', 'Saldo'], ['*', 'ellipsis', 'Lainnya']] };
const gelap = () => document.documentElement.classList.contains('gelap');
const halamanKini = () => { const h = location.hash.slice(1), p = H[h]; return p && (!p.peran || p.peran === D.user.peran) ? h : 'dashboard'; };
const lencanaMenu = h => { const n = h === 'persetujuan' ? D.pengajuan.filter(p => p.status === 'MENUNGGU').length : h === 'pelaporan' ? belumLapor(D.user.id_user).length : 0; return n ? `<span class="n">${n}</span>` : ''; };

/* ---------- Gambar ---------- */
let _kini = '', _panelBuka = false, _lonceng = false;
function gambar(paksa) {
  if (!Sesi.kini) return;
  if (!D.siap) { rangka(); return; }
  const id = halamanKini(), h = H[id], ganti = id !== _kini;
  if (ganti) { _kini = id; S.kotor = false; }
  if (!$('.cangkang')) $('#app').innerHTML = '<div class="kulit"><div class="cangkang"><aside class="sisi"></aside><div class="badan"><main tabindex="-1"></main><section class="panel" aria-label="Panel rincian"><div></div></section></div></div></div><nav class="navbawah" aria-label="Navigasi bawah"></nav>';
  document.title = $j(h.judul()) + ' · ' + D.app;
  const u = D.user, kini = x => x === id ? 'aria-current="page"' : '';
  pasang($('.sisi'), `<div><a class="merek" href="#dashboard"><span class="logo">${ik('wallet')}</span><span>${e(D.app)}</span></a><a class="orang" href="#profil">${ava(u.id_user, u.nama)}<div><b style="font-weight:500">${e(u.nama)}</b><p class="kecil t2">${u.peran === 'ADMIN' ? 'Administrator' : 'Staff'}</p></div></a><nav class="menu" aria-label="Menu utama">${MENU[u.peran].map(m => `<a href="#${m[0]}" ${kini(m[0])} title="${m[2]}">${ik(m[1])}<span>${m[2]}</span>${lencanaMenu(m[0])}</a>`).join('')}</nav><div class="bawah"><button data-a="tema" role="switch" aria-checked="${gelap()}" aria-label="Tema gelap">${ik('moon')}<span>Tema Gelap</span><span class="saklar"></span></button><button data-a="keluar" title="Keluar">${ik('log-out')}<span>Keluar</span></button></div></div>`);
  pasang($('.navbawah'), NAV[u.peran].map(m => m[0] === '*' ? `<button data-a="lainnya" ${NAV[u.peran].some(x => x[0] === id) ? '' : 'aria-current="page"'}>${ik(m[1])}${m[2]}</button>` : `<a href="#${m[0]}" ${kini(m[0])}>${ik(m[1])}${m[2]}${lencanaMenu(m[0])}</a>`).join(''));
  const badan = $('.badan'), main = $('main'), panel = $('.panel');
  badan.className = 'badan' + (h.panel ? h.panelLebar ? ' lebar' : '' : ' p0'); panel.hidden = !h.panel; panel.classList.toggle('polos', !!h.panelPolos);
  // Saat data latar datang, isian yang sedang diketik tidak boleh hilang.
  const ketik = document.activeElement, diMain = !ganti && !paksa && main.contains(ketik) && /INPUT|SELECT|TEXTAREA/.test(ketik.tagName), kotorMain = !ganti && !paksa && S.kotor && $('main form');
  if (diMain || kotorMain) { segarDaftar(); } else pasang(main, kepala(h) + (_luring ? '<div class="luring">Tidak terhubung ke server. Menampilkan data terakhir.</div>' : '') + h.utama());
  if (h.panel && !(S.kotor && !ganti && !paksa && $('form', panel) && $('form', panel).dataset.kunci === kunciPanel())) { pasang(panel.firstElementChild, h.panel()); const f = $('form', panel); if (f) f.dataset.kunci = kunciPanel(); }
  if (ganti) { scrollTo(0, 0); if (!_panelBuka) tutupPanel(true); }
  requestAnimationFrame(lukisGrafik); pasangPratinjau();
}
const kunciPanel = () => [_kini, S.mode, S.pj, S.lap, S.ug, S.kt, S.kk].join('|');
const $j = s => s.replace(/&#(\d+);/g, (m, c) => String.fromCharCode(c));
/* DOM hanya diganti bila isinya benar-benar berubah: tidak ada kedipan dan posisi gulir terjaga. */
function pasang(el, html) { if (el._h === html) return; el._h = html; el.innerHTML = html; }
function segarDaftar() { const d = $('#daftar'), h = H[_kini]; if (d && h.daftar) { d.innerHTML = h.daftar(); $('main')._h = null; requestAnimationFrame(lukisGrafik); } }
function kepala(h) {
  const n = daftarNotif(), baru = n.some(x => x.w > (S.dilihat || '')), dash = _kini === 'dashboard';
  return `<header class="kepala">${dash ? `<span class="logo">${ik('wallet')}</span>` : ''}<div class="isi"><h1>${h.judul()}</h1>${h.sub ? `<p class="t2">${h.sub}</p>` : ''}</div><div class="baris">${h.kanan ? h.kanan() : ''}${dash ? `<button class="bulat hp0" data-a="cari" aria-label="Cari">${ik('search')}</button><div class="lonceng"><button class="bulat" data-a="lonceng" aria-label="Notifikasi${baru ? ', ada yang baru' : ''}" aria-expanded="${_lonceng}">${ik('bell')}${baru ? '<span class="titik"></span>' : ''}</button>${_lonceng ? `<div class="apung"><h3>Notifikasi</h3>${n.length ? `<ul class="daftar">${n.slice(0, 15).map(x => `<li><button data-a="bukaNotif" data-x="${e(x.a)}|${e(x.x)}"><span class="isi"><b class="tebal" style="display:block">${e(x.j)}</b><span class="kecil t2">${e(x.t)}</span></span></button></li>`).join('')}</ul>` : '<p class="t2" style="padding:16px 0">Belum ada notifikasi.</p>'}</div>` : ''}</div><a class="bulat hp0" href="#${admin() ? 'pengaturan' : 'profil'}" aria-label="Pengaturan">${ik('settings')}</a>` : ''}</div>${dash ? `<a href="#profil" class="ava" aria-label="Profil">${e(inisial(D.user.nama))}</a>` : ''}</header>`;
}
/* Notifikasi di dalam aplikasi: tetap ada walau WhatsApp gagal terkirim. */
function daftarNotif() {
  const o = [];
  if (admin()) { D.pengajuan.filter(p => p.status === 'MENUNGGU').forEach(p => o.push({ w: p.updated_at || p.tanggal_pengajuan, a: 'bukaPj', x: p.id_pengajuan, j: `${D.nama[p.id_user]} mengajukan ${rp(p.nominal)}`, t: `${p.id_pengajuan} • ${tgl(p.tanggal_pengajuan)}` })); if (D.admin && D.admin.antrian) { const g = D.admin.antrian.filter(x => x.status === 'Gagal'); if (g.length) o.push({ w: g[0].dibuat_pada, a: 'keNotif', x: '', j: g.length + ' notifikasi gagal dikirim', t: g[0].respon }); } }
  else D.pengajuan.filter(p => p.status !== 'MENUNGGU' && p.diputuskan_pada).slice(0, 20).forEach(p => o.push({ w: p.diputuskan_pada, a: 'bukaPj', x: p.id_pengajuan, j: `${p.id_pengajuan} ${{ DISETUJUI: 'disetujui', DITOLAK: 'ditolak', REVISI: 'perlu direvisi' }[p.status]}`, t: p.status === 'DISETUJUI' ? (p.status_laporan === 'BELUM' ? 'Segera laporkan penggunaannya' : 'Sudah dilaporkan') : p.catatan_admin }));
  if (!admin()) D.pengajuan.filter(p => p.catatan_laporan && statusPj(p) === 'BELUM').forEach(p => o.push({ w: p.updated_at, a: 'buatLaporan', x: p.id_pengajuan, j: `Pelaporan ${p.id_pengajuan} dibuka kembali`, t: p.catatan_laporan }));
  if (!admin()) (D.terhapus || []).forEach(p => o.push({ w: p.updated_at, a: 'ajukanUlang', x: p.id_pengajuan, j: `${p.id_pengajuan} dihapus admin`, t: p.catatan_laporan }));
  return o.sort((a, b) => a.w < b.w ? 1 : -1);
}
A.lonceng = () => { _lonceng = !_lonceng; if (_lonceng) { const n = daftarNotif(); S.dilihat = n[0] ? n[0].w : S.dilihat; try { localStorage.setItem('po_dilihat', S.dilihat || ''); } catch (er) { } } gambar(); };
A.bukaNotif = x => { const i = x.indexOf('|'); _lonceng = false; A[x.slice(0, i)](x.slice(i + 1)); };
A.keNotif = () => { S.nt = 'antrean'; S.ntSt = 'Gagal'; pergi('notifikasi'); };

function rangka() { $('#app').innerHTML = `<div class="kulit"><div class="cangkang" style="grid-template-columns:minmax(0,1fr)"><main aria-busy="true"><span class="sr">Memuat data</span><div class="rangka" style="height:40px;max-width:260px"></div><div class="rangka" style="height:170px"></div><div class="pastel"><div class="rangka ps" style="height:130px"></div><div class="rangka ps" style="height:130px"></div><div class="rangka ps" style="height:130px"></div></div><div class="rangka" style="height:260px"></div></main></div></div>`; }
function gagalMuat(m) { $('#app').innerHTML = `<div class="masuk"><div class="kartu" style="max-width:420px">${kosong('triangle-alert', 'Data gagal dimuat', m, '<button class="t" data-a="cobaLagi">Coba Lagi</button><button class="teks-t" data-a="keluar">Keluar</button>')}</div></div>`; }
A.cobaLagi = () => buka();

/* ---------- Navigasi & panel ---------- */
function pergi(h) { if (location.hash.slice(1) === h) gambar(); else { _abaikan = true; location.hash = h; gambar(); } }
let _abaikan = false;
addEventListener('hashchange', () => { if (_abaikan) { _abaikan = false; return; } if (!Sesi.kini) return; tutupPanel(true); _lonceng = false; gambar(); });
function bukaPanel() { if (innerWidth >= 1200 || !H[_kini].panel || H[_kini].panelPolos) return; const p = $('.panel'); _panelBuka = true; p.classList.add('buka'); p.scrollTop = 0; if (!$('.tirai')) { const t = document.createElement('div'); t.className = 'tirai'; t.dataset.a = 'tutupPanel'; document.body.append(t); } document.body.style.overflow = 'hidden'; }
function tutupPanel() { _panelBuka = false; const p = $('.panel'); if (p) p.classList.remove('buka'); $$('.tirai').forEach(t => t.remove()); document.body.style.overflow = ''; }
A.tutupPanel = () => tutupPanel();
A.lainnya = async () => { const p = NAV[D.user.peran].map(x => x[0]); await dialog({ judul: 'Menu lainnya', batal: 'Tutup', isi: `<nav class="menu">${MENU[D.user.peran].filter(m => !p.includes(m[0])).concat(D.user.peran === 'ADMIN' ? [['profil', 'circle-user-round', 'Profil']] : []).map(m => `<a href="#${m[0]}">${ik(m[1])}<span>${m[2]}</span></a>`).join('')}<a href="#" data-a="cari">${ik('search')}<span>Cari data</span></a></nav>`, siap: (d, tutup) => d.addEventListener('click', ev => { if (ev.target.closest('a')) tutup(null); }) }); };
A.atur = x => { const i = x.indexOf('|'), k = x.slice(0, i), v = x.slice(i + 1); S[k] = k === 'pjMaks' ? +v : v; S.hal = {}; if (k === 'pjStatus') S.pj = ''; gambar(); };
A.hal = x => { const [id, n] = x.split('|'); S.hal[id] = +n; if ($('#daftar') && H[_kini].daftar && _kini !== 'pengaturan') segarDaftar(); else gambar(true); };
A.tema = () => { const g = document.documentElement.classList.toggle('gelap'); try { localStorage.setItem('po_tema', g ? 'gelap' : 'terang'); } catch (er) { } gambar(); };
A.cari = () => dialog({ judul: 'Cari data', batal: 'Tutup', isi: `<label class="cari">${ik('search')}<input type="search" autofocus placeholder="Nomor, nama, atau keperluan" aria-label="Cari"></label><ul class="daftar" style="min-height:120px"></ul>`, siap: (d, tutup) => { const u = $('ul', d), i = $('input', d); i.oninput = () => { const q = i.value.trim(); u.innerHTML = q.length < 2 ? '' : D.pengajuan.filter(p => cocok(q, p.id_pengajuan, p.keperluan, p.objek_sewa, D.nama[p.id_user], nomorLaporan(p.id_pengajuan))).slice(0, 12).map(p => `<li><button type="button" data-pj="${e(p.id_pengajuan)}"><span class="isi"><b class="tebal">${e(p.id_pengajuan)}</b><br><span class="kecil t2">${admin() ? e(D.nama[p.id_user]) + ' • ' : ''}${e(p.keperluan.slice(0, 60))}</span></span>${rpw(p.nominal)}</button></li>`).join('') || '<li class="t2" style="padding:16px 0">Tidak ditemukan.</li>'; }; u.onclick = ev => { const b = ev.target.closest('[data-pj]'); if (b) { tutup(null); A.bukaPj(b.dataset.pj); } }; } });

/* ---------- Kejadian ---------- */
document.addEventListener('click', ev => {
  const b = ev.target.closest('[data-a]');
  if (_lonceng && !ev.target.closest('.lonceng')) { _lonceng = false; gambar(); }
  if (!b || b.disabled) return;
  if (b.tagName === 'A' && b.getAttribute('href') === '#') ev.preventDefault();
  if (A[b.dataset.a]) A[b.dataset.a](b.dataset.x || '', b);
});
document.addEventListener('keydown', ev => { if (ev.key === 'Enter' && ev.target.matches('tr[data-a]')) ev.target.click(); if ((ev.key === 'Enter' || ev.key === ' ') && ev.target.matches('label[tabindex]')) { ev.preventDefault(); ev.target.click(); } if (ev.key === 'Escape' && _panelBuka && !$('dialog[open]')) tutupPanel(); });
document.addEventListener('submit', ev => { const f = ev.target; if (!f.dataset.f) return; ev.preventDefault(); if (F[f.dataset.f]) F[f.dataset.f](Object.fromEntries(new FormData(f)), f); });
document.addEventListener('input', ev => {
  const t = ev.target, f = t.closest('form[data-f]');
  if (t.hasAttribute('data-rp')) { const v = t.value.replace(/\D/g, '').replace(/^0+/, '').slice(0, 13); t.value = v ? ribu(v) : ''; }
  if (f) { S.kotor = true; if (f.dataset.draf) { S.draf[f.dataset.draf] = Object.fromEntries(new FormData(f)); const n = S.draf[f.dataset.draf]; if (n.nominal) n.nominal = angka(n.nominal); if (n.total_terpakai) n.total_terpakai = angka(n.total_terpakai); } const s = $(`[data-salah="${t.name}"]`, f); if (s && s.textContent) { s.textContent = ''; t.removeAttribute('aria-invalid'); } }
  if (t.name === 'total_terpakai') { const h = $('#hitung'); if (h) h.innerHTML = H.pelaporan.hitung(pengajuanId(S.lap), t.value); }
  if (t.dataset.s && t.tagName !== 'SELECT' && t.type !== 'date') { S[t.dataset.s] = t.value; if (t.type === 'search') { S.hal = {}; clearTimeout(gambar.j); gambar.j = setTimeout(() => _kini === 'pengaturan' ? (() => { const d = $('#daftar'), w = document.createElement('div'); w.innerHTML = H.pengaturan.log(D.admin); d.innerHTML = $('#daftar', w).innerHTML; $('main')._h = null; })() : segarDaftar(), 90); } if (t.dataset.s === 'bl.pesan') { const a = D.admin, k = penerimaBlast(a).filter(bolehBlast)[0]; $('#prBlast').textContent = t.value.replace(/\{nama\}/g, k ? k.nama : 'Nama Kontak').replace(/\{link\}/g, a.konfig.url); } }
});
document.addEventListener('change', ev => {
  const t = ev.target;
  if (t.dataset.berkas) { tambahBerkas(t.dataset.berkas, t.files); t.value = ''; const s = $('[data-salah=bukti]'); if (s) s.textContent = ''; return; }
  if (t.dataset.s && (t.tagName === 'SELECT' || t.type === 'date')) { S[t.dataset.s] = t.value; S.hal = {}; if (t.dataset.s === 'st.jenis') S.st.kat = ''; const id = t.id || t.dataset.s; gambar(true); const n = $(`[data-s="${t.dataset.s}"]`); if (n) n.focus({ preventScroll: true }); }
});
['dragover', 'dragleave', 'drop'].forEach(n => document.addEventListener(n, ev => { const z = ev.target.closest && ev.target.closest('[data-seret]'); if (!z) return; ev.preventDefault(); z.classList.toggle('seret', n === 'dragover'); if (n === 'drop') tambahBerkas(S.lap, ev.dataTransfer.files); }));

/* ---------- Masuk & keluar ---------- */
function keLogin(pesan) {
  tutupPanel(); $$('dialog').forEach(d => d.remove()); Object.assign(D, { siap: false, admin: null, semua: false, v: '' }); _kini = '';
  const app = (() => { try { return localStorage.getItem('po_app'); } catch (er) { } })() || 'Pelaporan Operasional'; document.title = 'Masuk · ' + app;
  $('#app').innerHTML = `<div class="masuk"><i></i><i></i><i></i><i></i><form id="login" novalidate><div class="merek"><span class="logo">${ik('wallet')}</span><span>${e(app)}</span></div><div><h1>Masuk</h1><p class="t2">Gunakan akun staff atau admin Anda untuk mengelola pengajuan dan laporan dana.</p></div><div class="galat" role="alert" ${pesan ? '' : 'hidden'}>${e(pesan)}</div>${isian('username', 'Username', inp('username', '', 'autocomplete="username" autocapitalize="none" spellcheck="false" required'))}${isian('sandi', 'Sandi', sandiInp('sandi', 'current-password', 'required'))}<button class="t l">Masuk</button><p class="kecil t2" style="border-top:1px solid var(--garis);padding-top:12px">Sesi aktif maksimal 6 jam. Lupa sandi? Hubungi admin.</p></form></div>`;
  if (innerWidth > 767) $('#i-username').focus();
  $('#login').onsubmit = async ev => {
    ev.preventDefault(); const f = ev.target, v = Object.fromEntries(new FormData(f)), g = $('.galat', f), t = $('.t', f);
    if (!v.username.trim() || !v.sandi) { g.textContent = 'Isi username dan sandi.'; g.hidden = false; return; }
    t.disabled = true; t.textContent = 'Memeriksa…'; g.hidden = true;
    try { const j = await api('login', Object.assign(v, { url: location.protocol === 'https:' ? location.origin + location.pathname.replace(/index\.html$/, '') : '' })); Sesi.simpan({ token: j.token, habis: j.habis }); terima(j); masuk(); }
    catch (er) { g.textContent = er.message; g.hidden = false; t.disabled = false; t.textContent = 'Masuk'; }
  };
}
function masuk() {
  try { S.dilihat = localStorage.getItem('po_dilihat') || ''; localStorage.setItem('po_app', D.app); } catch (er) { }
  _terakhirSinkron = Date.now(); gambar();
  if (admin()) setTimeout(muatAdmin, 1200);
}
A.keluar = async () => {
  if (D.siap && !await konfirmasi('Keluar dari aplikasi?', 'Data yang tersimpan di perangkat ini akan dihapus.', 'Keluar')) return;
  api('keluar').catch(() => { }); setTimeout(() => { Sesi.hapus(); Object.keys(S.draf).forEach(k => delete S.draf[k]); Object.keys(KIRIM).forEach(k => delete KIRIM[k]); Object.keys(_bukti).forEach(k => { URL.revokeObjectURL(_bukti[k].url); delete _bukti[k]; }); Object.assign(S, { pj: '', lap: '', rinci: '', staff: '', pilihStaff: '', kk: '', ug: '' }); history.replaceState(null, '', location.pathname + location.search); keLogin(''); }, 0);
};
/* Buka aplikasi: data terakhir tampil seketika, lalu diperbarui diam-diam. */
function buka() {
  if (!Sesi.kini) return keLogin('');
  if (pulihkanLokal()) { masuk(); sinkron(); return; }
  rangka(); sinkron(true).then(() => { if (D.siap) masuk(); }).catch(er => { if (Sesi.kini) gagalMuat(er.message); });
}
setInterval(() => { if (Sesi.kini && Sesi.kini.habis < Date.now()) { Sesi.hapus(); keLogin('Sesi berakhir. Silakan masuk kembali.'); } }, 30000);
buka();
if ('serviceWorker' in navigator && location.protocol === 'https:') { const ada = !!navigator.serviceWorker.controller; navigator.serviceWorker.register('sw.js').catch(() => { }); navigator.serviceWorker.addEventListener('controllerchange', () => { if (ada) toast('Versi baru siap. Muat ulang halaman untuk memakainya.'); }); }
