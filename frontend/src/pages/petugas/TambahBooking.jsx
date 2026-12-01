
import { useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { api } from "../../api/client";

const JAM_BUKA = "08:00";
const JAM_SIANG = "17:00";
const JAM_TUTUP = "23:00";

const DAFTAR_JAM = Array.from({ length: 16 }, (_, i) => {
  const jam = String(8 + i).padStart(2, "0");
  return `${jam}:00`;
});

function formatJam(value) {
  if (!value) return "";

  const bagian = String(value).trim().split(":");
  if (bagian.length < 2) return "";

  return `${bagian[0].padStart(2, "0")}:${bagian[1].padStart(2, "0")}`;
}

function pecahWaktu(waktu = "") {
  const bagian = String(waktu).split("-").map((item) => item.trim());

  return {
    mulai: formatJam(bagian[0]),
    selesai: formatJam(bagian[1]),
  };
}

function keMenit(waktu) {
  if (!waktu) return 0;

  const [jam, menit] = formatJam(waktu).split(":").map(Number);
  return jam * 60 + menit;
}

function hitungDurasi(mulai, selesai) {
  if (!mulai || !selesai) return 0;

  const selisih = keMenit(selesai) - keMenit(mulai);
  return selisih > 0 ? selisih / 60 : 0;
}

function rupiah(value) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(Number(value) || 0);
}

function waktuBentrok(booking, mulaiBaru, selesaiBaru) {
  const mulaiLama = formatJam(booking.jam_mulai);
  const selesaiLama = formatJam(booking.jam_selesai);

  if (!mulaiLama || !selesaiLama) return false;

  return mulaiBaru < selesaiLama && selesaiBaru > mulaiLama;
}

function ambilIsi(response) {
  if (
    response &&
    typeof response === "object" &&
    !Array.isArray(response) &&
    response.success !== undefined &&
    response.data !== undefined
  ) {
    return response.data;
  }

  return response;
}

function ambilArray(response) {
  const data = ambilIsi(response);

  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.data)) return data.data;

  return [];
}

function tanggalLokal() {
  const sekarang = new Date();

  const tahun = sekarang.getFullYear();
  const bulan = String(sekarang.getMonth() + 1).padStart(2, "0");
  const hari = String(sekarang.getDate()).padStart(2, "0");

  return `${tahun}-${bulan}-${hari}`;
}

function pesanError(err) {
  return err?.message || "Terjadi kesalahan pada server.";
}

function nilaiLampu(value) {
  return value === true || value === 1 || value === "1";
}

