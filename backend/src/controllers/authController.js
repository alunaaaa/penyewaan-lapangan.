
const db = require("../config/database");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const catatAktivitas = require("../utils/auditLogger");

// REGISTER
exports.register = async (req, res) => {
  try {
    const { nama, username, email, password, nomor } = req.body;

    if (!nama || !username || !email || !password || !nomor) {
      return res.status(400).json({
        message: "Semua data wajib diisi",
      });
    }

    if (password.length < 8) {
      return res.status(400).json({
        message: "Password minimal 8 karakter",
      });
    }

    const [existing] = await db.execute(
      "SELECT id FROM users WHERE email = ? OR username = ?",
      [email, username]
    );

    if (existing.length > 0) {
      return res.status(409).json({
        message: "Email atau username sudah terdaftar",
      });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    await db.execute(
      `INSERT INTO users
      (nama, username, email, password, role, no_hp)
      VALUES (?, ?, ?, ?, 'penyewa', ?)`,
      [nama, username, email, hashedPassword, nomor]
    );

    res.status(201).json({
      message: "Registrasi berhasil",
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      message: "Terjadi kesalahan server",
    });
  }
};

// LOGIN
exports.login = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        message: "Email/username dan password wajib diisi",
      });
    }

    const [users] = await db.execute(
      "SELECT * FROM users WHERE email = ? OR username = ?",
      [email, email]
    );

    if (users.length === 0) {
      return res.status(401).json({
        message: "Email/username atau password salah",
      });
    }

    const user = users[0];

    const validPassword = await bcrypt.compare(
      password,
      user.password
    );

    if (!validPassword) {
      return res.status(401).json({
        message: "Email/username atau password salah",
      });
    }

    await catatAktivitas(
      user.id,
      "Login",
      `${user.nama} berhasil login sebagai ${user.role}`
    );

    const token = jwt.sign(
      {
        id: user.id,
        role: user.role,
      },
      process.env.JWT_SECRET,
      { expiresIn: "1d" }
    );

    res.json({
      message: "Login berhasil",
      token,
      user: {
        id: user.id,
        nama: user.nama,
        username: user.username,
        email: user.email,
        role: user.role,
      },
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      message: "Terjadi kesalahan server",
    });
  }
};

// CEK USER LOGIN
exports.getMe = async (req, res) => {
  try {
    const [users] = await db.execute(
      `SELECT id, nama, username, email, no_hp, role
       FROM users
       WHERE id = ?`,
      [req.user.id]
    );

    if (users.length === 0) {
      return res.status(404).json({
        message: "Pengguna tidak ditemukan",
      });
    }

    res.json({
      user: users[0],
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      message: "Terjadi kesalahan server",
    });
  }
};
