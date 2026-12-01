
import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { X } from "lucide-react";
import { api } from "../../api/client";
import PageHeader from "../../components/PageHeader";

const BASE_URL = "http://localhost:5000";

function formatStatus(status) {
  const daftarStatus = {
    menunggu_pembayaran: "Menunggu Pembayaran",
    dikonfirmasi: "Dikonfirmasi",
    dibatalkan: "Dibatalkan",
    selesai: "Selesai",
  };

  return daftarStatus[String(status || "").trim().toLowerCase()] || status || "-";
}

function statusClass(status) {
  const value = String(status || "").trim().toLowerCase();

  if (value === "dikonfirmasi") return "status-approved";
  if (value === "dibatalkan") return "status-rejected";
  if (value === "selesai") return "status-finished";

  return "status-pending";
}

function alamatGambar(gambar) {
  if (!gambar) return "";

  if (gambar.startsWith("http")) return gambar;

  if (gambar.startsWith("/uploads/")) {
    return `${BASE_URL}${gambar}`;
  }

  return `${BASE_URL}/uploads/${gambar}`;
}

function formatJam(item) {
  if (!item.jam_mulai || !item.jam_selesai) return "-";

  return `${String(item.jam_mulai).slice(0, 5)} - ${String(item.jam_selesai).slice(0, 5)}`;
}

