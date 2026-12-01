
const db = require("../config/database");
const bcrypt = require("bcryptjs");

// MELIHAT SEMUA PENGGUNA
exports.getAll = async (req, res) => {
  try {
    const [users] = await db.query(
      `SELECT id, nama, username, email, no_hp, role, created_at
       FROM users
       ORDER BY id DESC`
    );

    res.json(users);
  } catch (error) {
    console.error("Gagal mengambil data pengguna:", error);
    res.status(500).json({
      message: "Gagal mengambil data pengguna.",
    });
  }
};

// TAMBAH PENGGUNA
exports.create = async (req, res) => {
  try {
    const { nama, username, email, no_hp, password, role } = req.body;

    if (!nama || !username || !email || !no_hp || !password || !role) {
      return res.status(400).json({
        message: "Semua data wajib diisi.",
      });
    }

    if (!["penyewa", "petugas"].includes(role)) {
      return res.status(400).json({
        message: "Role hanya boleh Penyewa atau Petugas.",
      });
    }

    if (password.length < 8) {
      return res.status(400).json({
        message: "Password minimal 8 karakter.",
      });
    }

    const [existing] = await db.execute(
      "SELECT id FROM users WHERE email = ? OR username = ?",
      [email, username]
    );

    if (existing.length > 0) {
      return res.status(409).json({
        message: "Email atau username sudah digunakan.",
      });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    await db.execute(
      `INSERT INTO users
       (nama, username, email, password, no_hp, role)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [nama, username, email, hashedPassword, no_hp, role]
    );

    res.status(201).json({
      message: "Pengguna berhasil ditambahkan.",
    });
  } catch (error) {
    console.error("Gagal menambahkan pengguna:", error);
    res.status(500).json({
      message: "Gagal menambahkan pengguna.",
    });
  }
};

// EDIT PENGGUNA
exports.update = async (req, res) => {
  try {
    const { id } = req.params;
    const { nama, username, email, no_hp, password, role } = req.body;

    if (!nama || !username || !email || !no_hp || !role) {
      return res.status(400).json({
        message: "Nama, username, email, nomor HP, dan role wajib diisi.",
      });
    }

    if (!["penyewa", "petugas"].includes(role)) {
      return res.status(400).json({
        message: "Role hanya boleh Penyewa atau Petugas.",
      });
    }

    const [target] = await db.execute(
      "SELECT id, role FROM users WHERE id = ?",
      [id]
    );

    if (target.length === 0) {
      return res.status(404).json({
        message: "Pengguna tidak ditemukan.",
      });
    }

    if (target[0].role === "admin") {
      return res.status(403).json({
        message: "Akun Admin tidak dapat diubah melalui menu ini.",
      });
    }

    const [existing] = await db.execute(
      `SELECT id FROM users
       WHERE (email = ? OR username = ?) AND id != ?`,
      [email, username, id]
    );

    if (existing.length > 0) {
      return res.status(409).json({
        message: "Email atau username sudah digunakan pengguna lain.",
      });
    }

    if (password && password.length < 8) {
      return res.status(400).json({
        message: "Password baru minimal 8 karakter.",
      });
    }

    if (password) {
      const hashedPassword = await bcrypt.hash(password, 10);

      await db.execute(
        `UPDATE users
         SET nama = ?, username = ?, email = ?, no_hp = ?,
             role = ?, password = ?
         WHERE id = ?`,
        [nama, username, email, no_hp, role, hashedPassword, id]
      );
    } else {
      await db.execute(
        `UPDATE users
         SET nama = ?, username = ?, email = ?, no_hp = ?, role = ?
         WHERE id = ?`,
        [nama, username, email, no_hp, role, id]
      );
    }

    res.json({
      message: "Data pengguna berhasil diperbarui.",
    });
  } catch (error) {
    console.error("Gagal mengubah pengguna:", error);
    res.status(500).json({
      message: "Gagal mengubah data pengguna.",
    });
  }
};

// HAPUS PENGGUNA
exports.remove = async (req, res) => {
  try {
    const { id } = req.params;

    if (Number(id) === Number(req.user.id)) {
      return res.status(400).json({
        message: "Kamu tidak dapat menghapus akun sendiri.",
      });
    }

    const [target] = await db.execute(
      "SELECT id, role FROM users WHERE id = ?",
      [id]
    );

    if (target.length === 0) {
      return res.status(404).json({
        message: "Pengguna tidak ditemukan.",
      });
    }

    if (target[0].role === "admin") {
      return res.status(403).json({
        message: "Akun Admin tidak dapat dihapus melalui menu ini.",
      });
    }

    await db.execute("DELETE FROM users WHERE id = ?", [id]);

    res.json({
      message: "Pengguna berhasil dihapus.",
    });
  } catch (error) {
    console.error("Gagal menghapus pengguna:", error);

    if (error.code === "ER_ROW_IS_REFERENCED_2") {
      return res.status(409).json({
        message: "Pengguna memiliki data transaksi atau booking sehingga tidak dapat dihapus.",
      });
    }

    res.status(500).json({
      message: "Gagal menghapus pengguna.",
    });
  }
};
