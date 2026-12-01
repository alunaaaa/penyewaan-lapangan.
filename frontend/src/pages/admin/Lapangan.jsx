
import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "../../api/client";

const BASE_URL = "http://localhost:5000";

export default function Lapangan() {
  const navigate = useNavigate();

  const [data, setData] = useState([]);
  const [jenis, setJenis] = useState([]);
  const [filterJenis, setFilterJenis] = useState("semua");
  const [filterStatus, setFilterStatus] = useState("semua");
  const [keyword, setKeyword] = useState("");
  const [halaman, setHalaman] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const perHalaman = 5;

  useEffect(() => {
    muatData();
  }, []);

  async function muatData() {
    try {
      setLoading(true);
      setError("");

      const [dataLapangan, dataJenis] = await Promise.all([
        api.get("/lapangan"),
        api.get("/jenis-lapangan"),
      ]);

      setData(Array.isArray(dataLapangan) ? dataLapangan : []);
      setJenis(Array.isArray(dataJenis) ? dataJenis : []);
    } catch (err) {
      setError(err.message || "Gagal mengambil data lapangan.");
    } finally {
      setLoading(false);
    }
  }

  function urlGambar(gambar) {
    if (!gambar) return "";

    // Foto lama yang masih Base64
    if (gambar.startsWith("data:image/")) {
      return gambar;
    }

    // Foto yang sudah berbentuk URL lengkap
    if (gambar.startsWith("http")) {
      return gambar;
    }

    // Foto baru yang tersimpan di backend/uploads
    return `${BASE_URL}/uploads/${encodeURIComponent(gambar)}`;
  }

  const hasil = useMemo(() => {
    return data.filter((item) => {
      const cocokNama = (item.nama_lapangan || "")
        .toLowerCase()
        .includes(keyword.toLowerCase());

      const cocokJenis =
        filterJenis === "semua" ||
        String(item.jenis_lapangan_id) === filterJenis;

      const cocokStatus =
        filterStatus === "semua" ||
        item.status === filterStatus;

      return cocokNama && cocokJenis && cocokStatus;
    });
  }, [data, keyword, filterJenis, filterStatus]);

  const totalHalaman = Math.max(
    1,
    Math.ceil(hasil.length / perHalaman)
  );

  const dataHalaman = hasil.slice(
    (halaman - 1) * perHalaman,
    halaman * perHalaman
  );

  const aktif = data.filter(
    (item) => item.status === "tersedia"
  ).length;

  const tidakTersedia = data.filter(
    (item) => item.status === "tidak_tersedia"
  ).length;

  async function hapus(item) {
    if (
      !window.confirm(
        `Hapus lapangan "${item.nama_lapangan}"?`
      )
    ) {
      return;
    }

    try {
      await api.delete(`/lapangan/${item.id}`);
      await muatData();
    } catch (err) {
      alert(err.message || "Gagal menghapus lapangan.");
    }
  }

  function namaJenis(item) {
    const ditemukan = jenis.find(
      (row) =>
        Number(row.id) === Number(item.jenis_lapangan_id)
    );

    return ditemukan?.nama_jenis || item.nama_jenis || "-";
  }

  return (
    <div className="admin-module">
      <section className="admin-module-heading">
        <div>
          <h1>DATA LAPANGAN</h1>
        </div>

        <div className="admin-heading-actions">
          <input
            type="text"
            placeholder="Cari nama lapangan..."
            value={keyword}
            onChange={(e) => {
              setKeyword(e.target.value);
              setHalaman(1);
            }}
          />

          <select
            value={filterJenis}
            onChange={(e) => {
              setFilterJenis(e.target.value);
              setHalaman(1);
            }}
          >
            <option value="semua">Semua Jenis Lapangan</option>

            {jenis.map((item) => (
              <option key={item.id} value={String(item.id)}>
                {item.nama_jenis}
              </option>
            ))}
          </select>

          <select
            value={filterStatus}
            onChange={(e) => {
              setFilterStatus(e.target.value);
              setHalaman(1);
            }}
          >
            <option value="semua">Semua Status</option>
            <option value="tersedia">Tersedia</option>
            <option value="tidak_tersedia">Tidak Tersedia</option>
          </select>

          <button
            className="admin-black-button"
            onClick={() => navigate("/admin/lapangan/tambah")}
          >
            ＋ TAMBAH LAPANGAN
          </button>
        </div>
      </section>

      <section className="admin-metric-grid four">
        <div className="admin-metric">
          <span>TOTAL LAPANGAN</span>
          <strong>{data.length}</strong>
        </div>

        <div className="admin-metric">
          <span>STATUS TERSEDIA</span>
          <strong>{aktif}</strong>
        </div>

        <div className="admin-metric">
          <span>TIDAK TERSEDIA</span>
          <strong>{tidakTersedia}</strong>
        </div>

        <div className="admin-metric">
          <span>TOTAL KATEGORI</span>
          <strong>{jenis.length}</strong>
        </div>
      </section>

      <section className="content-card">
        <div className="table-heading">
          <div>
            <h2>Daftar Lapangan</h2>
            <p>{hasil.length} lapangan ditemukan</p>
          </div>
        </div>

        {error && (
          <p className="admin-jenis-error">{error}</p>
        )}

        <div className="table-wrapper">
          <table>
            <thead>
              <tr>
                <th>NAMA LAPANGAN</th>
                <th>JENIS LAPANGAN</th>
                <th>GAMBAR</th>
                <th>DESKRIPSI</th>
                <th>STATUS</th>
                <th>AKSI</th>
              </tr>
            </thead>

            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="6" className="admin-empty-cell">
                    Memuat data lapangan...
                  </td>
                </tr>
              ) : dataHalaman.length > 0 ? (
                dataHalaman.map((item) => (
                  <tr key={item.id}>
                    <td className="admin-strong-cell">
                      {item.nama_lapangan}
                    </td>

                    <td>{namaJenis(item)}</td>

                    <td>
                      {item.gambar ? (
                        <img
                          className="admin-field-thumb"
                          src={urlGambar(item.gambar)}
                          alt={item.nama_lapangan}
                          onError={(e) => {
                            e.currentTarget.style.display = "none";
                          }}
                        />
                      ) : (
                        <div className="admin-no-image">▧</div>
                      )}
                    </td>

                    <td>{item.deskripsi || "-"}</td>

                    <td>
                      <span
                        className={`admin-state ${
                          item.status === "tersedia" ? "on" : "off"
                        }`}
                      >
                        {item.status === "tersedia"
                          ? "Tersedia"
                          : "Tidak Tersedia"}
                      </span>
                    </td>

                    <td>
                      <div className="admin-row-actions">
                        <button
                          title="Edit"
                          onClick={() =>
                            navigate(
                              `/admin/lapangan/edit/${item.id}`
                            )
                          }
                        >
                          ✎
                        </button>

                        <button
                          title="Hapus"
                          onClick={() => hapus(item)}
                        >
                          ×
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="6" className="admin-empty-cell">
                    Belum ada data lapangan.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="admin-table-bottom">
          <span>
            Menampilkan{" "}
            {dataHalaman.length
              ? (halaman - 1) * perHalaman + 1
              : 0}
            {" - "}
            {Math.min(halaman * perHalaman, hasil.length)} dari{" "}
            {hasil.length} lapangan
          </span>

          <div className="admin-pagination">
            <button
              disabled={halaman === 1}
              onClick={() => setHalaman((v) => v - 1)}
            >
              ‹ PREV
            </button>

            {Array.from({ length: totalHalaman }, (_, i) => (
              <button
                key={i}
                className={halaman === i + 1 ? "selected" : ""}
                onClick={() => setHalaman(i + 1)}
              >
                {i + 1}
              </button>
            ))}

            <button
              disabled={halaman === totalHalaman}
              onClick={() => setHalaman((v) => v + 1)}
            >
              NEXT ›
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
