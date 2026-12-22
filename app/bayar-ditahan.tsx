"use client";

import { useState, useTransition } from "react";
import { bayarDitahan } from "./nota-actions";

export default function BayarDitahan({ id, total }: { id: string; total: number }) {
  const [galat, setGalat] = useState("");
  const [bekerja, mulai] = useTransition();

  return (
    <div>
      <button type="button" disabled={bekerja}
        onClick={() => {
          setGalat("");
          mulai(async () => {
            const r = await bayarDitahan(id);
            if (!r.ok) setGalat(r.pesan);
          });
        }}
        className="rounded-md bg-tinta px-3 py-1.5 text-sm font-semibold text-white hover:bg-tinta/90 disabled:opacity-60">
        {bekerja ? "Menyimpan..." : `Setujui Bayar Rp ${total.toLocaleString("id-ID")}`}
      </button>
      {galat && <p role="alert" className="mt-1 text-xs text-merah">{galat}</p>}
    </div>
  );
}