function formatTanggal(value) {
  if (!value) return "-";

  const tanggal = new Date(`${String(value).slice(0, 10)}T00:00:00`);

  if (Number.isNaN(tanggal.getTime())) return value;

  return tanggal.toLocaleDateString("id-ID", {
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

function DetailItem({ label, value }) {
  return (
    <div style={{ padding: "12px 0", borderBottom: "1px solid #eee" }}>
      <div style={{ color: "#777", fontSize: "12px", marginBottom: "5px" }}>
        {label}
      </div>
      <div style={{ color: "#222", fontSize: "14px", fontWeight: 600 }}>
        {value || "-"}
      </div>
    </div>
  );
}

export default function DashboardPetugas() {
  const navigate = useNavigate();

  const [booking, setBooking] = useState([]);
  const [lapangan, setLapangan] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorBooking, setErrorBooking] = useState("");
  const [selectedBooking, setSelectedBooking] = useState(null);

  const ambilData = useCallback(async () => {
    setLoading(true);
    setErrorBooking("");

    try {
      const [bookingResult, lapanganResult] = await Promise.allSettled([
        api.get("/booking/petugas"),
        api.get("/lapangan"),
      ]);

      if (bookingResult.status === "fulfilled") {
        setBooking(
          Array.isArray(bookingResult.value)
            ? bookingResult.value
            : []
        );
      } else {
        console.error("Gagal mengambil booking:", bookingResult.reason);
        setErrorBooking(
          bookingResult.reason?.message || "Gagal mengambil data booking."
        );
      }

      if (lapanganResult.status === "fulfilled") {
        setLapangan(
          Array.isArray(lapanganResult.value)
            ? lapanganResult.value
            : []
        );
      } else {
        console.error("Gagal mengambil lapangan:", lapanganResult.reason);
      }
    } catch (error) {
      console.error("Gagal mengambil data dashboard:", error);
      setErrorBooking(error.message || "Gagal mengambil data dashboard.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    ambilData();
  }, [ambilData]);

  const totalBooking = booking.length;

  const menungguPembayaran = booking.filter(
    (item) => item.status === "menunggu_pembayaran"
  ).length;

  const dikonfirmasi = booking.filter(
    (item) => item.status === "dikonfirmasi"
  ).length;

  const selesai = booking.filter(
    (item) => item.status === "selesai"
  ).length;

  const bookingTerbaru = [...booking]
    .sort((a, b) => {
      const tanggalA = new Date(a.created_at || a.tanggal || 0).getTime();
      const tanggalB = new Date(b.created_at || b.tanggal || 0).getTime();

      return tanggalB - tanggalA;
    })
    .slice(0, 5);

  return (
    <div className="petugas-dashboard">
      <PageHeader
        title="DASHBOARD PETUGAS"
        description="Ringkasan aktivitas booking dan lapangan."
      />

      {/* RINGKASAN */}
      <div className="petugas-stat-grid">
        <div className="content-card">
          <span>TOTAL BOOKING</span>
          <h2>{loading ? "..." : totalBooking}</h2>
          <small>Seluruh data booking</small>
        </div>

        <div className="content-card">
          <span>MENUNGGU PEMBAYARAN</span>
          <h2>{loading ? "..." : menungguPembayaran}</h2>
          <small>Booking perlu diperiksa</small>
        </div>

        <div className="content-card">
          <span>DIKONFIRMASI</span>
          <h2>{loading ? "..." : dikonfirmasi}</h2>
          <small>Pembayaran telah diterima</small>
        </div>

        <div className="content-card">
          <span>SELESAI</span>
          <h2>{loading ? "..." : selesai}</h2>
          <small>Booking selesai</small>
        </div>
      </div>

      {/* AKSI CEPAT DAN STATUS LAPANGAN */}
      <div className="petugas-dashboard-middle">
        <section className="content-card">
          <h3 className="panel-title">AKSI CEPAT</h3>

          <div className="petugas-quick-actions">
            <button
              type="button"
              className="dark-button"
              onClick={() => navigate("/petugas/tambah-booking")}
              style={{ color: "#fff", backgroundColor: "#08090c" }}
            >
              + BUAT BOOKING
            </button>

            <button
              type="button"
              className="dark-button"
              onClick={() => navigate("/petugas/jadwal")}
              style={{ color: "#fff", backgroundColor: "#08090c" }}
            >
              LIHAT JADWAL
            </button>

            <button
              type="button"
              className="dark-button"
              onClick={() => navigate("/petugas/booking")}
              style={{ color: "#fff", backgroundColor: "#08090c" }}
            >
              KONFIRMASI PEMBAYARAN
            </button>
          </div>
        </section>

        {/* STATUS LAPANGAN */}
        <section className="content-card">
          <h3 className="panel-title">STATUS LAPANGAN</h3>

          {loading ? (
            <p>Memuat data lapangan...</p>
          ) : lapangan.length === 0 ? (
            <p>Belum ada data lapangan.</p>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
              {lapangan.slice(0, 5).map((item) => (
                <div
                  key={item.id}
                  className="petugas-field-status"
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "12px",
                    padding: "9px",
                    border: "1px solid #e4e5eb",
                    width: "100%",
                    boxSizing: "border-box",
                  }}
                >
                  {alamatGambar(item.gambar) ? (
                    <img
                      src={alamatGambar(item.gambar)}
                      alt={item.nama_lapangan || "Foto lapangan"}
                      onError={(e) => {
                        e.currentTarget.style.display = "none";
                      }}
                      style={{
                        width: "75px",
                        height: "60px",
                        objectFit: "cover",
                        flexShrink: 0,
                        border: "1px solid #d7d9e1",
                      }}
                    />
                  ) : (
                    <div
                      style={{
                        width: "75px",
                        height: "60px",
                        flexShrink: 0,
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        background: "#eee",
                        color: "#666",
                        fontSize: "10px",
                        textAlign: "center",
                      }}
                    >
                      Tidak ada foto
                    </div>
                  )}

                  <div style={{ flex: 1, minWidth: 0 }}>
                    <strong
                      style={{
                        display: "block",
                        fontSize: "13px",
                        marginBottom: "4px",
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                      }}
                    >
                      {item.nama_lapangan || item.nama || "-"}
                    </strong>

                    <span style={{ fontSize: "12px", color: "#666" }}>
                      {item.nama_jenis || item.jenis || "-"}
                    </span>
                  </div>

                  <span
                    className="status"
                    style={{
                      flexShrink: 0,
                      whiteSpace: "nowrap",
                    }}
                  >
                    Terdaftar
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* BOOKING TERBARU */}
      <section className="content-card">
        <h3 className="panel-title">DAFTAR BOOKING TERBARU</h3>

        {errorBooking ? (
          <div>
            <p>{errorBooking}</p>
            <button
              type="button"
              className="dark-button"
              onClick={ambilData}
            >
              COBA LAGI
            </button>
          </div>
        ) : (
          <div className="table-wrapper">
            <table>
              <thead>
                <tr>
                  <th>Kode</th>
                  <th>Penyewa</th>
                  <th>Lapangan</th>
                  <th>Jam</th>
                  <th>Status</th>
                  <th>Aksi</th>
                </tr>
              </thead>

              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan="6">Memuat data booking...</td>
                  </tr>
                ) : bookingTerbaru.length === 0 ? (
                  <tr>
                    <td colSpan="6">Belum ada booking.</td>
                  </tr>
                ) : (
                  bookingTerbaru.map((item) => (
                    <tr key={item.id}>
                      <td>{item.kode_booking || `BK-${item.id}`}</td>
                      <td>{item.nama_penyewa || "-"}</td>
                      <td>{item.nama_lapangan || "-"}</td>
                      <td>{formatJam(item)}</td>
                      <td>
                        <span className={`petugas-status ${statusClass(item.status)}`}>
                          {formatStatus(item.status)}
                        </span>
                      </td>
                      <td>
                        <button
                          type="button"
                          className="dark-button"
                          onClick={() => setSelectedBooking(item)}
                        >
                          DETAIL
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* MODAL DETAIL BOOKING */}
      {selectedBooking && (
        <div
          onClick={() => setSelectedBooking(null)}
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 9999,
            background: "rgba(0,0,0,0.55)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "20px",
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              width: "100%",
              maxWidth: "560px",
              maxHeight: "90vh",
              overflowY: "auto",
              background: "#fff",
              borderRadius: "10px",
              padding: "24px",
              boxShadow: "0 10px 40px rgba(0,0,0,0.2)",
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                borderBottom: "1px solid #eee",
                paddingBottom: "15px",
                marginBottom: "8px",
              }}
            >
              <div>
                <h2 style={{ margin: 0, fontSize: "19px" }}>
                  Detail Booking
                </h2>
                <p style={{ margin: "5px 0 0", color: "#777", fontSize: "12px" }}>
                  Informasi lengkap pemesanan lapangan
                </p>
              </div>

              <button
                type="button"
                onClick={() => setSelectedBooking(null)}
                aria-label="Tutup detail"
                style={{
                  border: "none",
                  background: "transparent",
                  cursor: "pointer",
                  padding: "5px",
                }}
              >
                <X size={22} />
              </button>
            </div>

            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                gap: "10px",
                padding: "12px 0",
              }}
            >
              <strong style={{ fontSize: "14px" }}>
                {selectedBooking.kode_booking || "-"}
              </strong>

              <span className={`petugas-status ${statusClass(selectedBooking.status)}`}>
                {formatStatus(selectedBooking.status)}
              </span>
            </div>

            <h3 style={{ fontSize: "13px", margin: "12px 0 0", color: "#444" }}>
              Informasi Penyewa
            </h3>

            <DetailItem label="Nama Penyewa" value={selectedBooking.nama_penyewa} />
            <DetailItem label="Nomor HP" value={selectedBooking.no_hp} />

            <h3 style={{ fontSize: "13px", margin: "20px 0 0", color: "#444" }}>
              Informasi Pemesanan
            </h3>

            <DetailItem label="Nama Lapangan" value={selectedBooking.nama_lapangan} />
            <DetailItem label="Jenis Lapangan" value={selectedBooking.nama_jenis} />
            <DetailItem label="Tanggal Booking" value={formatTanggal(selectedBooking.tanggal)} />
            <DetailItem label="Jam Sewa" value={formatJam(selectedBooking)} />
            <DetailItem
              label="Durasi"
              value={selectedBooking.durasi ? `${selectedBooking.durasi} Jam` : "-"}
            />
            <DetailItem label="Total Harga" value={rupiah(selectedBooking.total_harga)} />

            <div style={{ display: "flex", justifyContent: "flex-end", marginTop: "20px" }}>
              <button
                type="button"
                onClick={() => setSelectedBooking(null)}
                style={{
                  border: "none",
                  background: "#171717",
                  color: "#fff",
                  padding: "10px 20px",
                  borderRadius: "5px",
                  cursor: "pointer",
                  fontWeight: 600,
                }}
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
