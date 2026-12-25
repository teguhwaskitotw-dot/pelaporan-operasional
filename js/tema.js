/* Dijalankan sebelum halaman digambar agar tema tidak berkedip. */
(function () {
  var t = null; try { t = localStorage.getItem('po_tema'); } catch (e) { }
  if (t === 'gelap') document.documentElement.classList.add('gelap');
})();
