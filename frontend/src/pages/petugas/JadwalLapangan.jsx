
import {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { api } from "../../api/client";

// ==========================================
// SLOT OPERASIONAL 08.00 - 23.00
// ==========================================

const JAM_OPERASIONAL_MULAI = 8;
const JAM_OPERASIONAL_SELESAI = 23;

const SLOT_JAM = Array.from(
  {
    length:
      JAM_OPERASIONAL_SELESAI -
      JAM_OPERASIONAL_MULAI,
  },
  (_, index) => {
    const mulai = JAM_OPERASIONAL_MULAI + index;
    const selesai = mulai + 1;

    return {
      mulai: `${String(mulai).padStart(2, "0")}:00`,
      selesai: `${String(selesai).padStart(2, "0")}:00`,
    };
  }
);

const STATUS_AKTIF = [
  "menunggu_pembayaran",
  "dikonfirmasi",
];

// ==========================================
// HELPER
// ==========================================

function ambilArray(data) {
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.data)) return data.data;

  return [];
}

function tanggalLokal() {
  const sekarang = new Date();

  const tahun = sekarang.getFullYear();
  const bulan = String(
    sekarang.getMonth() + 1
  ).padStart(2, "0");
  const hari = String(
    sekarang.getDate()
  ).padStart(2, "0");

  return `${tahun}-${bulan}-${hari}`;
}

function normalisasiTanggal(value) {
  if (!value) return "";

  const hasil = String(value)
    .trim()
    .match(/^(\d{4}-\d{2}-\d{2})/);

  return hasil ? hasil[1] : "";
}

function formatJam(value) {
  if (!value) return "";

  const hasil = String(value)
    .trim()
    .match(/^(\d{1,2}):(\d{2})/);

  if (!hasil) return "";

  return `${hasil[1].padStart(2, "0")}:${hasil[2]}`;
}

function normalisasiStatus(value) {
  return String(value || "")
    .trim()
    .toLowerCase();
}

function bentrok(booking, mulai, selesai) {
  const mulaiBooking = formatJam(
    booking.jam_mulai
  );

  const selesaiBooking = formatJam(
    booking.jam_selesai
  );

  if (!mulaiBooking || !selesaiBooking) {
    return false;
  }

  return (
    mulai < selesaiBooking &&
    selesai > mulaiBooking
  );
}

// ==========================================
// KOMPONEN JADWAL LAPANGAN
// ==========================================

