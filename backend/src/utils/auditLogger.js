const db = require("../config/database");

async function catatAktivitas(userId, aksi, keterangan) {
  try {
    const [result] = await db.query(
      `INSERT INTO audit_log (user_id, aksi, keterangan)
       VALUES (?, ?, ?)`,
      [userId || null, aksi, keterangan]
    );

    console.log("Audit log berhasil disimpan. ID:", result.insertId);
  } catch (error) {
    console.error("Gagal mencatat aktivitas:", error);
  }
}

module.exports = catatAktivitas;