
const db = require("../config/database");

// Mengambil semua jenis lapangan
exports.getAll = async (req, res) => {
  try {
    const [rows] = await db.execute(
      "SELECT * FROM jenis_lapangan ORDER BY id ASC"
    );

    res.json(rows);
  } catch (error) {
    console.error(error);
    res.status(500).json({
      message: "Gagal mengambil jenis lapangan",
    });
  }
};

// Menambahkan jenis lapangan
exports.create = async (req, res) => {
  try {
    const { nama_jenis } = req.body;

    if (!nama_jenis || !nama_jenis.trim()) {
      return res.status(400).json({
        message: "Nama jenis lapangan wajib diisi",
      });
    }

    const [existing] = await db.execute(
      "SELECT id FROM jenis_lapangan WHERE nama_jenis = ?",
      [nama_jenis.trim()]
    );

    if (existing.length > 0) {
      return res.status(409).json({
        message: "Jenis lapangan sudah tersedia",
      });
    }

    const [result] = await db.execute(
      "INSERT INTO jenis_lapangan (nama_jenis) VALUES (?)",
      [nama_jenis.trim()]
    );

    res.status(201).json({
      message: "Jenis lapangan berhasil ditambahkan",
      id: result.insertId,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      message: "Gagal menambahkan jenis lapangan",
    });
  }
};

// Mengubah jenis lapangan
exports.update = async (req, res) => {
  try {
    const { id } = req.params;
    const { nama_jenis } = req.body;

    if (!nama_jenis || !nama_jenis.trim()) {
      return res.status(400).json({
        message: "Nama jenis lapangan wajib diisi",
      });
    }

    const [result] = await db.execute(
      "UPDATE jenis_lapangan SET nama_jenis = ? WHERE id = ?",
      [nama_jenis.trim(), id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({
        message: "Jenis lapangan tidak ditemukan",
      });
    }

    res.json({
      message: "Jenis lapangan berhasil diperbarui",
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      message: "Gagal memperbarui jenis lapangan",
    });
  }
};

// Menghapus jenis lapangan
exports.remove = async (req, res) => {
  try {
    const { id } = req.params;

    const [result] = await db.execute(
      "DELETE FROM jenis_lapangan WHERE id = ?",
      [id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({
        message: "Jenis lapangan tidak ditemukan",
      });
    }

    res.json({
      message: "Jenis lapangan berhasil dihapus",
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      message: "Jenis lapangan tidak bisa dihapus karena masih digunakan",
    });
  }
};