export default function TambahBooking() {
  const navigate = useNavigate();
  const location = useLocation();

  const pilihan = location.state || {};
  const waktuAwal = pecahWaktu(pilihan.waktu || "");

  const [lapangan, setLapangan] = useState([]);
  const [tarif, setTarif] = useState([]);
  const [booking, setBooking] = useState([]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const [form, setForm] = useState({
    nama: "",
    noHp: "",
    lapanganId: String(pilihan.lapanganId || ""),
    tanggal: pilihan.tanggal || "",
    jamMulai: waktuAwal.mulai,
    jamSelesai: waktuAwal.selesai,
  });

  useEffect(() => {
    let aktif = true;

    async function ambilData() {
      try {
        setLoading(true);
        setError("");

        const [hasilLapangan, hasilTarif, hasilBooking] =
          await Promise.all([
            api.get("/lapangan"),
            api.get("/tarif"),
            api.get("/booking/petugas"),
          ]);

        if (!aktif) return;

        setLapangan(ambilArray(hasilLapangan));
        setTarif(ambilArray(hasilTarif));
        setBooking(ambilArray(hasilBooking));
      } catch (err) {
        if (aktif) setError(pesanError(err));
      } finally {
        if (aktif) setLoading(false);
      }
    }

    ambilData();

    return () => {
      aktif = false;
    };
  }, []);

  const lapanganDipilih = lapangan.find(
    (item) => String(item.id) === String(form.lapanganId)
  );

  const tanggalDipilih = form.tanggal
    ? new Date(`${form.tanggal}T00:00:00`)
    : null;

  const hari = tanggalDipilih
    ? [0, 6].includes(tanggalDipilih.getDay())
      ? "weekend"
      : "weekday"
    : "";

  const pakaiLampu = form.jamMulai >= JAM_SIANG;

  const periode = pakaiLampu ? "Malam" : "Pagi / Sore";

  const batasSelesai = pakaiLampu ? JAM_TUTUP : JAM_SIANG;

  const pilihanJamSelesai = DAFTAR_JAM.filter(
    (jam) => jam > form.jamMulai && jam <= batasSelesai
  );

  const tarifDipilih = tarif.find(
    (item) =>
      String(item.lapangan_id) === String(form.lapanganId) &&
      String(item.tipe_hari).toLowerCase() === hari &&
      nilaiLampu(item.pakai_lampu) === pakaiLampu
  );

  const hargaPerJam = Number(tarifDipilih?.harga_per_jam || 0);

  const durasi = hitungDurasi(form.jamMulai, form.jamSelesai);
  const total = durasi * hargaPerJam;

  const bentrok = useMemo(() => {
    if (
      !form.lapanganId ||
      !form.tanggal ||
      !form.jamMulai ||
      !form.jamSelesai
    ) {
      return false;
    }

    return booking.some((item) => {
      const status = String(item.status || "").toLowerCase();

      if (["dibatalkan", "selesai"].includes(status)) {
        return false;
      }

      return (
        String(item.lapangan_id) === String(form.lapanganId) &&
        String(item.tanggal).slice(0, 10) === form.tanggal &&
        waktuBentrok(item, form.jamMulai, form.jamSelesai)
      );
    });
  }, [booking, form]);

  function ubahForm(e) {
    const { name, value } = e.target;

    setForm((prev) => ({
      ...prev,
      [name]:
        name === "jamMulai" || name === "jamSelesai"
          ? formatJam(value)
          : value,
      ...(name === "jamMulai" ? { jamSelesai: "" } : {}),
    }));

    setError("");
  }

  function validasiJam() {
    if (!form.jamMulai || !form.jamSelesai) {
      return "Jam mulai dan selesai wajib dipilih.";
    }

    if (form.jamMulai < JAM_BUKA) {
      return "Jam mulai tidak boleh sebelum pukul 08.00.";
    }

    if (form.jamMulai >= JAM_TUTUP) {
      return "Jam mulai terakhir adalah pukul 22.00.";
    }

    if (form.jamSelesai > batasSelesai) {
      return pakaiLampu
        ? "Booking malam tidak boleh melewati pukul 23.00."
        : "Booking tanpa lampu tidak boleh melewati pukul 17.00.";
    }

    if (form.jamSelesai <= form.jamMulai) {
      return "Jam selesai harus lebih besar dari jam mulai.";
    }

    if (
      keMenit(form.jamMulai) % 60 !== 0 ||
      keMenit(form.jamSelesai) % 60 !== 0
    ) {
      return "Jam booking harus menggunakan kelipatan satu jam.";
    }

    return "";
  }

  async function simpanBooking(e) {
    e.preventDefault();

    if (saving) return;

    if (!form.nama.trim()) {
      setError("Nama pelanggan wajib diisi.");
      return;
    }

    if (!lapanganDipilih) {
      setError("Silakan pilih lapangan.");
      return;
    }

    if (!form.tanggal || !form.jamMulai || !form.jamSelesai) {
      setError("Tanggal dan jam booking wajib diisi.");
      return;
    }

    if (form.tanggal < tanggalLokal()) {
      setError("Tidak bisa booking tanggal yang sudah lewat.");
      return;
    }

    const errorJam = validasiJam();

    if (errorJam) {
      setError(errorJam);
      return;
    }

    if (durasi <= 0 || !Number.isInteger(durasi)) {
      setError("Durasi booking minimal 1 jam.");
      return;
    }

    if (hargaPerJam <= 0) {
      setError(
        `Tarif ${periode.toLowerCase()} untuk lapangan dan hari tersebut belum tersedia.`
      );
      return;
    }

    if (bentrok) {
      setError("Jadwal lapangan pada waktu tersebut sudah terisi.");
      return;
    }

    try {
      setSaving(true);
      setError("");

      const hasil = await api.post("/booking/petugas", {
        nama_pelanggan: form.nama.trim(),
        no_hp_pelanggan: form.noHp.trim(),
        lapangan_id: Number(form.lapanganId),
        tanggal: form.tanggal,
        jam_mulai: formatJam(form.jamMulai),
        durasi,
      });

      const dataHasil = ambilIsi(hasil);
      const kodeBooking = dataHasil?.kode_booking || "-";

      alert(`Booking berhasil dibuat.\nKode booking: ${kodeBooking}`);

      navigate("/petugas/booking");
    } catch (err) {
      setError(pesanError(err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="petugas-buat-booking">
      <h1 className="petugas-buat-title">Buat Booking</h1>

      {loading ? (
        <p>Memuat data booking...</p>
      ) : (
        <form onSubmit={simpanBooking}>
          <div className="petugas-buat-layout">
            <section className="petugas-buat-card">
              <div className="petugas-buat-card-heading">
                <span>Detail Booking</span>
                <small>ID: AUTO-GENERATED</small>
              </div>

              {error && (
                <p className="petugas-buat-warning">{error}</p>
              )}

              <div className="petugas-buat-field full">
                <label>NAMA PELANGGAN</label>
                <input
                  type="text"
                  name="nama"
                  value={form.nama}
                  onChange={ubahForm}
                  placeholder="Masukkan nama pelanggan"
                  maxLength={100}
                  required
                />
              </div>

              <div className="petugas-buat-field full">
                <label>NOMOR HP PELANGGAN</label>
                <input
                  type="tel"
                  name="noHp"
                  value={form.noHp}
                  onChange={ubahForm}
                  placeholder="Masukkan nomor HP pelanggan"
                  maxLength={20}
                />
              </div>

              <div className="petugas-buat-fields">
                <div className="petugas-buat-field">
                  <label>PILIH LAPANGAN</label>
                  <select
                    name="lapanganId"
                    value={form.lapanganId}
                    onChange={ubahForm}
                    required
                  >
                    <option value="">Pilih lapangan</option>

                    {lapangan.map((item) => (
                      <option key={item.id} value={String(item.id)}>
                        {item.nama_lapangan}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="petugas-buat-field">
                  <label>PILIH TANGGAL</label>
                  <input
                    type="date"
                    name="tanggal"
                    value={form.tanggal}
                    min={tanggalLokal()}
                    onChange={ubahForm}
                    required
                  />
                </div>

                <div className="petugas-buat-field">
                  <label>PILIH JAM MULAI</label>
                  <select
                    name="jamMulai"
                    value={form.jamMulai}
                    onChange={ubahForm}
                    required
                  >
                    <option value="">Pilih jam mulai</option>

                    {DAFTAR_JAM.slice(0, -1).map((jam) => (
                      <option key={jam} value={jam}>
                        {jam}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="petugas-buat-field">
                  <label>PILIH JAM SELESAI</label>
                  <select
                    name="jamSelesai"
                    value={form.jamSelesai}
                    onChange={ubahForm}
                    required
                    disabled={!form.jamMulai}
                  >
                    <option value="">Pilih jam selesai</option>

                    {pilihanJamSelesai.map((jam) => (
                      <option key={jam} value={jam}>
                        {jam}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {bentrok && (
                <p className="petugas-buat-warning">
                  Jadwal lapangan pada waktu ini sudah terisi.
                </p>
              )}

              {!lapangan.length && (
                <p className="petugas-buat-warning">
                  Belum ada data lapangan dari database.
                </p>
              )}

              <div className="petugas-buat-actions">
                <button
                  type="button"
                  onClick={() => navigate(-1)}
                  className="petugas-buat-cancel"
                  disabled={saving}
                >
                  Batal
                </button>

                <button
                  type="submit"
                  className="petugas-buat-submit"
                  disabled={saving || !lapangan.length || bentrok}
                >
                  {saving ? "Menyimpan..." : "Simpan Booking"}
                </button>
              </div>
            </section>

            <aside className="petugas-buat-side">
              <section className="petugas-buat-summary">
                <h2>Ringkasan Perhitungan</h2>

                <div className="petugas-buat-summary-row">
                  <span>Hari</span>
                  <strong>
                    {hari
                      ? hari === "weekend"
                        ? "Weekend"
                        : "Weekday"
                      : "-"}
                  </strong>
                </div>

                <div className="petugas-buat-summary-row">
                  <span>Periode</span>
                  <strong>{form.jamMulai ? periode : "-"}</strong>
                </div>

                <div className="petugas-buat-summary-row">
                  <span>Penggunaan Lampu</span>
                  <strong>
                    {form.jamMulai
                      ? pakaiLampu
                        ? "Ya"
                        : "Tidak"
                      : "-"}
                  </strong>
                </div>

                <div className="petugas-buat-summary-row">
                  <span>Tarif per Jam</span>
                  <strong>{rupiah(hargaPerJam)}</strong>
                </div>

                <div className="petugas-buat-summary-row">
                  <span>Durasi</span>
                  <strong>{durasi || 0} Jam</strong>
                </div>

                <div className="petugas-buat-summary-row">
                  <span>Total Biaya</span>
                  <strong className="petugas-buat-total">
                    {rupiah(total)}
                  </strong>
                </div>

                {form.tanggal && form.lapanganId && form.jamMulai && hargaPerJam <= 0 && (
                  <p className="petugas-buat-warning">
                    Tarif untuk periode dan hari tersebut belum tersedia.
                  </p>
                )}

                <div className="petugas-buat-status">
                  Status Awal: Menunggu Pembayaran
                </div>
              </section>

              <section className="petugas-buat-note">
                <strong>CATATAN PETUGAS</strong>
                <p>
                  Pastikan jadwal lapangan tidak bentrok sebelum
                  menyimpan booking. Pembayaran dilakukan secara
                  tunai kepada petugas.
                </p>
              </section>
            </aside>
          </div>
        </form>
      )}
    </div>
  );
}
