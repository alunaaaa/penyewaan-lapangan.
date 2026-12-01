
import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { api } from "../../api/client";

const BASE_URL = "http://localhost:5000";

export default function FormLapangan() {
  const navigate = useNavigate();
  const { id } = useParams();
  const editMode = Boolean(id);

  const [jenis, setJenis] = useState([]);
  const [nama, setNama] = useState("");
  const [jenisId, setJenisId] = useState("");
  const [gambar, setGambar] = useState("");
  const [fileFoto, setFileFoto] = useState(null);
  const [hapusGambar, setHapusGambar] = useState(false);
  const [deskripsi, setDeskripsi] = useState("");
  const [status, setStatus] = useState("tersedia");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    muatData();
  }, [id]);

  async function muatData() {
    try {
      setLoading(true);
      setError("");

      const [dataJenis, dataLapangan] = await Promise.all([
        api.get("/jenis-lapangan"),
        editMode ? api.get("/lapangan") : Promise.resolve([]),
      ]);

      setJenis(Array.isArray(dataJenis) ? dataJenis : []);

      if (editMode) {
        const item = dataLapangan.find(
          (row) => String(row.id) === String(id)
        );

        if (!item) {
          setError("Data lapangan tidak ditemukan.");
          return;
        }

        setNama(item.nama_lapangan || "");
        setJenisId(String(item.jenis_lapangan_id || ""));

        setGambar(
          item.gambar
            ? item.gambar.startsWith("data:image/")
              ? item.gambar
              : item.gambar.startsWith("http")
                ? item.gambar
                : `${BASE_URL}/uploads/${item.gambar}`
            : ""
        );

        setDeskripsi(item.deskripsi || "");
        setStatus(item.status || "tersedia");
      }
    } catch (err) {
      setError(err.message || "Gagal mengambil data.");
    } finally {
      setLoading(false);
    }
  }

  function pilihFoto(file) {
    if (!file) return;

    if (!["image/jpeg", "image/png"].includes(file.type)) {
      setError("Foto harus berformat JPG atau PNG.");
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      setError("Ukuran foto maksimal 10 MB.");
      return;
    }

    setFileFoto(file);
    setHapusGambar(false);
    setGambar(URL.createObjectURL(file));
    setError("");
  }

  async function handleSimpan(e) {
    e.preventDefault();
    setError("");

    if (!nama.trim() || !jenisId) {
      setError("Nama dan jenis lapangan wajib diisi.");
      return;
    }

    try {
      setSaving(true);

      const payload = new FormData();

      payload.append("nama_lapangan", nama.trim());
      payload.append("jenis_lapangan_id", Number(jenisId));
      payload.append("deskripsi", deskripsi.trim());
      payload.append("status", status);

      if (fileFoto) {
        payload.append("gambar", fileFoto);
      }

      if (hapusGambar) {
        payload.append("hapus_gambar", "true");
      }

      if (editMode) {
        await api.put(`/lapangan/${id}`, payload);
      } else {
        await api.post("/lapangan", payload);
      }

      navigate("/admin/lapangan");
    } catch (err) {
      setError(err.message || "Gagal menyimpan lapangan.");
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="admin-module">
        <p>Memuat data lapangan...</p>
      </div>
    );
  }

  return (
    <div className="admin-module field-form-page">
      <div className="admin-form-page-heading">
        <div>
          <h1>{editMode ? "EDIT LAPANGAN" : "TAMBAH LAPANGAN"}</h1>
          <p>Kelola informasi lapangan penyewaan.</p>
        </div>

        <button
          type="button"
          className="admin-outline-button"
          onClick={() => navigate("/admin/lapangan")}
        >
          ← KEMBALI
        </button>
      </div>

      <section className="admin-form-card field-form-card">
        <div className="admin-form-title">
          <strong>INFORMASI LAPANGAN</strong>
          <span>FORM INPUT</span>
        </div>

        <form onSubmit={handleSimpan} className="admin-form">
          <label>
            NAMA LAPANGAN <b>*</b>
            <input
              value={nama}
              onChange={(e) => setNama(e.target.value)}
              placeholder="Contoh: Lapangan Futsal A"
              required
            />
          </label>

          <label>
            JENIS LAPANGAN <b>*</b>
            <select
              value={jenisId}
              onChange={(e) => setJenisId(e.target.value)}
              required
            >
              <option value="">Pilih Jenis Lapangan</option>

              {jenis.map((item) => (
                <option key={item.id} value={String(item.id)}>
                  {item.nama_jenis}
                </option>
              ))}
            </select>

            {jenis.length === 0 && (
              <small className="admin-form-hint">
                Tambahkan jenis lapangan terlebih dahulu.
              </small>
            )}
          </label>

          <label>
            DESKRIPSI LAPANGAN
            <textarea
              value={deskripsi}
              onChange={(e) => setDeskripsi(e.target.value)}
              placeholder="Masukkan deskripsi lapangan..."
              rows={4}
            />
          </label>

          <label>
            FOTO LAPANGAN

            <div className="admin-upload-area">
              {gambar ? (
                <img src={gambar} alt="Preview lapangan" />
              ) : (
                <>
                  <span className="admin-upload-icon">▧</span>
                  <strong>Pilih foto lapangan</strong>
                  <small>Format JPG atau PNG, maksimal 10 MB</small>
                </>
              )}

              <input
                type="file"
                accept="image/png,image/jpeg"
                onChange={(e) => pilihFoto(e.target.files?.[0])}
              />
            </div>

            {gambar && (
              <button
                type="button"
                className="admin-remove-photo"
                onClick={() => {
                  setGambar("");
                  setFileFoto(null);
                  setHapusGambar(true);
                }}
              >
                Hapus foto
              </button>
            )}
          </label>

          <fieldset className="admin-radio-field">
            <legend>STATUS LAPANGAN <b>*</b></legend>

            <label>
              <input
                type="radio"
                name="statusLapangan"
                value="tersedia"
                checked={status === "tersedia"}
                onChange={(e) => setStatus(e.target.value)}
              />
              Tersedia
            </label>

            <label>
              <input
                type="radio"
                name="statusLapangan"
                value="tidak_tersedia"
                checked={status === "tidak_tersedia"}
                onChange={(e) => setStatus(e.target.value)}
              />
              Tidak Tersedia / Dalam Perbaikan
            </label>
          </fieldset>

          {error && <p className="admin-form-error">{error}</p>}

          <div className="admin-form-actions">
            <button
              type="button"
              className="admin-light-button"
              onClick={() => navigate("/admin/lapangan")}
            >
              BATAL
            </button>

            <button
              type="submit"
              className="admin-black-button"
              disabled={saving || jenis.length === 0}
            >
              {saving ? "MENYIMPAN..." : "SIMPAN LAPANGAN"}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
