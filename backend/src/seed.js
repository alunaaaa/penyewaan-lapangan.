
const db = require("./config/database");
const bcrypt = require("bcryptjs");

const akunDummy = [
  {
    nama: "Administrator",
    username: "admin",
    email: "admin@penyewaan.com",
    password: "admin123",
    role: "admin",
    no_hp: "081234567801",
  },
  {
    nama: "Petugas",
    username: "fara",
    email: "petugas@gmail.com",
    password: "petugas123",
    role: "petugas",
    no_hp: "081234567802",
  },
  {
    nama: "Aluna Faradiva",
    username: "penyewa@gmail.com",
    email: "alunafaradiva@gmail.com",
    password: "penyewa123",
    role: "penyewa",
    no_hp: "081234567803",
  },
  {
    nama: "Penyewa Kedua",
    username: "penyewa2",
    email: "penyewa2@gmail.com",
    password: "penyewa123",
    role: "penyewa",
    no_hp: "081234567804",
  },
];

const jenisLapangan = [
  "Sepak Bola",
  "Mini Soccer",
  "Futsal",
  "Voli",
  "Tenis",
  "Padel",
  "Tenis Meja",
  "Badminton",
];

async function seed() {
  try {
    console.log("Memulai pengisian data awal...");

    // Mengisi atau memperbarui akun dummy
    for (const akun of akunDummy) {
      const [existing] = await db.execute(
        `SELECT id FROM users
         WHERE username = ? OR email = ?
         LIMIT 1`,
        [akun.username, akun.email]
      );

      const passwordHash = await bcrypt.hash(
        akun.password,
        10
      );

      if (existing.length > 0) {
        await db.execute(
          `UPDATE users
           SET password = ?
           WHERE id = ?`,
          [passwordHash, existing[0].id]
        );

        console.log(
          `Password akun ${akun.username} diperbarui.`
        );

        continue;
      }

      await db.execute(
        `INSERT INTO users
        (nama, username, email, password, role, no_hp)
        VALUES (?, ?, ?, ?, ?, ?)`,
        [
          akun.nama,
          akun.username,
          akun.email,
          passwordHash,
          akun.role,
          akun.no_hp,
        ]
      );

      console.log(
        `Akun ${akun.username} berhasil ditambahkan.`
      );
    }

    // Menambahkan jenis lapangan yang belum tersedia
    for (const nama of jenisLapangan) {
      const [existing] = await db.execute(
        `SELECT id FROM jenis_lapangan
         WHERE LOWER(TRIM(nama_jenis)) = LOWER(?)
         LIMIT 1`,
        [nama]
      );

      if (existing.length > 0) {
        console.log(`Jenis ${nama} sudah tersedia.`);
        continue;
      }

      await db.execute(
        `INSERT INTO jenis_lapangan (nama_jenis)
         VALUES (?)`,
        [nama]
      );

      console.log(
        `Jenis ${nama} berhasil ditambahkan.`
      );
    }

    console.log("Seed berhasil dijalankan.");
  } catch (error) {
    console.error("Gagal menjalankan seed:", error);
    process.exitCode = 1;
  } finally {
    await db.end();
  }
}

seed();
