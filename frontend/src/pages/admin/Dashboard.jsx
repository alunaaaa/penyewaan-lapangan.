
import { useEffect, useState } from "react";
import { api } from "../../api/client";

function formatRupiah(value) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(Number(value) || 0);
}

function formatTanggal(value) {
  if (!value) return "-";

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "-";

  return date.toLocaleString("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function getStatusClass(status) {
  const value = String(status || "").toLowerCase();

  if (
    value.includes("selesai") ||
    value.includes("dikonfirmasi") ||
    value.includes("lunas") ||
    value.includes("dibayar")
  ) {
    return "admin-status success";
  }

  if (value.includes("batal")) {
    return "admin-status danger";
  }

  return "admin-status pending";
}

function formatRole(role) {
  if (!role) return "Petugas";

  return role.charAt(0).toUpperCase() + role.slice(1);
}

export default function Dashboard() {
  const [ringkasan, setRingkasan] = useState({
    total_lapangan: 0,
    total_user: 0,
    total_booking: 0,
    booking_hari_ini: 0,
    pendapatan: 0,
  });

  const [aktivitas, setAktivitas] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    loadDashboard();
  }, []);

  async function loadDashboard() {
    try {
      setLoading(true);
      setError("");

      const response = await api.get("/dashboard");

      setRingkasan(
        response.ringkasan || {
          total_lapangan: 0,
          total_user: 0,
          total_booking: 0,
          booking_hari_ini: 0,
          pendapatan: 0,
        }
      );

      setAktivitas(
        Array.isArray(response.aktivitas)
          ? response.aktivitas
          : []
      );
    } catch (err) {
      setError(
        err.message || "Gagal mengambil data dashboard."
      );
    } finally {
      setLoading(false);
    }
  }

  const dataRingkasan = [
    {
      label: "TOTAL LAPANGAN",
      value: ringkasan.total_lapangan,
      icon: "⚽",
    },
    {
      label: "TOTAL USER",
      value: ringkasan.total_user,
      icon: "♟",
    },
    {
      label: "TOTAL BOOKING",
      value: ringkasan.total_booking,
      icon: "▦",
    },
    {
      label: "PENDAPATAN",
      value: formatRupiah(ringkasan.pendapatan),
      icon: "▣",
      money: true,
    },
    {
      label: "BOOKING HARI INI",
      value: ringkasan.booking_hari_ini,
      icon: "▣",
    },
  ];

  return (
    <div className="admin-dashboard">
      <section className="admin-page-heading">
        <div>
          <h1>DASHBOARD ADMIN</h1>
          <p>Ringkasan operasional dan pintasan modul sistem</p>
        </div>

        <span className="admin-wireframe-label">
          Dashboard
        </span>
      </section>

      {error && (
        <div className="admin-empty">
          {error}
        </div>
      )}

      <section className="admin-summary-grid">
        {dataRingkasan.map((item) => (
          <article
            className="admin-summary-card"
            key={item.label}
          >
            <div className="admin-summary-top">
              <span>{item.label}</span>
              <span className="admin-summary-icon">
                {item.icon}
              </span>
            </div>

            <strong className={item.money ? "money-value" : ""}>
              {loading ? "..." : item.value}
            </strong>
          </article>
        ))}
      </section>

      <section className="admin-activity-card">
        <div className="admin-activity-heading">
          <h2>
            <span>◷</span> AKTIVITAS TERKINI
          </h2>
          <small>Log Terbaru</small>
        </div>

        <div className="admin-table-wrapper">
          <table className="admin-activity-table">
            <thead>
              <tr>
                <th>WAKTU</th>
                <th>USER</th>
                <th>ROLE</th>
                <th>AKTIVITAS</th>
                <th>STATUS</th>
              </tr>
            </thead>

            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="5" className="admin-empty">
                    Memuat aktivitas...
                  </td>
                </tr>
              ) : aktivitas.length > 0 ? (
                aktivitas.map((item) => (
                  <tr key={item.id}>
                    <td>{formatTanggal(item.created_at)}</td>
                    <td>{item.nama || "-"}</td>
                    <td>{formatRole(item.role)}</td>
                    <td>
                      Membuat booking {item.kode_booking || ""}
                    </td>
                    <td>
                      <span className={getStatusClass(item.status)}>
                        {item.status || "Menunggu"}
                      </span>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="5" className="admin-empty">
                    Belum ada aktivitas
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="admin-activity-footer">
          <span>
            Menampilkan {aktivitas.length} aktivitas terbaru
          </span>
        </div>
      </section>
    </div>
  );
}
