/* admin.js — halaman admin. */
'use strict';
/* ---------- Persetujuan ---------- */
H.persetujuan = {
  peran: 'ADMIN', judul: () => 'Persetujuan Dana', sub: 'Tinjau pengajuan staff dan periksa saldo berjalan sebelum memutuskan.',
  baris: () => { const b = D.pengajuan.filter(p => p.status === S.pjStatus && (!S.pjJenis || p.jenis === S.pjJenis) && cocok(S.pjCari, p.id_pengajuan, D.nama[p.id_user], p.keperluan, p.objek_sewa)); return S.pjStatus === 'MENUNGGU' ? b.reverse() : b; },   // yang paling lama menunggu di atas
  pilih() { const b = this.baris(); return b.find(p => p.id_pengajuan === S.pj) || b[0]; },
  utama() {
    const n = s => D.pengajuan.filter(p => p.status === s && (!S.pjJenis || p.jenis === S.pjJenis)).length;
    return `<div class="saring">${cariS('pjCari', 'Cari staff, nomor, atau keperluan')}${pilihS('pjJenis', 'Jenis', [['', 'Semua Jenis'], ['OPERASIONAL', 'Operasional'], ['SEWA', 'Sewa']])}</div>${chip('pjStatus', ['MENUNGGU', 'DISETUJUI', 'REVISI', 'DITOLAK'].map(s => [s, `${NAMA_STATUS[s]} (${n(s)})`]))}<div id="daftar" class="kol" style="gap:8px">${this.daftar()}</div>`;
  },
  daftar() {
    const b = this.baris(), a = this.pilih(), n = S.pjMaks || 30;
    if (!b.length) return `<div class="kartu">${kosong('circle-check', S.pjStatus === 'MENUNGGU' ? 'Tidak ada yang menunggu' : 'Tidak ada pengajuan', S.pjStatus === 'MENUNGGU' ? 'Semua pengajuan sudah diputuskan.' : 'Coba ubah filter.')}</div>`;
    return b.slice(0, n).map(p => `<button class="item" data-a="pilihPj" data-x="${e(p.id_pengajuan)}" aria-pressed="${a === p}">${ava(p.id_user, D.nama[p.id_user])}<span class="isi"><b class="tebal" style="display:block">${e(D.nama[p.id_user])}</b><span class="kecil t2">${e(p.id_pengajuan)} • ${e(p.jenis === 'SEWA' ? p.objek_sewa : kategori(p.id_kategori).nama_kategori)} • ${tgl(p.tanggal_pengajuan)}</span></span><span class="kanan"><b class="tebal" style="display:block;margin-bottom:4px">${rpw(p.nominal)}</b>${lencana(p.status)}</span></button>`).join('') + (b.length > n ? `<button class="t g" data-a="atur" data-x="pjMaks|${n + 30}">Tampilkan lebih banyak</button>` : '');
  },
  panel() {
    const p = this.pilih(); if (!p) return `<div class="baris">${tmbTutup}<h2>Rincian</h2></div>${kosong('circle-check', 'Tidak ada pengajuan dipilih', '')}`;
    const s = saldo(p.id_user)[p.jenis], blm = belumLapor(p.id_user, p.jenis).filter(x => x !== p);
    return `<div class="baris antara">${tmbTutup}<span class="kecil tebal t2 isi">${e(p.id_pengajuan)}</span>${lencanaPj(p)}</div><div><span class="kecil t2">Nominal Pengajuan</span><p style="font-size:32px;line-height:40px;font-weight:700;letter-spacing:-.5px">${rpw(p.nominal)}</p></div>
    <div class="ps m"><span class="baris antara kecil">Saldo ${NAMA_JENIS[p.jenis]} ${e(D.nama[p.id_user])}${ik(p.jenis === 'SEWA' ? 'car' : 'wallet', 'k')}</span><b>${rpw(s)}</b>${p.status === 'MENUNGGU' ? `<span class="kecil t2">Menjadi ${rp(s + p.nominal)} bila disetujui</span>` : ''}</div>
    ${blm.length && p.status === 'MENUNGGU' ? `<div class="awas"><span class="baris" style="font-size:12px;line-height:16px">${ik('triangle-alert')}<span>Staff ini belum melaporkan ${blm.map(x => e(x.id_pengajuan)).join(', ')}.</span></span></div>` : ''}${rincianPj(p)}
    ${p.status === 'MENUNGGU' ? `<div class="kol lengket" style="gap:8px;margin-top:auto"><button class="t l" data-a="putus" data-x="APPROVE|${e(p.id_pengajuan)}">Approve</button><div class="dua" style="gap:8px"><button class="t g" data-a="putus" data-x="REVISI|${e(p.id_pengajuan)}">Revisi</button><button class="t b" data-a="putus" data-x="REJECT|${e(p.id_pengajuan)}">Reject</button></div></div>` : ''}`;
  }
};
A.pilihPj = id => { S.pj = id; gambar(); bukaPanel(); };
A.putus = async x => {
  const [aksi, id] = x.split('|'), p = pengajuanId(id), ok = aksi === 'APPROVE', nm = { APPROVE: 'Approve', REJECT: 'Reject', REVISI: 'Revisi' }[aksi];
  const v = await dialog({
    judul: `${nm} ${id}?`, ya: nm, kelas: aksi === 'REJECT' ? 'b' : '', isi: `<p class="t2">${ok ? `${rp(p.nominal)} akan masuk ke Saldo ${NAMA_JENIS[p.jenis]} ${e(D.nama[p.id_user])}. Staff wajib melaporkan penggunaannya.` : aksi === 'REJECT' ? 'Pengajuan akan ditutup dan saldo tidak berubah.' : 'Staff akan diminta memperbaiki dan mengirim ulang pengajuan ini.'}</p>${isian('catatan', ok ? 'Catatan (opsional)' : 'Catatan untuk staff', `<textarea id="i-catatan" name="catatan" maxlength="500" ${ok ? '' : 'autofocus'} placeholder="${ok ? 'Boleh dikosongkan' : 'Tulis alasan ' + (aksi === 'REJECT' ? 'penolakan' : 'revisi') + '…'}"></textarea>`)}`,
    periksa: v => !ok && !v.catatan.trim() ? 'Catatan wajib diisi untuk Reject atau Revisi.' : ''
  });
  if (!v || p !== pengajuanId(id) && pengajuanId(id).status !== 'MENUNGGU') return;
  const status = { APPROVE: 'DISETUJUI', REJECT: 'DITOLAK', REVISI: 'REVISI' }[aksi]; tutupPanel();
  try {
    await tulis('pengajuan.putuskan', { id_pengajuan: id, aksi, catatan: v.catatan, nominal: p.nominal }, () => {
      D.pengajuan = D.pengajuan.map(q => q.id_pengajuan === id ? Object.assign({}, q, { status, catatan_admin: v.catatan, diputuskan_oleh: D.user.id_user, status_laporan: ok ? 'BELUM' : 'TIDAK_PERLU' }) : q);
      if (ok) D.mutasi = D.mutasi.concat({ waktu: '9999', id_user: p.id_user, jenis_saldo: p.jenis, masuk: p.nominal, keluar: 0, referensi: 'Menyimpan…', _sementara: 1 });
    });
    toast(`${id} ${NAMA_STATUS[status].toLowerCase()}. Staff akan diberi tahu.`);
  } catch (er) { toast(er.message, true); }
};