export default function JadwalLapangan() {
  const navigate = useNavigate();
  const location = useLocation();

  const [lapangan, setLapangan] = useState([]);
  const [booking, setBooking] = useState([]);
  const [lapanganId, setLapanganId] = useState("");
  const [tanggal, setTanggal] = useState(
    tanggalLokal()
  );

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // ========================================
  // AMBIL DATA LAPANGAN DAN SEMUA BOOKING
  // ========================================

  const ambilData = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const [hasilLapangan, hasilBooking] =
        await Promise.all([
          api.get("/lapangan"),
          api.get("/booking/petugas"),
        ]);

      const dataLapangan = ambilArray(
        hasilLapangan
      );

      const dataBooking = ambilArray(
        hasilBooking
      );

      setLapangan(dataLapangan);
      setBooking(dataBooking);

      setLapanganId((sebelumnya) => {
        const masihAda = dataLapangan.some(
          (item) =>
            String(item.id) === String(sebelumnya)
        );

        if (sebelumnya && masihAda) {
          return sebelumnya;
        }

        return dataLapangan.length
          ? String(dataLapangan[0].id)
          : "";
      });
    } catch (err) {
      console.error(
        "Gagal mengambil jadwal:",
        err
      );

      setError(
        err.message ||
          "Gagal mengambil jadwal lapangan."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    ambilData();
  }, [ambilData, location.key]);

  // ========================================
  // LAPANGAN YANG DIPILIH
  // ========================================

  const lapanganDipilih = useMemo(() => {
    return lapangan.find(
      (item) =>
        String(item.id) === String(lapanganId)
    );
  }, [lapangan, lapanganId]);

  // ========================================
  // FILTER BOOKING AKTIF
  // ========================================

  const bookingAktif = useMemo(() => {
    return booking.filter((item) => {
      const status = normalisasiStatus(
        item.status
      );

      const idSama =
        String(item.lapangan_id) ===
        String(lapanganId);

      const tanggalSama =
        normalisasiTanggal(item.tanggal) ===
        tanggal;

      const statusAktif =
        STATUS_AKTIF.includes(status);

      return (
        idSama &&
        tanggalSama &&
        statusAktif
      );
    });
  }, [booking, lapanganId, tanggal]);

  // ========================================
  // MENENTUKAN STATUS SETIAP SLOT
  // ========================================

  const daftarSlot = useMemo(() => {
    return SLOT_JAM.map((slot) => {
      const bookingTerpilih =
        bookingAktif.find((item) =>
          bentrok(
            item,
            slot.mulai,
            slot.selesai
          )
        );

      return {
        ...slot,
        status: bookingTerpilih
          ? "Terisi"
          : "Tersedia",
        booking: bookingTerpilih || null,
      };
    });
  }, [bookingAktif]);

  // ========================================
  // JUMLAH SLOT TERSEDIA
  // ========================================

  const jumlahTersedia = daftarSlot.filter(
    (slot) => slot.status === "Tersedia"
  ).length;

  const jumlahTerisi = daftarSlot.filter(
    (slot) => slot.status === "Terisi"
  ).length;

  // ========================================
  // MEMILIH SLOT TERSEDIA
  // ========================================

  function pilihSlot(slot) {
    if (
      slot.status !== "Tersedia" ||
      !lapanganDipilih
    ) {
      return;
    }

    navigate("/petugas/tambah-booking", {
      state: {
        lapanganId: lapanganDipilih.id,
        lapangan: lapanganDipilih.nama_lapangan,
        tanggal,
        waktu: `${slot.mulai} - ${slot.selesai}`,
      },
    });
  }

  // ========================================
  // TAMPILAN
  // ========================================

  return (
    <div className="petugas-jadwal">
      <div className="petugas-jadwal-heading">
        <h1>Jadwal Lapangan</h1>
        <span>JADWAL BOOKING</span>
      </div>

      {error && (
        <p className="petugas-empty">
          {error}
        </p>
      )}

      {loading ? (
        <p className="petugas-empty">
          Memuat jadwal lapangan...
        </p>
      ) : (
        <>
          <div className="petugas-filter">
            <div className="petugas-filter-group">
              <label htmlFor="pilih-lapangan">
                PILIH LAPANGAN
              </label>

              <select
                id="pilih-lapangan"
                value={lapanganId}
                onChange={(e) =>
                  setLapanganId(e.target.value)
                }
              >
                {lapangan.map((item) => (
                  <option
                    key={item.id}
                    value={String(item.id)}
                  >
                    {item.nama_lapangan}
                  </option>
                ))}
              </select>
            </div>

            <div className="petugas-filter-group">
              <label htmlFor="pilih-tanggal">
                PILIH TANGGAL
              </label>

              <input
                id="pilih-tanggal"
                type="date"
                value={tanggal}
                min={tanggalLokal()}
                onChange={(e) =>
                  setTanggal(e.target.value)
                }
              />
            </div>

            <button
              type="button"
              className="petugas-reset-button"
              onClick={() => {
                setLapanganId(
                  lapangan.length
                    ? String(lapangan[0].id)
                    : ""
                );

                setTanggal(tanggalLokal());
              }}
            >
              RESET FILTER
            </button>
          </div>

          {!lapangan.length ? (
            <div className="petugas-slot-panel">
              <p className="petugas-empty">
                Belum ada data lapangan.
              </p>
            </div>
          ) : (
            <div className="petugas-slot-panel">
              {/* FOTO LAPANGAN */}
              {lapanganDipilih?.gambar && (
                <div className="foto-lapangan-jadwal">
                  <img
                    src={lapanganDipilih.gambar}
                    alt={lapanganDipilih.nama_lapangan}
                    onError={(e) => {
                      e.currentTarget.style.display = "none";
                    }}
                  />
                </div>
              )}

              <div className="petugas-slot-panel-heading">
                <span>
                  {lapanganDipilih?.nama_lapangan ||
                    "Jadwal Lapangan"}
                </span>

                <span>
                  Jam operasional 08.00–23.00
                </span>
              </div>

              <div className="petugas-slot-table-wrap">
                <table className="petugas-slot-table">
                  <thead>
                    <tr>
                      <th>No.</th>
                      <th>Jam</th>
                      <th>Status</th>
                      <th>Aksi</th>
                    </tr>
                  </thead>

                  <tbody>
                    {daftarSlot.map(
                      (slot, index) => {
                        const tersedia =
                          slot.status === "Tersedia";

                        return (
                          <tr
                            key={slot.mulai}
                            className={
                              !tersedia
                                ? "slot-terisi"
                                : ""
                            }
                          >
                            <td>{index + 1}</td>

                            <td>
                              {slot.mulai} –{" "}
                              {slot.selesai}
                            </td>

                            <td>
                              <span
                                className={`petugas-status ${
                                  tersedia
                                    ? "tersedia"
                                    : "terisi"
                                }`}
                              >
                                {slot.status}
                              </span>
                            </td>

                            <td>
                              {tersedia ? (
                                <button
                                  type="button"
                                  className="petugas-pilih-slot"
                                  onClick={() =>
                                    pilihSlot(slot)
                                  }
                                >
                                  Pilih Slot
                                </button>
                              ) : (
                                <span className="petugas-slot-dash">
                                  -
                                </span>
                              )}
                            </td>
                          </tr>
                        );
                      }
                    )}
                  </tbody>
                </table>
              </div>

              <div className="petugas-slot-panel-heading">
                <span>
                  Slot terisi: {jumlahTerisi} dari{" "}
                  {SLOT_JAM.length}
                </span>

                <span>
                  Slot tersedia: {jumlahTersedia} dari{" "}
                  {SLOT_JAM.length}
                </span>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
