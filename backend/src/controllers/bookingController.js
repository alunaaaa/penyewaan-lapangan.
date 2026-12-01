
const db = require("../config/database");
const catatAktivitas = require("../utils/auditLogger");

// ==========================================
// KONSTANTA
// ==========================================

const JAM_OPERASIONAL_MULAI = 8;
const JAM_OPERASIONAL_SIANG = 17;
const JAM_OPERASIONAL_SELESAI = 23;

const STATUS_BOOKING_AKTIF = [
  "menunggu_pembayaran",
  "dikonfirmasi",
];

function parseTanggalLokal(tanggal) {
  if (!tanggal || !/^\d{4}-\d{2}-\d{2}$/.test(String(tanggal))) {
    return null;
  }

  const [tahun, bulan, hari] = String(tanggal).split("-").map(Number);
  const hasil = new Date(tahun, bulan - 1, hari);

  if (
    hasil.getFullYear() !== tahun ||
    hasil.getMonth() !== bulan - 1 ||
    hasil.getDate() !== hari
  ) {
    return null;
  }

  return hasil;
}

function idValid(id) {
  return /^[1-9]\d*$/.test(String(id || ""));
}

function jamValid(jam) {
  return /^([01]\d|2[0-3]):[0-5]\d$/.test(String(jam || ""));
}

function formatJam(jam) {
  if (!jam) return "";
  return String(jam).slice(0, 5);
}

function buatSlotWaktu() {
  return Array.from(
    {
      length: JAM_OPERASIONAL_SELESAI - JAM_OPERASIONAL_MULAI,
    },
    (_, index) => {
      const mulai = JAM_OPERASIONAL_MULAI + index;
      const selesai = mulai + 1;

      return {
        mulai: `${String(mulai).padStart(2, "0")}:00`,
        selesai: `${String(selesai).padStart(2, "0")}:00`,
        status: "Tersedia",
      };
    }
  );
}

function waktuBentrok(mulaiA, selesaiA, mulaiB, selesaiB) {
  return mulaiA < selesaiB && selesaiA > mulaiB;
}
 
async function catatAudit(userId, aksi, keterangan) {
  try {
    await catatAktivitas(userId, aksi, keterangan);
  } catch (error) {
    console.error("Gagal mencatat aktivitas:", error);
  }
}

// ==========================================
// BOOKING MILIK PENYEWA
// ==========================================

exports.getBookingSaya = async (req, res) => {
  try {
    const [booking] = await db.execute(
      `SELECT
        b.id,
        b.kode_booking,
        b.user_id,
        COALESCE(NULLIF(b.nama_pelanggan, ''), u.nama) AS nama_penyewa,
        COALESCE(NULLIF(b.no_hp_pelanggan, ''), u.no_hp) AS no_hp,
        b.lapangan_id,
        l.nama_lapangan,
        j.nama_jenis,
        DATE_FORMAT(b.tanggal, '%Y-%m-%d') AS tanggal,
        TIME_FORMAT(b.jam_mulai, '%H:%i') AS jam_mulai,
        TIME_FORMAT(b.jam_selesai, '%H:%i') AS jam_selesai,
        b.durasi,
        b.total_harga,
        b.status,
        b.created_at
      FROM booking b
      LEFT JOIN users u ON b.user_id = u.id
      LEFT JOIN lapangan l ON b.lapangan_id = l.id
      LEFT JOIN jenis_lapangan j ON l.jenis_lapangan_id = j.id
      WHERE b.user_id = ?
      ORDER BY b.created_at DESC`,
      [req.user.id]
    );

    return res.json(booking);
  } catch (error) {
    console.error("Gagal mengambil booking penyewa:", error);

    return res.status(500).json({
      message: "Gagal mengambil data booking",
    });
  }
};

// ==========================================
// MEMBATALKAN BOOKING PENYEWA
// ==========================================