/* ---------- Hapus laporan & buka kembali pelaporan ---------- */
const mintaAlasan = (judul, isi, ya, kelas) => dialog({ judul, ya, kelas, isi: `<p class="t2">${isi}</p>${isian('alasan', 'Alasan untuk staff', '<textarea id="i-alasan" name="alasan" maxlength="500" autofocus placeholder="Jelaskan apa yang perlu diperbaiki…"></textarea>')}`, periksa: v => v.alasan.trim() ? '' : 'Alasan wajib diisi.' });
const tutupRincian = () => $$('dialog[open]').forEach(d => { d.close(); d.remove(); });
A.hapusLap = async id => {
  const l = D.laporan.find(x => x.id_laporan === id), v = await mintaAlasan(`Hapus ${id}?`, `${rp(l.total_terpakai)} akan dikembalikan ke Saldo ${NAMA_JENIS[l.jenis]} ${e(D.nama[l.id_user])}, dan ${e(l.id_pengajuan)} terbuka lagi untuk dilaporkan ulang.`, 'Hapus Laporan', 'b');
  if (!v) return; tutupRincian(); if (S.rinci === id) S.rinci = l.id_pengajuan;
  try {
    await tulis('laporan.hapus', { id_laporan: id, alasan: v.alasan }, () => { D.laporan = D.laporan.filter(x => x.id_laporan !== id); D.mutasi = D.mutasi.filter(m => m.referensi !== id); D.pengajuan = D.pengajuan.map(p => p.id_pengajuan === l.id_pengajuan ? Object.assign({}, p, { status_laporan: 'BELUM' }) : p); });
    toast(`${id} dihapus dan saldo dikembalikan.`);
  } catch (er) { toast(er.message, true); }
};
A.hapusPj = async id => {
  const p = pengajuanId(id), masuk = p.status === 'DISETUJUI', v = await mintaAlasan(`Hapus ${id}?`, `${masuk ? `${rp(p.nominal)} akan dicabut dari Saldo ${NAMA_JENIS[p.jenis]} ${e(D.nama[p.id_user])}, dan staff dapat mengajukan ulang.` : 'Pengajuan akan hilang dari aplikasi. Saldo tidak berubah.'}`, 'Hapus Pengajuan', 'b');
  if (!v) return; tutupRincian(); tutupPanel(); if (S.pj === id) S.pj = ''; if (S.rinci === id) S.rinci = '';
  try {
    await tulis('pengajuan.hapus', { id_pengajuan: id, alasan: v.alasan }, () => { D.pengajuan = D.pengajuan.filter(x => x.id_pengajuan !== id); D.mutasi = D.mutasi.filter(m => m.referensi !== id); });
    toast(`${id} dihapus. Staff akan diberi tahu.`);
  } catch (er) { toast(er.message, true); }
};
A.bukaLapor = async id => {
  const p = pengajuanId(id), v = await mintaAlasan(`Buka kembali ${id}?`, `${e(D.nama[p.id_user])} dapat menambah laporan lagi. Laporan yang sudah ada tetap berlaku; hapus laporan yang salah bila perlu.`, 'Buka Kembali');
  if (!v) return; tutupRincian();
  try { await tulis('laporan.buka', { id_pengajuan: id, catatan: v.alasan }, () => { D.pengajuan = D.pengajuan.map(x => x.id_pengajuan === id ? Object.assign({}, x, { status_laporan: 'BELUM', catatan_laporan: v.alasan }) : x); }); toast(`Pelaporan ${id} dibuka kembali.`); } catch (er) { toast(er.message, true); }
};

