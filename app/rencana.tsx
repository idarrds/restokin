"use client";

import { useState, useTransition } from "react";
import { simpanPesanan } from "./actions";
import { buatRencana, type Barang } from "@/lib/plan";

const rupiah = (n: number) => "Rp" + n.toLocaleString("id-ID");

export default function Rencana({ barang }: { barang: Barang[] }) {
  const [hari, setHari] = useState("7");
  const [anggaran, setAnggaran] = useState("3000000");
  const [ubahan, setUbahan] = useState<Record<string, number>>({});
  const [status, setStatus] = useState<"draf" | "disetujui" | "ditolak">("draf");
  const [galat, setGalat] = useState("");
  const [menyimpan, mulai] = useTransition();

  const valid = Number(hari) > 0 && Number(anggaran) > 0;
  const baris = (valid ? buatRencana(barang, Number(anggaran), Number(hari)).baris : []).map((b) => {
    const jumlah = ubahan[b.nama] ?? b.dibeli;
    return { ...b, jumlah, subtotal: jumlah * b.harga };
  });
  const total = baris.reduce((t, b) => t + b.subtotal, 0);
  const lewat = total > Number(anggaran);
  const terkunci = status !== "draf";
  const kolom = "mt-1 block w-full border border-[#1D2A57]/40 bg-white p-2 disabled:opacity-60";

  function ulang() {
    setUbahan({});
    setStatus("draf");
    setGalat("");
  }

  function putuskan(keputusan: "disetujui" | "ditolak") {
    setGalat("");
    mulai(async () => {
      const pesan = await simpanPesanan({
        hari: Number(hari),
        anggaran: Number(anggaran),
        status: keputusan,
        jumlah: Object.fromEntries(baris.map((b) => [b.nama, b.jumlah])),
        totalDilihat: total,
      });
      if (pesan) setGalat(pesan);
      else setStatus(keputusan);
    });
  }

  return (
    <section className="mt-10">
      <h2 className="text-xl font-bold">Rencana belanja</h2>
      <div className="my-4 grid grid-cols-2 gap-4">
        <label>Stok untuk berapa hari
          <input type="number" min="1" value={hari} disabled={terkunci}
            onChange={(e) => { setHari(e.target.value); ulang(); }} className={kolom} />
        </label>
        <label>Anggaran (Rp)
          <input type="number" min="0" value={anggaran} disabled={terkunci}
            onChange={(e) => { setAnggaran(e.target.value); ulang(); }} className={kolom} />
        </label>
      </div>
      {!valid ? (
        <p>Isi jumlah hari dan anggaran lebih dari nol.</p>
      ) : (
        <>
          <table className="w-full tabular-nums">
            <thead>
              <tr className="border-b-2 border-[#1D2A57] text-left">
                <th className="py-2">Barang</th>
                <th className="py-2 text-right">Jumlah beli</th>
                <th className="py-2 text-right">Subtotal</th>
              </tr>
            </thead>
            <tbody>
              {baris.map((b) => (
                <tr key={b.nama} className="border-b border-[#1D2A57]/15">
                  <td className="py-3">{b.nama}
                    <span className="block text-sm">butuh {b.diminta} {b.kemasan}</span>
                  </td>
                  <td className="py-3 text-right">
                    <input type="number" min="0" value={b.jumlah} disabled={terkunci}
                      aria-label={`Jumlah ${b.nama}`}
                      onChange={(e) => setUbahan({ ...ubahan, [b.nama]: Math.max(0, Math.floor(Number(e.target.value))) })}
                      className="w-20 border border-[#1D2A57]/40 bg-white p-1 text-right disabled:opacity-60" /> {b.kemasan}
                  </td>
                  <td className="py-3 text-right">{rupiah(b.subtotal)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className={`mt-3 text-right font-bold ${lewat ? "text-[#B3372F]" : ""}`}>
            Total {rupiah(total)}{lewat && ", melebihi anggaran"}
          </p>

          {galat && <p role="alert" className="mt-2 text-right text-[#B3372F]">{galat}</p>}

          {status === "draf" ? (
            <div className="mt-4 flex justify-end gap-3">
              <button onClick={() => putuskan("ditolak")} disabled={menyimpan}
                className="border border-[#B3372F] px-4 py-2 text-[#B3372F]">
                Tolak
              </button>
              <button onClick={() => putuskan("disetujui")} disabled={menyimpan || lewat || total === 0}
                className="bg-[#1F7A4D] px-4 py-2 text-white disabled:opacity-40">
                {menyimpan ? "Menyimpan..." : `Setujui pesanan ${rupiah(total)}`}
              </button>
            </div>
          ) : (
            <div role="status" className="mt-4 border-2 border-current p-3">
              <p className={status === "disetujui" ? "text-[#1F7A4D]" : "text-[#B3372F]"}>
                {status === "disetujui" ? "Pesanan disetujui. Belum dikirim ke pemasok." : "Pesanan ditolak."}
              </p>
              <button onClick={ulang} className="mt-2 underline">Buat ulang rencana</button>
            </div>
          )}
        </>
      )}
    </section>
  );
}