
import { useCallback, useEffect, useState } from "react";
import { useAuth } from "../../context/AuthContext";
import { api } from "../../api/client";

// MENGAMANKAN TEKS UNTUK HTML
const escapeHTML = (value) =>
  String(value ?? "-").replace(/[&<>"']/g, (char) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;",
  })[char]);

export default function BookingSaya() {
  const { user } = useAuth();

  const [daftarBooking, setDaftarBooking] = useState([]);
  const [bookingTerpilih, setBookingTerpilih] = useState(null);
  const [bookingDibatalkan, setBookingDibatalkan] = useState(null);
  const [filterStatus, setFilterStatus] = useState("Semua");

  const [loading, setLoading] = useState(true);
  const [memproses, setMemproses] = useState(false);
  const [error, setError] = useState("");
  const [pesan, setPesan] = useState("");

  // MENGAMBIL DATA BOOKING
  const ambilBooking = useCallback(async () => {
    try {
      setError("");

      const data = await api.get("/booking/saya");
      setDaftarBooking(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err.message || "Gagal mengambil data booking.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (user) {
      ambilBooking();
    } else {
      setLoading(false);
    }
  }, [user, ambilBooking]);

  // FORMAT DATA
  const ubahStatus = (status) => {
    const daftarStatus = {
      menunggu_pembayaran: "Menunggu Pembayaran",
      dikonfirmasi: "Dikonfirmasi",
      dibatalkan: "Dibatalkan",
      selesai: "Selesai",
    };

    return daftarStatus[status] || status || "-";
  };

  const formatTanggal = (tanggal) => {
    if (!tanggal) return "-";

    const nilai = String(tanggal).slice(0, 10);
    const hasil = new Date(`${nilai}T00:00:00`);

    if (Number.isNaN(hasil.getTime())) return "-";

    return hasil.toLocaleDateString("id-ID", {
      day: "numeric",
      month: "long",
      year: "numeric",
    });
  };

  const formatJam = (jam) =>
    jam ? String(jam).slice(0, 5) : "-";

  const formatRupiah = (angka) =>
    `Rp${Number(angka || 0).toLocaleString("id-ID")}`;

  const getStatusClass = (status) => {
    const kelas = {
      dikonfirmasi: "status-confirmed",
      menunggu_pembayaran: "status-pending",
      dibatalkan: "status-rejected",
      selesai: "status-completed",
    };

    return kelas[status] || "status-default";
  };

  const bisaDibatalkan = (status) =>
    status === "menunggu_pembayaran";

  // MENGHITUNG DURASI
  const hitungDurasi = (booking) => {
    if (booking.durasi != null) {
      return booking.durasi;
    }

    if (!booking.jam_mulai || !booking.jam_selesai) {
      return "-";
    }

    const mulai = Number(String(booking.jam_mulai).slice(0, 2));
    const selesai = Number(String(booking.jam_selesai).slice(0, 2));

    return selesai > mulai ? selesai - mulai : "-";
  };

  // MEMBUKA KONFIRMASI PEMBATALAN
  const bukaKonfirmasiBatal = (booking) => {
    setError("");
    setPesan("");
    setBookingDibatalkan(booking);
  };

  // MEMBATALKAN BOOKING
  const batalkanBooking = async () => {
    if (!bookingDibatalkan || memproses) return;

    try {
      setMemproses(true);
      setError("");
      setPesan("");

      await api.put(`/booking/${bookingDibatalkan.id}/batal`, {});

      setBookingDibatalkan(null);
      setBookingTerpilih(null);
      setPesan("Booking berhasil dibatalkan.");

      await ambilBooking();
    } catch (err) {
      setError(err.message || "Gagal membatalkan booking.");
      setBookingDibatalkan(null);
    } finally {
      setMemproses(false);
    }
  };

  // MENCETAK BUKTI BOOKING
  const cetakBukti = () => {
    if (!bookingTerpilih) return;

    const data = bookingTerpilih;

    const jendelaCetak = window.open(
      "",
      "_blank",
      "width=900,height=700"
    );

    if (!jendelaCetak) {
      setError("Izinkan pop-up browser untuk mencetak bukti booking.");
      return;
    }

    // DATA YANG DITAMPILKAN PADA BUKTI
    const detail = [
      ["Nama Penyewa", user?.nama],
      ["Nama Lapangan", data.nama_lapangan],
      ["Jenis Lapangan", data.nama_jenis],
      ["Tanggal Booking", formatTanggal(data.tanggal)],
      [
        "Jam Booking",
        `${formatJam(data.jam_mulai)} - ${formatJam(data.jam_selesai)}`,
      ],
      ["Durasi", `${hitungDurasi(data)} Jam`],
      ["Status", ubahStatus(data.status)],
      ["Total Pembayaran", formatRupiah(data.total_harga)],
    ];

    const barisDetail = detail
      .map(
        ([label, nilai]) => `
          <tr>
            <td>${escapeHTML(label)}</td>
            <td>${escapeHTML(nilai)}</td>
          </tr>
        `
      )
      .join("");

    // MEMBUAT HALAMAN CETAK
    jendelaCetak.document.open();
    jendelaCetak.document.write(`
      <!DOCTYPE html>
      <html lang="id">
        <head>
          <meta charset="UTF-8">
          <title>Bukti Booking</title>
          <style>
            * { box-sizing: border-box; }

            body {
              margin: 0;
              padding: 35px;
              font-family: Arial, sans-serif;
              color: #222;
            }

            .bukti {
              max-width: 700px;
              margin: auto;
              padding: 30px;
              border: 1px solid #ddd;
            }

            header {
              text-align: center;
              border-bottom: 2px solid #222;
              padding-bottom: 20px;
              margin-bottom: 25px;
            }

            header h2 { margin: 0 0 8px; }
            header p { margin: 0; color: #666; }

            .kode {
              text-align: center;
              padding: 12px;
              background: #f5f5f5;
              margin-bottom: 20px;
            }

            .kode span {
              display: block;
              font-size: 12px;
              margin-bottom: 5px;
            }

            .kode strong { font-size: 18px; }

            table {
              width: 100%;
              border-collapse: collapse;
            }

            td {
              padding: 12px 5px;
              border-bottom: 1px solid #eee;
              font-size: 14px;
            }

            td:first-child { color: #666; }
            td:last-child {
              text-align: right;
              font-weight: 600;
            }

            .footer {
              text-align: center;
              margin-top: 30px;
              color: #666;
              font-size: 12px;
            }

            button {
              display: block;
              margin: 25px auto 0;
              padding: 11px 25px;
              border: none;
              background: #2563eb;
              color: white;
              cursor: pointer;
            }

            @media print {
              @page {
                size: A4 portrait;
                margin: 15mm;
              }

              body { padding: 0; }
              .bukti { border: none; padding: 0; }
              button { display: none; }
            }
          </style>
        </head>

        <body>
          <main class="bukti">
            <header>
              <h2>BUKTI BOOKING LAPANGAN</h2>
              <p>Bukti pemesanan lapangan</p>
            </header>

            <div class="kode">
              <span>KODE BOOKING</span>
              <strong>${escapeHTML(data.kode_booking || data.id)}</strong>
            </div>

            <table>
              ${barisDetail}
            </table>

            <div class="footer">
              <p>Terima kasih telah melakukan pemesanan.</p>
              <p>Simpan bukti booking ini sebagai bukti transaksi Anda.</p>
            </div>

            <button onclick="window.print()">Cetak Bukti</button>
          </main>
        </body>
      </html>
    `);

    jendelaCetak.document.close();

    jendelaCetak.onload = () => {
      jendelaCetak.focus();
      jendelaCetak.print();
    };
  };

  // FILTER BOOKING
  const bookingDitampilkan =
    filterStatus === "Semua"
      ? daftarBooking
      : daftarBooking.filter(
          (item) => item.status === filterStatus
        );

  return (
    <div className="booking-saya-page">
      {/* HEADER */}
      <div className="page-heading">
        <div>
          <h2>Riwayat Booking</h2>
          <p>Lihat dan pantau semua pemesanan lapangan Anda.</p>
        </div>
      </div>

      {/* PESAN */}
      {pesan && (
        <div className="booking-notice booking-notice-success">
          <span>✓</span>
          {pesan}
          <button type="button" onClick={() => setPesan("")}>×</button>
        </div>
      )}

      {error && (
        <div className="booking-notice booking-notice-error">
          <span>!</span>
          {error}
          <button type="button" onClick={() => setError("")}>×</button>
        </div>
      )}

      {/* RINGKASAN */}
      <div className="booking-summary">
        <div className="booking-summary-card">
          <span>Total Booking</span>
          <strong>{daftarBooking.length}</strong>
        </div>

        <div className="booking-summary-card">
          <span>Menunggu Pembayaran</span>
          <strong>
            {daftarBooking.filter(
              (item) => item.status === "menunggu_pembayaran"
            ).length}
          </strong>
        </div>

        <div className="booking-summary-card">
          <span>Dikonfirmasi</span>
          <strong>
            {daftarBooking.filter(
              (item) => item.status === "dikonfirmasi"
            ).length}
          </strong>
        </div>
      </div>

      {/* DAFTAR BOOKING */}
      <div className="booking-list-header">
        <div>
          <h3>Daftar Pemesanan</h3>
          <p>Semua transaksi pemesanan lapangan Anda.</p>
        </div>

        <select
          value={filterStatus}
          onChange={(e) => setFilterStatus(e.target.value)}
        >
          <option value="Semua">Semua Status</option>
          <option value="menunggu_pembayaran">Menunggu Pembayaran</option>
          <option value="dikonfirmasi">Dikonfirmasi</option>
          <option value="dibatalkan">Dibatalkan</option>
          <option value="selesai">Selesai</option>
        </select>
      </div>

      {/* LOADING / DATA KOSONG / TABEL */}
      {loading ? (
        <div className="booking-empty-state">
          <div className="booking-loading-spinner" />
          <p>Memuat data booking...</p>
        </div>
      ) : bookingDitampilkan.length === 0 ? (
        <div className="booking-empty-state">
          <div className="booking-empty-icon">▤</div>

          <h3>
            {daftarBooking.length === 0
              ? "Belum Ada Booking"
              : "Booking Tidak Ditemukan"}
          </h3>

          <p>
            {daftarBooking.length === 0
              ? "Anda belum memiliki riwayat pemesanan lapangan."
              : "Tidak ada booking dengan status tersebut."}
          </p>

          <button
            type="button"
            className="booking-refresh-button"
            onClick={() => {
              setLoading(true);
              ambilBooking();
            }}
          >
            Muat Ulang
          </button>
        </div>
      ) : (
        <div className="booking-table-wrapper">
          <table className="booking-table">
            <thead>
              <tr>
                <th>No.</th>
                <th>Lapangan</th>
                <th>Tanggal</th>
                <th>Jam</th>
                <th>Total</th>
                <th>Status</th>
                <th>Aksi</th>
              </tr>
            </thead>

            <tbody>
              {bookingDitampilkan.map((item, index) => (
                <tr key={item.id}>
                  <td>{index + 1}</td>

                  <td>
                    <div className="booking-field-name">
                      <strong>{item.nama_lapangan}</strong>
                      <small>{item.nama_jenis || "-"}</small>
                    </div>
                  </td>

                  <td>{formatTanggal(item.tanggal)}</td>

                  <td>
                    {formatJam(item.jam_mulai)} - {formatJam(item.jam_selesai)}
                  </td>

                  <td className="booking-price">
                    {formatRupiah(item.total_harga)}
                  </td>

                  <td>
                    <span className={`booking-status ${getStatusClass(item.status)}`}>
                      {ubahStatus(item.status)}
                    </span>
                  </td>

                  <td>
                    <div className="booking-action-buttons">
                      <button
                        type="button"
                        className="booking-detail-button"
                        onClick={() => {
                          setError("");
                          setBookingTerpilih(item);
                        }}
                      >
                        Detail
                      </button>

                      {bisaDibatalkan(item.status) && (
                        <button
                          type="button"
                          className="booking-cancel-button"
                          onClick={() => bukaKonfirmasiBatal(item)}
                        >
                          Batalkan
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* MODAL DETAIL */}
      {bookingTerpilih && (
        <div
          className="booking-modal-overlay"
          onClick={() => setBookingTerpilih(null)}
        >
          <div
            className="booking-detail-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="booking-modal-header">
              <div>
                <h3>Detail Booking</h3>
                <p>Informasi lengkap pemesanan Anda</p>
              </div>

              <button
                type="button"
                className="booking-modal-x"
                onClick={() => setBookingTerpilih(null)}
                aria-label="Tutup detail"
              >
                ×
              </button>
            </div>

            <div className="booking-detail-content">
              <div>
                <span>Kode Booking</span>
                <strong>{bookingTerpilih.kode_booking || "-"}</strong>
              </div>

              <div>
                <span>Nama Penyewa</span>
                <strong>{user?.nama || "-"}</strong>
              </div>

              <div>
                <span>Lapangan</span>
                <strong>{bookingTerpilih.nama_lapangan || "-"}</strong>
              </div>

              <div>
                <span>Jenis Lapangan</span>
                <strong>{bookingTerpilih.nama_jenis || "-"}</strong>
              </div>

              <div>
                <span>Tanggal</span>
                <strong>{formatTanggal(bookingTerpilih.tanggal)}</strong>
              </div>

              <div>
                <span>Jam Booking</span>
                <strong>
                  {formatJam(bookingTerpilih.jam_mulai)} - {formatJam(bookingTerpilih.jam_selesai)}
                </strong>
              </div>

              <div>
                <span>Durasi</span>
                <strong>{hitungDurasi(bookingTerpilih)} Jam</strong>
              </div>

              <div>
                <span>Total Pembayaran</span>
                <strong>{formatRupiah(bookingTerpilih.total_harga)}</strong>
              </div>

              <div>
                <span>Status</span>
                <strong>
                  <span className={`booking-status ${getStatusClass(bookingTerpilih.status)}`}>
                    {ubahStatus(bookingTerpilih.status)}
                  </span>
                </strong>
              </div>
            </div>

            <div className="booking-modal-actions">
              {bisaDibatalkan(bookingTerpilih.status) && (
                <button
                  type="button"
                  className="booking-cancel-button"
                  onClick={() => bukaKonfirmasiBatal(bookingTerpilih)}
                >
                  Batalkan Booking
                </button>
              )}

              <button
                type="button"
                className="booking-print-button"
                onClick={cetakBukti}
              >
                Cetak Bukti
              </button>

              <button
                type="button"
                className="booking-modal-close"
                onClick={() => setBookingTerpilih(null)}
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL KONFIRMASI PEMBATALAN */}
      {bookingDibatalkan && (
        <div
          className="booking-modal-overlay booking-confirm-overlay"
          onClick={() => {
            if (!memproses) setBookingDibatalkan(null);
          }}
        >
          <div
            className="booking-confirm-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="booking-confirm-icon">!</div>

            <h3>Batalkan Booking?</h3>

            <p>
              Apakah Anda yakin ingin membatalkan pemesanan lapangan ini?
            </p>

            <div className="booking-confirm-info">
              <span>Kode Booking</span>
              <strong>{bookingDibatalkan.kode_booking || "-"}</strong>

              <span>Lapangan</span>
              <strong>{bookingDibatalkan.nama_lapangan || "-"}</strong>

              <span>Tanggal</span>
              <strong>{formatTanggal(bookingDibatalkan.tanggal)}</strong>
            </div>

            <div className="booking-confirm-actions">
              <button
                type="button"
                className="booking-confirm-back"
                disabled={memproses}
                onClick={() => setBookingDibatalkan(null)}
              >
                Kembali
              </button>

              <button
                type="button"
                className="booking-confirm-submit"
                disabled={memproses}
                onClick={batalkanBooking}
              >
                {memproses ? "Memproses..." : "Ya, Batalkan"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
