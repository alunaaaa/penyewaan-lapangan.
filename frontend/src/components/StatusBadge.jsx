export default function StatusBadge({ status }) {
  let className = "status-neutral";

  if (status === "Dikonfirmasi") {
    className = "status-success";
  }

  if (
    status === "Menunggu Pembayaran" ||
    status === "Menunggu Konfirmasi"
  ) {
    className = "status-warning";
  }

  if (
    status === "Ditolak" ||
    status === "Dibatalkan"
  ) {
    className = "status-danger";
  }

  if (status === "Selesai") {
    className = "status-success";
  }

  return (
    <span className={`status-badge ${className}`}>
      {status}
    </span>
  );
}