/* staff.js — halaman staff dan halaman bersama (dashboard, riwayat, laporan, profil). */
'use strict';
const H = {};      // daftar halaman: {judul, sub, peran, utama(), panel()}
const A = {};      // aksi tombol: data-a="nama" data-x="nilai"
const F = {};      // kirim formulir: data-f="nama"
const admin = () => D.user.peran === 'ADMIN';
const cocok = (q, ...t) => !q || t.join(' ').toLowerCase().includes(q.toLowerCase().trim());
const daftarBulan = () => { const s = new Set([hariIni().slice(0, 7)]); D.pengajuan.forEach(p => s.add(p.tanggal_pengajuan.slice(0, 7))); D.mutasi.forEach(m => s.add(m.waktu.slice(0, 7))); return [...s].filter(Boolean).sort().reverse(); };
const opsiStaff = semua => [['', semua || 'Semua Staff']].concat(D.users.filter(u => u.peran === 'STAFF').sort((a, b) => a.nama.localeCompare(b.nama)).map(u => [u.id_user, u.nama + (u.status === 'AKTIF' ? '' : ' (nonaktif)')]));
const tmbTutup = '<button class="bulat tutup" data-a="tutupPanel" aria-label="Kembali">' + ik('arrow-left') + '</button>';

/* ---------- Dashboard ---------- */
H.dashboard = {
  judul: () => `Halo, ${e(D.user.nama.split(' ')[0])} 👋`, panelPolos: true,
  kanan: () => (admin() ? pilihS('staff', 'Pilih staff', opsiStaff(), 'pil hp0') : pilihS('jenis', 'Pilih jenis saldo', [['OPERASIONAL', 'Saldo Operasional'], ['SEWA', 'Saldo Sewa']], 'pil hp0')),
  data() {
    const id = admin() ? S.staff : D.user.id_user, milik = x => !id || x.id_user === id, b = S.bulan, lalu = b && new Date(Date.UTC(+b.slice(0, 4), +b.slice(5) - 2, 1)).toISOString().slice(0, 7);
    const jml = (jns, bl) => D.mutasi.reduce((a, m) => milik(m) && (!bl || m.waktu.startsWith(bl)) ? a + m[jns] : a, 0);
    const ruas = jns => { const n = 8, o = Array(n).fill(0), ak = b && b !== hariIni().slice(0, 7) ? Date.parse(b + '-28') : Date.parse(hariIni()); D.mutasi.forEach(m => { if (!milik(m)) return; const i = n - 1 - Math.floor((ak - Date.parse(m.waktu.slice(0, 10))) / (4 * 86400000)); if (i >= 0 && i < n) o[i] += m[jns]; }); return o; };
    const banding = (k, l) => l ? (k >= l ? '+' : '−') + Math.abs(Math.round((k - l) / l * 100)) + '%' : '';
    const masuk = jml('masuk', b), keluar = jml('keluar', b);
    return { id, milik, masuk, keluar, dMasuk: b ? banding(masuk, jml('masuk', lalu)) : '', sMasuk: ruas('masuk'), sKeluar: ruas('keluar'), diajukan: D.pengajuan.reduce((a, p) => milik(p) && (!b || p.tanggal_pengajuan.startsWith(b)) ? a + p.nominal : a, 0) };
  },
  arus(milik) {
    const r = S.rentang, l = [], p = [], k = [], a = [], b = [], t = hariIni();
    if (r === '6') for (let i = 5; i >= 0; i--) { const d = new Date(Date.UTC(+t.slice(0, 4), +t.slice(5, 7) - 1 - i, 1)).toISOString().slice(0, 7); k.push(d); l.push(BLN[+d.slice(5) - 1]); p.push(bulan(d)); }
    else if (r === '8') {   // satu titik per 7 hari, titik terakhir berakhir hari ini
      for (let i = 7; i >= 0; i--) { const d = hariIni(-i * 7); k.push(d); l.push(`${+d.slice(8)} ${BLN[+d.slice(5, 7) - 1]}`); p.push(`${tgl(hariIni(-i * 7 - 6))} – ${tgl(d)}`); a.push(0); b.push(0); }
      D.mutasi.forEach(m => { if (!milik(m)) return; const i = 7 - Math.floor((Date.parse(t) - Date.parse(m.waktu.slice(0, 10))) / 604800000); if (i >= 0 && i < 8) { a[i] += m.masuk; b[i] += m.keluar; } });
      return grafik('arus', { judul: 'Arus dana', l, p, a, b });
    } else for (let i = +r - 1; i >= 0; i--) { const d = hariIni(-i); k.push(d); l.push(`${+d.slice(8)} ${BLN[+d.slice(5, 7) - 1]}`); p.push(tgl(d)); }
    const idx = Object.fromEntries(k.map((x, i) => [x, i])); k.forEach((_, i) => { a[i] = 0; b[i] = 0; });
    D.mutasi.forEach(m => { if (!milik(m)) return; const i = idx[m.waktu.slice(0, r === '6' ? 7 : 10)]; if (i !== undefined) { a[i] += m.masuk; b[i] += m.keluar; } });
    return grafik('arus', { judul: 'Arus dana', l, p, a, b });
  },
  utama() {
    const x = this.data(), ad = admin(), s = saldo(x.id), jenis = S.jenis, belum = belumLapor(x.id), kunci = !ad && belumLapor(x.id, jenis)[0], tunggu = D.pengajuan.filter(p => p.status === 'MENUNGGU' && x.milik(p)), nilai = ad ? s.OPERASIONAL + s.SEWA : s[jenis];
    const sewa = D.pengajuan.filter(p => p.jenis === 'SEWA' && p.status === 'DISETUJUI' && x.milik(p) && p.mulai_sewa <= hariIni() && p.akhir_sewa >= hariIni());
    return `${!ad && belum.length ? `<div class="awas" role="alert"><span class="baris isi">${ik('triangle-alert')}<span>${belum.length} dana belum dilaporkan<span class="hp0">. Selesaikan laporan agar dapat mengajukan dana baru.</span></span></span><a class="t s" href="#pelaporan">Laporkan Sekarang</a></div>` : ''}
    <section class="hero" aria-label="Saldo"><div class="baris antara" style="align-items:flex-start"><div><p style="font-weight:500">${ad ? (x.id ? 'Saldo ' + e(D.nama[x.id]) : 'Total Saldo Staff') : 'Saldo ' + NAMA_JENIS[jenis]}</p><p class="rp">${rpw(nilai)}</p></div>
      <div class="garis-hero" style="width:112px">${ad ? `<span class="lb hijau">${D.users.filter(u => u.peran === 'STAFF' && u.status === 'AKTIF').length} staff aktif</span>` : ''}${garisMini(x.sMasuk, '#6FD39B')}</div>${kunci ? `<span class="lb hp1" style="background:rgba(255,255,255,.14);color:#fff">Terkunci</span>` : ''}</div>
      <div class="baris antara lipat"><span class="kecil t2">${ad ? (tunggu.length ? tunggu.length + ' pengajuan menunggu keputusan Anda' : 'Tidak ada pengajuan yang menunggu') : kunci ? 'Pengajuan baru terkunci hingga laporan selesai' : 'Siap untuk pengajuan baru'}</span>
      <div class="aksi">${ad ? `<a class="t" href="#persetujuan">${ik('circle-check')}Persetujuan</a><a class="t g" href="#data-laporan">${ik('file-text')}Lihat Laporan</a>` : `<button class="t" data-a="ajukan" data-x="${jenis}" ${kunci ? 'disabled title="Terkunci: ada dana yang belum dilaporkan"' : ''}>${ik(kunci ? 'lock' : 'plus')}Ajukan Dana</button><a class="t g" href="#pelaporan">${ik('file-check')}Laporkan</a>`}</div></div></section>
    <section class="kol"><div class="baris antara"><h2>${ad ? 'Ringkasan Organisasi' : 'Ringkasan Dana'}</h2>${pilihS('bulan', 'Pilih bulan', [['', 'Semua waktu']].concat(daftarBulan().map(b => [b, bulan(b)])), 'pil s')}</div>
      <div class="pastel"><a class="ps h" href="#${ad ? 'statistik' : 'laporan'}"><span class="kecil">Total Dana Disetujui</span>${garisMini(x.sMasuk)}<span class="baris antara"><b class="angka">${rp(x.masuk)}</b><small>${x.dMasuk}</small></span><span class="kecil">Diajukan ${rp(x.diajukan)}</span></a>
      <a class="ps p" href="#${ad ? 'statistik' : 'laporan'}"><span class="kecil">Total Terpakai</span>${garisMini(x.sKeluar)}<span class="baris antara"><b class="angka">${rp(x.keluar)}</b><small>${x.masuk ? Math.round(x.keluar / x.masuk * 100) + '%' : ''}</small></span><span class="kecil">dari dana yang disetujui</span></a>
      ${ad ? `<a class="ps b" href="#persetujuan"><span class="kecil">Menunggu Persetujuan</span><svg class="garis"></svg><span class="baris antara"><b>${tunggu.length} pengajuan</b><small>${tunggu.length ? 'Antrean' : ''}</small></span><span class="kecil angka">${rp(tunggu.reduce((a, p) => a + p.nominal, 0))}</span></a>` : `<a class="ps b" href="#pelaporan"><span class="kecil">Belum Dilaporkan</span><svg class="garis"></svg><span class="baris antara"><b>${belum.length} pengajuan</b><small>${belum.length ? 'Wajib' : ''}</small></span><span class="kecil angka">${rp(belum.reduce((a, p) => a + Math.max(0, p.nominal - terpakai(p.id_pengajuan)), 0))}</span></a>`}</div></section>
    <section class="kartu"><div class="baris antara lipat"><h2>${ad && !x.id ? 'Arus Dana Semua Staff' : 'Arus Dana'}</h2><div class="baris lipat"><span class="leg"><span>Disetujui</span><span>Terpakai</span></span>${pilihS('rentang', 'Rentang grafik', [['7', '7 hari'], ['8', '8 minggu'], ['6', '6 bulan']], 'pil s')}</div></div>${this.arus(x.milik)}</section>
    <section class="dua tumpuk">${ad ? (() => { const m = {}; belum.forEach(p => (m[p.id_user] = m[p.id_user] || []).push(p)); const k = Object.keys(m); return `<div class="kartu"><div class="baris antara"><h2>Staff Belum Melapor</h2><span class="lb ${k.length ? 'BELUM' : ''}">${k.length} staff</span></div>${k.length ? `<div class="baris lipat" style="gap:16px">${k.slice(0, 5).map(u => `<button data-a="lihatStaff" data-x="${u}" class="orang kecil" title="${m[u].length} dana belum dilaporkan">${ava(u, D.nama[u])}<span class="t2">${e(D.nama[u].split(' ')[0])} (${m[u].length})</span></button>`).join('')}</div>` : '<p class="t2">Semua staff sudah melapor.</p>'}</div>`; })()
      : `<div class="kartu"><h2>Pintasan</h2><div class="pintas"><button data-a="ajukan" data-x="OPERASIONAL"><span style="background:var(--utama);color:var(--di-utama)">${ik('plus')}</span>Operasional</button><button data-a="ajukan" data-x="SEWA"><span style="background:var(--mint);color:var(--d-mint)">${ik('car')}</span>Sewa</button><a href="#pelaporan"><span style="background:var(--persik);color:var(--d-persik)">${ik('upload')}</span>Lapor Bukti</a><a href="#laporan"><span style="background:var(--biru);color:var(--d-biru)">${ik('file-spreadsheet')}</span>Ekspor</a></div></div>`}
      <div class="kartu"><div class="baris antara"><h2>Sewa Berjalan</h2><span class="lb ${sewa.length ? 'hijau' : ''}">${sewa.length} aktif</span></div>${sewa.length ? `<div class="kol" style="gap:8px">${sewa.slice(0, 3).map(p => `<div class="petak"><div class="baris antara"><b class="tebal potong">${e(p.objek_sewa)}</b><span class="angka">${rp(p.nominal)}</span></div><p class="kecil t2">${ad ? e(D.nama[p.id_user]) + ' • ' : ''}${periode(p)}</p></div>`).join('')}</div>` : '<p class="t2">Belum ada sewa yang sedang berjalan.</p>'}</div></section>`;
  },
  panel() {
    const x = this.data(), s = saldo(x.id), ad = admin();
    const isi = ad ? D.pengajuan.filter(x.milik).slice(0, 8).map(p => `<li><button data-a="bukaPj" data-x="${e(p.id_pengajuan)}"><span class="isi"><b class="tebal potong" style="display:block">${e(D.nama[p.id_user])}</b><span class="kecil t2">${e(p.id_pengajuan)} • ${rp(p.nominal)}</span></span>${lencanaPj(p)}</button></li>`)
      : mutasiSaldo().slice(0, 8).map(m => `<li><button data-a="bukaMutasi" data-x="${e(m.referensi)}"><span class="kotak ${m.keluar ? 'p' : m.jenis_saldo === 'SEWA' ? 'm' : ''}">${ik(m.keluar ? 'arrow-up-right' : 'arrow-down-left', 'k')}</span><span class="isi"><b class="tebal potong" style="display:block">${e(m.referensi)}</b><span class="kecil t2">${tgl(m.waktu)} • ${NAMA_JENIS[m.jenis_saldo]}</span></span>${rpw(m.masuk - m.keluar, true)}</button></li>`);
    return `<section><div class="baris antara"><h2>${ad ? 'Pengajuan Terbaru' : 'Transaksi Terbaru'}</h2><a class="kecil t2" href="#${ad ? 'persetujuan' : 'riwayat'}">Lihat semua</a></div>${isi.length ? `<ul class="daftar">${isi.join('')}</ul>` : '<p class="t2" style="padding:16px 0">Belum ada transaksi.</p>'}</section>
    <section class="kol saldo2" style="margin-top:auto"><h2>${ad ? 'Total Saldo' : 'Saldo Dana'}</h2><div class="kol">${[['OPERASIONAL', 'wallet'], ['SEWA', 'car']].map(([j, i]) => `<a class="ps m" href="#${ad ? 'saldo-staff' : 'riwayat'}"><span class="baris antara kecil">${ad ? 'Total ' : ''}Saldo ${NAMA_JENIS[j]}${ik(i, 'k')}</span><b>${rpw(s[j])}</b><span class="kecil t2">${ad ? 'Akumulasi seluruh staff' : 'Terpisah dari saldo ' + (j === 'SEWA' ? 'operasional' : 'sewa')}</span></a>`).join('')}</div></section>`;
  }
};
A.lihatStaff = id => { S.pilihStaff = id; pergi('saldo-staff'); bukaPanel(); };
A.bukaPj = id => { if (admin()) { const p = pengajuanId(id); S.pjStatus = p.status; S.pjJenis = ''; S.pj = id; pergi('persetujuan'); bukaPanel(); } else { const p = pengajuanId(id); S.mode = 'detail'; S.pj = id; pergi(p.jenis === 'SEWA' ? 'pengajuan-sewa' : 'pengajuan-operasional'); bukaPanel(); } };
A.bukaMutasi = ref => { S.rw = 'mutasi'; S.rinci = ref; pergi('riwayat'); bukaPanel(); };