exports.batalkanBooking = async (req, res) => {
  try {
    const { id } = req.params;

    if (!idValid(id)) {
      return res.status(400).json({
        message: "ID booking tidak valid",
      });
    }

    const [result] = await db.execute(
      `UPDATE booking
       SET status = 'dibatalkan'
       WHERE id = ?
       AND user_id = ?
       AND status = 'menunggu_pembayaran'`,
      [id, req.user.id]
    );

    if (result.affectedRows === 0) {
      const [booking] = await db.execute(
        `SELECT id, status
         FROM booking
         WHERE id = ? AND user_id = ?
         LIMIT 1`,
        [id, req.user.id]
      );

      if (booking.length === 0) {
        return res.status(404).json({
          message: "Booking tidak ditemukan",
        });
      }

      return res.status(400).json({
        message: "Booking ini tidak dapat dibatalkan",
      });
    }

    await catatAudit(
      req.user.id,
      "Pembatalan Booking",
      `Penyewa membatalkan booking ID ${id}`
    );

    return res.json({
      message: "Booking berhasil dibatalkan",
    });
  } catch (error) {
    console.error("Gagal membatalkan booking:", error);

    return res.status(500).json({
      message: "Gagal membatalkan booking",
    });
  }
};

// ==========================================
// JADWAL LAPANGAN PENYEWA
// ==========================================

exports.getJadwal = async (req, res) => {
  try {
    const { tanggal } = req.query;

    const tanggalValid = parseTanggalLokal(tanggal);

    if (!tanggalValid) {
      return res.status(400).json({
        message: "Tanggal booking tidak valid",
      });
    }

    const [data] = await db.execute(
      `SELECT
        l.id,
        l.nama_lapangan,
        j.nama_jenis,
        l.status,
        TIME_FORMAT(b.jam_mulai, '%H:%i') AS jam_mulai,
        TIME_FORMAT(b.jam_selesai, '%H:%i') AS jam_selesai
      FROM lapangan l
      INNER JOIN jenis_lapangan j
        ON l.jenis_lapangan_id = j.id
      LEFT JOIN booking b
        ON b.lapangan_id = l.id
        AND b.tanggal = ?
        AND b.status IN (?, ?)
      WHERE l.status = 'tersedia'
      ORDER BY l.id ASC`,
      [
        tanggal,
        STATUS_BOOKING_AKTIF[0],
        STATUS_BOOKING_AKTIF[1],
      ]
    );

    const daftarLapangan = {};

    data.forEach((item) => {
      if (!daftarLapangan[item.id]) {
        daftarLapangan[item.id] = {
          id: item.id,
          nama: item.nama_lapangan,
          jenis: item.nama_jenis,
          jam: buatSlotWaktu().map((slot) => ({
            waktu: `${slot.mulai} - ${slot.selesai}`,
            status: "Tersedia",
          })),
        };
      }

      if (item.jam_mulai && item.jam_selesai) {
        daftarLapangan[item.id].jam.forEach((slot) => {
          const [mulaiSlot, selesaiSlot] = slot.waktu.split(" - ");

          if (
            waktuBentrok(
              item.jam_mulai,
              item.jam_selesai,
              mulaiSlot,
              selesaiSlot
            )
          ) {
            slot.status = "Terisi";
          }
        });
      }
    });

    return res.json(Object.values(daftarLapangan));
  } catch (error) {
    console.error("Gagal mengambil jadwal:", error);

    return res.status(500).json({
      message: "Gagal mengambil jadwal lapangan",
    });
  }
};

// PROSES BOOKING BERSAMA
// Digunakan oleh penyewa dan petugas

