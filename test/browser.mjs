/* Tes di browser sungguhan lewat Chrome DevTools Protocol.
   Jalankan: node test/browser.mjs
   Butuh Chrome / Edge / Brave terpasang. Tanpa dependensi npm. */
import { spawn, spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { setTimeout as sleep } from "node:timers/promises";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const halaman = pathToFileURL(join(root, "index.html")).href;

const kandidat = [
  process.env.CHROME_PATH,
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "C:/Program Files (x86)/Google/Chrome/Application/chrome.exe",
  "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
  "C:/Program Files/BraveSoftware/Brave-Browser/Application/brave.exe",
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  "/usr/bin/google-chrome",
  "/usr/bin/chromium",
].filter(Boolean);
const browser = kandidat.find((p) => existsSync(p));
if (!browser) {
  console.error("Chrome/Edge/Brave tidak ditemukan. Set CHROME_PATH ke path browser.");
  process.exit(2);
}
console.log(`browser: ${browser}`);

const profil = await mkdtemp(join(tmpdir(), "tes-ipk-"));
const proses = spawn(browser, [
  "--headless=new", "--disable-gpu", "--no-first-run", "--no-default-browser-check",
  "--remote-debugging-port=0", `--user-data-dir=${profil}`, "about:blank",
], { stdio: "ignore" });

let port = 0;
for (let i = 0; i < 100 && !port; i++) {
  await sleep(100);
  try { port = Number((await readFile(join(profil, "DevToolsActivePort"), "utf8")).split("\n")[0]); } catch { /* belum siap */ }
}
if (!port) { console.error("Browser tidak mau membuka port debug."); await bersihkan(); process.exit(2); }

async function bersihkan() {
  try {
    if (process.platform === "win32") spawnSync("taskkill", ["/pid", String(proses.pid), "/T", "/F"], { stdio: "ignore" });
    else proses.kill("SIGKILL");
  } catch { /* abaikan */ }
  await rm(profil, { recursive: true, force: true }).catch(() => {});
}

const daftar = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
const tab = daftar.find((t) => t.type === "page");
const ws = new WebSocket(tab.webSocketDebuggerUrl);
await new Promise((r) => (ws.onopen = r));

let id = 0;
const nunggu = new Map();
const galat = [];
let loadSelesai = null;

ws.onmessage = (e) => {
  const m = JSON.parse(e.data);
  if (m.id && nunggu.has(m.id)) return nunggu.get(m.id)(m);
  if (m.method === "Page.loadEventFired" && loadSelesai) { loadSelesai(); loadSelesai = null; }
  if (m.method === "Runtime.exceptionThrown") galat.push("exception: " + (m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text));
  if (m.method === "Runtime.consoleAPICalled" && m.params.type === "error") galat.push("console.error: " + m.params.args.map((a) => a.value ?? a.description).join(" "));
  if (m.method === "Log.entryAdded" && m.params.entry.level === "error") galat.push("log: " + m.params.entry.text);
};

const kirim = (method, params = {}) =>
  new Promise((r) => { const i = ++id; nunggu.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });

const nilai = async (expression) => {
  const r = await kirim("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true });
  if (r.result?.exceptionDetails) throw new Error(r.result.exceptionDetails.exception?.description || "eval gagal");
  return r.result?.result?.value;
};

await kirim("Page.enable");
await kirim("Runtime.enable");
await kirim("Log.enable");

async function buka() {
  const selesai = new Promise((r) => (loadSelesai = r));
  await kirim("Page.navigate", { url: halaman });
  await Promise.race([selesai, sleep(4000)]);
  await sleep(400);
}

const hasil = [];
const cek = (nama, lulus, detail = "") => hasil.push({ nama, lulus, detail });
const angka = () => `({ ipk: document.getElementById("hasil-ipk").textContent, sks: document.getElementById("hasil-sks").textContent, mutu: document.getElementById("hasil-mutu").textContent, baris: document.querySelectorAll(".baris").length, catatan: document.getElementById("catatan").textContent })`;

/* isi satu baris: pakai setter native supaya event-nya sama seperti diketik pengguna */
const isiBaris = (i, nama, sks, grade) => nilai(`(() => {
  const tr = document.querySelectorAll(".baris")[${i}];
  const input = tr.querySelector("input");
  const [selSks, selNilai] = tr.querySelectorAll("select");
  const setVal = (el, v) => {
    Object.getOwnPropertyDescriptor(el.constructor.prototype, "value").set.call(el, String(v));
    el.dispatchEvent(new Event(el.tagName === "SELECT" ? "change" : "input", { bubbles: true }));
  };
  setVal(input, ${JSON.stringify(nama)});
  setVal(selSks, ${sks});
  setVal(selNilai, ${JSON.stringify(grade)});
  return true;
})()`);

await buka();

let a = await nilai(angka());
cek("awal: satu baris, IPK belum ada", a.baris === 1 && a.ipk === "—", JSON.stringify(a));
cek("awal: catatan memberi arahan", /minimal satu/i.test(a.catatan), a.catatan);

await isiBaris(0, "Struktur Data", 3, "A");
a = await nilai(angka());
cek("input A 3 SKS -> IPK 4,00 dan 3 SKS", a.ipk === "4,00" && a.sks === "3", JSON.stringify(a));

await nilai(`document.getElementById("tambah").click()`);
a = await nilai(angka());
cek("tambah baris jadi 2", a.baris === 2, JSON.stringify(a));

await isiBaris(1, "Basis Data", 3, "B");
a = await nilai(angka());
cek("A+B 3 SKS -> IPK 3,50, total mutu 21", a.ipk === "3,50" && a.sks === "6" && a.mutu === "21", JSON.stringify(a));

await nilai(`document.querySelectorAll(".hapus")[1].click()`);
a = await nilai(angka());
cek("hapus baris -> kembali ke 1 baris dan IPK 4,00", a.baris === 1 && a.ipk === "4,00", JSON.stringify(a));

await isiBaris(0, "Struktur Data", 6, "B");
a = await nilai(angka());
cek("ubah SKS jadi 6 -> IPK 3,00", a.ipk === "3,00" && a.sks === "6", JSON.stringify(a));

await buka();
a = await nilai(angka());
cek("muat ulang: data dan hasil tetap", a.ipk === "3,00" && a.sks === "6" && a.baris === 1, JSON.stringify(a));

const tersimpan = await nilai(`(() => { const s = localStorage.getItem("kalkulator-ipk-v1"); return s ? JSON.parse(s) : null; })()`);
cek("tersimpan di localStorage", Array.isArray(tersimpan) && tersimpan[0]?.nilai === "B", JSON.stringify(tersimpan));

await nilai(`document.getElementById("kosongkan").click()`);
a = await nilai(angka());
cek("kosongkan -> satu baris kosong, IPK kembali —", a.baris === 1 && a.ipk === "—" && a.sks === "0", JSON.stringify(a));

/* layar kecil */
for (const px of [320, 360, 414, 768, 1200]) {
  await kirim("Emulation.setDeviceMetricsOverride", { width: px, height: 900, deviceScaleFactor: 1, mobile: px < 720 });
  await sleep(250);
  const r = await nilai(`(() => {
    const w = document.documentElement.clientWidth, buruk = [];
    document.querySelectorAll("body *").forEach(el => {
      const b = el.getBoundingClientRect();
      if (b.width > 0 && (b.right > w + 1 || b.left < -1)) buruk.push(el.tagName + "." + String(el.className).slice(0, 24) + " @" + Math.round(b.right) + "/" + w);
    });
    return { w, scroll: document.documentElement.scrollWidth, buruk: buruk.slice(0, 4) };
  })()`);
  cek(`tidak ada overflow horizontal @${px}px`, r.scroll <= r.w + 1 && r.buruk.length === 0, r.buruk.join(" ; ") || `scroll=${r.scroll}`);
}

for (const r of hasil) console.log(`${r.lulus ? "OK   " : "GAGAL"}  ${r.nama}${r.detail ? "  [" + r.detail + "]" : ""}`);
if (galat.length) {
  console.log("\nERROR KONSOL:");
  for (const g of [...new Set(galat)]) console.log(" - " + g);
}
const gagal = hasil.filter((r) => !r.lulus).length;
console.log(`\n${hasil.length - gagal}/${hasil.length} lulus`);

ws.close();
await bersihkan();
process.exit(gagal || galat.length ? 1 : 0);
