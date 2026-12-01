
const db = require("../config/database");
const catatAktivitas = require("../utils/auditLogger");

// ==========================================
// HELPER VALIDASI TARIF
// ==========================================

function ambilDataTarif(data) {
  const lapangan_id = Number(data.lapangan_id);
  const tipe_hari = data.tipe_hari || data.hari;

  let pakai_lampu;

  if (data.pakai_lampu !== undefined) {
    pakai_lampu =
      data.pakai_lampu === true ||
      data.pakai_lampu === 1 ||
      data.pakai_lampu === "1";
  } else {
    pakai_lampu = data.waktu === "malam";
  }

  const harga_per_jam = Number(
    data.harga_per_jam ?? data.harga
  );

  if (
    !Number.isInteger(lapangan_id) ||
    lapangan_id <= 0 ||
    !["weekday", "weekend"].includes(tipe_hari) ||
    !Number.isFinite(harga_per_jam) ||
    harga_per_jam <= 0
  ) {
    return null;
  }

  return {
    lapangan_id,
    tipe_hari,
    pakai_lampu: pakai_lampu ? 1 : 0,
    harga_per_jam,
  };
}

function formatTarif(item) {
  return {
    ...item,
    hari: item.tipe_hari,
    waktu: Number(item.pakai_lampu) === 1
      ? "malam"
      : "siang",
    harga: item.harga_per_jam,
  };
}

// ==========================================
// MENGAMBIL SEMUA TARIF
// ==========================================

exports.getAll = async (req, res) => {
  try {
    const [rows] = await db.execute(`
      SELECT
        t.id,
        t.lapangan_id,
        l.nama_lapangan,
        t.tipe_hari,
        t.pakai_lampu,
        t.harga_per_jam
      FROM tarif t
      INNER JOIN lapangan l
        ON t.lapangan_id = l.id
      ORDER BY t.id DESC
      LIMIT 100
    `);

    return res.json(rows.map(formatTarif));
  } catch (error) {
    console.error("Gagal mengambil tarif:", error);

    return res.status(500).json({
      message: "Gagal mengambil data tarif",
    });
  }
};

// ==========================================
// MENAMBAHKAN TARIF
// ==========================================

exports.create = async (req, res) => {
  try {
    const data = ambilDataTarif(req.body);

    if (!data) {
      return res.status(400).json({
        message: "Data tarif tidak valid",
      });
    }

    const [lapangan] = await db.execute(
      `SELECT id, nama_lapangan
       FROM lapangan
       WHERE id = ?
       LIMIT 1`,
      [data.lapangan_id]
    );

    if (lapangan.length === 0) {
      return res.status(404).json({
        message: "Lapangan tidak ditemukan",
      });
    }

    const [existing] = await db.execute(
      `SELECT id
       FROM tarif
       WHERE lapangan_id = ?
       AND tipe_hari = ?
       AND pakai_lampu = ?
       LIMIT 1`,
      [
        data.lapangan_id,
        data.tipe_hari,
        data.pakai_lampu,
      ]
    );

    if (existing.length > 0) {
      return res.status(409).json({
        message: "Tarif untuk kategori tersebut sudah tersedia",
      });
    }

    const [result] = await db.execute(
      `INSERT INTO tarif
       (
         lapangan_id,
         tipe_hari,
         pakai_lampu,
         harga_per_jam
       )
       VALUES (?, ?, ?, ?)`,
      [
        data.lapangan_id,
        data.tipe_hari,
        data.pakai_lampu,
        data.harga_per_jam,
      ]
    );

    await catatAktivitas(
      req.user.id,
      "Tambah Tarif",
      `Menambahkan tarif ${lapangan[0].nama_lapangan}, ${data.tipe_hari}, ${data.pakai_lampu ? "malam" : "siang"}, Rp${data.harga_per_jam}`
    );

    return res.status(201).json({
      message: "Tarif berhasil ditambahkan",
      id: result.insertId,
    });
  } catch (error) {
    console.error("Gagal menambahkan tarif:", error);

    return res.status(500).json({
      message: "Gagal menambahkan tarif",
    });
  }
};