/* ---------- Rincian bersama ---------- */
function rincianPj(p, ref) {
  // Laporan yang sedang dibuka tampil paling atas, sisanya dari yang terbaru.
  const semua = laporanPj(p.id_pengajuan), l = semua.slice().reverse().sort((a, b) => (b.id_laporan === ref) - (a.id_laporan === ref)), pk = terpakai(p.id_pengajuan), tutup = statusPj(p) === 'SUDAH';
  const t = [tutup && ['h', 'Pelaporan selesai', p.updated_at], ...semua.slice().reverse().map(x => ['h', `${x.id_laporan} dikirim`, x.tanggal_laporan]), p.diputuskan_pada && [p.status === 'DITOLAK' ? 'm' : 'h', { DISETUJUI: 'Disetujui', DITOLAK: 'Ditolak', REVISI: 'Diminta revisi', MENUNGGU: 'Pernah diminta revisi' }[p.status] + ' oleh ' + (D.nama[p.diputuskan_oleh] || 'admin'), p.diputuskan_pada], ['', 'Pengajuan dibuat', p.tanggal_pengajuan]].filter(Boolean);
  return `<dl class="rinci kartu r"><div><dt>Kategori</dt><dd>${e(kategori(p.id_kategori).nama_kategori)}</dd></div>${p.jenis === 'SEWA' ? `<div><dt>Objek sewa</dt><dd>${e(p.objek_sewa)}</dd></div><div><dt>Periode</dt><dd>${periode(p)}</dd></div>` : ''}<div><dt>Tanggal</dt><dd>${tgl(p.tanggal_pengajuan)}</dd></div><div class="penuh"><dt>Keperluan</dt><dd class="pra">${e(p.keperluan)}</dd></div>${p.catatan_admin ? `<div class="penuh"><dt>Catatan admin</dt><dd class="pra">${e(p.catatan_admin)}</dd></div>` : ''}${p.catatan_laporan && !tutup ? `<div class="penuh"><dt>Catatan pelaporan</dt><dd class="pra">${e(p.catatan_laporan)}</dd></div>` : ''}</dl>${p.jenis === 'OPERASIONAL' && l.length ? kemajuan(p, pk, l.length) : ''}${admin() && tutup && p.jenis === 'OPERASIONAL' ? `<button class="t g" data-a="bukaLapor" data-x="${e(p.id_pengajuan)}">${ik('rotate-ccw', 'k')}Buka Kembali Pelaporan</button>` : ''}${l.map(rincianLaporan).join('')}<ul class="waktu">${t.map(x => `<li class="${x[0]}"><b class="tebal">${e(x[1])}</b><p class="kecil t2">${tgl(x[2], true)}</p></li>`).join('')}</ul>${admin() && p.status !== 'MENUNGGU' && !p._sementara ? (l.length ? `<p class="kecil t2">Untuk menghapus pengajuan ini, hapus dulu laporannya.</p>` : `<button class="t x neg" data-a="hapusPj" data-x="${e(p.id_pengajuan)}">${ik('x', 'k')}Hapus Pengajuan</button>`) : ''}`;
}
function rincianLaporan(l) {
  return `<dl class="rinci kartu r"><div><dt>No. laporan</dt><dd>${e(l.id_laporan)}</dd></div><div><dt>Dana disetujui</dt><dd>${rpw(l.nominal_pengajuan)}</dd></div><div><dt>Total terpakai</dt><dd>${rpw(l.total_terpakai)}</dd></div><div><dt>${l.jenis === 'SEWA' ? 'Selisih' : 'Sisa dana setelahnya'}</dt><dd>${rpw(l.selisih, true)}</dd></div><div class="penuh"><dt>Keterangan</dt><dd class="pra">${e(l.keterangan)}</dd></div></dl>
  ${l.jumlah_bukti ? `<div class="kartu r"><h3>Lampiran Bukti (${l.jumlah_bukti} berkas)</h3><div class="galeri">${Array.from({ length: l.jumlah_bukti }, (_, i) => `<button type="button" data-a="bukti" data-x="${e(l.id_laporan)}|${i}" data-lihat="${e(l.id_laporan)}|${i}" aria-label="Buka bukti ${i + 1} ${e(l.id_laporan)}"><span class="rangka"></span></button>`).join('')}</div></div>` : ''}${admin() && !l._sementara ? `<button class="t x neg" data-a="hapusLap" data-x="${e(l.id_laporan)}">${ik('x', 'k')}Hapus ${e(l.id_laporan)}</button>` : ''}`;
}
/* Dana terpakai dibanding disetujui untuk pelaporan bertahap. */
const kemajuan = (p, pk, n) => `<div class="petak batang" style="gap:6px"><div class="baris antara kecil"><span>Terpakai <b class="tebal">${rp(pk)}</b></span><span>${pk > p.nominal ? 'Lebih' : 'Sisa'} <b class="tebal ${pk > p.nominal ? 'neg' : ''}">${rp(Math.abs(p.nominal - pk))}</b></span></div><div class="jl" style="background:var(--garis);margin:0"><i style="width:${Math.min(100, pk / p.nominal * 100)}%"></i></div><span class="kecil t2">${n} laporan dari dana ${rp(p.nominal)}</span></div>`;

