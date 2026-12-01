import { formatRupiah } from "../utils/format";

export default function RincianTarif({
  tarif = 50000,
  durasi = 2
}) {
  const total = tarif * durasi;

  return (
    <div className="tarif-summary">

      <div>
        <span>Tarif per jam</span>
        <strong>{formatRupiah(tarif)}</strong>
      </div>

      <div>
        <span>Durasi</span>
        <strong>{durasi} Jam</strong>
      </div>

      <div className="total-tarif">
        <span>Total Pembayaran</span>
        <strong>{formatRupiah(total)}</strong>
      </div>

    </div>
  );
}