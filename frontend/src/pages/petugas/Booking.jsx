
import { useCallback, useEffect, useMemo, useState } from "react";
import { X, Printer } from "lucide-react";
import { api } from "../../api/client";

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

function normalisasiStatus(status) {
  return String(status || "").trim().toLowerCase();
}

function statusLabel(status) {
  const labels = {
    menunggu_pembayaran: "Menunggu Pembayaran",
    dikonfirmasi: "Dikonfirmasi",
    dibatalkan: "Dibatalkan",
    selesai: "Selesai",
  };

  return labels[normalisasiStatus(status)] || status || "-";
}

function statusClass(status) {
  const value = normalisasiStatus(status);

  if (value === "dikonfirmasi") return "status-approved";
  if (value === "dibatalkan") return "status-rejected";
  if (value === "selesai") return "status-finished";

  return "status-pending";
}

function getBookingKey(item) {
  return item?.id ?? null;
}

function isMenunggu(item) {
  return normalisasiStatus(item?.status) === "menunggu_pembayaran";
}

function formatWaktu(item) {
  const mulai = String(item?.jam_mulai || "").slice(0, 5);
  const selesai = String(item?.jam_selesai || "").slice(0, 5);

  return mulai && selesai ? `${mulai} - ${selesai}` : "-";
}

function escapeHTML(value) {
  return String(value ?? "-").replace(/[&<>"']/g, (char) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;",
  })[char]);
}

function cetakBuktiBooking(booking) {
  if (!booking) return;

  const jendela = window.open("", "_blank", "width=800,height=900");

  if (!jendela) {
    alert("Pop-up diblokir. Izinkan pop-up browser untuk mencetak bukti booking.");
    return;
  }

  const data = {
    kode: escapeHTML(booking.kode_booking),
    nama: escapeHTML(booking.nama_penyewa),
    hp: escapeHTML(booking.no_hp),
    lapangan: escapeHTML(booking.nama_lapangan),
    jenis: escapeHTML(booking.nama_jenis),
    tanggal: escapeHTML(formatTanggal(booking.tanggal)),
    waktu: escapeHTML(formatWaktu(booking)),
    durasi: escapeHTML(booking.durasi ? `${booking.durasi} Jam` : "-"),
    total: escapeHTML(rupiah(booking.total_harga)),
    status: escapeHTML(statusLabel(booking.status)),
  };

  jendela.document.write(`
    <!DOCTYPE html>
    <html lang="id">
    <head>
      <meta charset="UTF-8">
      <title>Bukti Booking ${data.kode}</title>
      <style>
        * { box-sizing: border-box; }
        body {
          max-width: 750px;
          margin: auto;
          padding: 30px;
          color: #202633;
          font-family: Arial, sans-serif;
        }
        h2 { margin-bottom: 5px; text-align: center; }
        .subtitle {
          margin-bottom: 25px;
          color: #666;
          text-align: center;
        }
        .row {
          display: flex;
          justify-content: space-between;
          gap: 15px;
          padding: 12px 0;
          border-bottom: 1px solid #ddd;
        }
        .row span { color: #666; }
        .row strong { text-align: right; }
        .total {
          display: flex;
          justify-content: space-between;
          padding: 18px;
          margin-top: 20px;
          background: #eef1ff;
          font-weight: bold;
        }
        .footer {
          margin-top: 35px;
          color: #777;
          font-size: 12px;
          text-align: center;
        }
        @media print {
          body { padding: 10px; }
        }
      </style>
    </head>
    <body>
      <h2>BUKTI BOOKING LAPANGAN</h2>
      <p class="subtitle">Bukti pemesanan lapangan</p>

      <div class="row"><span>Kode Booking</span><strong>${data.kode}</strong></div>
      <div class="row"><span>Status</span><strong>${data.status}</strong></div>
      <div class="row"><span>Nama Penyewa</span><strong>${data.nama}</strong></div>
      <div class="row"><span>Nomor HP</span><strong>${data.hp}</strong></div>
      <div class="row"><span>Nama Lapangan</span><strong>${data.lapangan}</strong></div>
      <div class="row"><span>Jenis Lapangan</span><strong>${data.jenis}</strong></div>
      <div class="row"><span>Tanggal</span><strong>${data.tanggal}</strong></div>
      <div class="row"><span>Jam Sewa</span><strong>${data.waktu}</strong></div>
      <div class="row"><span>Durasi</span><strong>${data.durasi}</strong></div>

      <div class="total">
        <span>Total Booking</span>
        <span>${data.total}</span>
      </div>

      <div class="footer">
        Terima kasih telah melakukan pemesanan.
      </div>

      <script>
        window.onload = () => window.print();
      </script>
    </body>
    </html>
  `);

  jendela.document.close();
}