// ==========================================
// MENGUBAH TARIF
// ==========================================

exports.update = async (req, res) => {
  try {
    const id = String(req.params.id);

    if (!/^[1-9]\d*$/.test(id)) {
      return res.status(400).json({
        message: "ID tarif tidak valid",
      });
    }

    const data = ambilDataTarif(req.body);

    if (!data) {
      return res.status(400).json({
        message: "Data tarif tidak valid",
      });
    }

    const [tarifLama] = await db.execute(
      `SELECT id
       FROM tarif
       WHERE id = ?
       LIMIT 1`,
      [id]
    );

    if (tarifLama.length === 0) {
      return res.status(404).json({
        message: "Tarif tidak ditemukan",
      });
    }

    const [lapangan] = await db.execute(
      `SELECT id, nama_lapangan
       FROM lapangan
       WHERE id = ?
       LIMIT 1`,
      [data.lapangan_id]
    );

    if (lapangan.length === 0) {
      return res.status(404).json({
        message: "Lapangan tidak ditemukan",
      });
    }

    const [existing] = await db.execute(
      `SELECT id
       FROM tarif
       WHERE lapangan_id = ?
       AND tipe_hari = ?
       AND pakai_lampu = ?
       AND id <> ?
       LIMIT 1`,
      [
        data.lapangan_id,
        data.tipe_hari,
        data.pakai_lampu,
        id,
      ]
    );

    if (existing.length > 0) {
      return res.status(409).json({
        message: "Tarif untuk kategori tersebut sudah tersedia",
      });
    }

    await db.execute(
      `UPDATE tarif
       SET lapangan_id = ?,
           tipe_hari = ?,
           pakai_lampu = ?,
           harga_per_jam = ?
       WHERE id = ?`,
      [
        data.lapangan_id,
        data.tipe_hari,
        data.pakai_lampu,
        data.harga_per_jam,
        id,
      ]
    );

    await catatAktivitas(
      req.user.id,
      "Ubah Tarif",
      `Mengubah tarif ${lapangan[0].nama_lapangan}, ${data.tipe_hari}, ${data.pakai_lampu ? "malam" : "siang"}, Rp${data.harga_per_jam}`
    );

    return res.json({
      message: "Tarif berhasil diperbarui",
    });
  } catch (error) {
    console.error("Gagal memperbarui tarif:", error);

    return res.status(500).json({
      message: "Gagal memperbarui tarif",
    });
  }
};

// ==========================================
// MENGHAPUS TARIF
// ==========================================

exports.remove = async (req, res) => {
  try {
    const id = String(req.params.id);

    if (!/^[1-9]\d*$/.test(id)) {
      return res.status(400).json({
        message: "ID tarif tidak valid",
      });
    }

    const [tarif] = await db.execute(
      `SELECT
        t.id,
        t.tipe_hari,
        t.pakai_lampu,
        t.harga_per_jam,
        l.nama_lapangan
       FROM tarif t
       INNER JOIN lapangan l
         ON t.lapangan_id = l.id
       WHERE t.id = ?
       LIMIT 1`,
      [id]
    );

    if (tarif.length === 0) {
      return res.status(404).json({
        message: "Tarif tidak ditemukan",
      });
    }

    await db.execute(
      "DELETE FROM tarif WHERE id = ?",
      [id]
    );

    await catatAktivitas(
      req.user.id,
      "Hapus Tarif",
      `Menghapus tarif ${tarif[0].nama_lapangan}, ${tarif[0].tipe_hari}, ${tarif[0].pakai_lampu ? "malam" : "siang"}, Rp${tarif[0].harga_per_jam}`
    );

    return res.json({
      message: "Tarif berhasil dihapus",
    });
  } catch (error) {
    console.error("Gagal menghapus tarif:", error);

    return res.status(500).json({
      message: "Gagal menghapus tarif",
    });
  }
};
