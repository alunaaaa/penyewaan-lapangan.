
import { useEffect, useMemo, useState } from "react";
import { Plus, Search, Pencil, Trash2 } from "lucide-react";

import PageHeader from "../../components/PageHeader";
import { api } from "../../api/client";

export default function JenisLapangan() {
  const [jenis, setJenis] = useState([]);
  const [lapangan, setLapangan] = useState([]);

  const [keyword, setKeyword] = useState("");
  const [modalBuka, setModalBuka] = useState(false);
  const [editId, setEditId] = useState(null);
  const [nama, setNama] = useState("");

  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    muatData();
  }, []);

  async function muatData() {
    try {
      setLoading(true);
      setError("");

      const [dataJenis, dataLapangan] = await Promise.all([
        api.get("/jenis-lapangan"),
        api.get("/lapangan"),
      ]);

      setJenis(Array.isArray(dataJenis) ? dataJenis : []);
      setLapangan(Array.isArray(dataLapangan) ? dataLapangan : []);
    } catch (err) {
      setError(err.message || "Gagal mengambil data jenis lapangan.");
    } finally {
      setLoading(false);
    }
  }

  function bukaTambah() {
    setEditId(null);
    setNama("");
    setError("");
    setModalBuka(true);
  }

  function bukaEdit(item) {
    setEditId(item.id);
    setNama(item.nama_jenis);
    setError("");
    setModalBuka(true);
  }

  function tutupModal() {
    setModalBuka(false);
    setNama("");
    setEditId(null);
    setError("");
  }

  async function handleSimpan(e) {
    e.preventDefault();

    if (!nama.trim()) {
      setError("Nama jenis lapangan wajib diisi.");
      return;
    }

    try {
      setSaving(true);
      setError("");

      const data = {
        nama_jenis: nama.trim(),
      };

      if (editId !== null) {
        await api.put(`/jenis-lapangan/${editId}`, data);
      } else {
        await api.post("/jenis-lapangan", data);
      }

      tutupModal();
      await muatData();
    } catch (err) {
      setError(err.message || "Gagal menyimpan jenis lapangan.");
    } finally {
      setSaving(false);
    }
  }

  async function handleHapus(item) {
    const jumlahUnit = hitungUnit(item);

    if (jumlahUnit > 0) {
      alert(
        `Jenis lapangan tidak dapat dihapus karena masih digunakan oleh ${jumlahUnit} lapangan.`
      );
      return;
    }

    const yakin = window.confirm(
      `Hapus jenis lapangan "${item.nama_jenis}"?`
    );

    if (!yakin) return;

    try {
      setError("");

      await api.delete(`/jenis-lapangan/${item.id}`);

      await muatData();
    } catch (err) {
      setError(err.message || "Gagal menghapus jenis lapangan.");
    }
  }

  function hitungUnit(item) {
    return lapangan.filter(
      (unit) =>
        Number(unit.jenis_lapangan_id) === Number(item.id)
    ).length;
  }

  const daftarTampil = useMemo(() => {
    const kata = keyword.trim().toLowerCase();

    return jenis.filter((item) =>
      item.nama_jenis?.toLowerCase().includes(kata)
    );
  }, [jenis, keyword]);

  return (
    <div className="admin-module-jenis">
      <PageHeader
        title="JENIS LAPANGAN"
        subtitle="Kelola kategori jenis lapangan yang tersedia."
      />

      {error && !modalBuka && (
        <div className="admin-jenis-error">
          {error}
        </div>
      )}

      <section className="content-card">
        <div className="filter-toolbar">
          <div className="user-search">
            <Search size={16} />

            <input
              type="search"
              className="form-control"
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              placeholder="Cari jenis lapangan..."
            />
          </div>

          <button
            type="button"
            className="dark-button"
            onClick={bukaTambah}
          >
            <Plus size={14} />
            Tambah Jenis Lapangan
          </button>
        </div>

        <div className="table-heading">
          <div>
            <h2>Daftar Jenis Lapangan</h2>
            <p>{daftarTampil.length} jenis lapangan ditemukan</p>
          </div>
        </div>

        {loading ? (
          <div className="empty-state">
            <p>Memuat data jenis lapangan...</p>
          </div>
        ) : daftarTampil.length > 0 ? (
          <div className="table-wrapper">
            <table>
              <thead>
                <tr>
                  <th>No</th>
                  <th>Nama Jenis Lapangan</th>
                  <th>Jumlah Lapangan</th>
                  <th>Aksi</th>
                </tr>
              </thead>

              <tbody>
                {daftarTampil.map((item, index) => (
                  <tr key={item.id}>
                    <td>{index + 1}</td>

                    <td>
                      <strong>{item.nama_jenis}</strong>
                    </td>

                    <td>{hitungUnit(item)}</td>

                    <td>
                      <div className="admin-row-actions">
                        <button
                          type="button"
                          title="Edit"
                          onClick={() => bukaEdit(item)}
                        >
                          <Pencil size={14} />
                        </button>

                        <button
                          type="button"
                          title="Hapus"
                          onClick={() => handleHapus(item)}
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="empty-state">
            <h3>
              {keyword
                ? "Jenis lapangan tidak ditemukan"
                : "Belum ada jenis lapangan"}
            </h3>

            <p>
              {keyword
                ? "Coba gunakan kata kunci lain."
                : "Tambahkan jenis lapangan untuk mulai mengelola data."}
            </p>
          </div>
        )}
      </section>

      {modalBuka && (
        <div
          className="admin-modal-overlay"
          onClick={tutupModal}
        >
          <section
            className="admin-jenis-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="admin-jenis-modal-heading">
              <h2>
                {editId !== null ? "Edit" : "Tambah"} Jenis Lapangan
              </h2>

              <button type="button" onClick={tutupModal}>
                ×
              </button>
            </div>

            <form onSubmit={handleSimpan}>
              <label>
                Nama Jenis Lapangan <b>*</b>

                <input
                  autoFocus
                  value={nama}
                  onChange={(e) => setNama(e.target.value)}
                  placeholder="Contoh: Futsal"
                  maxLength={60}
                  required
                />
              </label>

              {error && (
                <p className="admin-jenis-error">{error}</p>
              )}

              <div className="admin-jenis-modal-actions">
                <button
                  type="button"
                  className="admin-btn-reset"
                  onClick={tutupModal}
                >
                  Batal
                </button>

                <button
                  type="submit"
                  className="admin-btn-primary"
                  disabled={saving}
                >
                  {saving ? "Menyimpan..." : "Simpan"}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}
    </div>
  );
}
