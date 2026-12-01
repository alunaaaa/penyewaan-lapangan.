
import { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";

function getBookings() {
  try {
    const data = JSON.parse(localStorage.getItem("booking_data") || "[]");
    return Array.isArray(data) ? data : [];
  } catch {
    return [];
  }
}

function simpanBookings(data) {
  localStorage.setItem("booking_data", JSON.stringify(data));
  window.dispatchEvent(new Event("bookingUpdated"));
}

function formatTanggal(value) {
  if (!value) return "-";

  const date = new Date(`${value}T00:00:00`);

  if (Number.isNaN(date.getTime())) return value;

  return date.toLocaleDateString("id-ID", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  });
}

function rupiah(value) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(Number(value) || 0);
}

function pecahJam(value = "") {
  const bagian = String(value).split("-").map((x) => x.trim());

  return {
    mulai: bagian[0] || "-",
    selesai: bagian[1] || "-",
  };
}

function durasiBooking(item) {
  if (item.durasi) return item.durasi;

  const jam = pecahJam(item.waktu || item.jam);
  if (jam.mulai === "-" || jam.selesai === "-") return 0;

  const [a, b] = jam.mulai.split(":").map(Number);
  const [c, d] = jam.selesai.split(":").map(Number);

  return Math.max(0, (c * 60 + d - a * 60 - b) / 60);
}

function cariBooking(id) {
  return getBookings().find(
    (item) =>
      String(item.id) === String(id) ||
      String(item.kodeBooking) === String(id) ||
      String(item.kode) === String(id)
  );
}

function ubahStatus(id, status) {
  const data = getBookings().map((item) => {
    const cocok =
      String(item.id) === String(id) ||
      String(item.kodeBooking) === String(id) ||
      String(item.kode) === String(id);

    return cocok ? { ...item, status } : item;
  });

  simpanBookings(data);
}

function Status({ value }) {
  const status = String(value || "Tidak diketahui");

  return (
    <span className="transaksi-status">
      {status.toUpperCase()}
    </span>
  );
}

/* ==============================
   KONFIRMASI PEMBAYARAN
============================== */

export function KonfirmasiPembayaran() {
  const navigate = useNavigate();
  const { id } = useParams();

  const [booking, setBooking] = useState(() => cariBooking(id));

  function konfirmasi() {
    if (!booking) return;

    const yakin = window.confirm(
      "Konfirmasi bahwa pembayaran booking ini sudah diterima?"
    );

    if (!yakin) return;

    ubahStatus(id, "terbayar");
    setBooking({ ...booking, status: "terbayar" });

    alert("Pembayaran berhasil dikonfirmasi.");
    navigate(`/petugas/booking/${encodeURIComponent(id)}`);
  }

  if (!booking) {
    return <div className="transaksi-not-found">Data booking tidak ditemukan.</div>;
  }

  return (
    <div className="transaksi-page">
      <div className="transaksi-breadcrumb">
        PETUGAS / TRANSAKSI / KONFIRMASI
      </div>

      <div className="transaksi-heading">
        <h1>Konfirmasi Pembayaran</h1>
        <span>WF-04 // PAYMENT CONFIRM</span>
      </div>

      <section className="konfirmasi-card">
        <div className="konfirmasi-top">
          <span>RINGKASAN PEMBAYARAN</span>
          <Status value={booking.status} />
        </div>

        <div className="konfirmasi-grid">
          <div>
            <label>KODE BOOKING</label>
            <p>{booking.kodeBooking || booking.kode || "-"}</p>
          </div>

          <div>
            <label>NAMA PENYEWA</label>
            <p>{booking.nama || booking.namaPenyewa || "-"}</p>
          </div>

          <div>
            <label>LAPANGAN</label>
            <p>{booking.lapangan || booking.namaLapangan || "-"}</p>
          </div>

          <div>
            <label>TOTAL BIAYA</label>
            <p className="konfirmasi-harga">
              {rupiah(booking.total || booking.harga)}
            </p>
          </div>
        </div>

        <div className="konfirmasi-payment">
          <div>
            <label>INFORMASI PEMBAYARAN</label>
            <p>{booking.metodePembayaran || "Cash di Kasir"}</p>
          </div>
          <span>▣ PEMBAYARAN LANGSUNG</span>
        </div>

        <div className="konfirmasi-info">
          ⓘ Setelah dikonfirmasi, status booking akan berubah menjadi Terbayar.
        </div>

        <div className="transaksi-actions">
          <button
            className="transaksi-button secondary"
            onClick={() => navigate(-1)}
          >
            ← Kembali
          </button>

          <button
            className="transaksi-button primary"
            disabled={String(booking.status).toLowerCase() === "terbayar"}
            onClick={konfirmasi}
          >
            ✓ Konfirmasi Pembayaran
          </button>
        </div>
      </section>
    </div>
  );
}

