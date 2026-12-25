/* data.js — sesi, komunikasi dengan server, dan simpanan data di browser.
   Semua menu digambar dari simpanan ini, jadi perpindahan menu tidak pernah menunggu server. */
'use strict';
const Sesi = {
  baca() { try { const s = JSON.parse(localStorage.getItem('po_sesi')); return s && s.habis > Date.now() ? s : null; } catch (e) { return null; } },
  simpan(s) { this.kini = s; try { localStorage.setItem('po_sesi', JSON.stringify(s)); } catch (e) { } },
  hapus() { this.kini = null; try { localStorage.removeItem('po_sesi'); localStorage.removeItem('po_data'); } catch (e) { } }
};
Sesi.kini = Sesi.baca();

const D = { siap: false, pengajuan: [], laporan: [], mutasi: [], kategori: [], users: [], nama: {}, saldoAwal: {}, user: null, admin: null };
let _epokTulis = 0, _sedangTulis = 0, _memo = {};
const idKirim = () => (self.crypto && crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2, 12) + 'xx');

class GalatApi extends Error { constructor(m, kode) { super(m); this.kode = kode || ''; } }
async function api(action, data, opsi) {
  opsi = opsi || {};
  const url = (window.APP_CONFIG || {}).GAS_URL || '';
  if (!/^https:\/\//.test(url)) throw new GalatApi('Alamat server belum diisi di js/config.js.', 'KONFIG');
  const isi = JSON.stringify({ action, token: Sesi.kini && Sesi.kini.token, data: data || {} });
  for (let ke = 0; ; ke++) {
    const batal = new AbortController(), jam = setTimeout(() => batal.abort(), opsi.batas || 60000);
    try {
      // text/plain wajib: application/json memicu preflight CORS yang ditolak Apps Script
      const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: isi, signal: batal.signal, redirect: 'follow' });
      let j; try { j = JSON.parse(await r.text()); } catch (e) { throw new GalatApi('Server sedang sibuk. Silakan coba lagi.', 'SERVER'); }
      if (!j.success) { if (j.kode === 'SESI') { const ada = !!Sesi.kini; Sesi.hapus(); if (ada && window.keLogin) keLogin('Sesi berakhir. Silakan masuk kembali.'); } throw new GalatApi(j.message || 'Terjadi kesalahan.', j.kode); }
      return j;
    } catch (e) {
      const jaringan = !(e instanceof GalatApi) || e.kode === 'SERVER' || e.kode === 'SIBUK';
      // Aman diulang: tulisan membawa cid sehingga server tidak mencatat dua kali.
      if (jaringan && ke < 1 && (opsi.ulang || (data && data.cid))) { await new Promise(s => setTimeout(s, 1500)); continue; }
      throw e instanceof GalatApi ? e : new GalatApi(navigator.onLine === false ? 'Tidak ada koneksi internet.' : 'Server tidak dapat dihubungi. Periksa koneksi lalu coba lagi.', 'JARINGAN');
    } finally { clearTimeout(jam); }
  }
}

const urai = t => t.r.map(b => Object.fromEntries(t.k.map((k, i) => [k, b[i]])));
function terima(j) {
  Object.assign(D, { siap: true, v: j.v, batas: j.batas, user: j.user, app: j.app, nama: j.nama, kategori: j.kategori, users: j.users, saldoAwal: j.saldoAwal, terhapus: j.terhapus || [], pengajuan: urai(j.pengajuan), laporan: urai(j.laporan), mutasi: urai(j.mutasi) });
  berubah(); simpanLokal();
}
function berubah() {
  _memo = {};
  D.pengajuan.sort((a, b) => a.tanggal_pengajuan < b.tanggal_pengajuan ? 1 : a.tanggal_pengajuan > b.tanggal_pengajuan ? -1 : a.id_pengajuan < b.id_pengajuan ? 1 : -1);
  D.laporan.sort((a, b) => a.tanggal_laporan < b.tanggal_laporan ? 1 : -1);
}
let _jamSimpan;
function simpanLokal() {
  clearTimeout(_jamSimpan);
  _jamSimpan = setTimeout(() => { if (!Sesi.kini || _sedangTulis) return; const o = Object.assign({}, D, { admin: null }); try { localStorage.setItem('po_data', JSON.stringify(o)); } catch (e) { try { localStorage.removeItem('po_data'); } catch (x) { } } }, 300);
}
function pulihkanLokal() { try { const o = JSON.parse(localStorage.getItem('po_data')); if (o && o.siap && o.user) { Object.assign(D, o); berubah(); return true; } } catch (e) { } return false; }

