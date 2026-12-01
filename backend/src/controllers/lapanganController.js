
const db = require("../config/database");
const fs = require("fs");
const path = require("path");

const folderUpload = path.join(__dirname, "../../uploads");

// Menghapus file foto lama
function hapusFoto(namaFile) {
  if (!namaFile || namaFile.startsWith("data:image/")) {
    return;
  }

  const lokasiFile = path.join(
    folderUpload,
    path.basename(namaFile)
  );

  if (fs.existsSync(lokasiFile)) {
    fs.unlinkSync(lokasiFile);
  }
}

// Mengambil semua data lapangan
exports.getAll = async (req, res) => {
  try {
    const [rows] = await db.execute(`
      SELECT
        l.id,
        l.jenis_lapangan_id,
        j.nama_jenis,
        l.nama_lapangan,
        l.deskripsi,
        l.gambar,
        l.status
      FROM lapangan l
      JOIN jenis_lapangan j
        ON l.jenis_lapangan_id = j.id
      ORDER BY l.id DESC
    `);

    const data = rows.map((item) => ({
      ...item,
      gambar:
        item.gambar && !item.gambar.startsWith("data:image/")
          ? `${req.protocol}://${req.get("host")}/uploads/${encodeURIComponent(item.gambar)}`
          : item.gambar,
    }));

    res.json(data);
  } catch (error) {
    console.error(error);
    res.status(500).json({
      message: "Gagal mengambil data lapangan",
    });
  }
};

// Menambahkan lapangan
exports.create = async (req, res) => {
  try {
    const {
      jenis_lapangan_id,
      nama_lapangan,
      deskripsi,
      status,
    } = req.body;

    if (!jenis_lapangan_id || !nama_lapangan?.trim()) {
      if (req.file) hapusFoto(req.file.filename);

      return res.status(400).json({
        message: "Jenis dan nama lapangan wajib diisi",
      });
    }

    const gambar = req.file ? req.file.filename : null;

    const [result] = await db.execute(
      `INSERT INTO lapangan
      (jenis_lapangan_id, nama_lapangan, deskripsi, gambar, status)
      VALUES (?, ?, ?, ?, ?)`,
      [
        Number(jenis_lapangan_id),
        nama_lapangan.trim(),
        deskripsi || null,
        gambar,
        status || "tersedia",
      ]
    );

    res.status(201).json({
      message: "Lapangan berhasil ditambahkan",
      id: result.insertId,
    });
  } catch (error) {
    if (req.file) hapusFoto(req.file.filename);

    console.error(error);
    res.status(500).json({
      message: "Gagal menambahkan lapangan",
    });
  }
};

// Mengubah data lapangan
exports.update = async (req, res) => {
  try {
    const { id } = req.params;

    const {
      jenis_lapangan_id,
      nama_lapangan,
      deskripsi,
      status,
      hapus_gambar,
    } = req.body;

    if (!jenis_lapangan_id || !nama_lapangan?.trim()) {
      if (req.file) hapusFoto(req.file.filename);

      return res.status(400).json({
        message: "Jenis dan nama lapangan wajib diisi",
      });
    }

    const [dataLama] = await db.execute(
      "SELECT gambar FROM lapangan WHERE id = ?",
      [id]
    );

    if (dataLama.length === 0) {
      if (req.file) hapusFoto(req.file.filename);

      return res.status(404).json({
        message: "Lapangan tidak ditemukan",
      });
    }

    let gambar = dataLama[0].gambar;

    if (req.file) {
      gambar = req.file.filename;
    } else if (hapus_gambar === "true") {
      gambar = null;
    }

    await db.execute(
      `UPDATE lapangan
       SET jenis_lapangan_id = ?,
           nama_lapangan = ?,
           deskripsi = ?,
           gambar = ?,
           status = ?
       WHERE id = ?`,
      [
        Number(jenis_lapangan_id),
        nama_lapangan.trim(),
        deskripsi || null,
        gambar,
        status || "tersedia",
        id,
      ]
    );

    // Hapus foto lama jika diganti atau dihapus
    if (
      (req.file || hapus_gambar === "true") &&
      dataLama[0].gambar
    ) {
      hapusFoto(dataLama[0].gambar);
    }

    res.json({
      message: "Data lapangan berhasil diperbarui",
    });
  } catch (error) {
    if (req.file) hapusFoto(req.file.filename);

    console.error(error);
    res.status(500).json({
      message: "Gagal memperbarui data lapangan",
    });
  }
};

// Menghapus lapangan
exports.remove = async (req, res) => {
  try {
    const { id } = req.params;

    const [dataLama] = await db.execute(
      "SELECT gambar FROM lapangan WHERE id = ?",
      [id]
    );

    if (dataLama.length === 0) {
      return res.status(404).json({
        message: "Lapangan tidak ditemukan",
      });
    }

    await db.execute(
      "DELETE FROM lapangan WHERE id = ?",
      [id]
    );

    hapusFoto(dataLama[0].gambar);

    res.json({
      message: "Lapangan berhasil dihapus",
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      message:
        "Lapangan tidak bisa dihapus karena sudah memiliki booking atau tarif",
    });
  }
};
