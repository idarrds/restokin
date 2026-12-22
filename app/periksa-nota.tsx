"use client";

import { useRef, useState, useTransition } from "react";
import { bacaNota, putuskanNota } from "./nota-actions";
import {
  catatan, gabung, jumlahSelisih, manual, totalBayar, totalPesan,
  type Asing, type BarisNota, type BarisPesan,
} from "@/lib/nota-hitung";

const rupiah = (n: number) => "Rp " + n.toLocaleString("id-ID");
const MAKS_BYTE = 600_000;
const kolomAngka =
  "rounded border border-garis bg-white px-2 py-1 text-right font-mono text-sm";

function keBase64(blob: Blob): Promise<string> {
  return new Promise((selesai, gagal) => {
    const baca = new FileReader();
    baca.onload = () => selesai(String(baca.result).split(",")[1] ?? "");
    baca.onerror = () => gagal(baca.error);
    baca.readAsDataURL(blob);
  });
}

// Foto ponsel bisa beberapa MB. Diperkecil dulu supaya cepat dikirim dan dibaca.
async function perkecil(file: File): Promise<{ data: string; mime: "image/jpeg" }> {
  const gambar = await createImageBitmap(file);
  for (const sisi of [1600, 1280, 1024]) {
    const skala = Math.min(1, sisi / Math.max(gambar.width, gambar.height));
    const kanvas = document.createElement("canvas");
    kanvas.width = Math.round(gambar.width * skala);
    kanvas.height = Math.round(gambar.height * skala);
    const g = kanvas.getContext("2d")!;
    g.fillStyle = "#fff";
    g.fillRect(0, 0, kanvas.width, kanvas.height);
    g.drawImage(gambar, 0, 0, kanvas.width, kanvas.height);
    for (const mutu of [0.8, 0.6]) {
      const blob = await new Promise<Blob | null>((r) => kanvas.toBlob(r, "image/jpeg", mutu));
      if (blob && blob.size <= MAKS_BYTE) return { data: await keBase64(blob), mime: "image/jpeg" };
    }
  }
  throw new Error("foto terlalu besar");
}

