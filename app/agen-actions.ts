"use server";

import { z } from "zod";
import { db, KOLOM_BARANG } from "@/lib/db";
import { GEMINI_SIBUK, jalankanAgen, type HasilAgen } from "@/lib/agen";
import type { Barang } from "@/lib/plan";

const Masukan = z.object({
  instruksi: z.string().trim().min(5).max(300),
  hari: z.number().int().min(1).max(60),
  anggaran: z.number().int().min(1),
});

export async function mintaAgen(input: unknown): Promise<HasilAgen | { galat: string }> {
  const m = Masukan.safeParse(input);
  if (!m.success)
    return { galat: "Isi instruksi (minimal 5 huruf), target hari 1-60, dan anggaran lebih dari nol." };
  if (!process.env.GEMINI_API_KEY) return { galat: "GEMINI_API_KEY belum diisi." };

  const { data, error } = await db().from("barang").select(KOLOM_BARANG);
    if (error) {
    console.error("STOK:", error);
    return { galat: `Stok gagal dibaca: ${error.message}` };
  }

  const pesan =
    `${m.data.instruksi}\n\nPengaturan formulir: target ${m.data.hari} hari, ` +
    `batas anggaran Rp${m.data.anggaran.toLocaleString("id-ID")}. ` +
    `Pakai pengaturan ini kecuali instruksi di atas menyebut angka lain secara eksplisit.`;

  try {
    return await jalankanAgen(pesan, data as Barang[]);
  } catch (e) {
    if (e instanceof Error && e.message === GEMINI_SIBUK)
      return { galat: "Gemini sedang sibuk. Coba lagi sebentar lagi." };
    console.error("AGEN GAGAL:", e);
    return { galat: "Agen gagal berjalan. Coba lagi." };
  }
}