/* ---------- Bukti: pratinjau langsung, ketuk untuk memperbesar ---------- */
const _bukti = {}, _antreLihat = []; let _jalanLihat = 0;
const keBlob = j => URL.createObjectURL(new Blob([Uint8Array.from(atob(j.isi), c => c.charCodeAt(0))], { type: j.tipe }));
async function ambilBukti(x, kecil) {
  const kunci = kecil ? 'k|' + x : x; if (_bukti[kunci]) return _bukti[kunci];
  const [id, ke] = x.split('|'), j = await api('bukti.lihat', { id_laporan: id, ke: +ke, kecil: !!kecil }, { ulang: true, batas: 120000 });
  const b = { url: j.isi ? keBlob(j) : '', tipe: j.tipe, nama: j.nama, pdf: !!j.pdf };
  if (kecil && !j.pdf) _bukti[x] = b;          // foto: berkas penuh sudah di tangan, tidak perlu diunduh lagi saat diperbesar
  return _bukti[kunci] = b;
}
function isiPratinjau(el, b) { el._jadi = true; el.innerHTML = (b.url ? `<img alt="" src="${b.url}">` : `<span class="tanpa">${ik('file-text')}</span>`) + (b.pdf ? '<span class="lb biru">PDF</span>' : ''); const g = $('img', el); if (g) g.onerror = () => { g.outerHTML = `<span class="tanpa">${ik('file-text')}</span>`; }; }
const _amati = new IntersectionObserver(n => n.forEach(x => { if (x.isIntersecting) { _amati.unobserve(x.target); _antreLihat.push(x.target); majuLihat(); } }), { rootMargin: '200px' });
function majuLihat() {     // paling banyak 3 unduhan bersamaan
  while (_jalanLihat < 3 && _antreLihat.length) {
    const el = _antreLihat.shift(); if (!el.isConnected || el._jadi) continue; _jalanLihat++;
    ambilBukti(el.dataset.lihat, true).then(b => isiPratinjau(el, b)).catch(() => { el.innerHTML = '<span class="tanpa kecil">Gagal memuat.<br>Ketuk untuk membuka.</span>'; }).finally(() => { _jalanLihat--; majuLihat(); });
  }
}
function pasangPratinjau() { $$('[data-lihat]').forEach(el => { if (el._jadi || el._amat) return; const b = _bukti['k|' + el.dataset.lihat]; if (b) isiPratinjau(el, b); else { el._amat = true; _amati.observe(el); } }); }
A.bukti = async x => {
  const [id, ke] = x.split('|');
  await dialog({
    judul: 'Bukti ' + id, besar: true, batal: 'Tutup', isi: '<div class="pratinjau rangka" style="height:50dvh"></div>', siap: async d => {
      const w = $('.pratinjau', d);
      try {
        const b = await ambilBukti(x); if (!d.isConnected) return;
        w.outerHTML = (b.tipe === 'application/pdf' ? `<iframe class="pratinjau" title="Bukti" src="${b.url}"></iframe>` : `<img class="pratinjau" alt="Bukti ${e(id)}" src="${b.url}">`) + `<a class="teks-t" href="${b.url}" download="${e(b.nama)}">Unduh berkas</a>`;
      } catch (er) { w.outerHTML = `<div class="galat">${e(er.message)}</div>`; }
    }
  });
};