/* ---------- Data laporan & saldo staff ---------- */
H['data-laporan'] = {
  peran: 'ADMIN', judul: () => 'Data Laporan', sub: 'Semua laporan penggunaan dana beserta buktinya.',
  utama() { return `<div class="saring">${cariS('dl.q', 'Cari nomor, staff, atau keterangan')}${pilihS('dl.staff', 'Staff', opsiStaff())}${pilihS('dl.jenis', 'Jenis', [['', 'Semua Jenis'], ['OPERASIONAL', 'Operasional'], ['SEWA', 'Sewa']])}${pilihS('dl.bl', 'Bulan', [['', 'Semua Bulan']].concat(daftarBulan().map(b => [b, bulan(b)])))}</div><div id="daftar">${this.daftar()}</div>${muatLama()}`; },
  daftar() { const f = S.dl; return tabelLaporan(D.laporan.filter(l => (!f.staff || l.id_user === f.staff) && (!f.jenis || l.jenis === f.jenis) && (!f.bl || l.tanggal_laporan.startsWith(f.bl)) && cocok(f.q, l.id_laporan, l.id_pengajuan, D.nama[l.id_user], l.keterangan)), 'dl', 'rincianMut'); },
  panel: () => `<div class="baris">${tmbTutup}<h2>Rincian Laporan</h2></div>${rincianRef(S.rinci)}`
};
H['saldo-staff'] = {
  peran: 'ADMIN', judul: () => 'Saldo Staff', sub: 'Saldo selalu dihitung dari jumlah mutasi. Klik nama untuk melihat mutasinya.', panelLebar: true,
  utama() { const s = saldo(); return `<div class="dua">${[['OPERASIONAL', 'wallet'], ['SEWA', 'car']].map(([j, i]) => `<div class="ps m" style="padding:20px"><span class="baris antara kecil">Total Saldo ${NAMA_JENIS[j]}${ik(i, 'k')}</span><b style="font-size:clamp(17px,2.2vw,26px);line-height:34px">${rpw(s[j])}</b></div>`).join('')}</div><div class="saring">${cariS('ssCari', 'Cari nama staff')}</div><div id="daftar">${this.daftar()}</div>`; },
  daftar() { return tabel({ id: 'ss', sebut: 'staff', per: 15, baris: D.users.filter(u => (u.peran === 'STAFF' || saldo(u.id_user).OPERASIONAL || saldo(u.id_user).SEWA) && cocok(S.ssCari, u.nama, u.username)).sort((a, b) => a.nama.localeCompare(b.nama)), kunci: u => u.id_user, aksi: 'pilihStaff', pilih: S.pilihStaff, kolom: [{ j: 'Staff', f: u => `<span class="baris">${ava(u.id_user, u.nama)}<span><b class="tebal">${e(u.nama)}</b>${u.status === 'AKTIF' ? '' : '<br><span class="kecil t2">Nonaktif</span>'}</span></span>` }, { j: 'Belum Lapor', f: u => { const n = belumLapor(u.id_user).length; return n ? lencana('BELUM', n + ' dana') : '<span class="t2">–</span>'; } }, { j: 'Operasional', k: 'kanan', l: 'Operasional', f: u => rpw(saldo(u.id_user).OPERASIONAL) }, { j: 'Sewa', k: 'kanan', l: 'Sewa', f: u => rpw(saldo(u.id_user).SEWA) }], kosong: kosong('users', 'Belum ada staff', 'Tambahkan staff di menu Pengguna.', '<a class="t s" href="#pengguna">Tambah pengguna</a>') }); },
  panel() {
    const u = D.users.find(x => x.id_user === S.pilihStaff); if (!u) return `<div class="baris">${tmbTutup}<h2>Mutasi Staff</h2></div>${kosong('users', 'Pilih staff', 'Mutasi saldo staff akan tampil di sini.')}`;
    const b = belumLapor(u.id_user);
    return `<div class="baris">${tmbTutup}${ava(u.id_user, u.nama)}<div class="isi"><h2>${e(u.nama)}</h2><p class="kecil t2">Operasional ${rp(saldo(u.id_user).OPERASIONAL)} • Sewa ${rp(saldo(u.id_user).SEWA)}</p></div></div>${b.length ? `<div class="awas"><span class="kecil">Belum dilaporkan: ${b.map(p => `${e(p.id_pengajuan)} (${rp(p.nominal)})`).join(', ')}</span></div>` : ''}<ul class="daftar">${mutasiSaldo().filter(m => m.id_user === u.id_user).slice(0, 40).map(m => `<li><button data-a="rincianStat" data-x="${e(m.referensi)}"><span class="kotak ${m.keluar ? 'p' : ''}">${ik(m.keluar ? 'arrow-up-right' : 'arrow-down-left', 'k')}</span><span class="isi"><b class="tebal" style="display:block">${e(m.referensi)}</b><span class="kecil t2">${tgl(m.waktu)} • ${NAMA_JENIS[m.jenis_saldo]}</span></span><span class="kanan">${rpw(m.masuk - m.keluar, true)}<br><span class="kecil t2">Saldo ${rp(m.saldo)}</span></span></button></li>`).join('') || '<li class="t2" style="padding:16px 0">Belum ada mutasi.</li>'}</ul>`;
  }
};
A.pilihStaff = id => { S.pilihStaff = id; gambar(); bukaPanel(); };

