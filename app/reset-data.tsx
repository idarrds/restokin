"use client";

import { useState, useTransition } from "react";
import { resetData } from "./stok-actions";

export default function ResetData() {
  const [yakin, setYakin] = useState(false);
  const [galat, setGalat] = useState("");
  const [bekerja, mulai] = useTransition();

  function reset() {
    setGalat("");
    mulai(async () => {
      const r = await resetData();
      // Muat ulang penuh supaya draf dan catatan agen di layar ikut bersih.
      if (r.ok) window.location.reload();
      else setGalat(r.pesan);
    });
  }

  if (!yakin) {
    return (
      <button type="button" onClick={() => setYakin(true)} className="text-xs font-semibold underline">
        Reset data demo
      </button>
    );
  }
  return (
    <div className="flex flex-wrap items-center gap-2 text-xs">
      <span>Hapus semua pesanan dan kembalikan stok awal?</span>
      <button type="button" onClick={reset} disabled={bekerja}
        className="rounded bg-merah px-2 py-1 font-semibold text-white disabled:opacity-60">
        {bekerja ? "Mereset..." : "Ya, reset"}
      </button>
      <button type="button" onClick={() => setYakin(false)} disabled={bekerja} className="underline">Batal</button>
      {galat && <span role="alert" className="text-merah">{galat}</span>}
    </div>
  );
}