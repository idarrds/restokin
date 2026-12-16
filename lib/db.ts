import { createClient } from "@supabase/supabase-js";

export const db = () =>
  createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_SECRET_KEY!);

export const KOLOM_BARANG =
  "nama, satuan, stok, jualPerHari:jual_per_hari, kemasan, isi, harga, pemasok" as const;