/* ---------- Pengguna & kategori ---------- */
const centang = (n, l, v) => `<label class="baris" style="min-height:44px"><input type="checkbox" name="${n}" ${v ? 'checked' : ''} style="width:20px;height:20px;accent-color:var(--positif)">${l}</label>`;
H.pengguna = {
  peran: 'ADMIN', judul: () => 'Pengguna', sub: 'Tambah, ubah, nonaktifkan, dan atur ulang sandi.', kanan: () => `<button class="t" data-a="userBaru">${ik('plus')}Tambah</button>`,
  utama() { return `<div class="saring">${cariS('ugCari', 'Cari nama atau username')}</div><div id="daftar">${this.daftar()}</div>`; },
  daftar() { return tabel({ id: 'ug', sebut: 'pengguna', baris: D.users.filter(u => cocok(S.ugCari, u.nama, u.username, u.no_whatsapp)).sort((a, b) => a.status.localeCompare(b.status) || a.nama.localeCompare(b.nama)), kunci: u => u.id_user, aksi: 'userUbah', pilih: S.ug, kolom: [{ j: 'Nama', f: u => `<span class="baris">${ava(u.id_user, u.nama)}<span><b class="tebal">${e(u.nama)}</b><br><span class="kecil t2">@${e(u.username)}</span></span></span>` }, { j: 'Peran', k: 'hp0', f: u => u.peran === 'ADMIN' ? 'Admin' : 'Staff' }, { j: 'Status', f: u => lencana(u.status === 'AKTIF' ? 'hijau' : '', u.status === 'AKTIF' ? 'Aktif' : 'Nonaktif') }, { j: 'WhatsApp', k: 'penuh', f: u => u.no_whatsapp ? `<span class="angka">${e(u.no_whatsapp)}</span>` : '<span class="neg kecil">Belum diisi</span>' }] }); },
  panel() {
    const u = D.users.find(x => x.id_user === S.ug) || { peran: 'STAFF', status: 'AKTIF' }, sendiri = u.id_user === D.user.id_user;
    return `<div class="baris">${tmbTutup}<h2>${u.id_user ? 'Ubah Pengguna' : 'Tambah Pengguna'}</h2></div><form class="kol" data-f="user" novalidate><input type="hidden" name="id_user" value="${e(u.id_user)}">${isian('nama', 'Nama', inp('nama', u.nama, 'maxlength="80" autocomplete="off"'))}${isian('username', 'Username', inp('username', u.username, 'maxlength="40" autocapitalize="none" autocomplete="off" spellcheck="false"'))}${isian('no_whatsapp', 'Nomor WhatsApp', inp('no_whatsapp', u.no_whatsapp, 'inputmode="tel" placeholder="081234567890" autocomplete="off"'), 'Tanpa nomor, pengguna tidak menerima notifikasi.')}${isian('email', 'Email (opsional)', inp('email', u.email, 'type="email" autocomplete="off"'))}
    <div class="dua">${isian('peran', 'Peran', `<select class="in" id="i-peran" name="peran" ${sendiri ? 'disabled' : ''}>${opsi([['STAFF', 'Staff'], ['ADMIN', 'Admin']], u.peran)}</select>`)}${isian('status', 'Status', `<select class="in" id="i-status" name="status" ${sendiri ? 'disabled' : ''}>${opsi([['AKTIF', 'Aktif'], ['NONAKTIF', 'Nonaktif']], u.status)}</select>`)}</div>${u.id_user ? '' : isian('sandi', 'Sandi awal', sandiInp('sandi', 'new-password'), 'Minimal 8 karakter. Minta pengguna menggantinya di menu Profil.')}<div class="lengket"><button class="t l">Simpan</button></div></form>${u.id_user && !sendiri ? `<button class="t x" data-a="resetSandi" data-x="${e(u.id_user)}">${ik('key-round')}Atur ulang sandi</button>` : ''}`;
  }
};
A.userBaru = () => { S.ug = ''; gambar(true); bukaPanel(); }; A.userUbah = id => { S.ug = id; gambar(true); bukaPanel(); };
F.user = (v, f) => sibuk(f, async () => {
  const o = {}; if (!v.nama.trim()) o.nama = 'Nama wajib diisi.'; if (!/^[a-z0-9._-]{3,40}$/i.test(v.username)) o.username = '3–40 karakter: huruf, angka, titik, garis bawah, tanda hubung.'; if (!v.id_user && (v.sandi || '').length < 8) o.sandi = 'Sandi minimal 8 karakter.'; if (!tandaiSalah(f, o)) return;
  if (v.id_user === D.user.id_user) { v.peran = 'ADMIN'; v.status = 'AKTIF'; }
  gabung(await api('user.simpan', v)); S.ug = ''; S.kotor = false; tutupPanel(); gambar(true); toast('Pengguna disimpan.'); sinkron();
});
A.resetSandi = async id => {
  const v = await dialog({ judul: 'Atur ulang sandi ' + D.nama[id], ya: 'Simpan sandi', isi: `<p class="t2">Pengguna akan keluar dari semua perangkat.</p>${isian('sandi', 'Sandi baru', sandiInp('sandi', 'new-password', 'autofocus'))}`, periksa: v => v.sandi.length < 8 ? 'Sandi minimal 8 karakter.' : '' }); if (!v) return;
  try { await api('user.sandi', { id_user: id, sandi: v.sandi }); toast('Sandi diatur ulang.'); } catch (er) { toast(er.message, true); }
};
H.kategori = {
  peran: 'ADMIN', judul: () => 'Kategori', sub: 'Kategori yang sudah dipakai tidak dihapus, cukup dinonaktifkan.', kanan: () => `<button class="t" data-a="katBaru">${ik('plus')}Tambah</button>`,
  utama() { return `<div id="daftar">${this.daftar()}</div>`; },
  daftar() { return tabel({ id: 'kt', sebut: 'kategori', per: 20, baris: D.kategori.slice().sort((a, b) => a.jenis.localeCompare(b.jenis) || a.nama_kategori.localeCompare(b.nama_kategori)), kunci: k => k.id_kategori, aksi: 'katUbah', pilih: S.kt, kolom: [{ j: 'Nama Kategori', f: k => `<b class="tebal">${e(k.nama_kategori)}</b>` }, { j: 'Status', f: k => lencana(k.status === 'AKTIF' ? 'hijau' : '', k.status === 'AKTIF' ? 'Aktif' : 'Nonaktif') }, { j: 'Jenis', f: k => NAMA_JENIS[k.jenis] }, { j: 'Dipakai', k: 'kanan', f: k => D.pengajuan.filter(p => p.id_kategori === k.id_kategori).length + ' kali' }] }); },
  panel() { const k = D.kategori.find(x => x.id_kategori === S.kt) || { jenis: 'OPERASIONAL', status: 'AKTIF' }; return `<div class="baris">${tmbTutup}<h2>${k.id_kategori ? 'Ubah Kategori' : 'Tambah Kategori'}</h2></div><form class="kol" data-f="kategori" novalidate><input type="hidden" name="id_kategori" value="${e(k.id_kategori)}">${k.id_kategori ? `<input type="hidden" name="jenis" value="${k.jenis}">` : ''}${isian('jenis', 'Jenis Dana', `<select class="in" id="i-jenis" ${k.id_kategori ? 'disabled' : 'name="jenis"'}>${opsi([['OPERASIONAL', 'Operasional'], ['SEWA', 'Sewa']], k.jenis)}</select>`)}${isian('nama_kategori', 'Nama Kategori', inp('nama_kategori', k.nama_kategori, 'maxlength="60"'))}${isian('status', 'Status', `<select class="in" id="i-status" name="status">${opsi([['AKTIF', 'Aktif'], ['NONAKTIF', 'Nonaktif']], k.status)}</select>`)}<button class="t l">Simpan</button></form>`; }
};
A.katBaru = () => { S.kt = ''; gambar(true); bukaPanel(); }; A.katUbah = id => { S.kt = id; gambar(true); bukaPanel(); };
F.kategori = (v, f) => sibuk(f, async () => { if (!v.nama_kategori.trim()) return tandaiSalah(f, { nama_kategori: 'Nama kategori wajib diisi.' }); gabung(await api('kategori.simpan', v)); S.kt = ''; S.kotor = false; tutupPanel(); gambar(true); toast('Kategori disimpan.'); sinkron(); });

