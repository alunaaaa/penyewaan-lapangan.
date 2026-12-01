
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../../api/client";

const JAM_OPERASIONAL_MULAI = 8;
const JAM_OPERASIONAL_SELESAI = 23;

const SLOT_OPERASIONAL = Array.from(
  {
    length:
      JAM_OPERASIONAL_SELESAI -
      JAM_OPERASIONAL_MULAI,
  },
  (_, index) => {
    const mulai = JAM_OPERASIONAL_MULAI + index;
    const selesai = mulai + 1;

    return [
      `${String(mulai).padStart(2, "0")}:00`,
      `${String(selesai).padStart(2, "0")}:00`,
    ];
  }
);

// ==========================================
// HELPER
// ==========================================

function ambilArray(data) {
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.data)) return data.data;

  return [];
}

// ==========================================
// KOMPONEN JADWAL PENYEWA
// ==========================================

export default function Jadwal() {
  const [tanggal, setTanggal] = useState(
    new Date().toLocaleDateString("en-CA")
  );

  const [jenis, setJenis] = useState("Semua");
  const [pilihan, setPilihan] = useState(null);
  const [daftarLapangan, setDaftarLapangan] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // ==========================================
  // MENGAMBIL JADWAL DAN FOTO LAPANGAN
  // ==========================================

  const ambilJadwal = async () => {
    try {
      setLoading(true);
      setError("");
      setPilihan(null);

      const [dataJadwal, dataLapangan] =
        await Promise.all([
          api.get(`/booking/jadwal?tanggal=${tanggal}`),
          api.get("/lapangan"),
        ]);

      if (!Array.isArray(dataJadwal)) {
        throw new Error(
          "Format data jadwal dari server tidak valid."
        );
      }

      const daftarFoto = ambilArray(dataLapangan);

      const hasil = dataJadwal.map((lapangan) => {
        if (!Array.isArray(lapangan.jam)) {
          throw new Error(
            `Data jadwal ${
              lapangan.nama || "lapangan"
            } tidak lengkap.`
          );
        }

        // Mencocokkan foto berdasarkan ID lapangan
        const dataFoto = daftarFoto.find(
          (item) =>
            String(item.id) === String(lapangan.id)
        );

        // Membentuk slot jadwal
        const jam = SLOT_OPERASIONAL.map(
          ([mulai, selesai]) => {
            const waktu = `${mulai} - ${selesai}`;

            const slotBackend = lapangan.jam.find(
              (slot) => slot.waktu === waktu
            );

            return {
              waktu,
              status: slotBackend
                ? slotBackend.status
                : "Tidak diketahui",
            };
          }
        );

        return {
          ...lapangan,
          gambar: dataFoto?.gambar || null,
          jam,
        };
      });

      setDaftarLapangan(hasil);
    } catch (err) {
      setError(
        err.message || "Gagal mengambil jadwal."
      );

      setDaftarLapangan([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    ambilJadwal();
  }, [tanggal]);

  // ==========================================
  // DAFTAR JENIS LAPANGAN
  // ==========================================

  const daftarJenis = [
    ...new Set(
      daftarLapangan
        .map((item) => item.jenis)
        .filter(Boolean)
    ),
  ];

  // ==========================================
  // FILTER LAPANGAN
  // ==========================================

  const lapanganDitampilkan =
    jenis === "Semua"
      ? daftarLapangan
      : daftarLapangan.filter(
          (item) => item.jenis === jenis
        );

  // ==========================================
  // MEMILIH JAM MULAI
  // ==========================================

  const pilihJadwal = (lapangan, slot) => {
    if (slot.status !== "Tersedia") return;

    setPilihan({
      lapanganId: lapangan.id,
      lapangan: lapangan.nama,
      waktu: slot.waktu,
    });
  };

  // ==========================================
  // TAMPILAN
  // ==========================================

  return (
    <>
      <div className="page-heading">
        <h1>JADWAL LAPANGAN</h1>

        <p>
          Lihat ketersediaan jadwal lapangan sebelum
          melakukan pemesanan. Durasi penyewaan dapat
          dipilih setelah menentukan jam mulai.
        </p>
      </div>

      {/* FILTER JADWAL */}
      <div
        className="content-card"
        style={{ marginBottom: 15 }}
      >
        <h3 className="panel-title">
          FILTER JADWAL
        </h3>

        <div className="jadwal-filter">
          <div>
            <label className="form-label">
              Tanggal Booking
            </label>

            <input
              type="date"
              className="form-input"
              min={new Date().toLocaleDateString("en-CA")}
              value={tanggal}
              onChange={(e) => {
                setTanggal(e.target.value);
                setPilihan(null);
              }}
            />
          </div>

          <div>
            <label className="form-label">
              Jenis Lapangan
            </label>

            <select
              className="form-select"
              value={jenis}
              onChange={(e) => {
                setJenis(e.target.value);
                setPilihan(null);
              }}
            >
              <option value="Semua">
                Semua Lapangan
              </option>

              {daftarJenis.map((namaJenis) => (
                <option
                  key={namaJenis}
                  value={namaJenis}
                >
                  {namaJenis}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* KETERSEDIAAN JADWAL */}
      <div className="content-card">
        <h3 className="panel-title">
          KETERSEDIAAN JADWAL
        </h3>

        <div className="jadwal-legend">
          <span>
            <i className="legend-available" />
            Tersedia
          </span>

          <span>
            <i className="legend-booked" />
            Terisi
          </span>

          <span>
            <i className="legend-selected" />
            Dipilih
          </span>
        </div>

        <p className="booking-hint">
          Jam operasional: 08.00–23.00.
          Setiap kotak menunjukkan ketersediaan satu jam.
          Pukul 17.00–23.00 merupakan periode penggunaan lampu.
        </p>

        {loading ? (
          <p>Memuat jadwal lapangan...</p>
        ) : error ? (
          <div>
            <p>{error}</p>

            <button
              type="button"
              onClick={ambilJadwal}
            >
              Coba Lagi
            </button>
          </div>
        ) : lapanganDitampilkan.length === 0 ? (
          <p>Belum ada lapangan yang tersedia.</p>
        ) : (
          lapanganDitampilkan.map((lapangan) => (
            <div
              className="jadwal-lapangan"
              key={lapangan.id}
            >
              {/* FOTO LAPANGAN */}
              {lapangan.gambar && (
                <div className="foto-lapangan-jadwal">
                  <img
                    src={lapangan.gambar}
                    alt={lapangan.nama}
                    onError={(e) => {
                      e.currentTarget.style.display = "none";
                    }}
                  />
                </div>
              )}

              {/* INFORMASI LAPANGAN */}
              <div className="jadwal-lapangan-heading">
                <div>
                  <h4>{lapangan.nama}</h4>
                  <span>{lapangan.jenis}</span>
                </div>

                <span className="jadwal-date">
                  {tanggal}
                </span>
              </div>

              {/* SLOT JADWAL */}
              <div className="jadwal-slot-grid">
                {lapangan.jam.map((slot) => {
                  const selected =
                    pilihan?.lapanganId === lapangan.id &&
                    pilihan?.waktu === slot.waktu;

                  const tersedia =
                    slot.status === "Tersedia";

                  return (
                    <button
                      type="button"
                      key={slot.waktu}
                      disabled={!tersedia}
                      className={`jadwal-slot ${
                        !tersedia
                          ? "slot-booked"
                          : selected
                          ? "slot-selected"
                          : "slot-available"
                      }`}
                      onClick={() =>
                        pilihJadwal(lapangan, slot)
                      }
                    >
                      <strong>{slot.waktu}</strong>

                      <span>
                        {selected
                          ? "Dipilih"
                          : slot.status}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          ))
        )}

        {/* JADWAL TERPILIH */}
        {pilihan && !loading && (
          <div className="jadwal-selection">
            <div>
              <strong>Jadwal dipilih</strong>

              <p>
                {pilihan.lapangan} — {pilihan.waktu}
              </p>

              <small>
                Durasi penyewaan dapat ditentukan pada
                halaman berikutnya.
              </small>
            </div>

            <Link
              to="/penyewa/buat-booking"
              state={{
                ...pilihan,
                tanggal,
              }}
              className="dark-button"
            >
              Booking Sekarang →
            </Link>
          </div>
        )}
      </div>
    </>
  );
}
