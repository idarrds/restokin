import { db } from "@/lib/db";

export default async function Riwayat() {
  const { data, error } = await db()
    .from("pesanan")
    .select("id, total, status, dibuat")
    .order("dibuat", { ascending: false })
    .limit(5);

  return (
    <section className="mt-10">
      <h2 className="text-xl font-bold">Riwayat pesanan</h2>
      {error ? (
        <p>Riwayat gagal dimuat.</p>
      ) : data.length === 0 ? (
        <p>Belum ada pesanan.</p>
      ) : (
        <ul className="mt-2">
          {data.map((p) => (
            <li key={p.id} className="flex justify-between border-b border-[#1D2A57]/15 py-2">
              <span>{new Date(p.dibuat).toLocaleString("id-ID", { timeZone: "Asia/Jakarta" })}</span>
              <span>Rp{p.total.toLocaleString("id-ID")}, {p.status}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}