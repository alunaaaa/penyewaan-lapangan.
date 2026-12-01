
require("dotenv").config();

const app = require("./src/app");
const db = require("./src/config/database");

const PORT = process.env.PORT || 5000;

async function startServer() {
  try {
    const connection = await db.getConnection();
    console.log("MySQL berhasil terhubung!");
    connection.release();

    app.listen(PORT, () => {
      console.log(`Server berjalan di http://localhost:${PORT}`);
    });
  } catch (error) {
    console.error("Gagal menjalankan server:", error.message);
  }
}

startServer();