/* ==============================
   BUKTI BOOKING
============================== */

export function BuktiBookingPetugas() {
  const navigate = useNavigate();
  const { id } = useParams();

  const booking = cariBooking(id);

  if (!booking) {
    return <div className="transaksi-not-found">Data booking tidak ditemukan.</div>;
  }

  const jam = pecahJam(booking.waktu || booking.jam);

  return (
    <div className="transaksi-page">
      <div className="bukti-heading">
        <div>
          <span>DOKUMEN TRANSAKSI // PETUGAS</span>
          <h1>Bukti Booking</h1>
        </div>

        <div className="bukti-ref">
          REF: #{booking.kodeBooking || booking.kode || booking.id}
        </div>
      </div>

      <section className="bukti-struk" id="cetak-bukti">
        <div className="bukti-struk-heading">
          <div>
            <h2>STRUK BUKTI BOOKING</h2>
            <span>SEWA LAPANGAN OLAHRAGA</span>
          </div>

          <Status value={booking.status} />
        </div>

        <div className="bukti-grid">
          <div>
            <label>KODE BOOKING</label>
            <strong>{booking.kodeBooking || booking.kode || "-"}</strong>
          </div>

          <div>
            <label>JAM MULAI</label>
            <strong>{jam.mulai} WIB</strong>
          </div>

          <div>
            <label>NAMA PENYEWA</label>
            <strong>{booking.nama || booking.namaPenyewa || "-"}</strong>
          </div>

          <div>
            <label>JAM SELESAI</label>
            <strong>{jam.selesai} WIB</strong>
          </div>

          <div>
            <label>LAPANGAN</label>
            <strong>{booking.lapangan || booking.namaLapangan || "-"}</strong>
          </div>

          <div>
            <label>DURASI</label>
            <strong>{durasiBooking(booking)} Jam</strong>
          </div>

          <div>
            <label>TANGGAL</label>
            <strong>{formatTanggal(booking.tanggal)}</strong>
          </div>

          <div>
            <label>STATUS</label>
            <strong><Status value={booking.status} /></strong>
          </div>

          <div className="bukti-total">
            <label>TOTAL BIAYA</label>
            <strong>{rupiah(booking.total || booking.harga)}</strong>
          </div>
        </div>

        <div className="bukti-footer">
          <span>DICETAK OLEH: PETUGAS</span>
          <span>{new Date().toLocaleString("id-ID")}</span>
        </div>
      </section>

      <div className="transaksi-actions bukti-actions">
        <button
          className="transaksi-button secondary"
          onClick={() => navigate(-1)}
        >
          ← Kembali
        </button>

        <button
          className="transaksi-button primary"
          onClick={() => window.print()}
        >
          ▣ Cetak Bukti Booking
        </button>
      </div>
    </div>
  );
}

/* ==============================
   DETAIL BOOKING
============================== */