/* Menggabungkan baris yang diubah server ke data lokal tanpa memuat ulang semuanya. */
function gabung(j) {
  const g = (nama, kunci) => (j[nama] || []).forEach(b => { const i = D[nama].findIndex(x => x[kunci] === b[kunci]); if (i < 0) D[nama].push(b); else D[nama][i] = Object.assign({}, D[nama][i], b); });
  g('pengajuan', 'id_pengajuan'); g('laporan', 'id_laporan'); g('mutasi', 'referensi'); g('kategori', 'id_kategori'); g('users', 'id_user');
  Object.keys(j.hapus || {}).forEach(k => { const f = { mutasi: 'referensi', laporan: 'id_laporan', pengajuan: 'id_pengajuan' }[k]; D[k] = D[k].filter(x => !j.hapus[k].includes(x[f])); });
  (j.users || []).forEach(u => { D.nama[u.id_user] = u.nama; if (u.id_user === D.user.id_user) D.user = u; });
  if (j.user) { D.user = j.user; D.nama[j.user.id_user] = j.user.nama; }
  if (j.v) D.v = j.v;
  berubah();
}

/* Tulis dengan tampilan langsung berubah (optimistic). Bila server menolak, data dikembalikan seperti semula. */
async function tulis(action, data, duluan) {
  const kunci = ['pengajuan', 'laporan', 'mutasi', 'kategori', 'users'], cadangan = {};
  if (duluan) { kunci.forEach(k => cadangan[k] = D[k].slice()); duluan(); berubah(); if (window.gambar) gambar(); }
  _epokTulis++; _sedangTulis++;
  try {
    const j = await api(action, Object.assign({ cid: idKirim(), v: D.v }, data));
    if (duluan) kunci.forEach(k => D[k] = D[k].filter(x => !x._sementara));
    gabung(j);
    if (j.nq) setTimeout(() => api('latar').catch(() => { }), 0);   // WhatsApp dikirim setelah layar selesai diperbarui
    if (!j.v) setTimeout(() => sinkron(), 400);
    return j;
  } catch (e) {
    if (duluan) { kunci.forEach(k => D[k] = cadangan[k]); berubah(); }
    if (e.kode === 'BASI' || e.kode === 'TERKUNCI') setTimeout(() => sinkron(true), 50);
    throw e;
  } finally { _sedangTulis--; simpanLokal(); if (window.gambar) gambar(); }
}

let _sinkronJalan = null, _luring = false, _terakhirSinkron = 0;
function sinkron(paksa, semua) {
  if (!Sesi.kini) return Promise.resolve();
  if (_sinkronJalan) return _sinkronJalan;
  const epok = _epokTulis;
  _sinkronJalan = api('sinkron', { v: paksa ? '' : D.v, semua: !!(semua || D.semua) }, { ulang: true }).then(j => {
    _luring = false; _terakhirSinkron = Date.now();
    if (semua) D.semua = true;
    if (epok !== _epokTulis || _sedangTulis) return;       // ada tulisan selagi menunggu: jawaban ini sudah basi
    if (!j.sama) terima(j);
    if (window.gambar) gambar();
  }).catch(e => { if (e.kode === 'JARINGAN' || e.kode === 'SERVER') { _luring = true; if (window.gambar) gambar(); } if (!D.siap || semua) throw e; }).finally(() => { _sinkronJalan = null; });
  return _sinkronJalan;
}
/* Polling hemat: 20 dtk saat aktif, 90 dtk saat diam, berhenti saat tab tersembunyi. */
let _sentuh = Date.now();
['pointerdown', 'keydown'].forEach(x => addEventListener(x, () => { _sentuh = Date.now(); }, { passive: true, capture: true }));
setInterval(() => { if (document.visibilityState !== 'visible' || !D.siap) return; const jeda = Date.now() - _sentuh < 60000 ? 20000 : 90000; if (Date.now() - _terakhirSinkron >= jeda) { _terakhirSinkron = Date.now(); sinkron(); } }, 5000);
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && D.siap && Date.now() - _terakhirSinkron > 10000) sinkron(); });
addEventListener('online', () => sinkron());