/* ---------- Pengajuan ---------- */
function halamanPengajuan(jenis) {
  const sewa = jenis === 'SEWA', K = 'pj' + jenis, baris = () => { const f = S[K]; return D.pengajuan.filter(p => p.jenis === jenis && (!f.st || statusPj(p) === f.st) && (!f.bl || p.tanggal_pengajuan.startsWith(f.bl)) && cocok(f.q, p.id_pengajuan, p.keperluan, p.objek_sewa, kategori(p.id_kategori).nama_kategori)); };
  return {
    peran: 'STAFF', judul: () => 'Pengajuan ' + NAMA_JENIS[jenis], sub: sewa ? 'Pengajuan sewa kendaraan dan tempat tinggal. Penguncian terpisah dari operasional.' : 'Kelola pengajuan dana operasional Anda secara terpisah dari dana sewa.',
    kanan: () => `<button class="t" data-a="ajukan" data-x="${jenis}">${ik('plus')}${sewa ? 'Ajukan Sewa' : 'Ajukan Dana'}</button>`,
    utama() {
      return `<div class="saring">${cariS(K + '.q', sewa ? 'Cari objek sewa atau no. pengajuan' : 'Cari no. pengajuan atau keperluan')}${pilihS(K + '.st', 'Status', [['', 'Semua Status']].concat(['MENUNGGU', 'REVISI', 'BELUM', 'SUDAH', 'DITOLAK'].map(s => [s, NAMA_STATUS[s]])))}${pilihS(K + '.bl', 'Bulan', [['', 'Semua Bulan']].concat(daftarBulan().map(b => [b, bulan(b)])))}</div><div id="daftar">${this.daftar()}</div>`;
    },
    daftar() {
      return tabel({ id: K, sebut: 'pengajuan', baris: baris(), kunci: p => p.id_pengajuan, aksi: 'rincianPj', pilih: S.mode === 'detail' ? S.pj : '', kolom: [
        { j: 'No. Pengajuan', f: p => `<b class="tebal angka">${e(p._sementara ? 'Nomor dibuat…' : p.id_pengajuan)}</b><br><span class="kecil t2">${tgl(p.tanggal_pengajuan)}</span>` },
        { j: sewa ? 'Objek Sewa' : 'Kategori & Keperluan', k: 'penuh', f: p => sewa ? `${e(p.objek_sewa)}<br><span class="kecil t2">${periode(p)}</span>` : `${e(kategori(p.id_kategori).nama_kategori)}<br><span class="kecil t2">${e(p.keperluan.slice(0, 70))}${p.keperluan.length > 70 ? '…' : ''}</span>` },
        { j: 'Nominal', k: 'kanan kh', f: p => `<b class="tebal">${rpw(p.nominal)}</b>` }, { j: 'Status', f: lencanaPj }],
        kosong: S[K].q || S[K].st || S[K].bl ? '' : kosong(sewa ? 'car' : 'receipt', 'Belum ada pengajuan', 'Pengajuan yang Anda kirim akan tampil di sini.', `<button class="t s" data-a="ajukan" data-x="${jenis}">Ajukan sekarang</button>`) });
    },
    panel() {
      const p = S.pj && pengajuanId(S.pj);
      if (S.mode === 'detail' && p && p.jenis === jenis) return `<div class="baris antara">${tmbTutup}<span class="kecil tebal t2 isi">${e(p.id_pengajuan)}</span>${lencanaPj(p)}</div><div><span class="kecil t2">Nominal pengajuan</span><p style="font-size:26px;line-height:34px;font-weight:700">${rpw(p.nominal)}</p></div>${p.status === 'REVISI' ? `<button class="t l" data-a="perbaiki" data-x="${e(p.id_pengajuan)}">${ik('pencil')}Perbaiki & Kirim Ulang</button>` : ''}${statusPj(p) === 'BELUM' ? tombolLapor(p) : ''}${rincianPj(p)}<button class="teks-t" data-a="ajukan" data-x="${jenis}">Buat pengajuan baru</button>`;
      const rev = S.mode === 'revisi' && p && p.jenis === jenis && p.status === 'REVISI' ? p : null, kunci = !rev && belumLapor(D.user.id_user, jenis)[0], d = S.draf[jenis] || {}, v = rev && S.drafId !== rev.id_pengajuan ? rev : d, dis = kunci ? 'disabled' : '', kat = D.kategori.filter(k => k.jenis === jenis && (k.status === 'AKTIF' || k.id_kategori === v.id_kategori)), kv = v.id_kategori || (kat[0] || {}).id_kategori;
      return `<div class="baris">${tmbTutup}<h2>${rev ? 'Perbaiki ' + e(rev.id_pengajuan) : sewa ? 'Form Pengajuan Sewa' : 'Form Pengajuan'}</h2></div>
      ${kunci ? `<div class="awas" role="alert"><div class="baris" style="align-items:flex-start">${ik('lock')}<div><b class="tebal">Pengajuan ${NAMA_JENIS[jenis]} Terkunci</b><p class="kecil" style="font-weight:400">${laporanPj(kunci.id_pengajuan).length ? `Laporan ${e(kunci.id_pengajuan)} belum selesai. Tambahkan laporan atau tekan Selesai untuk membuat pengajuan baru.` : `Anda belum melaporkan ${e(kunci.id_pengajuan)}. Selesaikan laporan tersebut untuk membuat pengajuan baru.`}</p></div></div><button class="t s" data-a="buatLaporan" data-x="${e(kunci.id_pengajuan)}">Laporkan Sekarang</button></div>` : ''}
      ${rev ? `<div class="awas info"><span class="baris" style="align-items:flex-start">${ik('info')}<span><b>Catatan admin:</b> ${e(rev.catatan_admin)}</span></span></div>` : sewa ? `<div class="awas info">${ik('info')}<span>Nominal laporan sewa harus sama dengan dana yang disetujui.</span></div>` : ''}
      ${rev ? '' : infoTerhapus(jenis)}
      <form class="kol" data-f="ajukan" data-draf="${jenis}" novalidate><input type="hidden" name="jenis" value="${jenis}"><input type="hidden" name="id_pengajuan" value="${rev ? e(rev.id_pengajuan) : ''}">
      ${sewa ? `<div class="f"><span class="label">Jenis Sewa</span><input type="hidden" name="id_kategori" value="${e(kv)}"><div class="pilih">${kat.map(k => `<button type="button" data-a="pilihKat" data-x="${e(k.id_kategori)}" aria-pressed="${k.id_kategori === kv}" ${dis}>${ik(/tinggal|rumah|mess|kos/i.test(k.nama_kategori) ? 'house' : 'car')}${e(k.nama_kategori.replace(/^Sewa /, ''))}</button>`).join('')}</div></div>${isian('objek_sewa', 'Objek Sewa', inp('objek_sewa', v.objek_sewa, `maxlength="120" placeholder="Contoh: Sewa Motor" ${dis}`))}<div class="dua">${isian('mulai_sewa', 'Mulai Sewa', inp('mulai_sewa', v.mulai_sewa, `type="date" ${dis}`))}${isian('akhir_sewa', 'Akhir Sewa', inp('akhir_sewa', v.akhir_sewa, `type="date" ${dis}`))}</div>`
        : isian('id_kategori', 'Kategori', `<select class="in" id="i-id_kategori" name="id_kategori" ${dis}>${opsi(kat.map(k => [k.id_kategori, k.nama_kategori]), kv)}</select>`)}
      ${isian('keperluan', 'Keperluan', `<textarea id="i-keperluan" name="keperluan" maxlength="500" placeholder="Jelaskan keperluan dana…" ${dis}>${e(v.keperluan)}</textarea>`)}${isian('nominal', 'Nominal', rpin('nominal', v.nominal, dis))}
      <div class="lengket"><button class="t l" ${dis}>${kunci ? ik('lock') : ''}${rev ? 'Kirim Ulang' : 'Kirim Pengajuan'}</button></div></form>`;
    }
  };
}
/* Pengajuan yang baru dihapus admin: tampilkan alasannya sampai staff mengajukan lagi. */
const infoTerhapus = j => (D.terhapus || []).filter(p => p.jenis === j && !D.pengajuan.some(q => q.jenis === j && q.tanggal_pengajuan > p.updated_at)).slice(-1).map(p => `<div class="awas"><div class="isi"><b class="tebal">${e(p.id_pengajuan)} dihapus admin</b><p class="kecil pra" style="font-weight:400">${rp(p.nominal)} • ${e(p.catatan_laporan)}</p></div><button type="button" class="t s" data-a="ajukanUlang" data-x="${e(p.id_pengajuan)}">Isi Ulang</button></div>`).join('');
A.ajukanUlang = id => { const p = D.terhapus.find(x => x.id_pengajuan === id); S.mode = 'form'; S.pj = ''; S.drafId = ''; S.draf[p.jenis] = { id_kategori: p.id_kategori, keperluan: p.keperluan, nominal: p.nominal, objek_sewa: p.objek_sewa, mulai_sewa: p.mulai_sewa, akhir_sewa: p.akhir_sewa }; pergi(p.jenis === 'SEWA' ? 'pengajuan-sewa' : 'pengajuan-operasional'); gambar(true); bukaPanel(); const i = $('.panel #i-nominal'); if (i && !i.disabled) { i.focus(); i.select(); } };
H['pengajuan-operasional'] = halamanPengajuan('OPERASIONAL'); H['pengajuan-sewa'] = halamanPengajuan('SEWA');
A.ajukan = j => { S.mode = 'form'; S.pj = ''; if (S.drafId) { S.draf[j] = {}; S.drafId = ''; } pergi(j === 'SEWA' ? 'pengajuan-sewa' : 'pengajuan-operasional'); bukaPanel(); const f = $('.panel form :is(input:not([type=hidden]),textarea,select):not([disabled])'); if (f && innerWidth > 767) f.focus(); };
A.rincianPj = id => { S.mode = 'detail'; S.pj = id; gambar(); bukaPanel(); };
A.perbaiki = id => { S.mode = 'revisi'; S.pj = id; const p = pengajuanId(id); S.draf[p.jenis] = Object.assign({}, p); S.drafId = id; gambar(); bukaPanel(); };
A.pilihKat = (id, el) => { const f = el.closest('form'); f.elements.id_kategori.value = id; $$('.pilih button', f).forEach(b => b.setAttribute('aria-pressed', b === el)); f.dispatchEvent(new Event('input', { bubbles: true })); };
F.ajukan = async (v, form) => {
  const sewa = v.jenis === 'SEWA', o = {}; v.nominal = angka(v.nominal);
  if (sewa) { if (!v.objek_sewa.trim()) o.objek_sewa = 'Objek sewa wajib diisi.'; if (!v.mulai_sewa) o.mulai_sewa = 'Tanggal mulai wajib diisi.'; if (!v.akhir_sewa) o.akhir_sewa = 'Tanggal akhir wajib diisi.'; else if (v.akhir_sewa < v.mulai_sewa) o.akhir_sewa = 'Tanggal akhir sewa tidak boleh sebelum tanggal mulai.'; }
  if (!v.keperluan.trim()) o.keperluan = 'Keperluan wajib diisi.'; if (v.nominal <= 0) o.nominal = 'Nominal harus lebih dari Rp0.';
  if (!tandaiSalah(form, o)) return;
  const draf = Object.assign({}, v), idLama = v.id_pengajuan; S.draf[v.jenis] = {}; S.drafId = ''; S.mode = 'form'; S.kotor = false; tutupPanel();
  try {
    const j = await tulis('pengajuan.kirim', v, () => {
      if (idLama) D.pengajuan = D.pengajuan.map(p => p.id_pengajuan === idLama ? Object.assign({}, p, v, { status: 'MENUNGGU' }) : p);
      else { const t = new Date(Date.now() + 7 * 3600000).toISOString().replace('T', ' ').slice(0, 19); D.pengajuan = [Object.assign({ catatan_admin: '', diputuskan_oleh: '', diputuskan_pada: '', objek_sewa: '', mulai_sewa: '', akhir_sewa: '' }, v, { id_pengajuan: 'baru-' + Date.now(), id_user: D.user.id_user, tanggal_pengajuan: t, status: 'MENUNGGU', status_laporan: 'TIDAK_PERLU', _sementara: 1 })].concat(D.pengajuan); }
    });
    toast(`${j.pengajuan[0].id_pengajuan} terkirim. Admin akan diberi tahu.`);
  } catch (er) { S.draf[v.jenis] = draf; if (idLama) { S.mode = 'revisi'; S.pj = idLama; S.drafId = idLama; } gambar(); toast(er.message, true); }
};

