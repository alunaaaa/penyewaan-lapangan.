export default function AuthLayout({ children }) {
  return (
    <div className="auth-container">

      <div className="auth-card">

        <div className="brand-logo auth-logo">
          BL
        </div>

        <h2>BOOKING LAPANGAN</h2>

        <p className="auth-description">
          Sistem Informasi Pemesanan Lapangan
        </p>

        {children}

      </div>

    </div>
  );
}