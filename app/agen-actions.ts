"use server";

import { z } from "zod";
import { db, KOLOM_BARANG } from "@/lib/db";
import { GEMINI_SIBUK, jalankanAgen, type HasilAgen } from "@/lib/agen";
import { bangunPesan } from "@/lib/pesan";
import type { Barang } from "@/lib/plan";

const Masukan = z.object({
  instruksi: z.string().trim().max(300).optional(),
  hari: z.number().int().min(1).max(60).optional(),
  anggaran: z.number().int().min(1).optional(),
});

export async function mintaAgen(input: unknown): Promise<HasilAgen | { galat: string }> {
  const m = Masukan.safeParse(input);
  if (!m.success) return { galat: "Isian tidak valid. Target hari 1-60 dan anggaran lebih dari nol." };
  const pesan = bangunPesan(m.data);
  if (!pesan) return { galat: "Isi instruksi, atau target hari dan batas anggaran." };
  if (!process.env.GEMINI_API_KEY) return { galat: "GEMINI_API_KEY belum diisi." };

  const { data, error } = await db().from("barang").select(KOLOM_BARANG);
  if (error) return { galat: "Stok gagal dibaca." };

  try {
    return await jalankanAgen(pesan, data as Barang[]);
  } catch (e) {
    if (e instanceof Error && e.message === GEMINI_SIBUK)
      return { galat: "Gemini sedang sibuk. Coba lagi sebentar lagi." };
    console.error("AGEN GAGAL:", e);
    return { galat: "Agen gagal berjalan. Coba lagi." };
  }
}