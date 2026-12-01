
import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { api } from "../../api/client";

export default function BuatBooking() {
  const location = useLocation();
  const navigate = useNavigate();
  const { user } = useAuth();

  const jadwalTerpilih = location.state || {};

  const [daftarLapangan, setDaftarLapangan] = useState([]);
  const [daftarTarif, setDaftarTarif] = useState([]);
  const [daftarJadwal, setDaftarJadwal] = useState([]);

  const [loading, setLoading] = useState(true);
  const [loadingJadwal, setLoadingJadwal] = useState(false);
  const [menyimpan, setMenyimpan] = useState(false);
  const [error, setError] = useState("");

  const [form, setForm] = useState({
    lapanganId: jadwalTerpilih.lapanganId
      ? String(jadwalTerpilih.lapanganId)
      : "",
    tanggal: jadwalTerpilih.tanggal || "",
    jam: jadwalTerpilih.waktu
      ? jadwalTerpilih.waktu.split(" - ")[0]
      : "",
    durasi: "1",
  });

  // ==========================================
  // HELPER
  // ==========================================

  function formatRupiah(angka) {
    return `Rp${Number(angka || 0).toLocaleString("id-ID")}`;
  }

  function getTanggalHariIni() {
    const sekarang = new Date();
    const tahun = sekarang.getFullYear();
    const bulan = String(sekarang.getMonth() + 1).padStart(2, "0");
    const tanggal = String(sekarang.getDate()).padStart(2, "0");

    return `${tahun}-${bulan}-${tanggal}`;
  }

  // ==========================================
  // MENGAMBIL DATA LAPANGAN DAN TARIF
  // ==========================================

  useEffect(() => {
    let aktif = true;

    async function ambilData() {
      try {
        setLoading(true);
        setError("");

        const [dataLapangan, dataTarif] = await Promise.all([
          api.get("/lapangan"),
          api.get("/tarif"),
        ]);

        if (!aktif) return;

        setDaftarLapangan(
          Array.isArray(dataLapangan)
            ? dataLapangan
            : dataLapangan?.lapangan || dataLapangan?.data || []
        );

        setDaftarTarif(
          Array.isArray(dataTarif)
            ? dataTarif
            : dataTarif?.tarif || dataTarif?.data || []
        );
      } catch (err) {
        if (aktif) {
          setError(
            err.message || "Gagal mengambil data lapangan dan tarif."
          );
        }
      } finally {
        if (aktif) setLoading(false);
      }
    }

    ambilData();

    return () => {
      aktif = false;
    };
  }, []);

  // ==========================================
  // DATA LAPANGAN TERPILIH
  // ==========================================

  const lapangan = daftarLapangan.find(
    (item) => String(item.id) === String(form.lapanganId)
  );

  // ==========================================
  // MENENTUKAN KATEGORI HARI
  // ==========================================

  function tentukanHari(tanggal) {
    if (!tanggal) return "";

    const [tahun, bulan, hariTanggal] = tanggal
      .split("-")
      .map(Number);

    const tanggalLokal = new Date(
      tahun,
      bulan - 1,
      hariTanggal
    );

    return [0, 6].includes(tanggalLokal.getDay())
      ? "weekend"
      : "weekday";
  }

  const hari = tentukanHari(form.tanggal);

  // ==========================================
  // MENENTUKAN PERIODE BOOKING
  // ==========================================

  const jamMulai = form.jam;

  const jamMulaiAngka = jamMulai
    ? Number(jamMulai.slice(0, 2))
    : 0;

  const pakaiLampu = jamMulaiAngka >= 17 ? 1 : 0;

  const periode = !jamMulai
    ? ""
    : pakaiLampu
      ? "malam"
      : "pagi_sore";

  const namaPeriode = !jamMulai
    ? "-"
    : pakaiLampu
      ? "Malam (Menggunakan Lampu)"
      : "Pagi / Sore (Tanpa Lampu)";

  // ==========================================
  // MENCARI TARIF
  // ==========================================

  const tarifDipilih = daftarTarif.find(
    (item) =>
      Number(item.lapangan_id) === Number(form.lapanganId) &&
      String(item.tipe_hari).toLowerCase() === hari &&
      Number(item.pakai_lampu) === pakaiLampu
  );

  const harga = Number(tarifDipilih?.harga_per_jam || 0);

  // ==========================================
  // MENGAMBIL JADWAL LAPANGAN
  // ==========================================

  useEffect(() => {
    if (!form.lapanganId || !form.tanggal) {
      setDaftarJadwal([]);
      setLoadingJadwal(false);
      return;
    }

    let aktif = true;

    async function ambilJadwal() {
      try {
        setLoadingJadwal(true);
        setError("");
        setDaftarJadwal([]);

        const data = await api.get(
          `/booking/jadwal?tanggal=${form.tanggal}`
        );

        if (!aktif) return;

        const daftar = Array.isArray(data)
          ? data
          : data?.data || [];

        const lapanganTerpilih = daftar.find(
          (item) => String(item.id) === String(form.lapanganId)
        );

        setDaftarJadwal(
          Array.isArray(lapanganTerpilih?.jam)
            ? lapanganTerpilih.jam
            : []
        );
      } catch (err) {
        if (aktif) {
          setError(err.message || "Gagal mengambil jadwal.");
          setDaftarJadwal([]);
        }
      } finally {
        if (aktif) setLoadingJadwal(false);
      }
    }

    ambilJadwal();

    return () => {
      aktif = false;
    };
  }, [form.lapanganId, form.tanggal]);

  // ==========================================
  // PERHITUNGAN DURASI DAN JAM SELESAI
  // ==========================================

  const batasSelesai = !jamMulai
    ? 0
    : pakaiLampu
      ? 23
      : 17;

  const maksimalDurasi = jamMulai
    ? Math.max(0, batasSelesai - jamMulaiAngka)
    : 0;

  const durasi = Number(form.durasi);

  const jamSelesaiAngka = jamMulaiAngka + durasi;

  const jamSelesai = jamMulai
    ? `${String(jamSelesaiAngka).padStart(2, "0")}:00`
    : "";

  const durasiValid =
    Boolean(jamMulai) &&
    Number.isInteger(durasi) &&
    durasi >= 1 &&
    durasi <= maksimalDurasi;

  // ==========================================
  // MEMERIKSA SLOT BOOKING
  // ==========================================

  const slotBooking = [];

  if (durasiValid) {
    for (let i = 0; i < durasi; i++) {
      const mulaiSlot = jamMulaiAngka + i;
      const selesaiSlot = mulaiSlot + 1;

      slotBooking.push(
        `${String(mulaiSlot).padStart(2, "0")}:00 - ${String(
          selesaiSlot
        ).padStart(2, "0")}:00`
      );
    }
  }

  const semuaSlotTersedia =
    slotBooking.length > 0 &&
    slotBooking.every((waktu) =>
      daftarJadwal.some(
        (item) =>
          item.waktu === waktu &&
          item.status === "Tersedia"
      )
    );

  // ==========================================
  // TOTAL PEMBAYARAN
  // ==========================================

  const totalHarga =
    semuaSlotTersedia && tarifDipilih && harga > 0
      ? harga * durasi
      : 0;

  // ==========================================
  // MENGGANTI LAPANGAN
  // ==========================================

  function handleLapanganChange(e) {
    setError("");

    setForm((prev) => ({
      ...prev,
      lapanganId: e.target.value,
      jam: "",
      durasi: "1",
    }));
  }

  // ==========================================
  // MENGGANTI TANGGAL
  // ==========================================

  function handleTanggalChange(e) {
    setError("");

    setForm((prev) => ({
      ...prev,
      tanggal: e.target.value,
      jam: "",
      durasi: "1",
    }));
  }

  // ==========================================
  // MEMILIH JAM MULAI
  // ==========================================

  function handleJamChange(jam) {
    setError("");

    setForm((prev) => ({
      ...prev,
      jam,
      durasi: "1",
    }));
  }

  // ==========================================
  // MEMILIH DURASI
  // ==========================================

  function handleDurasiChange(e) {
    setError("");

    setForm((prev) => ({
      ...prev,
      durasi: e.target.value,
    }));
  }

  // ==========================================
  // MENYIMPAN BOOKING
  // ==========================================

  async function handleSubmit(e) {
    e.preventDefault();

    if (!lapangan || !form.tanggal || !jamMulai) {
      setError(
        "Silakan pilih lapangan, tanggal, dan jam mulai."
      );
      return;
    }

    if (!durasiValid) {
      setError("Durasi booking tidak valid.");
      return;
    }

    if (!semuaSlotTersedia) {
      setError(
        "Jadwal yang dipilih tidak tersedia untuk durasi tersebut."
      );
      return;
    }

    if (!tarifDipilih || harga <= 0) {
      setError(
        `Tarif ${hari} untuk periode ${periode} belum tersedia. Silakan hubungi admin.`
      );
      return;
    }

    try {
      setMenyimpan(true);
      setError("");

      await api.post("/booking", {
        lapangan_id: Number(form.lapanganId),
        tanggal: form.tanggal,
        jam_mulai: jamMulai,
        durasi,
      });

      alert("Booking berhasil dibuat!");

      navigate("/penyewa/riwayat", {
        replace: true,
      });
    } catch (err) {
      setError(err.message || "Gagal membuat booking.");
    } finally {
      setMenyimpan(false);
    }
  }

  // ==========================================
  // TAMPILAN
  // ==========================================

  return (
    <div className="booking-page">
      <div className="page-heading">
        <div>
          <h2>Buat Booking</h2>
          <p>
            Pilih lapangan, tanggal, jam mulai, dan durasi penyewaan.
          </p>
        </div>
      </div>

      {error && (
        <div className="booking-hint" style={{ color: "red" }}>
          {error}
        </div>
      )}

      {loading ? (
        <p>Memuat data lapangan dan tarif...</p>
      ) : (
        <form className="booking-form" onSubmit={handleSubmit}>
          {/* INFORMASI PEMESAN */}

          <div className="booking-section">
            <h3>Informasi Pemesan</h3>

            <div className="form-group">
              <label>Nama Penyewa</label>
              <input
                type="text"
                value={user?.nama || user?.name || ""}
                readOnly
              />
            </div>

            <div className="form-group">
              <label>Email</label>
              <input
                type="email"
                value={user?.email || ""}
                readOnly
              />
            </div>
          </div>

          {/* PILIH LAPANGAN */}

          <div className="booking-section">
            <h3>Pilih Lapangan</h3>

            <div className="booking-grid">
              <div className="form-group">
                <label>Lapangan</label>

                <select
                  value={form.lapanganId}
                  onChange={handleLapanganChange}
                  required
                >
                  <option value="">
                    -- Pilih Lapangan --
                  </option>

                  {daftarLapangan
                    .filter(
                      (item) => item.status === "tersedia"
                    )
                    .map((item) => (
                      <option
                        key={item.id}
                        value={item.id}
                      >
                        {item.nama_lapangan} - {item.nama_jenis}
                      </option>
                    ))}
                </select>

                {daftarLapangan.length === 0 && (
                  <small className="booking-empty">
                    Belum ada lapangan yang tersedia.
                  </small>
                )}
              </div>

              <div className="form-group">
                <label>Tanggal Booking</label>

                <input
                  type="date"
                  value={form.tanggal}
                  onChange={handleTanggalChange}
                  min={getTanggalHariIni()}
                  required
                />
              </div>
            </div>

            {lapangan && (
              <div className="booking-info-lapangan">
                <div>
                  <span>Jenis Lapangan</span>
                  <strong>
                    {lapangan.nama_jenis || "-"}
                  </strong>
                </div>

                <div>
                  <span>Kategori Hari</span>
                  <strong>
                    {hari
                      ? hari === "weekday"
                        ? "Weekday"
                        : "Weekend"
                      : "Pilih tanggal"}
                  </strong>
                </div>

                <div>
                  <span>Tarif per Jam</span>
                  <strong>
                    {tarifDipilih
                      ? formatRupiah(harga)
                      : form.tanggal
                        ? "Tarif belum tersedia"
                        : "Pilih tanggal"}
                  </strong>
                </div>
              </div>
            )}
          </div>

          {/* PILIH JAM MULAI */}

          <div className="booking-section">
            <h3>Jam Mulai Booking</h3>

            {!lapangan ? (
              <p className="booking-hint">
                Pilih lapangan terlebih dahulu.
              </p>
            ) : !form.tanggal ? (
              <p className="booking-hint">
                Pilih tanggal booking terlebih dahulu.
              </p>
            ) : loadingJadwal ? (
              <p className="booking-hint">
                Memuat jadwal...
              </p>
            ) : daftarJadwal.length === 0 ? (
              <p className="booking-hint">
                Belum ada jadwal yang tersedia.
              </p>
            ) : (
              <div className="booking-jam-grid">
                {daftarJadwal.map((item) => {
                  const tersedia =
                    item.status === "Tersedia";

                  const jam = item.waktu.split(" - ")[0];

                  return (
                    <button
                      key={item.waktu}
                      type="button"
                      disabled={!tersedia}
                      className={`booking-jam-option ${
                        jamMulai === jam ? "active" : ""
                      } ${
                        !tersedia ? "unavailable" : ""
                      }`}
                      onClick={() => handleJamChange(jam)}
                    >
                      {jam}

                      <small>
                        {tersedia ? "Tersedia" : "Terisi"}
                      </small>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* PILIH DURASI */}

          <div className="booking-section">
            <h3>Durasi Penyewaan</h3>

            <div className="form-group">
              <label>Durasi (Jam)</label>

              <select
                value={form.durasi}
                onChange={handleDurasiChange}
                disabled={!jamMulai}
              >
                {jamMulai &&
                  Array.from(
                    { length: maksimalDurasi },
                    (_, i) => i + 1
                  ).map((angka) => (
                    <option
                      key={angka}
                      value={angka}
                    >
                      {angka} Jam
                    </option>
                  ))}
              </select>

              <small className="booking-hint">
                {jamMulai
                  ? `Maksimal sampai pukul ${batasSelesai
                      .toString()
                      .padStart(2, "0")}:00`
                  : "Pilih jam mulai terlebih dahulu."}
              </small>
            </div>

            {jamMulai && (
              <div className="booking-info-lapangan">
                <div>
                  <span>Periode</span>
                  <strong>{namaPeriode}</strong>
                </div>

                <div>
                  <span>Penggunaan Lampu</span>
                  <strong>
                    {pakaiLampu ? "Ya" : "Tidak"}
                  </strong>
                </div>
              </div>
            )}
          </div>

          {/* RINCIAN PEMBAYARAN */}

          <div className="booking-total">
            <div>
              <span>Lapangan</span>
              <strong>
                {lapangan?.nama_lapangan || "-"}
              </strong>
            </div>

            <div>
              <span>Tanggal</span>
              <strong>{form.tanggal || "-"}</strong>
            </div>

            <div>
              <span>Periode</span>
              <strong>{namaPeriode}</strong>
            </div>

            <div>
              <span>Jam Mulai</span>
              <strong>{jamMulai || "-"}</strong>
            </div>

            <div>
              <span>Jam Selesai</span>
              <strong>
                {durasiValid ? jamSelesai : "-"}
              </strong>
            </div>

            <div>
              <span>Kategori Tarif</span>
              <strong>
                {hari
                  ? hari === "weekday"
                    ? "Weekday (Senin–Jumat)"
                    : "Weekend (Sabtu–Minggu)"
                  : "-"}
              </strong>
            </div>

            <div>
              <span>Durasi</span>
              <strong>
                {durasiValid ? `${durasi} Jam` : "-"}
              </strong>
            </div>

            <div>
              <span>Tarif per Jam</span>
              <strong>{formatRupiah(harga)}</strong>
            </div>

            <div className="booking-total-final">
              <span>Total Pembayaran</span>
              <strong>{formatRupiah(totalHarga)}</strong>
            </div>
          </div>

          {jamMulai &&
            durasiValid &&
            daftarJadwal.length > 0 &&
            !semuaSlotTersedia && (
              <p
                className="booking-hint"
                style={{ color: "red" }}
              >
                Sebagian jadwal pada durasi tersebut sudah terisi.
                Silakan pilih durasi atau jam mulai lain.
              </p>
            )}

          {!tarifDipilih &&
            form.lapanganId &&
            form.tanggal &&
            jamMulai && (
              <p
                className="booking-hint"
                style={{ color: "red" }}
              >
                Tarif untuk lapangan, kategori hari, dan periode
                ini belum ditemukan. Silakan periksa pengaturan
                tarif admin.
              </p>
            )}

          {/* TOMBOL */}

          <div className="booking-actions">
            <button
              type="button"
              className="btn-secondary"
              onClick={() => navigate("/penyewa/jadwal")}
            >
              Kembali
            </button>

            <button
              type="submit"
              className="btn-primary"
              disabled={
                menyimpan ||
                !lapangan ||
                !form.tanggal ||
                !jamMulai ||
                !durasiValid ||
                !semuaSlotTersedia ||
                !tarifDipilih ||
                harga <= 0
              }
            >
              {menyimpan
                ? "Menyimpan..."
                : "Buat Booking"}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