async function prosesBooking({
  userId,
  namaPelanggan,
  noHpPelanggan,
  lapanganId,
  tanggal,
  jamMulai,
  durasi,
}) {
  let connection;
  let transaksiAktif = false;

  try {
    const durasiBooking = Number(durasi);
    const jamMulaiFormat = formatJam(jamMulai);

    if (
      !idValid(lapanganId) ||
      !tanggal ||
      !jamValid(jamMulaiFormat) ||
      durasi === undefined ||
      durasi === null ||
      durasi === "" ||
      !Number.isInteger(durasiBooking) ||
      durasiBooking < 1 ||
      durasiBooking > 9
    ) {
      return {
        status: 400,
        message: "Data booking belum lengkap atau tidak valid",
      };
    }

    const tanggalBooking = parseTanggalLokal(tanggal);

    if (!tanggalBooking) {
      return {
        status: 400,
        message: "Tanggal booking tidak valid",
      };
    }

    const hariIni = new Date();
    hariIni.setHours(0, 0, 0, 0);

    if (tanggalBooking < hariIni) {
      return {
        status: 400,
        message: "Tidak bisa booking tanggal yang sudah lewat",
      };
    }

    const jamMulaiAngka = Number(jamMulaiFormat.slice(0, 2));
    const menitMulai = Number(jamMulaiFormat.slice(3, 5));

    if (
      menitMulai !== 0 ||
      jamMulaiAngka < JAM_OPERASIONAL_MULAI ||
      jamMulaiAngka >= JAM_OPERASIONAL_SELESAI
    ) {
      return {
        status: 400,
        message: "Jam mulai harus antara pukul 08.00 sampai 22.00",
      };
    }

    // Pukul 08.00–16.00 tidak menggunakan lampu.
    // Pukul 17.00–22.00 menggunakan lampu.
    const pakaiLampu =
      jamMulaiAngka >= JAM_OPERASIONAL_SIANG ? 1 : 0;

    // Booking tanpa lampu hanya sampai pukul 17.00.
    // Booking malam hanya sampai pukul 23.00.
    const batasSelesai = pakaiLampu
      ? JAM_OPERASIONAL_SELESAI
      : JAM_OPERASIONAL_SIANG;

    const jamSelesaiAngka = jamMulaiAngka + durasiBooking;

    if (jamSelesaiAngka > batasSelesai) {
      return {
        status: 400,
        message: pakaiLampu
          ? "Booking malam tidak boleh melewati pukul 23.00"
          : "Booking tanpa lampu tidak boleh melewati pukul 17.00",
      };
    }

    const jamSelesai =
      `${String(jamSelesaiAngka).padStart(2, "0")}:00`;

    const hari = [0, 6].includes(tanggalBooking.getDay())
      ? "weekend"
      : "weekday";

    connection = await db.getConnection();

    await connection.beginTransaction();
    transaksiAktif = true;

    const [lapangan] = await connection.execute(
      `SELECT id, nama_lapangan
       FROM lapangan
       WHERE id = ?
       AND status = 'tersedia'
       FOR UPDATE`,
      [lapanganId]
    );

    if (lapangan.length === 0) {
      await connection.rollback();
      transaksiAktif = false;

      return {
        status: 404,
        message: "Lapangan tidak ditemukan atau tidak tersedia",
      };
    }

    // Tarif disesuaikan dengan hari dan penggunaan lampu.
    const [tarif] = await connection.execute(
      `SELECT harga_per_jam
       FROM tarif
       WHERE lapangan_id = ?
       AND tipe_hari = ?
       AND pakai_lampu = ?
       LIMIT 1`,
      [lapanganId, hari, pakaiLampu]
    );

    if (tarif.length === 0) {
      await connection.rollback();
      transaksiAktif = false;

      return {
        status: 400,
        message: pakaiLampu
          ? "Tarif malam dengan lampu belum tersedia"
          : "Tarif pagi/sore belum tersedia",
      };
    }

    const hargaPerJam = Number(tarif[0].harga_per_jam);

    if (!Number.isFinite(hargaPerJam) || hargaPerJam <= 0) {
      await connection.rollback();
      transaksiAktif = false;

      return {
        status: 400,
        message: "Harga tarif lapangan tidak valid",
      };
    }

    // Memeriksa apakah jadwal sudah dipesan.
    const [bentrok] = await connection.execute(
      `SELECT id
       FROM booking
       WHERE lapangan_id = ?
       AND tanggal = ?
       AND status IN (?, ?)
       AND jam_mulai < ?
       AND jam_selesai > ?
       LIMIT 1`,
      [
        lapanganId,
        tanggal,
        STATUS_BOOKING_AKTIF[0],
        STATUS_BOOKING_AKTIF[1],
        jamSelesai,
        jamMulaiFormat,
      ]
    );

    if (bentrok.length > 0) {
      await connection.rollback();
      transaksiAktif = false;

      return {
        status: 409,
        message: "Sebagian jadwal tersebut sudah dibooking",
      };
    }

    const totalHarga = hargaPerJam * durasiBooking;

    if (!Number.isSafeInteger(totalHarga)) {
      await connection.rollback();
      transaksiAktif = false;

      return {
        status: 400,
        message: "Total harga booking tidak valid",
      };
    }

    const kodeBooking =
      "BK" +
      Date.now() +
      Math.floor(100000 + Math.random() * 900000);

    const [hasil] = await connection.execute(
      `INSERT INTO booking
       (
         kode_booking,
         user_id,
         nama_pelanggan,
         no_hp_pelanggan,
         lapangan_id,
         tanggal,
         jam_mulai,
         jam_selesai,
         durasi,
         total_harga,
         status
       )
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        kodeBooking,
        userId || null,
        namaPelanggan || null,
        noHpPelanggan || null,
        lapanganId,
        tanggal,
        jamMulaiFormat,
        jamSelesai,
        durasiBooking,
        totalHarga,
        "menunggu_pembayaran",
      ]
    );

    await connection.commit();
    transaksiAktif = false;

    return {
      status: 201,
      data: {
        message: "Booking berhasil dibuat",
        id: hasil.insertId,
        kode_booking: kodeBooking,
        user_id: userId || null,
        nama_pelanggan: namaPelanggan || null,
        no_hp_pelanggan: noHpPelanggan || null,
        lapangan: lapangan[0].nama_lapangan,
        lapangan_id: Number(lapanganId),
        tanggal,
        hari,
        pakai_lampu: pakaiLampu,
        periode: pakaiLampu ? "malam" : "pagi_sore",
        harga_per_jam: hargaPerJam,
        jam_mulai: jamMulaiFormat,
        jam_selesai: jamSelesai,
        durasi: durasiBooking,
        total_harga: totalHarga,
        status: "menunggu_pembayaran",
      },
    };
  } catch (error) {
    if (connection && transaksiAktif) {
      try {
        await connection.rollback();
      } catch (rollbackError) {
        console.error("Gagal rollback transaksi:", rollbackError);
      }
    }

    throw error;
  } finally {
    if (connection) {
      connection.release();
    }
  }
}

// ==========================================
// BOOKING MANDIRI PENYEWA
// ==========================================

exports.createBooking = async (req, res) => {
  try {
    // Ambil data penyewa yang sedang login.
    const [users] = await db.execute(
      `SELECT id, nama, no_hp
       FROM users
       WHERE id = ?
       AND role = 'penyewa'
       LIMIT 1`,
      [req.user.id]
    );

    if (users.length === 0) {
      return res.status(404).json({
        message: "Data akun penyewa tidak ditemukan",
      });
    }

    const penyewa = users[0];

    // Simpan nama dan nomor HP penyewa ke tabel booking.
    const hasil = await prosesBooking({
      userId: penyewa.id,
      namaPelanggan: penyewa.nama,
      noHpPelanggan: penyewa.no_hp,
      lapanganId: req.body.lapangan_id,
      tanggal: req.body.tanggal,
      jamMulai: req.body.jam_mulai,
      durasi: req.body.durasi,
    });

    if (hasil.status !== 201) {
      return res.status(hasil.status).json({
        message: hasil.message,
      });
    }

    await catatAudit(
      req.user.id,
      "Booking",
      `Membuat booking ${hasil.data.kode_booking} untuk ${penyewa.nama}, total Rp${hasil.data.total_harga}`
    );

    return res.status(201).json(hasil.data);
  } catch (error) {
    console.error("Gagal membuat booking penyewa:", error);

    return res.status(500).json({
      message: "Gagal membuat booking",
    });
  }
};

// ==========================================
// BOOKING PETUGAS
// ==========================================

exports.createBookingPetugas = async (req, res) => {
  try {
    const {
      nama_pelanggan,
      no_hp_pelanggan,
      lapangan_id,
      tanggal,
      jam_mulai,
      durasi,
      user_id,
    } = req.body;

    const namaPelanggan = String(nama_pelanggan || "").trim();
    const noHpPelanggan = String(no_hp_pelanggan || "").trim();

    if (!namaPelanggan) {
      return res.status(400).json({
        message: "Nama pelanggan wajib diisi",
      });
    }

    if (namaPelanggan.length > 100) {
      return res.status(400).json({
        message: "Nama pelanggan maksimal 100 karakter",
      });
    }

    if (noHpPelanggan.length > 20) {
      return res.status(400).json({
        message: "Nomor HP maksimal 20 karakter",
      });
    }

    let userId = null;

    if (user_id !== undefined && user_id !== null && user_id !== "") {
      if (!idValid(user_id)) {
        return res.status(400).json({
          message: "ID penyewa tidak valid",
        });
      }

      const [users] = await db.execute(
        `SELECT id
         FROM users
         WHERE id = ?
         AND role = 'penyewa'
         LIMIT 1`,
        [user_id]
      );

      if (users.length === 0) {
        return res.status(404).json({
          message: "Akun penyewa tidak ditemukan",
        });
      }

      userId = Number(user_id);
    }

    const hasil = await prosesBooking({
      userId,
      namaPelanggan,
      noHpPelanggan: noHpPelanggan || null,
      lapanganId: lapangan_id,
      tanggal,
      jamMulai: jam_mulai,
      durasi,
    });

    if (hasil.status !== 201) {
      return res.status(hasil.status).json({
        message: hasil.message,
      });
    }

    await catatAudit(
      req.user.id,
      "Booking Petugas",
      `Petugas membuat booking ${hasil.data.kode_booking} atas nama ${namaPelanggan}, total Rp${hasil.data.total_harga}`
    );

    return res.status(201).json({
      ...hasil.data,
      dibuat_oleh: "petugas",
    });
  } catch (error) {
    console.error("Gagal membuat booking petugas:", error);

    return res.status(500).json({
      message: "Gagal membuat booking pelanggan",
    });
  }
};

// ==========================================
// SEMUA BOOKING PETUGAS
// Bisa difilter: /booking/petugas?tanggal=YYYY-MM-DD
// ==========================================

exports.getAllBookings = async (req, res) => {
  try {
    const { tanggal } = req.query;

    let query = `
      SELECT
        b.id,
        b.kode_booking,
        b.user_id,
        COALESCE(NULLIF(b.nama_pelanggan, ''), u.nama) AS nama_penyewa,
        COALESCE(NULLIF(b.no_hp_pelanggan, ''), u.no_hp) AS no_hp,
        b.nama_pelanggan,
        b.no_hp_pelanggan,
        b.lapangan_id,
        l.nama_lapangan,
        j.nama_jenis,
        DATE_FORMAT(b.tanggal, '%Y-%m-%d') AS tanggal,
        TIME_FORMAT(b.jam_mulai, '%H:%i') AS jam_mulai,
        TIME_FORMAT(b.jam_selesai, '%H:%i') AS jam_selesai,
        b.durasi,
        b.total_harga,
        b.status,
        b.created_at
      FROM booking b
      LEFT JOIN users u ON b.user_id = u.id
      LEFT JOIN lapangan l ON b.lapangan_id = l.id
      LEFT JOIN jenis_lapangan j ON l.jenis_lapangan_id = j.id
    `;

    const params = [];

    if (tanggal) {
      if (!parseTanggalLokal(tanggal)) {
        return res.status(400).json({
          message: "Tanggal booking tidak valid",
        });
      }

      query += ` WHERE b.tanggal = ?`;
      params.push(tanggal);
    }

    query += ` ORDER BY b.created_at DESC`;

    const [booking] = await db.execute(query, params);

    return res.json(booking);
  } catch (error) {
    console.error("Gagal mengambil semua booking:", error);

    return res.status(500).json({
      message: "Gagal mengambil data booking",
    });
  }
};

// ==========================================
// DETAIL BOOKING PETUGAS
// ==========================================

exports.getBookingById = async (req, res) => {
  try {
    const id = Number(req.params.id);

    if (!Number.isSafeInteger(id) || id <= 0) {
      return res.status(400).json({
        message: "ID booking tidak valid",
      });
    }

    const [booking] = await db.execute(
      `SELECT
        b.id,
        b.kode_booking,
        b.user_id,
        COALESCE(NULLIF(b.nama_pelanggan, ''), u.nama) AS nama_penyewa,
        COALESCE(NULLIF(b.no_hp_pelanggan, ''), u.no_hp) AS no_hp,
        b.nama_pelanggan,
        b.no_hp_pelanggan,
        u.username,
        u.email,
        b.lapangan_id,
        l.nama_lapangan,
        j.nama_jenis,
        DATE_FORMAT(b.tanggal, '%Y-%m-%d') AS tanggal,
        TIME_FORMAT(b.jam_mulai, '%H:%i') AS jam_mulai,
        TIME_FORMAT(b.jam_selesai, '%H:%i') AS jam_selesai,
        b.durasi,
        b.total_harga,
        b.status,
        b.created_at
      FROM booking b
      LEFT JOIN users u ON b.user_id = u.id
      LEFT JOIN lapangan l ON b.lapangan_id = l.id
      LEFT JOIN jenis_lapangan j ON l.jenis_lapangan_id = j.id
      WHERE b.id = ?
      LIMIT 1`,
      [id]
    );

    if (booking.length === 0) {
      return res.status(404).json({
        message: `Booking dengan ID ${id} tidak ditemukan`,
      });
    }

    return res.json(booking[0]);
  } catch (error) {
    console.error("Gagal mengambil detail booking:", error);

    return res.status(500).json({
      message: "Gagal mengambil detail booking",
    });
  }
};

// ==========================================
// KONFIRMASI PEMBAYARAN
// ==========================================

exports.konfirmasiPembayaran = async (req, res) => {
  try {
    const { id } = req.params;

    if (!idValid(id)) {
      return res.status(400).json({
        message: "ID booking tidak valid",
      });
    }

    const [result] = await db.execute(
      `UPDATE booking
       SET status = 'dikonfirmasi'
       WHERE id = ?
       AND status = 'menunggu_pembayaran'`,
      [id]
    );

    if (result.affectedRows === 0) {
      const [booking] = await db.execute(
        `SELECT id, status
         FROM booking
         WHERE id = ?
         LIMIT 1`,
        [id]
      );

      if (booking.length === 0) {
        return res.status(404).json({
          message: "Booking tidak ditemukan",
        });
      }

      return res.status(400).json({
        message: "Booking sudah diproses atau tidak dapat dikonfirmasi.",
        status: booking[0].status,
      });
    }

    await catatAudit(
      req.user.id,
      "Konfirmasi Pembayaran",
      `Petugas mengonfirmasi pembayaran tunai booking ID ${id}`
    );

    return res.json({
      message: "Pembayaran berhasil dikonfirmasi.",
      status: "dikonfirmasi",
    });
  } catch (error) {
    console.error("Gagal mengonfirmasi pembayaran:", error);

    return res.status(500).json({
      message: "Gagal mengonfirmasi pembayaran.",
    });
  }
};

// ==========================================
// MEMBATALKAN BOOKING PETUGAS
// ==========================================

exports.batalkanBookingPetugas = async (req, res) => {
  try {
    const { id } = req.params;

    if (!idValid(id)) {
      return res.status(400).json({
        message: "ID booking tidak valid",
      });
    }

    const [result] = await db.execute(
      `UPDATE booking
       SET status = 'dibatalkan'
       WHERE id = ?
       AND status IN (?, ?)`,
      [
        id,
        STATUS_BOOKING_AKTIF[0],
        STATUS_BOOKING_AKTIF[1],
      ]
    );

    if (result.affectedRows === 0) {
      const [booking] = await db.execute(
        `SELECT id, status
         FROM booking
         WHERE id = ?
         LIMIT 1`,
        [id]
      );

      if (booking.length === 0) {
        return res.status(404).json({
          message: "Booking tidak ditemukan",
        });
      }

      return res.status(400).json({
        message: "Booking tidak dapat dibatalkan",
      });
    }

    await catatAudit(
      req.user.id,
      "Pembatalan Booking",
      `Petugas membatalkan booking ID ${id}`
    );

    return res.json({
      message: "Booking berhasil dibatalkan",
      status: "dibatalkan",
    });
  } catch (error) {
    console.error("Gagal membatalkan booking oleh petugas:", error);

    return res.status(500).json({
      message: "Gagal membatalkan booking",
    });
  }
};

// ==========================================
// MENYELESAIKAN BOOKING
// ==========================================

exports.selesaikanBooking = async (req, res) => {
  try {
    const { id } = req.params;

    if (!idValid(id)) {
      return res.status(400).json({
        message: "ID booking tidak valid",
      });
    }

    const [result] = await db.execute(
      `UPDATE booking
       SET status = 'selesai'
       WHERE id = ?
       AND status = 'dikonfirmasi'`,
      [id]
    );

    if (result.affectedRows === 0) {
      const [booking] = await db.execute(
        `SELECT id, status
         FROM booking
         WHERE id = ?
         LIMIT 1`,
        [id]
      );

      if (booking.length === 0) {
        return res.status(404).json({
          message: "Booking tidak ditemukan",
        });
      }

      return res.status(400).json({
        message: "Booking hanya dapat diselesaikan jika sudah dikonfirmasi.",
        status: booking[0].status,
      });
    }

    await catatAudit(
      req.user.id,
      "Penyelesaian Booking",
      `Petugas menyelesaikan booking ID ${id}`
    );

    return res.json({
      message: "Booking berhasil diselesaikan.",
      status: "selesai",
    });
  } catch (error) {
    console.error("Gagal menyelesaikan booking:", error);

    return res.status(500).json({
      message: "Gagal menyelesaikan booking",
    });
  }
};