/* ---------- Notifikasi: blast dan antrean ---------- */
const tungguAdmin = fn => { const a = D.admin; if (a && a.konfig) return fn(a); if (a && a.galat) return `<div class="kartu">${kosong('triangle-alert', 'Gagal memuat', a.galat, '<button class="t s" data-a="muatUlang">Coba Lagi</button>')}</div>`; muatAdmin(); return '<div class="rangka" style="height:120px"></div><div class="rangka" style="height:280px"></div>'; };
A.muatUlang = () => { D.admin = null; gambar(); };
const terimaAdmin = j => { D.admin = Object.assign(D.admin || {}, j); gambar(); };
const penerimaBlast = a => a.kontak.filter(k => (!S.bl.seg || k.segmen === S.bl.seg) && (!S.bl.tag || k.tag.toLowerCase().includes(S.bl.tag.toLowerCase()))), bolehBlast = k => k.no_whatsapp && k.opt_out !== 'YA' && k.status_wa !== 'Tidak Terdaftar';
H.notifikasi = {
  peran: 'ADMIN', judul: () => 'WhatsApp & Notifikasi', sub: 'Pantau pengiriman otomatis dan kirim pesan ke banyak kontak.',
  utama() { return `${chip('nt', [['antrean', 'Antrean & Riwayat'], ['blast', 'Blast WhatsApp']])}${tungguAdmin(a => S.nt === 'blast' ? this.blast(a) : this.antrean(a))}`; },
  antrean(a) {
    const n = s => a.antrian.filter(x => x.status === s).length, b = a.antrian.filter(x => !S.ntSt || x.status === S.ntSt);
    return `<div class="pastel"><button class="ps h" data-a="atur" data-x="ntSt|Terkirim"><span class="kecil">Terkirim</span><b>${n('Terkirim')}</b></button><button class="ps b" data-a="atur" data-x="ntSt|Antri"><span class="kecil">Menunggu</span><b>${n('Antri') + n('Proses')}</b></button><button class="ps p" data-a="atur" data-x="ntSt|Gagal"><span class="kecil">Gagal</span><b>${n('Gagal')}</b></button></div><div class="baris antara lipat">${chip('ntSt', [['', 'Semua'], ['Terkirim', 'Terkirim'], ['Antri', 'Menunggu'], ['Gagal', 'Gagal']])}<div class="aksi"><button class="t x s" data-a="segarAdmin">${ik('refresh-cw', 'k')}Segarkan</button>${n('Gagal') ? `<button class="t s" data-a="ulangNotif">${ik('rotate-ccw', 'k')}Kirim ulang semua</button>` : ''}</div></div>
    ${tabel({ id: 'nt', sebut: 'pesan', baris: b, kunci: x => x.id_antrian, aksi: 'lihatPesan', kolom: [{ j: 'Penerima', f: x => `<b class="tebal">${e(x.nama_penerima)}</b><br><span class="kecil t2">${e(x.tujuan)} • ${e(x.kanal)}</span>` }, { j: 'Status', f: x => lencana({ Terkirim: 'hijau', Gagal: 'merah', Batal: '' }[x.status] === undefined ? 'kuning' : { Terkirim: 'hijau', Gagal: 'merah', Batal: '' }[x.status], x.status === 'Antri' ? 'Menunggu' : x.status) }, { j: 'Kejadian', k: 'penuh', f: x => `${e((a.konfig.matriks[x.event] || { label: 'Blast' }).label)}<br><span class="kecil t2">${tgl(x.dibuat_pada, true)}${x.status === 'Gagal' ? ' • ' + e(x.respon) : ''}</span>` }], kosong: kosong('message-circle', 'Belum ada pesan', 'Notifikasi pengajuan dan keputusan akan tercatat di sini.') })}`;
  },
  blast(a) {
    const p = penerimaBlast(a), ok = p.filter(bolehBlast), seg = [...new Set(a.kontak.map(k => k.segmen))].sort(), u = S.bl, contoh = ok[0] ? ok[0].nama : 'Nama Kontak';
    return `${a.konfig.adaToken ? '' : `<div class="awas"><span class="isi">Token Fonnte belum diisi, jadi pesan belum bisa dikirim.</span><a class="t s" href="#pengaturan" data-a="keWa">Isi token</a></div>`}<div class="dua tumpuk" style="align-items:start"><form class="kartu" data-f="blast" novalidate><h2>Pesan baru</h2><div class="dua">${isian('seg', 'Segmen', `<select class="in" id="i-seg" data-s="bl.seg">${opsi([['', 'Semua kontak']].concat(seg.map(s => [s, s])), u.seg)}</select>`)}${isian('batch', 'Ukuran batch', `<select class="in" id="i-batch" data-s="bl.batch">${opsi([['10', '10 pesan'], ['20', '20 pesan'], ['50', '50 pesan']], u.batch)}</select>`)}</div><p class="kecil t2"><b>${ok.length}</b> dari ${p.length} kontak dapat dikirimi pesan. Kontak yang berhenti berlangganan, tanpa nomor, atau tidak terdaftar WhatsApp dilewati.</p>${isian('judul', 'Judul internal', inp('judul', u.judul, 'data-s="bl.judul" maxlength="80"'))}${isian('pesan', 'Isi pesan', `<textarea id="i-pesan" name="pesan" data-s="bl.pesan" maxlength="4000" style="min-height:140px" placeholder="Halo {nama}, …">${e(u.pesan)}</textarea>`, 'Gunakan {nama} untuk nama penerima dan {link} untuk alamat aplikasi.')}<button class="t" ${ok.length && a.konfig.adaToken ? '' : 'disabled'}>${ik('send', 'k')}Kirim ke ${ok.length} kontak</button></form>
    <div class="kol"><div class="kartu"><h2>Pratinjau</h2><div class="gelembung pra" id="prBlast">${e(u.pesan.replace(/\{nama\}/g, contoh).replace(/\{link\}/g, a.konfig.url) || 'Tulis pesan untuk melihat pratinjau.')}</div></div>${a.blast.map(b => `<div class="kartu r"><div class="baris antara"><b class="tebal isi potong">${e(b.judul)}</b>${lencana(b.status === 'Selesai' ? 'hijau' : b.status === 'Berjalan' ? 'biru' : '', b.status)}</div><div class="batang"><div class="jl"><i style="width:${b.terkirim / Math.max(1, b.total) * 100}%"></i></div></div><p class="kecil t2">${b.terkirim} terkirim, ${b.gagal} gagal, ${b.sisa} tersisa dari ${b.total} • ${tgl(b.dibuat_pada, true)}</p>${b.status === 'Berjalan' ? `<div class="aksi"><button class="t x s" data-a="hentiBlast" data-x="${e(b.id_blast)}">Hentikan</button><button class="t s" data-a="prosesBlast" data-x="${e(b.id_blast)}">Kirim batch berikutnya</button></div>` : ''}</div>`).join('')}</div></div>`;
  }
};
const aksiAdmin = (nama, pesan) => async (x, el) => { if (el) el.disabled = true; try { const j = await api(nama, { id: x, id_blast: x }, { batas: 150000 }); terimaAdmin(j); if (pesan) toast(pesan); } catch (er) { toast(er.message, true); if (el) el.disabled = false; } };
A.segarAdmin = aksiAdmin('admin.data', 'Data diperbarui.'); A.ulangNotif = aksiAdmin('notif.ulang', 'Pesan dikirim ulang. Periksa statusnya di daftar.'); A.prosesBlast = aksiAdmin('blast.proses', 'Batch diproses.'); A.hentiBlast = aksiAdmin('blast.henti', 'Blast dihentikan.');
A.lihatPesan = async id => { const x = D.admin.antrian.find(q => q.id_antrian === id), v = await dialog({ judul: 'Pesan ke ' + x.nama_penerima, batal: 'Tutup', ya: x.status === 'Gagal' ? 'Kirim ulang' : '', isi: `<div class="gelembung pra">${e(x.pesan)}</div>${x.respon && x.status === 'Gagal' ? `<div class="galat">${e(x.respon)}</div>` : ''}` }); if (v) A.ulangNotif(id); };
A.keWa = () => { S.pg = 'wa'; };
F.blast = async () => {
  const a = D.admin, ok = penerimaBlast(a).filter(bolehBlast); if (!S.bl.judul.trim() || !S.bl.pesan.trim()) return toast('Judul dan isi pesan wajib diisi.', true);
  if (!await konfirmasi(`Kirim ke ${ok.length} kontak?`, `Pesan dikirim bertahap ${S.bl.batch} pesan per menit dengan jeda ${e(a.konfig.jeda)} detik. Pesan yang sudah terkirim tidak dapat ditarik.`, 'Kirim')) return;
  try { const j = await api('blast.buat', { judul: S.bl.judul, pesan: S.bl.pesan, batch: S.bl.batch, ids: ok.map(k => k.id_kontak) }); S.bl.judul = S.bl.pesan = ''; terimaAdmin(j); toast('Blast dimulai.'); api('latar', {}, { batas: 150000 }).then(muatAdmin).catch(() => { }); } catch (er) { toast(er.message, true); }
};

