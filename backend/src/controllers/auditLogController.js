
const db = require("../config/database");

exports.getAll = async (req, res) => {
  try {
    const [logs] = await db.query(
      `SELECT
        a.id,
        a.user_id,
        COALESCE(u.nama, 'Sistem') AS userName,
        a.aksi AS action,
        a.keterangan AS description,
        a.created_at AS createdAt
      FROM audit_log a
      LEFT JOIN users u ON a.user_id = u.id
      ORDER BY a.created_at DESC
      LIMIT 200`
    );

    res.json(logs);
  } catch (error) {
    console.error("Gagal mengambil audit log:", error);

    res.status(500).json({
      message: "Gagal mengambil riwayat aktivitas.",
    });
  }
};
