
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

import { api } from "../../api/client";

function ambilArray(data, key) {
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.[key])) return data[key];
  if (Array.isArray(data?.data)) return data.data;
  return [];
}

function normalisasiNama(value) {
  return String(value || "").trim().toUpperCase();
}

export default function Dashboard() {
  const [fields, setFields] = useState([]);
  const [jenisLapangan, setJenisLapangan] = useState([]);
  const [tarif, setTarif] = useState([]);
  const [filter, setFilter] = useState("SEMUA");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        setError("");

        const [dataLapangan, dataJenis, dataTarif] =
          await Promise.all([
            api.get("/lapangan"),
            api.get("/jenis-lapangan"),
            api.get("/tarif"),
          ]);

        setFields(ambilArray(dataLapangan, "lapangan"));
        setJenisLapangan(ambilArray(dataJenis, "jenisLapangan"));
        setTarif(ambilArray(dataTarif, "tarif"));
      } catch (err) {
        setError(err.message || "Gagal mengambil data lapangan.");
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  function getNamaJenis(field) {
    const idJenis =
      field.jenis_lapangan_id ??
      field.jenis_id ??
      field.id_jenis_lapangan;

    const jenis = jenisLapangan.find(
      (item) => Number(item.id) === Number(idJenis)
    );

    return normalisasiNama(
      field.nama_jenis ||
      field.jenis_lapangan?.nama_jenis ||
      field.jenis?.nama_jenis ||
      jenis?.nama_jenis ||
      "LAINNYA"
    );
  }

  function getHarga(id) {
    const daftarTarif = tarif.filter(
      (item) => Number(item.lapangan_id) === Number(id)
    );

    if (daftarTarif.length === 0) {
      return "Tarif belum diatur";
    }

    const hargaTerendah = Math.min(
      ...daftarTarif.map((item) => Number(item.harga))
    );

    return `Mulai ${hargaTerendah.toLocaleString("id-ID", {
      style: "currency",
      currency: "IDR",
      maximumFractionDigits: 0,
    })}`;
  }

  const daftarKategori = [
    "SEMUA",
    ...new Set(
      jenisLapangan
        .map((item) => normalisasiNama(item.nama_jenis))
        .filter(Boolean)
    ),
  ];

  const filteredFields = fields.filter((field) => {
    const jenis = getNamaJenis(field);
    return filter === "SEMUA" || jenis === filter;
  });

  return (
    <>
      <div className="dashboard-title">
        <h1>Dashboard Penyewa</h1>
        <div className="title-line" />
      </div>

      <section className="field-section">
        <div className="field-section-heading">
          <h2>Daftar Lapangan Tersedia</h2>

          <div className="field-filters">
            {daftarKategori.map((item) => (
              <button
                key={item}
                type="button"
                className={`filter-button ${
                  filter === item ? "active" : ""
                }`}
                onClick={() => setFilter(item)}
              >
                {item}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <div className="empty-state">
            <p>Memuat data lapangan...</p>
          </div>
        ) : error ? (
          <div className="empty-state">
            <p>{error}</p>
          </div>
        ) : filteredFields.length === 0 ? (
          <div className="empty-state">
            <p>Belum ada lapangan pada kategori ini.</p>
          </div>
        ) : (
          <div className="field-grid">
            {filteredFields.map((field) => {
              const jenis = getNamaJenis(field);
              const tersedia =
                normalisasiNama(field.status) === "TERSEDIA";

              const fieldBooking = {
                ...field,
                nama: field.nama_lapangan,
                jenis,
                harga: getHarga(field.id),
                status: tersedia ? "Tersedia" : "Tidak Tersedia",
              };

              return (
                <article className="field-card" key={field.id}>
                  <span className="field-type">{jenis}</span>

                  <div className="field-image">
                    {field.gambar ? (
                      <img
                        src={field.gambar}
                        alt={field.nama_lapangan}
                      />
                    ) : (
                      "FOTO LAPANGAN"
                    )}
                  </div>

                  <h3>{field.nama_lapangan}</h3>

                  <p>
                    {field.deskripsi || "Tidak ada deskripsi"}
                  </p>

                  <p>
                    Status: {tersedia ? "Tersedia" : "Tidak Tersedia"}
                  </p>

                  <div className="field-price">
                    {getHarga(field.id)} / JAM
                  </div>

                  {tersedia ? (
                    <Link
                      to="/penyewa/buat-booking"
                      state={{ field: fieldBooking }}
                      className="field-book-button"
                      style={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                      }}
                    >
                      LIHAT JADWAL / BOOKING →
                    </Link>
                  ) : (
                    <button
                      className="field-book-button"
                      disabled
                    >
                      LAPANGAN TIDAK TERSEDIA
                    </button>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </section>
    </>
  );
}