/* ---------- Kontak (CRM) ---------- */
H.kontak = {
  peran: 'ADMIN', judul: () => 'Kontak', sub: 'Pengguna aplikasi masuk otomatis. Tambahkan mitra atau vendor bila perlu.', kanan: () => `<button class="t x" data-a="imporKontak">${ik('upload')}Impor</button><button class="t" data-a="kontakBaru">${ik('plus')}Tambah</button>`,
  utama() {
    return tungguAdmin(a => { const k = a.kontak, n = f => k.filter(f).length, f = [['', 'Semua', k.length], ['ada', 'WA terdaftar', n(x => x.status_wa === 'Terdaftar')], ['belum', 'Belum dicek', n(x => x.no_whatsapp && !x.status_wa)], ['tanpa', 'Tanpa nomor', n(x => !x.no_whatsapp)], ['stop', 'Berhenti', n(x => x.opt_out === 'YA')]];
      return `<div class="saring">${cariS('kkCari', 'Cari nama, nomor, email, atau tag')}${pilihS('kkSeg', 'Segmen', [['', 'Semua Segmen']].concat([...new Set(k.map(x => x.segmen))].sort().map(s => [s, s])))}</div><div class="baris antara lipat">${chip('kkF', f.map(x => [x[0], `${x[1]} (${x[2]})`]))}${n(x => x.no_whatsapp && !x.status_wa) ? `<button class="t x s" data-a="cekNomor">Deteksi nomor WA</button>` : ''}</div><div id="daftar">${this.daftar()}</div>`; });
  },
  daftar() {
    const s = { ada: x => x.status_wa === 'Terdaftar', belum: x => x.no_whatsapp && !x.status_wa, tanpa: x => !x.no_whatsapp, stop: x => x.opt_out === 'YA' }[S.kkF] || (() => true);
    return tabel({ id: 'kk', sebut: 'kontak', per: 15, baris: D.admin.kontak.filter(k => s(k) && (!S.kkSeg || k.segmen === S.kkSeg) && cocok(S.kkCari, k.nama, k.no_whatsapp, k.email, k.tag)), kunci: k => k.id_kontak, aksi: 'pilihKontak', pilih: S.kk, kolom: [{ j: 'Nama', f: k => `<b class="tebal">${e(k.nama)}</b><br><span class="kecil t2">${e(k.segmen)}${k.tag ? ' • ' + e(k.tag) : ''}</span>` }, { j: 'Status WA', f: k => k.opt_out === 'YA' ? lencana('', 'Berhenti') : lencana(k.status_wa === 'Terdaftar' ? 'hijau' : k.status_wa ? 'merah' : 'kuning', k.status_wa || 'Belum dicek') }, { j: 'WhatsApp & Email', k: 'penuh', f: k => `<span class="angka">${e(k.no_whatsapp || '–')}</span><br><span class="kecil t2">${e(k.email || 'Tanpa email')}</span>` }, { j: 'Pesan', k: 'kanan hp0', f: k => k.jumlah_pesan }] });
  },
  panel() {
    if (!D.admin || !D.admin.kontak) return ''; const k = D.admin.kontak.find(x => x.id_kontak === S.kk) || { segmen: '', sumber: 'manual' }, m = k.sumber === 'manual', d = m ? '' : 'disabled', r = S.kkR && S.kkR.id_kontak === k.id_kontak ? S.kkR.riwayat : null;
    return `<div class="baris">${tmbTutup}<h2>${k.id_kontak ? 'Rincian Kontak' : 'Tambah Kontak'}</h2></div><form class="kol" data-f="kontak" novalidate><input type="hidden" name="id_kontak" value="${e(k.id_kontak)}">${isian('nama', 'Nama', inp('nama', k.nama, d))}${isian('no_whatsapp', 'WhatsApp', inp('no_whatsapp', k.no_whatsapp, 'inputmode="tel" ' + d))}${isian('email', 'Email', inp('email', k.email, 'type="email" ' + d), m ? '' : 'Data pengguna aplikasi diubah lewat menu Pengguna.')}${isian('segmen', 'Segmen', inp('segmen', k.segmen, `placeholder="Mitra, Vendor, …" ${d}`))}${isian('tag', 'Tag', inp('tag', k.tag))}${isian('catatan', 'Catatan', `<textarea id="i-catatan" name="catatan">${e(k.catatan)}</textarea>`)}${centang('opt_out', 'Jangan kirimi blast', k.opt_out === 'YA')}<button class="t l">Simpan</button></form>
    ${k.id_kontak ? `<form class="kartu r" data-f="interaksi" novalidate><h3>Catat interaksi</h3><input type="hidden" name="id_kontak" value="${e(k.id_kontak)}"><select class="in" name="kanal" aria-label="Kanal">${opsi(['Telepon', 'WhatsApp', 'Kunjungan', 'Catatan'].map(x => [x, x]))}</select><textarea name="ringkasan" aria-label="Ringkasan" placeholder="Ringkasan…"></textarea><button class="t s">Tambah catatan</button></form><div>${r ? (r.length ? `<ul class="waktu">${r.map(x => `<li><b class="tebal">${e(x.judul)}</b><p class="kecil t2">${tgl(x.waktu, true)}</p><p class="pra kecil">${e(x.isi.slice(0, 200))}</p></li>`).join('')}</ul>` : '<p class="t2">Belum ada riwayat.</p>') : '<div class="rangka" style="height:80px"></div>'}</div>` : ''}`;
  }
};
A.kontakBaru = () => { S.kk = ''; gambar(true); bukaPanel(); };
A.pilihKontak = id => { S.kk = id; gambar(true); bukaPanel(); api('kontak.detail', { id_kontak: id }, { ulang: true }).then(j => { S.kkR = j; gambar(); }).catch(er => toast(er.message, true)); };
F.kontak = (v, f) => sibuk(f, async () => { D.admin.kontak = (await api('kontak.simpan', v)).kontak; S.kotor = false; if (!v.id_kontak) tutupPanel(); gambar(true); toast('Kontak disimpan.'); });
F.interaksi = (v, f) => sibuk(f, async () => { S.kkR = await api('kontak.catat', v); S.kotor = false; gambar(true); toast('Catatan ditambahkan.'); });
A.imporKontak = async () => { const v = await dialog({ judul: 'Impor kontak', ya: 'Impor', isi: isian('teks', 'Satu kontak per baris', '<textarea id="i-teks" name="teks" autofocus style="min-height:180px" placeholder="Nama, nomor WhatsApp, email, segmen"></textarea>', 'Kolom dipisah koma, titik koma, atau tab. Bisa ditempel langsung dari Excel.') }); if (!v || !v.teks.trim()) return; try { const j = await api('kontak.impor', v); D.admin = Object.assign(D.admin || {}, { kontak: j.kontak }); gambar(true); if (j.lewat.length) await dialog({ judul: `${j.masuk} kontak masuk, ${j.lewat.length} dilewati`, batal: 'Tutup', isi: `<ul class="t2">${j.lewat.map(x => `<li>${e(x)}</li>`).join('')}</ul>` }); else toast(`${j.masuk} kontak ditambahkan.`); } catch (er) { toast(er.message, true); } };
A.cekNomor = async (x, el) => { el.disabled = true; try { let j; do { j = await api('wa.cek'); D.admin.kontak = j.kontak; el.textContent = `Memeriksa, sisa ${j.sisa}…`; } while (j.sisa > 0); toast('Pemeriksaan nomor selesai.'); } catch (er) { toast(er.message, true); } gambar(true); };

