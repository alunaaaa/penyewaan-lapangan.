
import { useEffect, useState } from "react";
import {
  Pencil,
  Trash2,
  Plus,
  Wallet,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";

import PageHeader from "../../components/PageHeader";
import Alert from "../../components/Alert";
import ConfirmDialog from "../../components/ConfirmDialog";
import { formatRupiah } from "../../utils/format";
import { api } from "../../api/client";

const initialForm = {
  lapangan_id: "",
  hari: "weekday",
  waktu: "siang",
  harga: "",
};

const ITEMS_PER_PAGE = 5;

function ambilData(response) {
  if (Array.isArray(response)) return response;

  if (Array.isArray(response?.data)) return response.data;
  if (Array.isArray(response?.tarif)) return response.tarif;
  if (Array.isArray(response?.lapangan)) return response.lapangan;

  return [];
}

function ambilWaktu(item) {
  if (item.waktu) {
    return String(item.waktu).toLowerCase();
  }

  const pakaiLampu =
    item.pakai_lampu === true ||
    Number(item.pakai_lampu) === 1;

  return pakaiLampu ? "malam" : "siang";
}

function ambilHari(item) {
  return item.hari || item.tipe_hari || "weekday";
}

function ambilHarga(item) {
  return item.harga ?? item.harga_per_jam ?? "";
}

export default function TarifAdmin() {
  const [tariffs, setTariffs] = useState([]);
  const [fields, setFields] = useState([]);
  const [form, setForm] = useState(initialForm);

  const [editingId, setEditingId] = useState(null);
  const [deleteId, setDeleteId] = useState(null);

  const [currentPage, setCurrentPage] = useState(1);

  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const totalPages = Math.max(
    1,
    Math.ceil(tariffs.length / ITEMS_PER_PAGE)
  );

  const paginatedTariffs = tariffs.slice(
    (currentPage - 1) * ITEMS_PER_PAGE,
    currentPage * ITEMS_PER_PAGE
  );

  const startItem =
    tariffs.length === 0
      ? 0
      : (currentPage - 1) * ITEMS_PER_PAGE + 1;

  const endItem = Math.min(
    currentPage * ITEMS_PER_PAGE,
    tariffs.length
  );

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    if (currentPage > totalPages) {
      setCurrentPage(totalPages);
    }
  }, [currentPage, totalPages]);

  async function loadData() {
    try {
      setLoading(true);
      setError("");

      const [tariffData, fieldData] = await Promise.all([
        api.get("/tarif"),
        api.get("/lapangan"),
      ]);

      setTariffs(ambilData(tariffData));
      setFields(ambilData(fieldData));
    } catch (err) {
      setError(err.message || "Gagal mengambil data tarif.");
    } finally {
      setLoading(false);
    }
  }

  function resetForm() {
    setForm(initialForm);
    setEditingId(null);
  }

  function ubahForm(event) {
    const { name, value } = event.target;

    setForm((prev) => ({
      ...prev,
      [name]: value,
    }));
  }

  async function handleSubmit(event) {
    event.preventDefault();

    if (
      !form.lapangan_id ||
      !form.hari ||
      !form.waktu ||
      Number(form.harga) <= 0
    ) {
      setError("Semua data tarif wajib diisi dengan benar.");
      return;
    }

    try {
      setSaving(true);
      setError("");
      setMessage("");

      // Format ini mengikuti controller tarif yang menggunakan
      // hari, waktu, dan harga sebagai input.
      const data = {
        lapangan_id: Number(form.lapangan_id),
        hari: form.hari,
        waktu: form.waktu,
        harga: Number(form.harga),
      };

      if (editingId !== null) {
        await api.put(`/tarif/${editingId}`, data);
        setMessage("Tarif berhasil diperbarui.");
      } else {
        await api.post("/tarif", data);
        setMessage("Tarif berhasil ditambahkan.");
      }

      resetForm();
      setCurrentPage(1);
      await loadData();
    } catch (err) {
      setError(err.message || "Gagal menyimpan tarif.");
    } finally {
      setSaving(false);
    }
  }

  function handleEdit(item) {
    setEditingId(item.id);

    setForm({
      lapangan_id: String(item.lapangan_id),
      hari: ambilHari(item),
      waktu: ambilWaktu(item),
      harga: String(ambilHarga(item)),
    });

    setMessage("");
    setError("");

    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  }

  async function handleDelete() {
    try {
      setError("");

      await api.delete(`/tarif/${deleteId}`);

      setDeleteId(null);
      setMessage("Tarif berhasil dihapus.");

      await loadData();
    } catch (err) {
      setError(err.message || "Gagal menghapus tarif.");
      setDeleteId(null);
    }
  }

  function getNamaLapangan(item) {
    return (
      item.nama_lapangan ||
      fields.find(
        (field) => Number(field.id) === Number(item.lapangan_id)
      )?.nama_lapangan ||
      "Lapangan tidak ditemukan"
    );
  }

  function getNamaHari(item) {
    const hari = ambilHari(item);

    return hari === "weekday"
      ? "Weekday (Senin–Jumat)"
      : "Weekend (Sabtu–Minggu)";
  }

  function getNamaWaktu(item) {
    const waktu = ambilWaktu(item);

    return waktu === "malam"
      ? "Malam (17.00–23.00)"
      : "Siang (08.00–17.00)";
  }

  return (
    <div>
      <PageHeader
        title="PENGATURAN TARIF"
        description="Atur tarif penyewaan berdasarkan lapangan, hari, dan waktu."
      />

      {message && (
        <Alert
          type="success"
          message={message}
          onClose={() => setMessage("")}
        />
      )}

      {error && (
        <Alert
          type="error"
          message={error}
          onClose={() => setError("")}
        />
      )}

      <div className="admin-form-layout">
        <form className="content-card" onSubmit={handleSubmit}>
          <div className="section-heading">
            <div>
              <h2>{editingId !== null ? "Edit Tarif" : "Tambah Tarif"}</h2>
              <p>Masukkan detail tarif lapangan.</p>
            </div>
          </div>

          <div className="form-group">
            <label htmlFor="tariffField">Pilih Lapangan</label>

            <select
              id="tariffField"
              name="lapangan_id"
              className="form-control"
              value={form.lapangan_id}
              onChange={ubahForm}
              required
            >
              <option value="">Pilih lapangan</option>

              {fields.map((field) => (
                <option key={field.id} value={field.id}>
                  {field.nama_lapangan}
                </option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label htmlFor="tariffDay">Hari</label>

            <select
              id="tariffDay"
              name="hari"
              className="form-control"
              value={form.hari}
              onChange={ubahForm}
              required
            >
              <option value="weekday">
                Weekday (Senin–Jumat)
              </option>

              <option value="weekend">
                Weekend (Sabtu–Minggu)
              </option>
            </select>
          </div>

          <div className="form-group">
            <label htmlFor="tariffTime">Waktu Penyewaan</label>

            <select
              id="tariffTime"
              name="waktu"
              className="form-control"
              value={form.waktu}
              onChange={ubahForm}
              required
            >
              <option value="siang">
                Siang (08.00–17.00) - Tanpa Lampu
              </option>

              <option value="malam">
                Malam (17.00–23.00) - Dengan Lampu
              </option>
            </select>
          </div>

          <div className="form-group">
            <label htmlFor="tariffPrice">
              Harga per Jam (Rp)
            </label>

            <input
              id="tariffPrice"
              name="harga"
              type="number"
              min="1"
              className="form-control"
              value={form.harga}
              onChange={ubahForm}
              placeholder="Masukkan harga per jam"
              required
            />
          </div>

          <div className="form-actions">
            {editingId !== null && (
              <button
                type="button"
                className="button-secondary"
                onClick={resetForm}
              >
                Batal
              </button>
            )}

            <button
              type="submit"
              className="button-primary"
              disabled={saving}
            >
              <Plus size={16} />

              {saving
                ? "Menyimpan..."
                : editingId !== null
                  ? "Simpan Perubahan"
                  : "Tambah Tarif"}
            </button>
          </div>
        </form>

        <section className="content-card">
          <div className="section-heading">
            <div>
              <h2>Daftar Tarif</h2>
              <p>{tariffs.length} tarif terdaftar</p>
            </div>
          </div>

          {loading ? (
            <div className="empty-state">
              <p>Memuat data tarif...</p>
            </div>
          ) : tariffs.length === 0 ? (
            <div className="empty-state">
              <Wallet size={40} />
              <h3>Belum ada data tarif</h3>
              <p>Tarif yang ditambahkan akan tampil di sini.</p>
            </div>
          ) : (
            <>
              <div className="data-list">
                {paginatedTariffs.map((item) => (
                  <div className="data-list-item" key={item.id}>
                    <div>
                      <strong>{getNamaLapangan(item)}</strong>

                      <p>{getNamaHari(item)}</p>

                      <p>{getNamaWaktu(item)}</p>

                      <p>
                        {formatRupiah(Number(ambilHarga(item)))} / jam
                      </p>
                    </div>

                    <div className="row-actions">
                      <button
                        type="button"
                        className="table-action"
                        onClick={() => handleEdit(item)}
                        aria-label="Edit tarif"
                      >
                        <Pencil size={16} />
                      </button>

                      <button
                        type="button"
                        className="table-action danger-text"
                        onClick={() => setDeleteId(item.id)}
                        aria-label="Hapus tarif"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              <div className="pagination">
                <p>
                  Menampilkan {startItem}–{endItem} dari{" "}
                  {tariffs.length} tarif
                </p>

                <div className="row-actions">
                  <button
                    type="button"
                    className="table-action"
                    onClick={() =>
                      setCurrentPage((page) =>
                        Math.max(1, page - 1)
                      )
                    }
                    disabled={currentPage === 1}
                    aria-label="Halaman sebelumnya"
                  >
                    <ChevronLeft size={18} />
                  </button>

                  <span>
                    Halaman {currentPage} dari {totalPages}
                  </span>

                  <button
                    type="button"
                    className="table-action"
                    onClick={() =>
                      setCurrentPage((page) =>
                        Math.min(totalPages, page + 1)
                      )
                    }
                    disabled={currentPage === totalPages}
                    aria-label="Halaman berikutnya"
                  >
                    <ChevronRight size={18} />
                  </button>
                </div>
              </div>
            </>
          )}
        </section>
      </div>

      <ConfirmDialog
        open={Boolean(deleteId)}
        title="Hapus tarif?"
        message="Data tarif ini akan dihapus dari database."
        danger
        onCancel={() => setDeleteId(null)}
        onConfirm={handleDelete}
      />
    </div>
  );
}
