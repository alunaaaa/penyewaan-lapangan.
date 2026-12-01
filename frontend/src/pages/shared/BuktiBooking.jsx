import { useParams } from "react-router-dom";
import PageHeader from "../../components/PageHeader";
import StatusBadge from "../../components/StatusBadge";
import { formatRupiah } from "../../utils/format";

export default function BuktiBooking() {
  const { id } = useParams();

  const booking = {
    kode: id || "BK-001",
    nama: "Ahmad Fauzi",
    lapangan: "Lapangan A",
    tanggal: "26 November 2026",
    waktu: "08:00 - 10:00",
    durasi: "2 Jam",
    tarif: 100000,
    metode: "Transfer Bank",
    status: "Dikonfirmasi"
  };

  return (
    <>
      <PageHeader
        title="Bukti Booking"
        subtitle="Rincian bukti pemesanan lapangan."
      />

      <div className="receipt-container">

        <div className="receipt-header">

          <div className="brand-logo">BL</div>

          <div>
            <h2>BUKTI BOOKING LAPANGAN</h2>
            <p>Sistem Informasi Booking Lapangan</p>
          </div>

          <StatusBadge status={booking.status} />

        </div>

        <div className="receipt-code">
          <span>KODE BOOKING</span>
          <strong>{booking.kode}</strong>
        </div>

        <div className="receipt-information">

          <div>
            <span>Nama Penyewa</span>
            <strong>{booking.nama}</strong>
          </div>

          <div>
            <span>Lapangan</span>
            <strong>{booking.lapangan}</strong>
          </div>

          <div>
            <span>Tanggal</span>
            <strong>{booking.tanggal}</strong>
          </div>

          <div>
            <span>Waktu</span>
            <strong>{booking.waktu}</strong>
          </div>

          <div>
            <span>Durasi</span>
            <strong>{booking.durasi}</strong>
          </div>

          <div>
            <span>Metode Pembayaran</span>
            <strong>{booking.metode}</strong>
          </div>

        </div>

        <div className="receipt-total">
          <span>Total Pembayaran</span>
          <strong>
            {formatRupiah(booking.tarif)}
          </strong>
        </div>

        <div className="receipt-actions">

          <button
            className="btn-secondary"
            onClick={() => window.history.back()}
          >
            Kembali
          </button>

          <button
            className="btn-primary"
            onClick={() => window.print()}
          >
            Cetak Bukti
          </button>

        </div>

      </div>
    </>
  );
}