export function DetailBookingPetugas() {
  const navigate = useNavigate();
  const { id } = useParams();

  const [booking, setBooking] = useState(() => cariBooking(id));
  const [konfirmasiBatal, setKonfirmasiBatal] = useState(false);

  function prosesStatus(status) {
    ubahStatus(id, status);
    setBooking((prev) => ({ ...prev, status }));
  }

  if (!booking) {
    return <div className="transaksi-not-found">Data booking tidak ditemukan.</div>;
  }

  const jam = pecahJam(booking.waktu || booking.jam);

  return (
    <div className="transaksi-page">
      <div className="detail-heading">
        <h1>DETAIL BOOKING</h1>
        <span>WIREFRAME_VIEW</span>
        <small>REF: #{booking.kodeBooking || booking.kode || booking.id}</small>
      </div>

      <section className="detail-card">
        <div className="detail-card-heading">
          <span>INFORMASI DETAIL BOOKING</span>
          <small>DATA_GRID_9_FIELDS</small>
        </div>

        <div className="detail-table">
          {[
            ["Kode Booking", booking.kodeBooking || booking.kode || "-"],
            ["Nama Penyewa", booking.nama || booking.namaPenyewa || "-"],
            ["Lapangan", booking.lapangan || booking.namaLapangan || "-"],
            ["Tanggal", formatTanggal(booking.tanggal)],
            ["Jam Mulai", `${jam.mulai} WIB`],
            ["Jam Selesai", `${jam.selesai} WIB`],
            ["Durasi", `${durasiBooking(booking)} Jam`],
            ["Total Biaya", rupiah(booking.total || booking.harga)],
          ].map(([label, value]) => (
            <div className="detail-row" key={label}>
              <span>{label}</span>
              <strong>{value}</strong>
            </div>
          ))}

          <div className="detail-row">
            <span>Status</span>
            <strong><Status value={booking.status} /></strong>
          </div>
        </div>
      </section>

      <section className="detail-card detail-action-card">
        <div className="detail-card-heading">
          <span>AKSI PETUGAS</span>
          <small>ACTION_CONTROLS</small>
        </div>

        <div className="detail-buttons">
          <button
            className="transaksi-button primary"
            disabled={String(booking.status).toLowerCase() === "terbayar"}
            onClick={() => navigate(`/petugas/konfirmasi/${encodeURIComponent(id)}`)}
          >
            KONFIRMASI PEMBAYARAN
          </button>

          <button
            className="transaksi-button secondary"
            disabled={String(booking.status).toLowerCase() !== "terbayar"}
            onClick={() => {
              prosesStatus("selesai");
              alert("Booking ditandai selesai.");
            }}
          >
            TANDAI SELESAI
          </button>

          <button
            className="transaksi-button danger-outline"
            disabled={["dibatalkan", "selesai"].includes(String(booking.status).toLowerCase())}
            onClick={() => setKonfirmasiBatal(true)}
          >
            BATALKAN BOOKING
          </button>

          <button
            className="transaksi-button secondary"
            onClick={() => navigate(`/petugas/bukti/${encodeURIComponent(id)}`)}
          >
            LIHAT BUKTI BOOKING
          </button>

          <button
            className="transaksi-button secondary detail-back"
            onClick={() => navigate("/petugas/booking")}
          >
            KEMBALI
          </button>
        </div>

        {konfirmasiBatal && (
          <div className="detail-confirm">
            <div>
              <strong>⚠ CATATAN KONFIRMASI PEMBATALAN</strong>
              <p>Konfirmasi sebelum pembatalan: Apakah Anda yakin ingin membatalkan booking ini?</p>
            </div>

            <button
              className="transaksi-button danger"
              onClick={() => {
                prosesStatus("dibatalkan");
                setKonfirmasiBatal(false);
              }}
            >
              YA, BATALKAN
            </button>

            <button
              className="transaksi-button secondary"
              onClick={() => setKonfirmasiBatal(false)}
            >
              BATAL
            </button>
          </div>
        )}
      </section>
    </div>
  );
}