/* ---------- Pelaporan ---------- */
const KIRIM = {};    // berkas yang dipilih per pengajuan; langsung diunggah selagi staff mengisi formulir
const tombolLapor = (p, garis) => { const n = laporanPj(p.id_pengajuan).length; return `<button class="t l ${garis ? 'g' : ''}" data-a="buatLaporan" data-x="${e(p.id_pengajuan)}">${n ? 'Tambah Laporan' : 'Buat Laporan'}</button>${n && p.jenis === 'OPERASIONAL' ? `<button class="t l x" data-a="selesaiLap" data-x="${e(p.id_pengajuan)}">${ik('circle-check', 'k')}Selesai</button>` : ''}`; };
H.pelaporan = {
  peran: 'STAFF', judul: () => 'Pelaporan Dana', sub: 'Pilih pengajuan yang disetujui untuk melaporkan realisasi dan mengunggah bukti wajib.', panelLebar: true,
  utama() {
    const b = belumLapor(), t = S.lapJenis, d = b.filter(p => !t || p.jenis === t), n = j => b.filter(p => p.jenis === j).length, l = D.laporan.slice(0, 10);
    return `${chip('lapJenis', [['', `Semua (${b.length})`], ['OPERASIONAL', `Operasional (${n('OPERASIONAL')})`], ['SEWA', `Sewa (${n('SEWA')})`]])}
    ${d.length ? `<div class="dua tumpuk">${d.map(p => `<article class="kartu" ${S.lap === p.id_pengajuan ? 'style="border-color:var(--teks);box-shadow:inset 0 0 0 1px var(--teks)"' : ''}><div class="baris antara lipat"><b class="tebal angka">${e(p.id_pengajuan)}</b>${lencanaPj(p)}</div><p class="kecil t2" style="margin-top:-12px">${e(kategori(p.id_kategori).nama_kategori)} • disetujui ${tgl(p.diputuskan_pada)}</p><div><span class="kecil t2">Dana Disetujui</span><p style="font-size:18px;font-weight:700;line-height:26px">${rpw(p.nominal)}</p><p class="t2">${p.jenis === 'SEWA' ? e(p.objek_sewa) + ' • ' + periode(p) : e(p.keperluan.slice(0, 90))}</p></div>${p.catatan_laporan ? `<div class="awas info" style="padding:12px 14px">${ik('info')}<span class="pra">${e(p.catatan_laporan)}</span></div>` : ''}${laporanPj(p.id_pengajuan).length ? kemajuan(p, terpakai(p.id_pengajuan), laporanPj(p.id_pengajuan).length) : ''}<div class="kol" style="gap:8px;margin-top:auto">${tombolLapor(p, S.lap !== p.id_pengajuan)}</div></article>`).join('')}</div>` : `<div class="kartu">${kosong('file-check', 'Semua dana sudah dilaporkan', 'Anda dapat mengajukan dana baru.', '<button class="t s" data-a="ajukan" data-x="OPERASIONAL">Ajukan Dana</button>')}</div>`}
    ${l.length ? `<section class="kol"><h2>Laporan Terakhir</h2>${tabelLaporan(l, 'lapAkhir')}</section>` : ''}`;
  },
  panel() {
    const p = S.lap && pengajuanId(S.lap);
    if (!p || statusPj(p) !== 'BELUM') return `<div class="baris">${tmbTutup}<h2>Form Laporan</h2></div>${kosong('file-check', 'Pilih pengajuan', 'Klik "Buat Laporan" pada dana yang ingin dilaporkan.')}`;
    const sewa = p.jenis === 'SEWA', d = S.draf[p.id_pengajuan] || {}, k = KIRIM[p.id_pengajuan] || [];
    return `<div class="baris">${tmbTutup}<div><h2>Laporan ${e(p.id_pengajuan)}</h2><p class="kecil t2">${e(kategori(p.id_kategori).nama_kategori)} • Wajib unggah bukti</p></div></div>
    <form class="kol" data-f="lapor" data-draf="${e(p.id_pengajuan)}" novalidate><input type="hidden" name="id_pengajuan" value="${e(p.id_pengajuan)}">
    <div class="f"><span class="label">Nominal Disetujui</span>${`<div class="rpin"><span>Rp</span><input value="${ribu(p.nominal)}" disabled aria-label="Nominal disetujui"></div>`}</div>
    ${!sewa && laporanPj(p.id_pengajuan).length ? kemajuan(p, terpakai(p.id_pengajuan), laporanPj(p.id_pengajuan).length) : ''}
    ${isian('total_terpakai', sewa ? 'Total Terpakai' : 'Terpakai di Laporan Ini', sewa ? `<div class="rpin"><span>Rp</span><input id="i-total_terpakai" value="${ribu(p.nominal)}" disabled></div>` : rpin('total_terpakai', d.total_terpakai), sewa ? 'Laporan sewa harus sama persis dengan dana yang disetujui.' : '')}
    ${sewa ? '' : `<dl class="rinci kartu r" id="hitung">${this.hitung(p, d.total_terpakai)}</dl>`}
    ${isian('keterangan', 'Keterangan', `<textarea id="i-keterangan" name="keterangan" maxlength="1000" placeholder="Rincian penggunaan dana…">${e(d.keterangan)}</textarea>`)}
    <div class="f"><span class="label">Bukti Penggunaan (Wajib)</span><div class="unggah" data-seret><div class="baris lipat" style="justify-content:center"><label class="t s" tabindex="0">${ik('camera', 'k')}Kamera<input type="file" accept="image/*" capture="environment" hidden data-berkas="${e(p.id_pengajuan)}"></label><label class="t s g" tabindex="0">${ik('upload', 'k')}Pilih Berkas<input type="file" accept="image/jpeg,image/png,application/pdf" multiple hidden data-berkas="${e(p.id_pengajuan)}"></label></div><span class="kecil t2">JPG, PNG, atau PDF, maks. 5 MB per berkas, maks. 5 berkas</span></div><div id="berkas" class="kol" style="gap:8px">${daftarBerkas(p.id_pengajuan)}</div><span class="salah" data-salah="bukti"></span></div>
    ${sewa ? '' : `<label class="baris" style="align-items:flex-start"><input type="checkbox" name="selesai" value="1" ${d.selesai ? 'checked' : ''} style="width:20px;height:20px;flex:none;accent-color:var(--positif)"><span>Ini laporan terakhir, tandai selesai<br><span class="kecil t2">Biarkan kosong bila masih ada pemakaian lain yang akan dilaporkan.</span></span></label>`}
    <div class="lengket"><button class="t l">${ik('circle-check')}Kirim Laporan</button></div></form>`;
  },
  hitung(p, v) { const t = angka(v), s = saldo(p.id_user)[p.jenis], sisa = p.nominal - terpakai(p.id_pengajuan) - t; return `<div><dt>Selisih ${sisa >= 0 ? '(Sisa Dana)' : '(Kelebihan Pakai)'}</dt><dd>${t ? rpw(sisa, true) : '–'}</dd></div><div style="border-top:1px solid var(--garis);padding-top:10px"><dt>Perkiraan Saldo Akhir</dt><dd>${t ? rpw(s - t) : '–'}</dd></div>`; }
};
const ukuran = b => b > 1048576 ? (b / 1048576).toFixed(1).replace('.', ',') + ' MB' : Math.max(1, Math.round(b / 1024)) + ' KB';
const daftarBerkas = id => (KIRIM[id] || []).map(b => `<div class="berkas"><span class="kotak ${b.galat ? 'p' : ''}">${ik(b.galat ? 'triangle-alert' : /pdf/.test(b.tipe) ? 'file-text' : 'image', 'k')}</span><span class="isi"><span class="potong" style="display:block">${e(b.nama)}</span><span class="kecil ${b.galat ? 'neg' : 't2'}">${b.galat ? e(b.galat) : b.bukti ? ukuran(b.besar) + ' • Terunggah' : 'Mengunggah…'}</span></span>${b.galat && b.blob ? `<button type="button" class="teks-t" data-a="ulangBerkas" data-x="${b.id}">Ulangi</button>` : ''}<button type="button" class="bulat" style="border:0;background:none" data-a="hapusBerkas" data-x="${b.id}" aria-label="Hapus ${e(b.nama)}">${ik('x', 'k')}</button>${!b.bukti && !b.galat ? '<span class="maju"></span>' : ''}</div>`).join('');
const segarBerkas = () => { const w = $('#berkas'); if (w) w.innerHTML = daftarBerkas(S.lap); };
A.buatLaporan = id => { S.lap = id; S.lapJenis = ''; pergi('pelaporan'); gambar(); bukaPanel(); };
A.hapusBerkas = id => { KIRIM[S.lap] = (KIRIM[S.lap] || []).filter(b => b.id !== id); segarBerkas(); };
A.ulangBerkas = id => { const b = KIRIM[S.lap].find(x => x.id === id); b.galat = ''; unggah(b, S.lap); segarBerkas(); };
/* Foto dikecilkan di perangkat agar unggahan cepat di jaringan seluler. */
async function kompres(f) {
  if (!/^image\//.test(f.type) && !/\.(jpe?g|png|heic|webp)$/i.test(f.name)) return f;
  try {
    const g = await createImageBitmap(f, { imageOrientation: 'from-image' }), sk = Math.min(1, 1800 / Math.max(g.width, g.height));
    if (sk === 1 && f.size < 400000 && /jpeg|png/.test(f.type)) return f;
    const c = document.createElement('canvas'); c.width = Math.round(g.width * sk); c.height = Math.round(g.height * sk); const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(g, 0, 0, c.width, c.height);
    const b = await new Promise(r => c.toBlob(r, 'image/jpeg', .82)); return b && (b.size < f.size || !/jpeg|png/.test(f.type)) ? b : f;
  } catch (er) { return f; }
}
function tambahBerkas(id, files) {
  const k = KIRIM[id] = KIRIM[id] || [];
  [...files].forEach(async f => {
    if (k.length >= 5) { toast('Maksimal 5 berkas bukti.', true); return; }
    const b = { id: idKirim(), nama: f.name || 'foto.jpg', besar: f.size, tipe: f.type }; k.push(b); segarBerkas();
    const h = await kompres(f); b.besar = h.size; b.tipe = h.type;
    if (!/^(image\/jpeg|image\/png|application\/pdf)$/.test(h.type)) b.galat = 'Format harus JPG, PNG, atau PDF.'; else if (h.size > 5242880) b.galat = 'Ukuran berkas maksimal 5 MB.'; else { b.blob = h; unggah(b, id); }
    segarBerkas();
  });
}
function unggah(b, id) {
  b.janji = new Promise((r, x) => { const f = new FileReader(); f.onload = () => r(f.result.split(',')[1]); f.onerror = x; f.readAsDataURL(b.blob); })
    .then(isi => api('bukti.unggah', { id_pengajuan: id, isi }, { ulang: true, batas: 150000 })).then(j => { b.bukti = j.bukti; }).catch(er => { b.galat = er.message || 'Gagal mengunggah.'; }).finally(segarBerkas);
}
F.lapor = async (v, form) => {
  const p = pengajuanId(v.id_pengajuan), k = KIRIM[p.id_pengajuan] || [], o = {}; v.total_terpakai = p.jenis === 'SEWA' ? p.nominal : angka(v.total_terpakai);
  if (v.total_terpakai <= 0) o.total_terpakai = 'Nominal harus lebih dari Rp0.'; if (!v.keterangan.trim()) o.keterangan = 'Keterangan wajib diisi.'; if (!k.length) o.bukti = 'Bukti penggunaan wajib dilampirkan.'; else if (k.some(b => b.galat)) o.bukti = 'Hapus atau ulangi berkas yang bermasalah.';
  if (!tandaiSalah(form, o)) return;
  const sl = saldo(p.id_user)[p.jenis], sisa = p.nominal - terpakai(p.id_pengajuan) - v.total_terpakai, tutup = p.jenis === 'SEWA' || !!v.selesai || sisa <= 0; v.selesai = !!v.selesai;
  if (!await konfirmasi('Kirim laporan?', `<dl class="rinci"><div><dt>Pengajuan</dt><dd>${e(p.id_pengajuan)}</dd></div><div><dt>Total terpakai</dt><dd>${rpw(v.total_terpakai)}</dd></div><div><dt>Saldo setelah laporan</dt><dd>${rpw(sl - v.total_terpakai)}</dd></div><div><dt>Bukti</dt><dd>${k.length} berkas</dd></div></dl><p style="margin-top:12px">${tutup ? 'Pelaporan akan ditutup' + (p.jenis !== 'SEWA' && sisa <= 0 ? ' karena dana sudah habis' : '') + '.' : `Sisa ${rp(sisa)} masih bisa dilaporkan nanti.`} Laporan yang sudah dikirim hanya dapat dihapus oleh admin.</p>`, 'Kirim Laporan')) return;
  const t = $('[data-f=lapor] .lengket .t'); if (k.some(b => !b.bukti)) { if (t) { t.disabled = true; t.textContent = 'Menyelesaikan unggahan…'; } await Promise.all(k.map(b => b.janji)); if (t) { t.disabled = false; t.textContent = 'Kirim Laporan'; } if (k.some(b => !b.bukti)) { toast('Ada bukti yang gagal diunggah. Ulangi atau hapus berkas itu.', true); return; } }
  v.bukti = k.map(b => b.bukti); S.lap = ''; tutupPanel();
  try {
    const j = await tulis('laporan.kirim', v, () => { D.pengajuan = D.pengajuan.map(x => x.id_pengajuan === p.id_pengajuan ? Object.assign({}, x, { status_laporan: tutup ? 'SUDAH' : 'BELUM' }) : x); D.laporan = [{ id_laporan: 'Menyimpan…', id_pengajuan: p.id_pengajuan, jenis: p.jenis, id_user: p.id_user, tanggal_laporan: '9999-12-31 00:00:00', nominal_pengajuan: p.nominal, total_terpakai: v.total_terpakai, selisih: sisa, keterangan: v.keterangan, jumlah_bukti: 0, _sementara: 1 }].concat(D.laporan); D.mutasi = D.mutasi.concat({ waktu: '9999', id_user: p.id_user, jenis_saldo: p.jenis, masuk: 0, keluar: v.total_terpakai, referensi: 'Menyimpan…', _sementara: 1 }); });
    delete KIRIM[p.id_pengajuan]; delete S.draf[p.id_pengajuan]; toast(`Laporan ${j.laporan[0].id_laporan} tersimpan.` + (tutup ? '' : ` Sisa ${rp(sisa)} belum dilaporkan.`));
  } catch (er) { S.lap = p.id_pengajuan; gambar(); toast(er.message, true); }
};

A.selesaiLap = async id => {
  const p = pengajuanId(id), sisa = p.nominal - terpakai(id);
  if (!await konfirmasi('Selesaikan pelaporan?', `<p>${e(id)} akan ditutup dengan ${laporanPj(id).length} laporan. ${sisa > 0 ? `Sisa ${rp(sisa)} tetap tercatat di saldo Anda.` : ''}</p><p style="margin-top:8px">Setelah selesai, hanya admin yang dapat membukanya kembali.</p>`, 'Selesai')) return;
  if (S.lap === id) S.lap = ''; tutupPanel();
  try { await tulis('laporan.selesai', { id_pengajuan: id }, () => { D.pengajuan = D.pengajuan.map(x => x.id_pengajuan === id ? Object.assign({}, x, { status_laporan: 'SUDAH' }) : x); }); toast(`Pelaporan ${id} selesai.`); } catch (er) { toast(er.message, true); }
};

/* ---------- Riwayat ---------- */
const tabelLaporan = (baris, id, aksi) => tabel({ id, sebut: 'laporan', baris, kunci: l => l.id_laporan, aksi: aksi || 'rincianLap', pilih: S.rinci, kolom: [
  { j: 'No. Laporan', f: l => `<b class="tebal angka">${e(l.id_laporan)}</b><br><span class="kecil t2">${e(l.id_pengajuan)}</span>` }, ...(admin() ? [{ j: 'Staff', k: 'hp0', f: l => e(D.nama[l.id_user]) }] : []), { j: 'Tanggal', k: admin() ? '' : 'hp0', f: l => (admin() ? `<span class="hp">${l._sementara ? '–' : tgl(l.tanggal_laporan)}</span>` : l._sementara ? '–' : tgl(l.tanggal_laporan)) },
  { j: 'Terpakai', k: 'kanan', l: 'Terpakai', f: l => rpw(l.total_terpakai) }, { j: 'Selisih', k: 'kanan', l: 'Selisih', f: l => rpw(l.selisih, true) }], kosong: kosong('file-text', 'Belum ada laporan', 'Laporan yang dikirim akan tampil di sini.') });
A.rincianLap = id => { S.rw = 'laporan'; S.rinci = id; pergi('riwayat'); gambar(); bukaPanel(); };
const tabelMutasi = (baris, id) => tabel({ id, sebut: 'mutasi', baris, kunci: m => m.referensi, aksi: 'rincianMut', pilih: S.rinci, kolom: [
  { j: 'Tanggal', f: m => `<span class="angka">${m._sementara ? 'Menyimpan…' : tgl(m.waktu)}</span><br><span class="kecil t2">${NAMA_JENIS[m.jenis_saldo]}</span>` }, { j: 'Keterangan', k: 'hp0', f: m => `${m.masuk ? 'Pengajuan disetujui' : 'Laporan penggunaan'}<br><span class="kecil t2">${e(m.referensi)}</span>` },
  { j: 'Mutasi', k: 'kanan', f: m => rpw(m.masuk - m.keluar, true) }, { j: 'Saldo', k: 'kanan', l: 'Saldo', f: m => `<b class="tebal">${rpw(m.saldo)}</b>` }], kosong: kosong('history', 'Belum ada mutasi', 'Mutasi muncul setelah pengajuan disetujui atau dilaporkan.') });
A.rincianMut = r => { S.rinci = r; gambar(); bukaPanel(); };
function rincianRef(ref) {
  const l = D.laporan.find(x => x.id_laporan === ref), p = pengajuanId(l ? l.id_pengajuan : ref);
  if (!p) return l ? rincianLaporan(l) : kosong('history', 'Pilih baris', 'Klik salah satu baris untuk melihat rincian dan bukti.');
  return `<div class="baris antara lipat"><span class="kecil tebal t2">${e(ref)}</span>${lencanaPj(p)}</div><div><span class="kecil t2">${admin() ? e(D.nama[p.id_user]) + ' • ' : ''}Dana ${NAMA_JENIS[p.jenis]}</span><p style="font-size:26px;line-height:34px;font-weight:700">${rpw(p.nominal)}</p></div>${rincianPj(p, ref)}`;
}
H.riwayat = {
  peran: 'STAFF', judul: () => 'Riwayat & Saldo', sub: 'Catatan mutasi dana masuk dan keluar per jenis saldo.',
  utama() {
    const s = saldo(D.user.id_user);
    return `<div class="dua">${[['OPERASIONAL', 'wallet'], ['SEWA', 'car']].map(([j, i]) => `<button class="ps m" data-a="atur" data-x="rwJenis|${S.rwJenis === j ? '' : j}" aria-pressed="${S.rwJenis === j}" style="padding:20px;${S.rwJenis === j ? 'box-shadow:inset 0 0 0 2px var(--teks)' : ''}"><span class="baris antara kecil">Saldo ${NAMA_JENIS[j]}${ik(i, 'k')}</span><b style="font-size:clamp(17px,2.2vw,26px);line-height:34px">${rpw(s[j])}</b><span class="kecil t2">${S.rwJenis === j ? 'Filter aktif' : 'Klik untuk menyaring'}</span></button>`).join('')}</div>
    <div class="baris antara lipat">${chip('rw', [['mutasi', 'Mutasi Saldo'], ['pengajuan', 'Pengajuan'], ['laporan', 'Laporan']])}</div><div id="daftar">${this.daftar()}</div>${muatLama()}`;
  },
  daftar() {
    const f = x => !S.rwJenis || (x.jenis_saldo || x.jenis) === S.rwJenis;
    if (S.rw === 'laporan') return tabelLaporan(D.laporan.filter(f), 'rwL', 'rincianMut');
    if (S.rw === 'pengajuan') return tabel({ id: 'rwP', sebut: 'pengajuan', baris: D.pengajuan.filter(f), kunci: p => p.id_pengajuan, aksi: 'rincianMut', pilih: S.rinci, kolom: [{ j: 'No. Pengajuan', f: p => `<b class="tebal angka">${e(p.id_pengajuan)}</b><br><span class="kecil t2">${tgl(p.tanggal_pengajuan)}</span>` }, { j: 'Kategori', k: 'hp0', f: p => e(kategori(p.id_kategori).nama_kategori) }, { j: 'Nominal', k: 'kanan', f: p => rpw(p.nominal) }, { j: 'Status', f: lencanaPj }], kosong: kosong('receipt', 'Belum ada pengajuan', '') });
    return tabelMutasi(mutasiSaldo().filter(f), 'rwM');
  },
  panel: () => `<div class="baris">${tmbTutup}<h2>Rincian</h2></div>${rincianRef(S.rinci)}`
};
const muatLama = () => D.batas ? `<p class="kecil t2">Menampilkan data sejak ${tgl(D.batas)}. Saldo tetap dihitung dari seluruh mutasi. <button class="teks-t" data-a="muatLama">Muat data lama</button></p>` : '';
A.muatLama = async (x, el) => { el.disabled = true; el.textContent = 'Memuat…'; try { await sinkron(true, true); toast('Semua data dimuat.'); } catch (er) { toast(er.message, true); gambar(); } };

/* ---------- Laporan / statistik & ekspor (staff dan admin) ---------- */
function barisStat() { const f = S.st; return D.pengajuan.filter(p => { const t = p.tanggal_pengajuan.slice(0, 10); return !p._sementara && (!f.dari || t >= f.dari) && (!f.sampai || t <= f.sampai) && (!f.staff || p.id_user === f.staff) && (!f.jenis || p.jenis === f.jenis) && (!f.kat || p.id_kategori === f.kat) && (!f.status || statusPj(p) === f.status) && cocok(f.q, p.id_pengajuan, p.keperluan, p.objek_sewa, D.nama[p.id_user], nomorLaporan(p.id_pengajuan)); }); }
const statistik = {
  judul: () => admin() ? 'Statistik & Ekspor' : 'Laporan', sub: 'Grafik, tabel lengkap, dan unduhan sesuai filter.',
  kanan: () => `<button class="t x" data-a="pdf">${ik('file-text')}<span class="hp0">Unduh</span> PDF</button><button class="t" data-a="excel">${ik('file-spreadsheet')}<span class="hp0">Unduh</span> Excel</button>`,
  utama() {
    return `<div class="saring">${cariS('st.q', 'Cari nomor, keperluan, atau nama')}${admin() ? pilihS('st.staff', 'Staff', opsiStaff()) : ''}${pilihS('st.jenis', 'Jenis', [['', 'Semua Jenis'], ['OPERASIONAL', 'Operasional'], ['SEWA', 'Sewa']])}${pilihS('st.kat', 'Kategori', [['', 'Semua Kategori']].concat(D.kategori.filter(k => !S.st.jenis || k.jenis === S.st.jenis).map(k => [k.id_kategori, k.nama_kategori])))}${pilihS('st.status', 'Status', [['', 'Semua Status']].concat(['MENUNGGU', 'REVISI', 'BELUM', 'SUDAH', 'DITOLAK'].map(s => [s, NAMA_STATUS[s]])))}<label class="f" style="gap:2px"><span class="kecil t2">Dari tanggal</span><input type="date" data-s="st.dari" value="${e(S.st.dari)}" aria-label="Dari tanggal" title="Dari tanggal"></label><label class="f" style="gap:2px"><span class="kecil t2">Sampai tanggal</span><input type="date" data-s="st.sampai" value="${e(S.st.sampai)}" aria-label="Sampai tanggal" title="Sampai tanggal"></label>${Object.values(S.st).some(Boolean) ? `<button class="teks-t" data-a="bersihStat">Hapus filter</button>` : ''}</div><div id="daftar" class="kol" style="gap:24px">${this.daftar()}</div>${muatLama()}`;
  },
  daftar() {
    const b = barisStat(), setuju = b.filter(p => p.status === 'DISETUJUI'), pakai = p => terpakai(p.id_pengajuan), jml = (r, f) => r.reduce((a, p) => a + f(p), 0);
    const bl = {}, kt = {}; setuju.forEach(p => { const m = p.tanggal_pengajuan.slice(0, 7), k = kategori(p.id_kategori).nama_kategori;[[bl, m], [kt, k]].forEach(([o, x]) => { o[x] = o[x] || [0, 0]; o[x][0] += p.nominal; o[x][1] += pakai(p); }); });
    const batang = (o, nm) => { const k = Object.keys(o), mk = Math.max(1, ...k.flatMap(x => o[x])); return k.length ? `<div class="batang">${k.map(x => `<div><div class="baris antara"><span>${e(nm(x))}</span><span class="kecil t2 angka">${rpSingkat(o[x][0])} / ${rpSingkat(o[x][1])}</span></div><div class="jl"><i style="width:${o[x][0] / mk * 100}%"></i></div><div class="jl"><i style="width:${o[x][1] / mk * 100}%"></i></div></div>`).join('')}</div>` : '<p class="t2">Belum ada dana disetujui pada filter ini.</p>'; };
    const urut = Object.fromEntries(Object.keys(bl).sort().slice(-6).map(k => [k, bl[k]])), ku = Object.fromEntries(Object.entries(kt).sort((a, c) => c[1][0] - a[1][0]).slice(0, 8));
    return `<div class="pastel"><div class="ps h"><span class="kecil">Dana Disetujui</span><b class="angka">${rp(jml(setuju, p => p.nominal))}</b></div><div class="ps p"><span class="kecil">Terpakai</span><b class="angka">${rp(jml(setuju, pakai))}</b></div><div class="ps b"><span class="kecil">Jumlah Pengajuan</span><b>${b.length}</b></div></div>
    <div class="dua tumpuk"><section class="kartu"><div class="baris antara lipat"><h2>Per Bulan</h2><span class="leg"><span>Disetujui</span><span>Terpakai</span></span></div>${batang(urut, bulan)}</section><section class="kartu"><h2>Per Kategori</h2>${batang(ku, x => x)}</section></div>
    ${tabel({ id: 'st', sebut: 'pengajuan', baris: b, kunci: p => p.id_pengajuan, aksi: 'rincianStat', kolom: [{ j: 'No. Pengajuan', f: p => `<b class="tebal angka">${e(p.id_pengajuan)}</b><br><span class="kecil t2">${tgl(p.tanggal_pengajuan)}</span>` }, ...(admin() ? [{ j: 'Staff', k: 'hp0', f: p => e(D.nama[p.id_user]) }] : []), { j: 'Kategori & Keperluan', k: 'penuh', f: p => `${e(kategori(p.id_kategori).nama_kategori)}<br><span class="kecil t2">${e((p.objek_sewa ? p.objek_sewa + ' • ' : '') + p.keperluan).slice(0, 90)}</span>` }, { j: 'Nominal', k: 'kanan kh', f: p => rpw(p.nominal) }, { j: 'Terpakai', k: 'kanan', l: 'Terpakai', f: p => pakai(p) ? rpw(pakai(p)) : '–' }, { j: 'Status', f: lencanaPj }] })}`;
  }
};
H.laporan = Object.assign({ peran: 'STAFF' }, statistik); H.statistik = Object.assign({ peran: 'ADMIN' }, statistik);
A.rincianStat = id => dialog({ judul: id, batal: 'Tutup', isi: `<div class="kol">${rincianRef(id)}</div>`, siap: pasangPratinjau });
A.bersihStat = () => { S.st = { q: '', staff: '', jenis: '', kat: '', status: '', dari: '', sampai: '' }; gambar(); };
A.excel = () => { const b = barisStat(); if (!b.length) return toast('Tidak ada data pada filter ini.', true); eksporExcel(b); toast(`${b.length} pengajuan diunduh.`); };
A.pdf = async () => {
  const v = await dialog({ judul: 'Unduh PDF Rekap Bulanan', ya: 'Unduh PDF', isi: isian('bln', 'Bulan', `<select class="in" id="i-bln" name="bln">${opsi(daftarBulan().filter(b => !D.batas || b >= D.batas.slice(0, 7)).map(b => [b, bulan(b)]), hariIni().slice(0, 7))}</select>`) + (admin() ? isian('sf', 'Staff', `<select class="in" id="i-sf" name="sf">${opsi(opsiStaff(), S.st.staff)}</select>`) : '') });
  if (!v) return; toast('Menyiapkan PDF…'); try { await eksporPdf(v.bln, v.sf || (admin() ? '' : D.user.id_user)); } catch (er) { toast(er.message, true); }
};

/* ---------- Profil ---------- */
const sandiInp = (n, ac, attr) => `<div class="sandi"><input id="i-${n}" name="${n}" type="password" autocomplete="${ac}" ${attr || ''}><button type="button" data-a="intip" aria-label="Tampilkan sandi">${ik('eye')}</button></div>`;
H.profil = {
  judul: () => 'Profil',
  utama() {
    const u = D.user;
    return `<div class="baris" style="gap:16px">${ava(u.id_user, u.nama)}<div><h2>${e(u.nama)}</h2><p class="t2">@${e(u.username)} • ${u.peran === 'ADMIN' ? 'Administrator' : 'Staff'}</p></div></div><div class="dua tumpuk" style="align-items:start"><form class="kartu" data-f="profil" novalidate><h2>Data diri</h2>${isian('nama', 'Nama', inp('nama', u.nama, 'maxlength="80" autocomplete="name"'))}${isian('no_whatsapp', 'Nomor WhatsApp', inp('no_whatsapp', u.no_whatsapp, 'inputmode="tel" autocomplete="tel" placeholder="081234567890"'), 'Dipakai untuk notifikasi pengajuan.')}${isian('email', 'Email (opsional)', inp('email', u.email, 'type="email" autocomplete="email"'))}<button class="t">Simpan</button></form>
    <form class="kartu" data-f="gantiSandi" novalidate><h2>Ganti sandi</h2>${isian('lama', 'Sandi lama', sandiInp('lama', 'current-password'))}${isian('baru', 'Sandi baru', sandiInp('baru', 'new-password'), 'Minimal 8 karakter. Perangkat lain akan keluar otomatis.')}<button class="t">Ganti sandi</button></form></div>
    <div class="kartu"><button class="baris antara" data-a="tema" role="switch" aria-checked="${gelap()}"><span class="baris">${ik('moon')}Tema gelap</span><span class="saklar"></span></button><button class="baris neg" data-a="keluar">${ik('log-out')}Keluar</button></div>`;
  }
};
A.intip = (x, el) => { const i = el.previousElementSibling, t = i.type === 'password'; i.type = t ? 'text' : 'password'; el.innerHTML = ik(t ? 'eye-off' : 'eye'); el.setAttribute('aria-label', t ? 'Sembunyikan sandi' : 'Tampilkan sandi'); };
/* Menjalankan kirim formulir dengan tombol nonaktif selama proses. */
async function sibuk(form, fn) { const t = $('button:not([type=button])', form), h = t && t.innerHTML; if (t) { t.disabled = true; t.textContent = 'Menyimpan…'; } try { return await fn(); } catch (er) { toast(er.message, true); return null; } finally { if (t && t.isConnected) { t.disabled = false; t.innerHTML = h; } } }
F.profil = (v, f) => sibuk(f, async () => { if (!v.nama.trim()) return tandaiSalah(f, { nama: 'Nama wajib diisi.' }); gabung(await api('profil.simpan', v)); S.kotor = false; gambar(); toast('Profil disimpan.'); });
F.gantiSandi = (v, f) => sibuk(f, async () => { if (v.baru.length < 8) return tandaiSalah(f, { baru: 'Sandi baru minimal 8 karakter.' }); const j = await api('profil.sandi', v); Sesi.simpan({ token: j.token, habis: j.habis }); f.reset(); S.kotor = false; toast('Sandi berhasil diganti.'); });
