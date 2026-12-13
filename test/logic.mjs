/* Uji perhitungan IPK. Jalankan: node test/logic.mjs */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const sandbox = {};
new Function("globalThis", "window", readFileSync(join(root, "assets/logic.js"), "utf8"))(sandbox, sandbox);
const { BOBOT, hitung } = sandbox.IPK;

let lulus = 0;
const uji = (nama, fn) => {
  try { fn(); lulus++; console.log("OK    " + nama); }
  catch (e) { console.log("GAGAL " + nama + "\n      " + e.message);process.exitCode = 1; }
};

uji("bobot nilai sesuai skala umum", () => {
  assert.deepEqual(BOBOT, { A: 4, AB: 3.5, B: 3, BC: 2.5, C: 2, D: 1, E: 0 });
});

uji("belum ada data -> IPK null, bukan 0", () => {
  const h = hitung([]);
  assert.equal(h.ipk, null);
  assert.equal(h.sks, 0);
  assert.equal(h.terpakai, 0);
});

uji("3 SKS A + 3 SKS B = 3.50", () => {
  const h = hitung([{ sks: 3, nilai: "A" }, { sks: 3, nilai: "B" }]);
  assert.equal(h.ipk, 3.5);
  assert.equal(h.sks, 6);
  assert.equal(h.mutu, 21);
});

uji("semua E = 0, bukan null", () => {
  const h = hitung([{ sks: 2, nilai: "E" }, { sks: 4, nilai: "E" }]);
  assert.equal(h.ipk, 0);
  assert.equal(h.sks, 6);
});

uji("SKS berbobot: 2 SKS A + 3 SKS C = 2.80", () => {
  assert.equal(hitung([{ sks: 2, nilai: "A" }, { sks: 3, nilai: "C" }]).ipk, 2.8);
});

uji("pembulatan IPK 2 desimal (3.625 -> 3.63)", () => {
  assert.equal(hitung([{ sks: 3, nilai: "A" }, { sks: 1, nilai: "BC" }]).ipk, 3.63);
});

uji("baris kosong/tidak lengkap dilewati, tidak bikin IPK salah", () => {
  const h = hitung([
    { nama: "Struktur Data", sks: 3, nilai: "A" },
    { nama: "Tanpa nilai", sks: 3 },
    { nama: "SKS nol", sks: 0, nilai: "A" },
    { nama: "Nilai asing", sks: 2, nilai: "Z" },
    {},
  ]);
  assert.equal(h.ipk, 4);
  assert.equal(h.sks, 3);
  assert.equal(h.terpakai, 1);
  assert.equal(h.belumLengkap, 4);
});

uji("SKS berupa teks angka tetap dihitung", () => {
  assert.equal(hitung([{ sks: "3", nilai: "B" }]).ipk, 3);
});

uji("nama mata kuliah tidak mempengaruhi hasil", () => {
  const a = hitung([{ nama: "A", sks: 3, nilai: "B" }]);
  const b = hitung([{ nama: "B", sks: 3, nilai: "B" }]);
  assert.deepEqual(a, b);
});

uji("urutan mata kuliah tidak mengubah IPK", () => {
  const x = [{ sks: 4, nilai: "A" }, { sks: 2, nilai: "D" }, { sks: 3, nilai: "BC" }];
  const y = [x[2], x[0], x[1]];
  assert.equal(hitung(x).ipk, hitung(y).ipk);
});

uji("IPK tidak pernah melebihi 4 atau di bawah 0", () => {
  assert.equal(hitung([{ sks: 1, nilai: "A" }]).ipk, 4);
  assert.equal(hitung([{ sks: 1, nilai: "E" }]).ipk, 0);
});

console.log(`\n${lulus}/11 lulus`);
process.exit(process.exitCode ? 1 : 0);
