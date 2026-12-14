import Rencana from "./rencana";
const barang = [
  { nama: "Telur", satuan: "kg", stok: 7, jualPerHari: 6 },
  { nama: "Mi instan", satuan: "pcs", stok: 30, jualPerHari: 25 },
  { nama: "Minyak 1 L", satuan: "pcs", stok: 10, jualPerHari: 8 },
  { nama: "Beras 5 kg", satuan: "sak", stok: 6, jualPerHari: 4 },
  { nama: "Gula 1 kg", satuan: "pcs", stok: 8, jualPerHari: 5 },
  { nama: "Kecap 220 ml", satuan: "pcs", stok: 36, jualPerHari: 2 },
];

export default function Home() {
  const daftar = barang
    .map((b) => ({ ...b, sisaHari: b.stok / b.jualPerHari }))
    .sort((a, b) => a.sisaHari - b.sisaHari);

  return (
    <main className="min-h-screen bg-[#FCFCFA] p-6 text-[#1D2A57]">
      <div className="mx-auto max-w-2xl">
        <h1 className="text-2xl font-bold">Stok toko</h1>
        <p className="mt-1 mb-6">Diurutkan dari yang paling cepat habis.</p>
        <table className="w-full tabular-nums">
          <thead>
            <tr className="border-b-2 border-[#1D2A57] text-left">
              <th className="py-2">Barang</th>
              <th className="py-2 text-right">Stok</th>
              <th className="py-2 text-right">Habis dalam</th>
            </tr>
          </thead>
          <tbody>
            {daftar.map((b) => (
              <tr key={b.nama} className="border-b border-[#1D2A57]/15">
                <td className="py-3">{b.nama}</td>
                <td className="py-3 text-right">{b.stok} {b.satuan}</td>
                <td className={`py-3 text-right ${b.sisaHari < 3 ? "font-bold text-[#B3372F]" : ""}`}>
                  {b.sisaHari.toFixed(1).replace(".", ",")} hari
                </td>
              </tr>
            ))}
          </tbody>
        </table>
       <Rencana />
      </div>
    </main>
  );
}