export default function PeriksaNota({
  pesananId, pemasok, pesan,
}: { pesananId: string; pemasok: string; pesan: BarisPesan[] }) {
  const [tahap, setTahap] = useState<"awal" | "tabel">("awal");
  const [baris, setBaris] = useState<BarisNota[]>([]);
  const [asing, setAsing] = useState<Asing[]>([]);
  const [log, setLog] = useState<string[]>([]);
  const [galat, setGalat] = useState("");
  const [selesai, setSelesai] = useState("");
  const [bekerja, mulai] = useTransition();
  const berkas = useRef<HTMLInputElement>(null);

  const bayar = totalBayar(baris);
  const selisih = bayar - totalPesan(pesan);

  function bacaFoto() {
    const file = berkas.current?.files?.[0];
    if (!file) {
      setGalat("Pilih foto nota dulu.");
      return;
    }
    setGalat("");
    mulai(async () => {
      try {
        const foto = await perkecil(file);
        const r = await bacaNota({ pesananId, pemasok, gambar: foto.data, mime: foto.mime });
        if (!r.ok) {
          setGalat(r.pesan);
          return;
        }
        const hasil = gabung(pesan, r.terbaca);
        setBaris(hasil);
        setAsing(r.asing);
        setLog([
          `baca_nota — ${hasil.filter((b) => b.terbaca).length} dari ${hasil.length} barang terbaca`,
          `cocokkan_nota — ${jumlahSelisih(hasil)} baris perlu diperiksa`,
        ]);
        setTahap("tabel");
      } catch {
        setGalat("Foto gagal diproses. Coba foto lain.");
      }
    });
  }

  function isiManual() {
    setGalat("");
    setBaris(manual(pesan));
    setAsing([]);
    setLog(["isi_manual — jumlah diterima dan harga diisi pemilik"]);
    setTahap("tabel");
  }

  function ubah(nama: string, bagian: Partial<BarisNota>) {
    setBaris((b) => b.map((x) => (x.nama === nama ? { ...x, ...bagian, terbaca: true } : x)));
  }

  function putuskan(keputusan: "bayar" | "tahan") {
    setGalat("");
    mulai(async () => {
      const r = await putuskanNota({
        pesananId, pemasok, keputusan,
        baris: baris.map((b) => ({ nama: b.nama, diterima: b.diterima, hargaNota: b.hargaNota })),
        totalDilihat: bayar,
      });
      if (r.ok) setSelesai(r.pesan);
      else setGalat(r.pesan);
    });
  }

  if (selesai) {
    return <p role="status" className="rounded-md border border-hijau/40 bg-hijau/10 p-3 text-sm font-semibold text-hijau">{selesai}</p>;
  }

  if (tahap === "awal") {
    return (
      <div className="space-y-3 text-sm">
        <label className="block font-semibold">
          Foto nota dari {pemasok}
          <input ref={berkas} type="file" accept="image/*"
            className="mt-1 block w-full rounded-md border border-garis bg-white p-2 text-sm font-normal" />
        </label>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={bacaFoto} disabled={bekerja}
            className="rounded-md bg-tinta px-4 py-2 font-semibold text-white hover:bg-tinta/90 disabled:opacity-60">
            {bekerja ? "Agen membaca nota..." : "Baca Nota"}
          </button>
          <button type="button" onClick={isiManual} disabled={bekerja}
            className="rounded-md border border-garis bg-white px-4 py-2 font-semibold hover:bg-panel disabled:opacity-60">
            Isi manual tanpa foto
          </button>
        </div>
        <p className="text-xs text-tinta/60">Foto dikirim ke Gemini untuk dibaca dan tidak disimpan di aplikasi ini.</p>
        {galat && <p role="alert" className="text-merah">{galat}</p>}
      </div>
    );
  }

  return (
    <div className="rounded-lg border border-dashed border-tinta/30 bg-white p-4 text-sm">
      <span className="inline-block rounded border border-tinta/60 px-2 py-0.5 font-mono text-[11px] font-semibold tracking-wide">
        GERBANG PERSETUJUAN 2 · PEMBAYARAN
      </span>

      <div className="mt-3 rounded-md border border-garis bg-panel p-3 font-mono text-[13px]">
        {log.map((l) => (
          <p key={l} className="flex gap-2"><span className="text-hijau">[✓]</span><span>{l}</span></p>
        ))}
      </div>

      <div className="mt-3 overflow-x-auto">
        <table className="w-full min-w-[560px]">
          <thead>
            <tr className="text-left text-xs text-tinta/70">
              <th scope="col" className="py-2 pr-2 font-medium">Barang</th>
              <th scope="col" className="px-2 py-2 text-right font-medium">Dipesan</th>
              <th scope="col" className="px-2 py-2 text-right font-medium">Diterima</th>
              <th scope="col" className="px-2 py-2 text-right font-medium">Harga/kemasan</th>
              <th scope="col" className="py-2 pl-2 text-right font-medium">Subtotal</th>
            </tr>
          </thead>
          <tbody>
            {baris.map((b) => (
              <tr key={b.nama} className="border-t border-garis align-top">
                <th scope="row" className="py-3 pr-2 text-left font-semibold">
                  {b.nama}
                  {catatan(b).map((c) => (
                    <span key={c.teks} className={`block text-xs font-normal ${
                      c.tingkat === "awas" ? "text-merah" : c.tingkat === "ok" ? "text-hijau" : "text-emas"
                    }`}>{c.teks}</span>
                  ))}
                </th>
                <td className="whitespace-nowrap px-2 py-3 text-right font-mono">{b.dipesan} {b.kemasan}</td>
                <td className="px-2 py-3 text-right">
                  <input type="number" min={0} max={10000} value={b.diterima} aria-label={`Diterima ${b.nama}`}
                    onChange={(e) => ubah(b.nama, { diterima: Math.min(10000, Math.max(0, Math.floor(Number(e.target.value) || 0))) })}
                    className={`${kolomAngka} w-20`} />
                </td>
                <td className="px-2 py-3 text-right">
                  <input type="number" min={0} step={1000} value={b.hargaNota} aria-label={`Harga ${b.nama}`}
                    onChange={(e) => ubah(b.nama, { hargaNota: Math.min(10_000_000, Math.max(0, Math.floor(Number(e.target.value) || 0))) })}
                    className={`${kolomAngka} w-32`} />
                </td>
                <td className="whitespace-nowrap py-3 pl-2 text-right font-mono">{rupiah(b.diterima * b.hargaNota)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {asing.length > 0 && (
        <p className="mt-2 text-xs text-emas">
          Ada di nota tapi tidak dipesan (tidak ikut dibayar): {asing.map((a) => `${a.nama}${a.jumlah ? ` (${a.jumlah})` : ""}`).join(", ")}.
        </p>
      )}

      <dl className="mt-3 space-y-2 border-t border-dashed border-tinta/30 pt-3">
        <div className="flex justify-between text-tinta/70">
          <dt>Total sesuai pesanan</dt><dd className="font-mono">{rupiah(totalPesan(pesan))}</dd>
        </div>
        <div className="flex justify-between text-base font-bold">
          <dt>Total yang dibayar</dt><dd className="font-mono">{rupiah(bayar)}</dd>
        </div>
        <div className={`flex justify-between ${selisih > 0 ? "text-merah" : "text-hijau"}`}>
          <dt>{selisih > 0 ? "Lebih mahal dari pesanan" : "Selisih dari pesanan"}</dt>
          <dd className="font-mono">{selisih > 0 ? "+" : selisih < 0 ? "−" : ""}{rupiah(Math.abs(selisih))}</dd>
        </div>
      </dl>

      {galat && <p role="alert" className="mt-3 text-merah">{galat}</p>}

      <div className="mt-4 space-y-2">
        <button type="button" onClick={() => putuskan("bayar")} disabled={bekerja || bayar === 0}
          className="w-full rounded-md bg-tinta px-4 py-3 font-semibold text-white hover:bg-tinta/90 disabled:opacity-40">
          {bekerja ? "Menyimpan..." : `Setujui Pembayaran ${rupiah(bayar)}`}
        </button>
        <button type="button" onClick={() => putuskan("tahan")} disabled={bekerja}
          className="w-full rounded-md border border-garis bg-white px-4 py-3 font-semibold hover:bg-panel disabled:opacity-40">
          Tahan Pembayaran
        </button>
        <p className="pt-1 text-xs text-tinta/60">
          Menyetujui mencatat pembayaran (simulasi) dan menambah stok sesuai barang diterima.
          Menahan tetap menambah stok, tetapi tagihan belum dibayar.
        </p>
      </div>
    </div>
  );
}