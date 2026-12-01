
import { useEffect, useMemo, useState } from "react";
import {
  Wallet,
  TrendingUp,
  FileText,
  CalendarDays,
} from "lucide-react";

import PageHeader from "../../components/PageHeader";
import Alert from "../../components/Alert";
import { formatRupiah, formatTanggal } from "../../utils/format";
import { api } from "../../api/client";

export default function RekapPendapatan() {
  const [bookings, setBookings] = useState([]);
  const [tanggal, setTanggal] = useState("");
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    loadRekap();
  }, [tanggal]);

  async function loadRekap() {
    try {
      setLoading(true);
      setError("");

      const params = tanggal ? { tanggal } : {};
      const response = await api.get("/laporan/pendapatan", { params });

      setBookings(Array.isArray(response.data) ? response.data : []);
      setTotal(Number(response.total || 0));
    } catch (err) {
      setError(err.message || "Gagal mengambil rekap pendapatan.");
    } finally {
      setLoading(false);
    }
  }

  const filtered = useMemo(() => bookings, [bookings]);

  function escapeHTML(value) {
    return String(value ?? "-").replace(/[&<>"']/g, (char) => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    })[char]);
  }

  function eksporPDF() {
    if (!filtered.length) {
      setError("Tidak ada data untuk diekspor.");
      return;
    }

    const tabel = filtered.map((item, index) => `
      <tr>
        <td>${index + 1}</td>
        <td>${escapeHTML(item.kode_booking)}</td>
        <td>${escapeHTML(item.nama)}</td>
        <td>${escapeHTML(item.nama_lapangan)}</td>
        <td>${escapeHTML(item.tanggal ? formatTanggal(item.tanggal) : "-")}</td>
        <td>${escapeHTML(formatRupiah(Number(item.total_harga || 0)))}</td>
      </tr>
    `).join("");

    const periode = tanggal
      ? formatTanggal(tanggal)
      : "Semua tanggal";

    const jendela = window.open("", "_blank");

    if (!jendela) {
      setError("Pop-up diblokir browser. Izinkan pop-up untuk mencetak laporan.");
      return;
    }

    jendela.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="UTF-8" />
          <title>Rekap Pendapatan</title>
          <style>
            * { box-sizing: border-box; }
            body { font-family: Arial, sans-serif; padding: 24px; color: #252832; }
            h2 { margin-bottom: 6px; text-align: center; }
            .subtitle { margin-bottom: 8px; text-align: center; color: #666; font-size: 13px; }
            .periode { margin-bottom: 24px; text-align: center; color: #666; font-size: 12px; }
            .summary { display: flex; justify-content: space-between; gap: 16px; margin-bottom: 20px; }
            .summary-item { flex: 1; padding: 12px; border: 1px solid #ddd; border-radius: 6px; }
            .summary-item span { display: block; margin-bottom: 6px; color: #666; font-size: 12px; }
            .summary-item strong { font-size: 16px; }
            table { width: 100%; border-collapse: collapse; }
            th, td { border: 1px solid #ccc; padding: 9px; text-align: left; font-size: 11px; }
            th { background: #f0f0f0; }
            td:first-child, th:first-child { text-align: center; }
            @media print { body { padding: 0; } tr { page-break-inside: avoid; } }
          </style>
        </head>
        <body>
          <h2>LAPORAN REKAP PENDAPATAN</h2>
          <p class="subtitle">Tanggal cetak: ${escapeHTML(new Date().toLocaleDateString("id-ID"))}</p>
          <p class="periode">Filter tanggal: ${escapeHTML(periode)}</p>

          <div class="summary">
            <div class="summary-item">
              <span>Total Transaksi</span>
              <strong>${filtered.length}</strong>
            </div>
            <div class="summary-item">
              <span>Total Pendapatan</span>
              <strong>${escapeHTML(formatRupiah(total))}</strong>
            </div>
          </div>

          <table>
            <thead>
              <tr>
                <th>No</th>
                <th>Kode Booking</th>
                <th>Pemesan</th>
                <th>Lapangan</th>
                <th>Tanggal</th>
                <th>Pendapatan</th>
              </tr>
            </thead>
            <tbody>${tabel}</tbody>
          </table>
        </body>
      </html>
    `);

    jendela.document.close();
    jendela.onload = () => {
      jendela.focus();
      jendela.print();
    };
  }

  const tombolStyle = {
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    gap: "6px",
    height: "38px",
    padding: "0 14px",
    border: "1px solid #d9dce5",
    borderRadius: "6px",
    backgroundColor: "#ffffff",
    color: "#30333d",
    fontFamily: "inherit",
    fontSize: "12px",
    fontWeight: 600,
    whiteSpace: "nowrap",
    cursor: loading ? "not-allowed" : "pointer",
    opacity: loading ? 0.5 : 1,
    visibility: "visible",
    flexShrink: 0,
    position: "relative",
    zIndex: 2,
  };

  return (
    <div className="admin-module-rekap">
      <PageHeader
        title="REKAP PENDAPATAN"
        description="Laporan pendapatan dari transaksi booking lapangan."
      />

      {error && (
        <Alert
          type="error"
          message={error}
          onClose={() => setError("")}
        />
      )}

      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-icon">
            <Wallet />
          </div>
          <span>Total Pendapatan</span>
          <strong>{formatRupiah(total)}</strong>
        </div>

        <div className="stat-card">
          <div className="stat-icon">
            <TrendingUp />
          </div>
          <span>Total Transaksi</span>
          <strong>{filtered.length}</strong>
        </div>
      </div>

      <section className="content-card">
        <div className="section-heading">
          <div>
            <h2>Rincian Pendapatan</h2>
            <p>
              Daftar booking dengan status dikonfirmasi atau selesai.
            </p>
          </div>
        </div>

        <div className="filter-toolbar">
          <div className="user-search">
            <CalendarDays size={17} />
            <input
              className="form-control"
              type="date"
              aria-label="Filter tanggal"
              value={tanggal}
              onChange={(event) => setTanggal(event.target.value)}
            />
          </div>

          <button
            type="button"
            onClick={eksporPDF}
            disabled={loading}
            style={tombolStyle}
          >
            <FileText size={17} />
            Ekspor PDF
          </button>
        </div>

        {loading ? (
          <div className="empty-state">
            <p>Memuat data pendapatan...</p>
          </div>
        ) : filtered.length === 0 ? (
          <div className="empty-state">
            <Wallet size={40} />
            <h3>
              {tanggal ? "Data tidak ditemukan" : "Belum ada pendapatan"}
            </h3>
            <p>
              {tanggal
                ? "Tidak ada transaksi pada tanggal yang dipilih."
                : "Transaksi yang sudah dikonfirmasi atau selesai akan muncul di sini."}
            </p>
          </div>
        ) : (
          <div className="table-wrapper">
            <table>
              <thead>
                <tr>
                  <th>No</th>
                  <th>Kode Booking</th>
                  <th>Pemesan</th>
                  <th>Lapangan</th>
                  <th>Tanggal</th>
                  <th>Pendapatan</th>
                </tr>
              </thead>

              <tbody>
                {filtered.map((item, index) => (
                  <tr key={item.id}>
                    <td>{index + 1}</td>
                    <td>{item.kode_booking || "-"}</td>
                    <td>{item.nama || "-"}</td>
                    <td>{item.nama_lapangan || "-"}</td>
                    <td>
                      {item.tanggal ? formatTanggal(item.tanggal) : "-"}
                    </td>
                    <td>
                      <strong>
                        {formatRupiah(Number(item.total_harga || 0))}
                      </strong>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