export default function Booking() {
  const [bookings, setBookings] = useState([]);
  const [keyword, setKeyword] = useState("");
  const [filter, setFilter] = useState("Semua");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [selectedBooking, setSelectedBooking] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [detailError, setDetailError] = useState("");
  const [message, setMessage] = useState("");

  const ambilBookings = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const data = await api.get("/booking/petugas");
      setBookings(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error("Gagal mengambil booking:", err);
      setError(err.message || "Gagal mengambil data booking.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    ambilBookings();
  }, [ambilBookings]);

  async function bukaDetail(item) {
    const id = getBookingKey(item);

    if (!id) {
      alert("ID booking tidak valid.");
      return;
    }

    setSelectedBooking(item);
    setDetailLoading(true);
    setDetailError("");
    setMessage("");

    try {
      const hasil = await api.get(`/booking/petugas/${id}`);
      setSelectedBooking(hasil?.booking || hasil?.data || hasil);
    } catch (err) {
      console.error("Gagal mengambil detail booking:", err);
      setDetailError(err.message || "Gagal mengambil detail booking.");
    } finally {
      setDetailLoading(false);
    }
  }

  function tutupDetail() {
    if (saving) return;

    setSelectedBooking(null);
    setDetailError("");
    setMessage("");
  }

  async function perbaruiStatus(jenis) {
    if (!selectedBooking || saving) return;

    const id = getBookingKey(selectedBooking);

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
      batal: {
        endpoint: `/booking/petugas/${id}/batal`,
        pertanyaan: "Yakin ingin membatalkan booking ini?",
        berhasil: "Booking berhasil dibatalkan.",
      },
    };

    const pengaturan = konfigurasi[jenis];

    if (!id || !pengaturan) {
      setDetailError("Data booking tidak valid.");
      return;
    }

    if (!window.confirm(pengaturan.pertanyaan)) return;

    try {
      setSaving(true);
      setDetailError("");
      setMessage("");

      const hasil = await api.put(pengaturan.endpoint, {});

      setMessage(hasil?.message || pengaturan.berhasil);

      const data = await api.get(`/booking/petugas/${id}`);
      setSelectedBooking(data?.booking || data?.data || data);

      await ambilBookings();
    } catch (err) {
      console.error("Gagal memperbarui booking:", err);
      setDetailError(err.message || "Gagal memperbarui status booking.");
    } finally {
      setSaving(false);
    }
  }

  const pending = bookings.filter(isMenunggu).length;

  const disetujui = bookings.filter(
    (item) => normalisasiStatus(item.status) === "dikonfirmasi"
  ).length;

  const ditolak = bookings.filter(
    (item) => normalisasiStatus(item.status) === "dibatalkan"
  ).length;

  const filtered = useMemo(() => {
    return bookings.filter((item) => {
      const cari = keyword.trim().toLowerCase();

      const cocokCari = [
        item.kode_booking,
        item.nama_penyewa,
        item.no_hp,
        item.nama_lapangan,
        item.nama_jenis,
      ].some((value) =>
        String(value || "").toLowerCase().includes(cari)
      );

      const cocokFilter =
        filter === "Semua" ||
        normalisasiStatus(item.status) === normalisasiStatus(filter);

      return cocokCari && cocokFilter;
    });
  }, [bookings, keyword, filter]);

  const status = normalisasiStatus(selectedBooking?.status);
  const bisaKonfirmasi = status === "menunggu_pembayaran";
  const bisaSelesai = status === "dikonfirmasi";
  const bisaBatal = [
    "menunggu_pembayaran",
    "dikonfirmasi",
  ].includes(status);

  return (
    <div className="petugas-booking-page">
      <div className="petugas-booking-heading">
        <div>
          <h1>Daftar Booking</h1>
          <p>Periksa dan kelola permintaan pemesanan lapangan.</p>
        </div>

        <span className="petugas-booking-total">
          {bookings.length} Data Booking
        </span>
      </div>

      <div className="petugas-booking-stats">
        <div className="petugas-stat-card">
          <span>Total Booking</span>
          <strong>{bookings.length}</strong>
        </div>
        <div className="petugas-stat-card">
          <span>Menunggu Pembayaran</span>
          <strong>{pending}</strong>
        </div>
        <div className="petugas-stat-card">
          <span>Dikonfirmasi</span>
          <strong>{disetujui}</strong>
        </div>
        <div className="petugas-stat-card">
          <span>Dibatalkan</span>
          <strong>{ditolak}</strong>
        </div>
      </div>

      <section className="petugas-booking-panel">
        <div className="petugas-booking-toolbar">
          <div className="petugas-booking-toolbar-title">
            <h2>Data Pemesanan</h2>
            <p>Daftar seluruh pemesanan yang masuk.</p>
          </div>

          <div className="petugas-booking-controls">
            <input
              type="search"
              placeholder="Cari booking..."
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
            />

            <select
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
            >
              <option value="Semua">Semua Status</option>
              <option value="menunggu_pembayaran">Menunggu Pembayaran</option>
              <option value="dikonfirmasi">Dikonfirmasi</option>
              <option value="dibatalkan">Dibatalkan</option>
              <option value="selesai">Selesai</option>
            </select>
          </div>
        </div>

        <div className="petugas-booking-table-wrap">
          <table className="petugas-booking-table">
            <thead>
              <tr>
                <th>No.</th>
                <th>Kode Booking</th>
                <th>Penyewa</th>
                <th>Lapangan</th>
                <th>Tanggal</th>
                <th>Waktu</th>
                <th>Total</th>
                <th>Status</th>
                <th>Aksi</th>
              </tr>
            </thead>

            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="9" className="petugas-booking-empty">
                    Memuat data booking...
                  </td>
                </tr>
              ) : error ? (
                <tr>
                  <td colSpan="9" className="petugas-booking-empty">
                    {error}
                    <br />
                    <button type="button" onClick={ambilBookings}>
                      Coba Lagi
                    </button>
                  </td>
                </tr>
              ) : filtered.length > 0 ? (
                filtered.map((item, index) => (
                  <tr key={getBookingKey(item) ?? item.kode_booking ?? index}>
                    <td>{index + 1}</td>
                    <td className="petugas-booking-code">
                      {item.kode_booking || "-"}
                    </td>
                    <td>{item.nama_penyewa || "-"}</td>
                    <td>{item.nama_lapangan || "-"}</td>
                    <td>{formatTanggal(item.tanggal)}</td>
                    <td>{formatWaktu(item)}</td>
                    <td className="petugas-booking-price">
                      {rupiah(item.total_harga)}
                    </td>
                    <td>
                      <span className={`petugas-status ${statusClass(item.status)}`}>
                        {statusLabel(item.status)}
                      </span>
                    </td>
                    <td>
                      <button
                        type="button"
                        className="petugas-booking-detail"
                        onClick={() => bukaDetail(item)}
                      >
                        Detail
                      </button>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="9" className="petugas-booking-empty">
                    {bookings.length === 0
                      ? "Belum ada booking yang masuk."
                      : "Data booking tidak ditemukan."}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="petugas-booking-footer">
          Menampilkan {filtered.length} dari {bookings.length} data booking
        </div>
      </section>

      {selectedBooking && (
        <div className="modal-overlay" onClick={tutupDetail}>
          <div
            className="modal-content detail-card"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="detail-heading">
              <h1>Detail Booking</h1>
              <span>{selectedBooking.kode_booking || "-"}</span>

              <button
                type="button"
                onClick={tutupDetail}
                disabled={saving}
                aria-label="Tutup detail"
              >
                <X size={20} />
              </button>
            </div>

            {detailLoading ? (
              <p>Memuat detail booking...</p>
            ) : (
              <>
                {detailError && (
                  <div className="transaksi-not-found">{detailError}</div>
                )}

                {message && <p>{message}</p>}

                <div className="detail-table">
                  <div className="detail-row">
                    <span>Status</span>
                    <strong>{statusLabel(selectedBooking.status)}</strong>
                  </div>
                  <div className="detail-row">
                    <span>Nama Penyewa</span>
                    <strong>{selectedBooking.nama_penyewa || "-"}</strong>
                  </div>
                  <div className="detail-row">
                    <span>Nomor HP</span>
                    <strong>{selectedBooking.no_hp || "-"}</strong>
                  </div>
                  <div className="detail-row">
                    <span>Nama Lapangan</span>
                    <strong>{selectedBooking.nama_lapangan || "-"}</strong>
                  </div>
                  <div className="detail-row">
                    <span>Jenis Lapangan</span>
                    <strong>{selectedBooking.nama_jenis || "-"}</strong>
                  </div>
                  <div className="detail-row">
                    <span>Tanggal</span>
                    <strong>{formatTanggal(selectedBooking.tanggal)}</strong>
                  </div>
                  <div className="detail-row">
                    <span>Jam Sewa</span>
                    <strong>{formatWaktu(selectedBooking)}</strong>
                  </div>
                  <div className="detail-row">
                    <span>Durasi</span>
                    <strong>
                      {selectedBooking.durasi
                        ? `${selectedBooking.durasi} Jam`
                        : "-"}
                    </strong>
                  </div>
                  <div className="detail-row">
                    <span>Total Harga</span>
                    <strong>{rupiah(selectedBooking.total_harga)}</strong>
                  </div>
                </div>

                {status === "selesai" && (
                  <p>Booking ini sudah selesai.</p>
                )}

                {status === "dibatalkan" && (
                  <p>Booking ini sudah dibatalkan.</p>
                )}

                <div className="detail-buttons">
                  <button
                    type="button"
                    className="transaksi-button"
                    onClick={() => cetakBuktiBooking(selectedBooking)}
                  >
                    <Printer size={15} /> Cetak Bukti Booking
                  </button>

                  {bisaKonfirmasi && (
                    <button
                      type="button"
                      className="transaksi-button primary"
                      onClick={() => perbaruiStatus("konfirmasi")}
                      disabled={saving}
                    >
                      {saving ? "Memproses..." : "Konfirmasi Pembayaran"}
                    </button>
                  )}

                  {bisaSelesai && (
                    <button
                      type="button"
                      className="transaksi-button primary"
                      onClick={() => perbaruiStatus("selesai")}
                      disabled={saving}
                    >
                      {saving ? "Memproses..." : "Selesaikan Booking"}
                    </button>
                  )}

                  {bisaBatal && (
                    <button
                      type="button"
                      className="transaksi-button danger"
                      onClick={() => perbaruiStatus("batal")}
                      disabled={saving}
                    >
                      {saving ? "Memproses..." : "Batalkan Booking"}
                    </button>
                  )}

                  <button
                    type="button"
                    className="transaksi-button"
                    onClick={tutupDetail}
                    disabled={saving}
                  >
                    Tutup
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
