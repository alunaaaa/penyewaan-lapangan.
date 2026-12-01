
const db = require("../config/database");

exports.getRekapPendapatan = async (req, res) => {
  try {
    const { tanggal } = req.query;

    const conditions = [
      "b.status IN ('dikonfirmasi', 'selesai')",
    ];

    const params = [];

    if (tanggal) {
      conditions.push("b.tanggal >= ?");
      conditions.push("b.tanggal < DATE_ADD(?, INTERVAL 1 DAY)");
      params.push(tanggal, tanggal);
    }

    const [rows] = await db.query(
      `SELECT
        b.id,
        b.kode_booking,
        COALESCE(
          NULLIF(b.nama_pelanggan, ''),
          u.nama
        ) AS nama,
        l.nama_lapangan,
        b.tanggal,
        b.total_harga,
        b.status
      FROM booking b
      LEFT JOIN users u ON b.user_id = u.id
      INNER JOIN lapangan l ON b.lapangan_id = l.id
      WHERE ${conditions.join(" AND ")}
      ORDER BY b.tanggal DESC`,
      params
    );

    const total = rows.reduce(
      (sum, item) => sum + Number(item.total_harga || 0),
      0
    );

    res.json({
      total,
      total_transaksi: rows.length,
      data: rows,
    });
  } catch (error) {
    console.error("Gagal mengambil rekap pendapatan:", error);

    res.status(500).json({
      message: "Gagal mengambil rekap pendapatan.",
    });
  }
};
