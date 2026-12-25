/* ekspor.js — unduh Excel (.xlsx dibuat langsung di browser) dan PDF rekap (pustaka dimuat saat dibutuhkan). */
'use strict';
function unduh(blob, nama) { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = nama; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 10000); }
function zip(berkas) {
  const tb = zip.t || (zip.t = Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xEDB88320 ^ (n >>> 1) : n >>> 1; return n >>> 0; })), en = new TextEncoder(), isi = [], pusat = []; let pos = 0;
  const le = (...a) => { const o = []; a.forEach(([v, n]) => { for (let i = 0; i < n; i++) o.push((v / Math.pow(256, i)) & 255); }); return new Uint8Array(o); };
  berkas.forEach(([nama, teks]) => {
    const n = en.encode(nama), d = en.encode(teks); let c = 0xFFFFFFFF; for (const b of d) c = tb[(c ^ b) & 255] ^ (c >>> 8); c = (c ^ 0xFFFFFFFF) >>> 0;
    const umum = [[20, 2], [0x800, 2], [0, 2], [0, 2], [0x21, 2], [c, 4], [d.length, 4], [d.length, 4], [n.length, 2], [0, 2]];
    isi.push(le([0x04034b50, 4], ...umum), n, d); pusat.push(le([0x02014b50, 4], [20, 2], ...umum, [0, 2], [0, 2], [0, 2], [0, 4], [pos, 4]), n); pos += 30 + n.length + d.length;
  });
  const u = pusat.reduce((a, b) => a + b.length, 0);
  return new Blob([...isi, ...pusat, le([0x06054b50, 4], [0, 2], [0, 2], [berkas.length, 2], [berkas.length, 2], [u, 4], [pos, 4], [0, 2])], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
}
/* sheets: [{nama, kolom:[[judul, lebar]], baris:[[nilai]]}] — teks ditulis sebagai teks, tidak pernah sebagai rumus. */
function buatXlsx(sheets) {
  const x = v => e(String(v == null ? '' : v).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '')), kol = i => (i > 25 ? String.fromCharCode(64 + Math.floor(i / 26)) : '') + String.fromCharCode(65 + i % 26), K = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>', M = 'http://schemas.openxmlformats.org/', R = M + 'officeDocument/2006/relationships';
  const sel = (v, r, c, g) => typeof v === 'number' ? `<c r="${kol(c)}${r}" s="2"><v>${v}</v></c>` : `<c r="${kol(c)}${r}" s="${g}" t="inlineStr"><is><t xml:space="preserve">${x(v)}</t></is></c>`;
  const hal = s => `${K}<worksheet xmlns="${M}spreadsheetml/2006/main"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols>${s.kolom.map((k, i) => `<col min="${i + 1}" max="${i + 1}" width="${k[1]}" customWidth="1"/>`).join('')}</cols><sheetData><row r="1">${s.kolom.map((k, i) => sel(k[0], 1, i, 1)).join('')}</row>${s.baris.map((b, r) => `<row r="${r + 2}">${b.map((v, i) => sel(v, r + 2, i, 0)).join('')}</row>`).join('')}</sheetData>${s.baris.length ? `<autoFilter ref="A1:${kol(s.kolom.length - 1)}${s.baris.length + 1}"/>` : ''}</worksheet>`;
  return zip([
    ['[Content_Types].xml', `${K}<Types xmlns="${M}package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>${sheets.map((s, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('')}</Types>`],
    ['_rels/.rels', `${K}<Relationships xmlns="${M}package/2006/relationships"><Relationship Id="rId1" Type="${R}/officeDocument" Target="xl/workbook.xml"/></Relationships>`],
    ['xl/workbook.xml', `${K}<workbook xmlns="${M}spreadsheetml/2006/main" xmlns:r="${R}"><sheets>${sheets.map((s, i) => `<sheet name="${x(s.nama)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('')}</sheets></workbook>`],
    ['xl/_rels/workbook.xml.rels', `${K}<Relationships xmlns="${M}package/2006/relationships">${sheets.map((s, i) => `<Relationship Id="rId${i + 1}" Type="${R}/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join('')}<Relationship Id="rId99" Type="${R}/styles" Target="styles.xml"/></Relationships>`],
    ['xl/styles.xml', `${K}<styleSheet xmlns="${M}spreadsheetml/2006/main"><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF14121F"/></patternFill></fill></fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf/></cellStyleXfs><cellXfs count="3"><xf xfId="0"/><xf xfId="0" fontId="1" fillId="2" applyFont="1" applyFill="1"/><xf xfId="0" numFmtId="3" applyNumberFormat="1"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`],
    ...sheets.map((s, i) => [`xl/worksheets/sheet${i + 1}.xml`, hal(s)])]);
}
function eksporExcel(rows) {
  const lp = rows.flatMap(p => laporanPj(p.id_pengajuan)), jam = s => s ? s.slice(0, 16) : '';
  unduh(buatXlsx([
    { nama: 'Pengajuan', kolom: [['No. Pengajuan', 18], ['Tanggal', 17], ['Staff', 22], ['Jenis', 13], ['Kategori', 20], ['Keperluan', 40], ['Objek Sewa', 22], ['Mulai Sewa', 12], ['Akhir Sewa', 12], ['Nominal', 15], ['Terpakai', 15], ['Selisih', 15], ['Status', 12], ['Status Laporan', 18], ['Catatan Admin', 30], ['Diputuskan Oleh', 18], ['Diputuskan Pada', 17]],
      baris: rows.map(p => { const l = laporanPj(p.id_pengajuan).length, pk = terpakai(p.id_pengajuan); return [p.id_pengajuan, jam(p.tanggal_pengajuan), D.nama[p.id_user] || '', NAMA_JENIS[p.jenis], kategori(p.id_kategori).nama_kategori, p.keperluan, p.objek_sewa, p.mulai_sewa, p.akhir_sewa, p.nominal, l ? pk : '', l ? p.nominal - pk : '', NAMA_STATUS[p.status], p.status === 'DISETUJUI' ? (l && p.status_laporan === 'BELUM' ? 'Dilaporkan Sebagian' : NAMA_STATUS[p.status_laporan]) : '', p.catatan_admin, D.nama[p.diputuskan_oleh] || '', jam(p.diputuskan_pada)]; }) },
    { nama: 'Laporan', kolom: [['No. Laporan', 18], ['No. Pengajuan', 18], ['Tanggal', 17], ['Staff', 22], ['Jenis', 13], ['Dana Disetujui', 16], ['Total Terpakai', 16], ['Selisih', 15], ['Keterangan', 44], ['Jumlah Bukti', 13]],
      baris: lp.map(l => [l.id_laporan, l.id_pengajuan, jam(l.tanggal_laporan), D.nama[l.id_user] || '', NAMA_JENIS[l.jenis], l.nominal_pengajuan, l.total_terpakai, l.selisih, l.keterangan, l.jumlah_bukti]) }
  ]), `Data Pelaporan ${hariIni()}.xlsx`);
}
/* Rekap satu bulan per staff per jenis saldo. */
function rekapBulan(bln, staff) {
  const ids = staff ? [staff] : D.user.peran === 'ADMIN' ? D.users.filter(u => u.peran === 'STAFF' || saldo(u.id_user).OPERASIONAL || saldo(u.id_user).SEWA).map(u => u.id_user) : [D.user.id_user], out = [];
  ids.forEach(id => ['OPERASIONAL', 'SEWA'].forEach(j => { let awal = (D.saldoAwal[id] || {})[j] || 0, masuk = 0, keluar = 0; D.mutasi.forEach(m => { if (m.id_user !== id || m.jenis_saldo !== j) return; const b = m.waktu.slice(0, 7); if (b < bln) awal += m.masuk - m.keluar; else if (b === bln) { masuk += m.masuk; keluar += m.keluar; } }); out.push({ id, nama: D.nama[id] || '', jenis: j, awal, masuk, keluar, akhir: awal + masuk - keluar }); }));
  return out;
}
const muatSkrip = s => new Promise((a, b) => { const x = document.createElement('script'); x.src = s; x.onload = a; x.onerror = () => b(new Error('Pustaka PDF gagal dimuat. Periksa koneksi internet.')); document.head.append(x); });
async function eksporPdf(bln, staff) {
  if (!window.jspdf) { await muatSkrip('vendor/jspdf.umd.min.js'); await muatSkrip('vendor/jspdf.plugin.autotable.min.js'); }
  const doc = new jspdf.jsPDF({ unit: 'mm', format: 'a4' }), r = rekapBulan(bln, staff), f = n => (n < 0 ? '-' : '') + 'Rp' + ribu(n), aman = s => String(s).replace(/[^\x20-\x7E\u00A0-\u00FF]/g, ' ');
  doc.setFont('helvetica', 'bold').setFontSize(16).text('Rekap Bulanan Dana', 14, 18);
  doc.setFont('helvetica', 'normal').setFontSize(10).setTextColor(107).text([aman(D.app) + '  |  ' + bulan(bln) + (staff ? '  |  ' + aman(D.nama[staff]) : ''), 'Dibuat ' + tgl(hariIni()) + ' oleh ' + aman(D.user.nama)], 14, 25);
  const gaya = { styles: { font: 'helvetica', fontSize: 9, cellPadding: 2.4, lineColor: [238, 238, 241], lineWidth: .1 }, headStyles: { fillColor: [20, 18, 31], textColor: 255 }, footStyles: { fillColor: [244, 242, 243], textColor: 20 }, margin: { left: 14, right: 14 } }, kn = i => Object.fromEntries(i.map(k => [k, { halign: 'right' }]));
  const jml = j => { const x = r.filter(b => b.jenis === j), s = k => x.reduce((a, b) => a + b[k], 0); return ['Total', NAMA_JENIS[j], f(s('awal')), f(s('masuk')), f(s('keluar')), f(s('akhir'))]; };
  doc.autoTable({ ...gaya, startY: 34, head: [['Staff', 'Jenis Saldo', 'Saldo Awal', 'Dana Masuk', 'Terpakai', 'Saldo Akhir']], body: r.map(b => [aman(b.nama), NAMA_JENIS[b.jenis], f(b.awal), f(b.masuk), f(b.keluar), f(b.akhir)]), foot: r.length > 2 ? [jml('OPERASIONAL'), jml('SEWA')] : [], showFoot: 'lastPage', columnStyles: kn([2, 3, 4, 5]), didParseCell: c => { if (c.section !== 'body' && c.column.index > 1) c.cell.styles.halign = 'right'; if (c.section === 'body' && /^-/.test(c.cell.raw)) c.cell.styles.textColor = [192, 57, 43]; } });
  const ids = new Set(r.map(b => b.id)), mt = D.mutasi.filter(m => m.waktu.slice(0, 7) === bln && ids.has(m.id_user)).sort((a, b) => a.waktu < b.waktu ? -1 : 1);
  if (mt.length) { let y = doc.lastAutoTable.finalY + 12; if (y > 260) { doc.addPage(); y = 18; } doc.setFont('helvetica', 'bold').setFontSize(12).setTextColor(20).text('Rincian Mutasi', 14, y); doc.autoTable({ ...gaya, startY: y + 4, head: [['Tanggal', 'Staff', 'Jenis', 'Referensi', 'Masuk', 'Keluar']], body: mt.map(m => [tgl(m.waktu), aman(D.nama[m.id_user] || ''), NAMA_JENIS[m.jenis_saldo], m.referensi, m.masuk ? f(m.masuk) : '-', m.keluar ? f(m.keluar) : '-']), columnStyles: kn([4, 5]), didParseCell: c => { if (c.section === 'head' && c.column.index > 3) c.cell.styles.halign = 'right'; } }); }
  const n = doc.getNumberOfPages(); for (let i = 1; i <= n; i++) { doc.setPage(i); doc.setFont('helvetica', 'normal').setFontSize(8).setTextColor(107).text(`Halaman ${i} dari ${n}`, 196, 290, { align: 'right' }); }
  unduh(doc.output('blob'), `Rekap ${bulan(bln)}${staff ? ' ' + aman(D.nama[staff]).replace(/[^\w -]/g, '') : ''}.pdf`);
}
