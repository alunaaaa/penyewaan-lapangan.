
import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { Save, ArrowLeft } from "lucide-react";

import PageHeader from "../../components/PageHeader";
import StatusBadge from "../../components/StatusBadge";
import Alert from "../../components/Alert";
import { api } from "../../api/client";
import { formatTanggal, formatRupiah } from "../../utils/format";

const STATUS_LABEL = {
  menunggu_pembayaran: "Menunggu Pembayaran",
  dikonfirmasi: "Dikonfirmasi",
  dibatalkan: "Dibatalkan",
  selesai: "Selesai",
};

function normalisasiStatus(status) {
  return String(status || "").trim().toLowerCase();
}

export default function DetailBookingPetugas() {
  const { id } = useParams();

  const [booking, setBooking] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const ambilDetail = useCallback(async () => {
    try {
      setError("");

      const data = await api.get(`/booking/petugas/${id}`);

      setBooking(data?.booking || data?.data || data);
    } catch (err) {
      console.error("Gagal mengambil detail booking:", err);
      setError(err.message || "Gagal mengambil detail booking.");
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    ambilDetail();
  }, [ambilDetail]);

  const status = normalisasiStatus(booking?.status);

  const bisaKonfirmasi = status === "menunggu_pembayaran";
  const bisaSelesai = status === "dikonfirmasi";

  async function perbaruiStatus(jenis) {
    if (!booking || saving) return;

    const konfigurasi = {
      konfirmasi: {
        endpoint: `/booking/petugas/${id}/konfirmasi`,
        pertanyaan: "Pastikan pembayaran tunai sudah diterima. Lanjutkan konfirmasi?",
        berhasil: "Booking berhasil dikonfirmasi.",
      },
      selesai: {
        endpoint: `/booking/petugas/${id}/selesai`,
        pertanyaan: "Tandai booking ini sebagai selesai?",
        berhasil: "Booking berhasil diselesaikan.",
      },
    };

    const pengaturan = konfigurasi[jenis];

    if (!pengaturan) return;

    if (!window.confirm(pengaturan.pertanyaan)) return;

    try {
      setSaving(true);
      setError("");
      setMessage("");

      const hasil = await api.put(pengaturan.endpoint, {});

      setMessage(
        hasil?.message || pengaturan.berhasil
      );

      await ambilDetail();
    } catch (err) {
      console.error("Gagal memperbarui booking:", err);
      setError(
        err.message || "Gagal memperbarui status booking."
      );
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <section className="content-card empty-state">
        <p>Memuat detail booking...</p>
      </section>
    );
  }

  if (!booking) {
    return (
      <section className="content-card empty-state">
        <h3>
          {error ? "Gagal Memuat Booking" : "Booking Tidak Ditemukan"}
        </h3>
        <p>{error || "Data booking ini tidak tersedia."}</p>
        <Link to="/petugas/booking" className="button-primary">
          <ArrowLeft size={15} />
          Kembali ke Daftar Booking
        </Link>
      </section>
    );
  }

  return (
    <div>
      <PageHeader
        title="DETAIL BOOKING"
        description="Periksa informasi dan kelola status pemesanan."
        action={
          <div className="row-actions">
            <Link to="/petugas/booking" className="button-secondary">
              <ArrowLeft size={15} />
              Kembali
            </Link>
          </div>
        }
      />

      {message && <Alert type="success" message={message} />}
      {error && <Alert type="error" message={error} />}

      <section className="content-card detail-card">
        <div className="detail-heading">
          <div>
            <span>Kode Booking</span>
            <h2>{booking.kode_booking || "-"}</h2>
          </div>

          <StatusBadge
            status={STATUS_LABEL[status] || booking.status}
          />
        </div>

        <div className="detail-list">
          <div>
            <span>Nama Pemesan</span>
            <strong>{booking.nama_penyewa || "-"}</strong>
          </div>

          <div>
            <span>Nomor Telepon</span>
            <strong>{booking.no_hp || "-"}</strong>
          </div>

          <div>
            <span>Lapangan</span>
            <strong>{booking.nama_lapangan || "-"}</strong>
          </div>

          <div>
            <span>Jenis Lapangan</span>
            <strong>{booking.nama_jenis || "-"}</strong>
          </div>

          <div>
            <span>Tanggal</span>
            <strong>{formatTanggal(booking.tanggal)}</strong>
          </div>

          <div>
            <span>Jam Mulai</span>
            <strong>
              {String(booking.jam_mulai || "-").slice(0, 5)}
            </strong>
          </div>

          <div>
            <span>Jam Selesai</span>
            <strong>
              {String(booking.jam_selesai || "-").slice(0, 5)}
            </strong>
          </div>

          <div>
            <span>Durasi</span>
            <strong>{booking.durasi || 0} jam</strong>
          </div>

          <div>
            <span>Total Biaya</span>
            <strong>{formatRupiah(booking.total_harga)}</strong>
          </div>
        </div>

        {(bisaKonfirmasi || bisaSelesai) && (
          <div className="form-group status-editor">
            <label>Pengelolaan Booking</label>

            <p>
              {bisaKonfirmasi
                ? "Pastikan pembayaran tunai telah diterima sebelum mengonfirmasi booking."
                : "Jika masa penyewaan telah berakhir, petugas dapat menyelesaikan booking ini."}
            </p>
          </div>
        )}

        {bisaKonfirmasi && (
          <div className="form-actions">
            <button
              type="button"
              className="button-primary"
              onClick={() => perbaruiStatus("konfirmasi")}
              disabled={saving}
            >
              <Save size={16} />
              {saving ? "Memproses..." : "Konfirmasi Pembayaran"}
            </button>
          </div>
        )}

        {bisaSelesai && (
          <div className="form-actions">
            <button
              type="button"
              className="button-primary"
              onClick={() => perbaruiStatus("selesai")}
              disabled={saving}
            >
              <Save size={16} />
              {saving ? "Memproses..." : "Selesaikan Booking"}
            </button>
          </div>
        )}

        {status === "selesai" && (
          <Alert
            type="success"
            message="Booking ini sudah selesai."
          />
        )}

        {status === "dibatalkan" && (
          <Alert
            type="error"
            message="Booking ini sudah dibatalkan."
          />
        )}
      </section>
    </div>
  );
}
