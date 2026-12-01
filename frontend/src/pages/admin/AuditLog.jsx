
import { useEffect, useMemo, useState } from "react";
import { History, Search } from "lucide-react";

import PageHeader from "../../components/PageHeader";
import { api } from "../../api/client";

export default function AuditLog() {
  const [logs, setLogs] = useState([]);
  const [search, setSearch] = useState("");
  const [actionFilter, setActionFilter] = useState("semua");
  const [timeFilter, setTimeFilter] = useState("semua");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchLogs = async () => {
      try {
        setLoading(true);
        setError("");

        const data = await api.get("/audit-log");
        setLogs(Array.isArray(data) ? data : []);
      } catch (err) {
        setError(err.message || "Gagal mengambil riwayat aktivitas.");
      } finally {
        setLoading(false);
      }
    };

    fetchLogs();
  }, []);

  const actions = [
    ...new Set(logs.map((log) => log.action).filter(Boolean)),
  ];

  const getLogDate = (log) => {
    const value = log.createdAt;
    if (!value) return null;

    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? null : date;
  };

  const filtered = useMemo(() => {
    const keyword = search.trim().toLowerCase();
    const now = new Date();

    return logs.filter((log) => {
      const cocokSearch =
        `${log.userName || ""} ${log.action || ""} ${log.description || ""}`
          .toLowerCase()
          .includes(keyword);

      const cocokAction =
        actionFilter === "semua" || log.action === actionFilter;

      const tanggal = getLogDate(log);
      let cocokWaktu = true;

      if (timeFilter !== "semua") {
        if (!tanggal) {
          cocokWaktu = false;
        } else {
          const awalHari = new Date(now);
          awalHari.setHours(0, 0, 0, 0);

          if (timeFilter === "hari_ini") {
            cocokWaktu = tanggal >= awalHari && tanggal <= now;
          } else if (timeFilter === "7_hari") {
            const batas = new Date(now);
            batas.setDate(now.getDate() - 7);
            cocokWaktu = tanggal >= batas && tanggal <= now;
          } else if (timeFilter === "30_hari") {
            const batas = new Date(now);
            batas.setDate(now.getDate() - 30);
            cocokWaktu = tanggal >= batas && tanggal <= now;
          } else if (timeFilter === "bulan_ini") {
            cocokWaktu =
              tanggal.getMonth() === now.getMonth() &&
              tanggal.getFullYear() === now.getFullYear();
          } else if (timeFilter === "tahun_ini") {
            cocokWaktu = tanggal.getFullYear() === now.getFullYear();
          }
        }
      }

      return cocokSearch && cocokAction && cocokWaktu;
    });
  }, [logs, search, actionFilter, timeFilter]);

  const formatWaktu = (log) => {
    const tanggal = getLogDate(log);

    return tanggal
      ? tanggal.toLocaleString("id-ID")
      : "-";
  };

  return (
    <div className="admin-module-audit">
      <PageHeader
        title="AUDIT LOG"
        description="Riwayat aktivitas pengguna dalam sistem."
      />

      <section className="content-card">
        <div className="section-heading">
          <div>
            <h2>Riwayat Aktivitas</h2>
            <p>
              {loading ? "Memuat aktivitas..." : `${filtered.length} aktivitas tercatat`}
            </p>
          </div>
        </div>

        <div className="filter-toolbar">
          <div className="user-search">
            <Search size={17} />
            <input
              type="search"
              className="form-control"
              placeholder="Cari pengguna atau aktivitas..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <select
            className="form-control audit-filter"
            value={actionFilter}
            onChange={(e) => setActionFilter(e.target.value)}
          >
            <option value="semua">Semua Aksi</option>
            {actions.map((action) => (
              <option key={action} value={action}>
                {action}
              </option>
            ))}
          </select>

          <select
            className="form-control audit-filter"
            value={timeFilter}
            onChange={(e) => setTimeFilter(e.target.value)}
          >
            <option value="semua">Semua Rentang Waktu</option>
            <option value="hari_ini">Hari Ini</option>
            <option value="7_hari">7 Hari Terakhir</option>
            <option value="30_hari">30 Hari Terakhir</option>
            <option value="bulan_ini">Bulan Ini</option>
            <option value="tahun_ini">Tahun Ini</option>
          </select>
        </div>

        {loading ? (
          <div className="empty-state">
            <p>Memuat riwayat aktivitas...</p>
          </div>
        ) : error ? (
          <div className="empty-state">
            <h3>Gagal memuat aktivitas</h3>
            <p>{error}</p>
          </div>
        ) : filtered.length === 0 ? (
          <div className="empty-state">
            <History size={40} />
            <h3>
              {logs.length ? "Data tidak ditemukan" : "Belum ada aktivitas"}
            </h3>
            <p>
              {logs.length
                ? "Coba ubah kata kunci atau filter pencarian."
                : "Riwayat aktivitas akan ditampilkan setelah ada tindakan yang tercatat."}
            </p>
          </div>
        ) : (
          <div className="table-wrapper">
            <table>
              <thead>
                <tr>
                  <th>No</th>
                  <th>Waktu</th>
                  <th>Pengguna</th>
                  <th>Aktivitas</th>
                  <th>Keterangan</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((log, index) => (
                  <tr key={log.id || index}>
                    <td>{index + 1}</td>
                    <td>{formatWaktu(log)}</td>
                    <td>{log.userName || "-"}</td>
                    <td>{log.action || "-"}</td>
                    <td>{log.description || "-"}</td>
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
