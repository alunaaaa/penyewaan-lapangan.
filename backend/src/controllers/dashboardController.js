
const db = require("../config/database");

// MENGAMBIL STATISTIK DASHBOARD ADMIN
exports.getDashboard = async (req, res) => {
  try {
    // MEMASTIKAN HANYA ADMIN YANG BISA MENGAKSES
    if (!req.user || req.user.role !== "admin") {
      return res.status(403).json({
        message: "Akses hanya untuk admin",
      });
    }

    // MENGAMBIL RINGKASAN STATISTIK
    const [ringkasan] = await db.execute(`
      SELECT
        (SELECT COUNT(*) FROM lapangan) AS total_lapangan,

        (SELECT COUNT(*) FROM users) AS total_user,

        (SELECT COUNT(*) FROM booking) AS total_booking,

        (
          SELECT COUNT(*)
          FROM booking
          WHERE DATE(created_at) = CURDATE()
        ) AS booking_hari_ini,

        (
          SELECT COALESCE(SUM(total_harga), 0)
          FROM booking
          WHERE status IN (
            'dikonfirmasi',
            'selesai',
            'lunas',
            'dibayar',
            'confirmed',
            'paid'
          )
        ) AS pendapatan
    `);

    // MENGAMBIL 4 AKTIVITAS BOOKING TERBARU
    const [aktivitas] = await db.execute(`
      SELECT
        b.id,
        b.kode_booking,
        b.status,
        b.created_at,
        COALESCE(
          NULLIF(b.nama_pelanggan, ''),
          u.nama
        ) AS nama,
        u.role
      FROM booking b
      LEFT JOIN users u ON b.user_id = u.id
      ORDER BY b.created_at DESC
      LIMIT 4
    `);

    return res.json({
      ringkasan: {
        total_lapangan: Number(ringkasan[0].total_lapangan),
        total_user: Number(ringkasan[0].total_user),
        total_booking: Number(ringkasan[0].total_booking),
        booking_hari_ini: Number(ringkasan[0].booking_hari_ini),
        pendapatan: Number(ringkasan[0].pendapatan),
      },
      aktivitas,
    });
  } catch (error) {
    console.error("Gagal mengambil dashboard:", error);

    return res.status(500).json({
      message: "Gagal mengambil statistik dashboard",
    });
  }
};