/* ---------- Pengaturan ---------- */
H.pengaturan = {
  peran: 'ADMIN', judul: () => 'Pengaturan',
  utama() { return `${chip('pg', [['umum', 'Umum'], ['wa', 'WhatsApp'], ['log', 'Log Aktivitas'], ['migrasi', 'Migrasi Data']])}${S.pg === 'migrasi' ? this.migrasi() : tungguAdmin(a => this[S.pg](a))}`; },
  umum(a) {
    return `<div class="dua tumpuk" style="align-items:start"><form class="kartu" data-f="umum" novalidate><h2>Aplikasi</h2>${isian('nama', 'Nama aplikasi', inp('nama', D.app, 'maxlength="60"'))}${isian('url', 'Alamat aplikasi', inp('url', a.konfig.url, 'type="url" placeholder="https://"'), 'Dipakai sebagai tautan di pesan WhatsApp.')}<button class="t">Simpan</button></form><div class="kartu"><h2>Pemeriksaan saldo</h2><p class="t2">Mencocokkan pengajuan, laporan, dan mutasi. Hasil yang benar: tidak ada selisih.</p><button class="t g" data-a="periksa">${ik('activity')}Periksa sekarang</button>${S.hasilPeriksa ? (S.hasilPeriksa.jumlah ? `<div class="galat">${S.hasilPeriksa.jumlah} masalah ditemukan</div><ul class="kecil">${S.hasilPeriksa.masalah.map(x => `<li>${e(x)}</li>`).join('')}</ul>` : '<p class="pos tebal">Semua saldo cocok dengan mutasinya.</p>') : ''}</div></div>`;
  },
  wa(a) {
    const k = a.konfig;
    return `<form class="kol" style="gap:24px" data-f="wa" novalidate><div class="dua tumpuk" style="align-items:start"><div class="kartu"><div class="baris antara"><h2>WhatsApp (Fonnte)</h2>${lencana(k.adaToken ? 'hijau' : 'merah', k.adaToken ? 'Token terisi' : 'Belum terhubung')}</div>${centang('wa', 'Kirim notifikasi lewat WhatsApp', k.wa)}${isian('token', 'Token Fonnte', `<input id="i-token" name="token" type="password" autocomplete="off" placeholder="${e(k.token || 'Tempel token dari fonnte.com')}">`, 'Kosongkan bila tidak ingin mengubah token. Token disimpan di Script Properties, bukan di spreadsheet.')}<div class="dua">${isian('batch', 'Batch blast', `<select class="in" id="i-batch" name="batch">${opsi([['10', '10'], ['20', '20'], ['50', '50']], String(k.batch))}</select>`)}${isian('jeda', 'Jeda (detik)', inp('jeda', k.jeda, 'placeholder="3-8"'))}</div>${centang('email', 'Kirim juga lewat email (sesuai pilihan di bawah)', k.email)}</div>
    <div class="kartu"><h2>Uji koneksi</h2><button type="button" class="t g" data-a="cekPerangkat">Cek perangkat</button>${S.perangkat ? `<dl class="rinci"><div><dt>Nomor</dt><dd>${e(S.perangkat.nomor)}</dd></div><div><dt>Status</dt><dd>${lencana(/^connect/i.test(S.perangkat.status) ? 'hijau' : 'merah', /^connect/i.test(S.perangkat.status) ? 'Terhubung' : 'Terputus')}</dd></div><div><dt>Paket</dt><dd>${e(S.perangkat.paket)}</dd></div><div><dt>Sisa kuota</dt><dd>${e(S.perangkat.kuota)}</dd></div></dl>` : ''}${isian('nomorTes', 'Nomor tujuan tes', inp('nomorTes', D.user.no_whatsapp, 'inputmode="tel"'))}<button type="button" class="t" data-a="tesWa">${ik('send', 'k')}Kirim tes</button></div></div>
    <div class="kartu"><h2>Notifikasi otomatis</h2>${Object.keys(k.matriks).map(x => { const m = k.matriks[x]; return `<details class="petak"><summary class="baris antara lipat" style="cursor:pointer"><span class="isi"><b class="tebal">${e(m.label)}</b><br><span class="kecil t2">Penerima: ${m.ke === 'Admin' ? 'semua admin aktif' : 'staff pengaju'} • ketuk untuk mengubah pesan</span></span><span class="baris" style="gap:16px">${centang('w_' + x, 'WA', m.wa)}${centang('e_' + x, 'Email', m.email)}</span></summary><textarea name="p_${x}" aria-label="Isi pesan ${e(m.label)}" style="min-height:170px;margin-top:12px">${e(m.pesan)}</textarea></details>`; }).join('')}<p class="kecil t2">Variabel: {no} {laporan} {staff} {jenis} {nominal} {keperluan} {catatan} {saldo} {link} {nama}</p></div><button class="t" style="align-self:flex-start">Simpan pengaturan WhatsApp</button></form>`;
  },
  log(a) {
    const b = a.log.filter(x => (!S.lgG || /^GAGAL/.test(x.hasil)) && cocok(S.lgCari, x.aksi, x.referensi, x.hasil, D.nama[x.id_user]));
    return `<div class="saring">${cariS('lgCari', 'Cari aksi, referensi, atau nama')}${pilihS('lgG', 'Hasil', [['', 'Semua hasil'], ['1', 'Hanya gagal']])}<button class="t x" data-a="segarAdmin">${ik('refresh-cw', 'k')}Segarkan</button></div><div id="daftar">${tabel({ id: 'lg', sebut: 'catatan', per: 15, baris: b, kunci: x => x.waktu, kolom: [{ j: 'Aksi', f: x => `<b class="tebal">${e(x.aksi.replace(/_/g, ' '))}</b><br><span class="kecil t2">${e(x.referensi)}</span>` }, { j: 'Waktu', f: x => `<span class="kecil">${tgl(x.waktu, true)}</span>` }, { j: 'Pengguna', k: 'hp0', f: x => e(D.nama[x.id_user] || 'Sistem') }, { j: 'Hasil', k: 'penuh', f: x => `<span class="${/^GAGAL/.test(x.hasil) ? 'neg' : 'pos'}">${e(x.hasil)}</span>` }] })}</div>`;
  },
  migrasi() {
    const h = S.migrasi;
    return `<form class="kartu" data-f="migrasi" novalidate><h2>Salin dari spreadsheet lama</h2><p class="t2">Spreadsheet lama hanya dibaca dan tidak pernah diubah. Pindai dulu untuk melihat hasilnya, lalu jalankan. Aman diulang: data yang sudah ada tidak digandakan.</p>${isian('sumber', 'URL atau ID spreadsheet lama', inp('sumber', S.sumber, 'data-s="sumber" placeholder="https://docs.google.com/spreadsheets/d/…"'), 'Harus berada di akun Google yang sama dengan aplikasi ini.')}<button class="t g" style="align-self:flex-start">${ik('search', 'k')}Pindai</button></form>
    ${h ? `${h.bentrok.length ? `<div class="awas"><div><b>Ada data bentrok. Perbaiki dulu sebelum menjalankan migrasi:</b><ul class="kecil" style="font-weight:400">${h.bentrok.map(x => `<li>${e(x)}</li>`).join('')}</ul></div></div>` : ''}<div class="tbl tetap"><div class="gulir"><table><thead><tr><th>Sheet</th><th class="kanan">Baru</th><th class="kanan">Diperbarui</th><th class="kanan">Dilewati</th></tr></thead><tbody>${h.hasil.map(x => `<tr><td>${e(x.tabel)}${x.ada ? '' : ' <span class="kecil t2">(tidak ada)</span>'}</td><td class="kanan">${x.baru}</td><td class="kanan">${x.diperbarui}</td><td class="kanan">${x.dilewati}</td></tr>`).join('')}</tbody></table></div></div>${!h.jalan && !h.bentrok.length && h.hasil.some(x => x.baru + x.diperbarui) ? `<button class="t" style="align-self:flex-start" data-a="jalankanMigrasi">${ik('database', 'k')}Jalankan migrasi</button>` : h.jalan ? '<p class="pos tebal">Migrasi selesai.</p>' : ''}` : ''}`;
  }
};
F.umum = (v, f) => sibuk(f, async () => { D.app = (await api('pengaturan.simpan', v)).app; D.admin.konfig.url = v.url; S.kotor = false; gambar(true); toast('Pengaturan disimpan.'); });
F.wa = (v, f) => sibuk(f, async () => { const m = {}; Object.keys(D.admin.konfig.matriks).forEach(x => { m[x] = { wa: !!v['w_' + x], email: !!v['e_' + x], pesan: v['p_' + x] }; }); const j = await api('notif.simpan', { wa: !!v.wa, email: !!v.email, token: v.token.trim(), batch: v.batch, jeda: v.jeda.trim(), matriks: m }); D.admin.konfig = j.konfig; S.kotor = false; gambar(true); toast('Pengaturan WhatsApp disimpan.'); });
F.migrasi = (v, f) => sibuk(f, async () => { S.sumber = v.sumber; S.migrasi = await api('migrasi.jalankan', { sumber: v.sumber }, { batas: 330000 }); S.kotor = false; gambar(true); });
A.jalankanMigrasi = async (x, el) => { if (!await konfirmasi('Jalankan migrasi?', 'Data baru dari spreadsheet lama akan ditambahkan ke aplikasi ini.', 'Jalankan')) return; el.disabled = true; el.textContent = 'Menyalin data…'; try { S.migrasi = await api('migrasi.jalankan', { sumber: S.sumber, jalankan: true }, { batas: 330000 }); await sinkron(true); toast('Migrasi selesai.'); } catch (er) { toast(er.message, true); } gambar(true); };
A.periksa = async (x, el) => { el.disabled = true; try { S.hasilPeriksa = await api('sistem.periksa'); } catch (er) { toast(er.message, true); } gambar(); };
A.cekPerangkat = async (x, el) => { el.disabled = true; try { S.perangkat = (await api('wa.perangkat')).perangkat; gambar(true); } catch (er) { S.perangkat = null; toast(er.message, true); el.disabled = false; } };
A.tesWa = async (x, el) => { el.disabled = true; try { await api('wa.tes', { nomor: $('#i-nomorTes').value }); toast('Pesan tes terkirim. Periksa WhatsApp tujuan.'); } catch (er) { toast(er.message, true); } el.disabled = false; };