/* Data menu tambahan admin (notifikasi, kontak, log): dimuat diam-diam setelah aplikasi terbuka. */
let _adminJalan = null;
function muatAdmin() {
  if (_adminJalan) return _adminJalan;
  return _adminJalan = api('admin.data', {}, { ulang: true }).then(j => { D.admin = Object.assign(D.admin || {}, j, { galat: '' }); }).catch(e => { D.admin = D.admin || { galat: e.message }; }).finally(() => { _adminJalan = null; if (window.gambar) gambar(); });
}

/* ---------- Perhitungan ---------- */
function ingat(k, fn) { return k in _memo ? _memo[k] : (_memo[k] = fn()); }
function saldo(id) {
  const semua = ingat('saldo', () => {
    const o = {}; const s = u => o[u] || (o[u] = { OPERASIONAL: 0, SEWA: 0 });
    Object.keys(D.saldoAwal).forEach(u => { s(u).OPERASIONAL += D.saldoAwal[u].OPERASIONAL; s(u).SEWA += D.saldoAwal[u].SEWA; });
    D.mutasi.forEach(m => { s(m.id_user)[m.jenis_saldo] += m.masuk - m.keluar; }); return o;
  });
  if (id) return semua[id] || { OPERASIONAL: 0, SEWA: 0 };
  return Object.values(semua).reduce((a, x) => ({ OPERASIONAL: a.OPERASIONAL + x.OPERASIONAL, SEWA: a.SEWA + x.SEWA }), { OPERASIONAL: 0, SEWA: 0 });
}
/* Mutasi urut terbaru, lengkap dengan saldo berjalan per staff per jenis. */
function mutasiSaldo() {
  return ingat('mutasi', () => {
    const jalan = {}, k = m => m.id_user + m.jenis_saldo;
    return D.mutasi.slice().sort((a, b) => a.waktu < b.waktu ? -1 : a.waktu > b.waktu ? 1 : 0).map(m => {
      if (!(k(m) in jalan)) jalan[k(m)] = (D.saldoAwal[m.id_user] || {})[m.jenis_saldo] || 0;
      jalan[k(m)] += m.masuk - m.keluar; return Object.assign({ saldo: jalan[k(m)] }, m);
    }).reverse();
  });
}
const kategori = id => D.kategori.find(k => k.id_kategori === id) || { nama_kategori: 'Kategori terhapus' };
const pengajuanId = id => D.pengajuan.find(p => p.id_pengajuan === id);
/* Satu pengajuan operasional bisa punya beberapa laporan; urut dari yang paling awal. */
const laporanPj = id => (ingat('lapPj', () => { const o = {}; D.laporan.forEach(l => (o[l.id_pengajuan] = o[l.id_pengajuan] || []).unshift(l)); return o; })[id]) || [];
const terpakai = id => laporanPj(id).reduce((a, l) => a + l.total_terpakai, 0);
const nomorLaporan = id => laporanPj(id).map(l => l.id_laporan).join(' ');
const belumLapor = (id, jenis) => D.pengajuan.filter(p => p.status === 'DISETUJUI' && p.status_laporan === 'BELUM' && (!id || p.id_user === id) && (!jenis || p.jenis === jenis));
