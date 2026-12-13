# Kalkulator IPK

Kalkulator indeks prestasi semester yang berjalan sepenuhnya di browser. Masukkan mata kuliah,
SKS, dan nilai — IPK langsung dihitung, tersimpan otomatis, tidak ada data yang dikirim ke server.

**Demo:** https://sulthonshobrie.github.io/kalkulator-ipk/

## Kenapa ada

Menghitung IPK di spreadsheet gampang salah: kolom bobot nilai harus ditulis manual, rumusnya
mudah rusak saat baris ditambah, dan hasilnya tidak tersimpan. Alat ini memisahkan perhitungan dari
tampilan, lalu menguji perhitungannya secara terpisah.

## Keputusan teknis

| Pilihan | Alasan |
|---|---|
| HTML + CSS + JS murni | Bisa dibuka dari file, gratis di GitHub Pages, tanpa build step |
| Perhitungan dipisah ke `assets/logic.js` | Bisa diuji tanpa browser; tampilan hanya membaca hasil |
| `null` saat belum ada data, bukan `0` | IPK 0 berarti "semua nilai E", bukan "belum diisi" |
| Baris dengan nilai kosong dilewati | Menambah baris baru tidak menurunkan IPK yang sudah benar |
| `localStorage`, bukan server | Tanpa akun, tanpa biaya, tanpa data pribadi yang dikumpulkan |
| Data divalidasi ulang saat dimuat | Isi localStorage bisa rusak atau diedit orang lain; tidak dipercaya mentah |

## Pengujian

```bash
node test/logic.mjs     # 11 pemeriksaan perhitungan, tanpa browser
node test/browser.mjs   # 15 pemeriksaan perilaku di browser sungguhan
```

`test/logic.mjs` menguji bobot nilai, pembobotan SKS, pembulatan dua desimal, baris tidak lengkap,
SKS berupa teks, dan batas IPK 0–4.

`test/browser.mjs` membuka Chrome/Edge/Brave sendiri lewat DevTools Protocol (tanpa dependensi npm),
lalu memeriksa: IPK awal kosong bukan nol, tambah/hapus baris, perubahan SKS, data bertahan setelah
muat ulang, tombol kosongkan, dan tidak ada overflow horizontal di 320–1200px.

Tes ini menemukan satu bug nyata: baris baru dulu otomatis bernilai `B`, sehingga halaman langsung
menampilkan IPK 3,00 padahal belum ada yang diisi.

## Struktur

```
index.html        tampilan
assets/logic.js   perhitungan IPK (murni, bisa diuji)
assets/app.js     kelola baris, simpan, tampilkan
assets/style.css  tampilan
test/logic.mjs    uji perhitungan
test/browser.mjs  uji perilaku di browser
```

## Catatan

Skalanya A/AB/B/BC/C/D/E (4 sampai 0), yang paling umum di kampus Indonesia. Kalau kampusmu memakai
skala lain, ubah tabel `BOBOT` di `assets/logic.js` — perhitungan dan uji membaca dari situ.

Lisensi MIT — lihat [LICENSE](LICENSE).
