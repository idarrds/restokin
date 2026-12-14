export const barang = [
  { nama: "Telur", satuan: "kg", stok: 7, jualPerHari: 6, kemasan: "peti", isi: 15, harga: 405000 },
  { nama: "Mi instan", satuan: "pcs", stok: 30, jualPerHari: 25, kemasan: "dus", isi: 40, harga: 112000 },
  { nama: "Minyak 1 L", satuan: "pcs", stok: 10, jualPerHari: 8, kemasan: "dus", isi: 12, harga: 204000 },
  { nama: "Beras 5 kg", satuan: "sak", stok: 6, jualPerHari: 4, kemasan: "sak", isi: 1, harga: 68000 },
  { nama: "Gula 1 kg", satuan: "pcs", stok: 8, jualPerHari: 5, kemasan: "bal", isi: 20, harga: 340000 },
  { nama: "Kecap 220 ml", satuan: "pcs", stok: 36, jualPerHari: 2, kemasan: "dus", isi: 24, harga: 192000 },
];

export function buatRencana(anggaran: number, hari: number) {
  let sisa = anggaran;
  const baris = barang
    .map((b) => ({
      ...b,
      sisaHari: b.stok / b.jualPerHari,
      butuh: Math.max(0, Math.ceil(b.jualPerHari * hari - b.stok)),
    }))
    .filter((b) => b.butuh > 0)
    .sort((a, b) => a.sisaHari - b.sisaHari)
    .map((b) => {
      const diminta = Math.ceil(b.butuh / b.isi);
      const dibeli = Math.min(diminta, Math.floor(sisa / b.harga));
      sisa -= dibeli * b.harga;
      return { ...b, diminta, dibeli, subtotal: dibeli * b.harga };
    });
  return { baris, total: anggaran - sisa, sisa };
}