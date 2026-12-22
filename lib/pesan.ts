type Masukan = { instruksi?: string; hari?: number; anggaran?: number };

// Menyusun pesan untuk agen dari isian yang boleh kosong. Mengembalikan null kalau semuanya kosong.
export function bangunPesan(m: Masukan): string | null {
  const instruksi = m.instruksi?.trim();
  if (!instruksi && !m.hari && !m.anggaran) return null;

  const bagian = [instruksi || "Susun rencana belanja."];
  const atur: string[] = [];
  if (m.hari) atur.push(`target ${m.hari} hari`);
  if (m.anggaran) atur.push(`batas anggaran Rp${m.anggaran.toLocaleString("id-ID")}`);
  if (atur.length) {
    bagian.push(
      `Pengaturan formulir: ${atur.join(", ")}. ` +
        `Pakai pengaturan ini kecuali instruksi di atas menyebut angka lain secara eksplisit.`,
    );
  }
  return bagian.join("\n\n");
}