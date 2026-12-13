/* Perhitungan IPK — dipisah dari tampilan supaya bisa diuji tanpa browser. */
(function (global) {
  var BOBOT = { A: 4, AB: 3.5, B: 3, BC: 2.5, C: 2, D: 1, E: 0 };

  /* baris: [{ nama, sks, nilai }] — nama tidak ikut dihitung */
  function hitung(baris) {
    var sks = 0, mutu = 0, terpakai = 0, belumLengkap = 0;

    (baris || []).forEach(function (b) {
      var s = Number(b && b.sks);
      var bobot = b && BOBOT[b.nilai];
      if (!isFinite(s) || s <= 0 || bobot === undefined) { belumLengkap++; return; }
      sks += s;
      mutu += s * bobot;
      terpakai++;
    });

    return {
      sks: sks,
      mutu: Math.round(mutu * 1000) / 1000,
      ipk: sks > 0 ? Math.round((mutu / sks) * 100) / 100 : null,
      terpakai: terpakai,
      belumLengkap: belumLengkap
    };
  }

  var IPK = { BOBOT: BOBOT, hitung: hitung };
  global.IPK = IPK;
  if (typeof module !== "undefined" && module.exports) module.exports = IPK;
})(typeof window !== "undefined" ? window : globalThis);
