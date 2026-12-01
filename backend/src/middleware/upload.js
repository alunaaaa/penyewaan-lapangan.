
const multer = require("multer");
const path = require("path");

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, path.join(__dirname, "../../uploads"));
  },

  filename: (req, file, cb) => {
    const ekstensi = path.extname(file.originalname).toLowerCase();
    const namaFile = `lapangan-${Date.now()}${ekstensi}`;

    cb(null, namaFile);
  },
});

function fileFilter(req, file, cb) {
  const formatDiizinkan = ["image/jpeg", "image/png"];

  if (formatDiizinkan.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error("Foto harus berformat JPG atau PNG."));
  }
}

const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 10 * 1024 * 1024,
  },
});

module.exports = upload;
