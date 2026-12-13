/* Tampilan: kelola baris, simpan di browser, tampilkan hasil. */
(function () {
  var SIMPAN = "kalkulator-ipk-v1";
  var PILIHAN_NILAI = Object.keys(window.IPK.BOBOT);
  var PILIHAN_SKS = [1, 2, 3, 4, 5, 6];

  var isi = document.getElementById("baris");
  var hasilIpk = document.getElementById("hasil-ipk");
  var hasilSks = document.getElementById("hasil-sks");
  var hasilMutu = document.getElementById("hasil-mutu");
  var catatan = document.getElementById("catatan");

  var data = muat();
  if (!data.length) data = [{ nama: "", sks: 3, nilai: "" }];

  function muat() {
    try {
      var isiSimpan = JSON.parse(localStorage.getItem(SIMPAN) || "[]");
      return Array.isArray(isiSimpan) ? isiSimpan.map(rapikan) : [];
    } catch (e) {
      return [];
    }
  }

  function rapikan(b) {
    return {
      nama: String((b && b.nama) || "").slice(0, 80),
      sks: PILIHAN_SKS.indexOf(Number(b && b.sks)) >= 0 ? Number(b.sks) : 3,
      nilai: PILIHAN_NILAI.indexOf(b && b.nilai) >= 0 ? b.nilai : ""
    };
  }

  function simpan() {
    try {
      localStorage.setItem(SIMPAN, JSON.stringify(data));
    } catch (e) {
      /* mode privat / kuota penuh: situs tetap jalan tanpa simpan */
    }
  }

  var baris = [];   // elemen <tr> per indeks, dipakai untuk fokus setelah hapus

  function buatBaris(b, posisi) {
    var tr = document.createElement("tr");
    tr.className = "baris";

    var tdNama = document.createElement("td");
    tdNama.className = "sel-nama";
    var nama = document.createElement("input");
    nama.type = "text";
    nama.value = b.nama;
    nama.placeholder = "Nama mata kuliah";
    nama.setAttribute("aria-label", "Nama mata kuliah baris " + (posisi + 1));
    nama.autocomplete = "off";
    nama.addEventListener("input", function () {
      data[posisi].nama = nama.value.slice(0, 80);
      simpan();
    });
    tdNama.appendChild(nama);

    var tdSks = document.createElement("td");
    var sks = document.createElement("select");
    sks.setAttribute("aria-label", "SKS baris " + (posisi + 1));
    PILIHAN_SKS.forEach(function (n) {
      var o = document.createElement("option");
      o.value = String(n);
      o.textContent = n + " SKS";
      if (n === b.sks) o.selected = true;
      sks.appendChild(o);
    });
    sks.addEventListener("change", function () {
      data[posisi].sks = Number(sks.value);
      simpan();
      tampilHasil();
    });
    tdSks.appendChild(sks);

    var tdNilai = document.createElement("td");
    var nilai = document.createElement("select");
    nilai.setAttribute("aria-label", "Nilai baris " + (posisi + 1));
    var kosong = document.createElement("option");
    kosong.value = "";
    kosong.textContent = "Pilih nilai";
    nilai.appendChild(kosong);
    PILIHAN_NILAI.forEach(function (n) {
      var o = document.createElement("option");
      o.value = n;
      o.textContent = n + " (" + String(window.IPK.BOBOT[n]).replace(".", ",") + ")";
      if (n === b.nilai) o.selected = true;
      nilai.appendChild(o);
    });
    nilai.addEventListener("change", function () {
      data[posisi].nilai = nilai.value;
      simpan();
      tampilHasil();
    });
    tdNilai.appendChild(nilai);

    var tdHapus = document.createElement("td");
    tdHapus.className = "sel-hapus";
    var hapus = document.createElement("button");
    hapus.type = "button";
    hapus.className = "hapus";
    hapus.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>';
    hapus.setAttribute("aria-label", "Hapus baris " + (posisi + 1));
    hapus.addEventListener("click", function () { hapusBaris(posisi); });
    tdHapus.appendChild(hapus);

    tr.appendChild(tdNama);
    tr.appendChild(tdSks);
    tr.appendChild(tdNilai);
    tr.appendChild(tdHapus);
    return tr;
  }

  function render() {
    isi.innerHTML = "";
    baris = data.map(function (b, i) {
      var tr = buatBaris(b, i);
      isi.appendChild(tr);
      return tr;
    });
    tampilHasil();
  }

  function tambah() {
    data.push({ nama: "", sks: 3, nilai: "" });
    simpan();
    render();
    var terakhir = baris[baris.length - 1];
    if (terakhir) terakhir.querySelector("input").focus();
  }

  function hapusBaris(i) {
    if (data.length <= 1) { data[0] = { nama: "", sks: 3, nilai: "" }; }
    else { data.splice(i, 1); }
    simpan();
    render();
    var sasaran = baris[Math.min(i, baris.length - 1)];
    if (sasaran) sasaran.querySelector("input").focus();
  }

  function kosongkan() {
    data = [{ nama: "", sks: 3, nilai: "" }];
    simpan();
    render();
    isi.querySelector("input").focus();
  }

  function angka(n, desimal) {
    return n.toLocaleString("id-ID", { minimumFractionDigits: desimal, maximumFractionDigits: desimal });
  }

  function tampilHasil() {
    var h = window.IPK.hitung(data);
    hasilIpk.textContent = h.ipk === null ? "\u2014" : angka(h.ipk, 2);
    hasilIpk.classList.toggle("kosong", h.ipk === null);
    hasilSks.textContent = angka(h.sks, 0);
    hasilMutu.textContent = angka(h.mutu, h.mutu % 1 === 0 ? 0 : 2);

    if (h.ipk === null) {
      catatan.textContent = "Isi minimal satu mata kuliah untuk melihat IPK.";
    } else if (h.belumLengkap > 0) {
      catatan.textContent = h.terpakai + " mata kuliah dihitung, " + h.belumLengkap + " baris belum lengkap.";
    } else {
      catatan.textContent = h.terpakai + " mata kuliah dihitung.";
    }
  }

  document.getElementById("tambah").addEventListener("click", tambah);
  document.getElementById("kosongkan").addEventListener("click", kosongkan);

  render();
})();

