export const ROLE_LABEL = {
  penyewa: "Penyewa",
  petugas: "Petugas",
  admin: "Administrator"
};

export const MENUS = {
  penyewa: [
    {
      label: "Dashboard",
      path: "/penyewa/dashboard",
      icon: "LayoutDashboard"
    },
    {
      label: "Jadwal Lapangan",
      path: "/penyewa/jadwal",
      icon: "CalendarDays"
    },
    {
      label: "Buat Booking",
      path: "/penyewa/buat-booking",
      icon: "PlusCircle"
    },
    {
      label: "Booking Saya",
      path: "/penyewa/booking",
      icon: "Ticket"
    },
    {
      label: "Profil",
      path: "/penyewa/profil",
      icon: "User"
    }
  ],

  petugas: [
    {
      label: "Dashboard",
      path: "/petugas/dashboard",
      icon: "LayoutDashboard"
    },
    {
      label: "Jadwal Lapangan",
      path: "/petugas/jadwal",
      icon: "CalendarDays"
    },
    {
      label: "Booking",
      path: "/petugas/booking",
      icon: "ClipboardList"
    },
    {
      label: "Tambah Booking",
      path: "/petugas/tambah-booking",
      icon: "PlusCircle"
    }
  ],

  admin: [
    {
      label: "Dashboard",
      path: "/admin/dashboard",
      icon: "LayoutDashboard"
    },
    {
      label: "Jenis Lapangan",
      path: "/admin/jenis-lapangan",
      icon: "Layers"
    },
    {
      label: "Lapangan",
      path: "/admin/lapangan",
      icon: "Map"
    },
    {
      label: "Tarif",
      path: "/admin/tarif",
      icon: "Wallet"
    },
    {
      label: "User",
      path: "/admin/user",
      icon: "Users"
    },
    {
      label: "Rekap Pendapatan",
      path: "/admin/rekap-pendapatan",
      icon: "ChartColumn"
    },
    {
      label: "Audit Log",
      path: "/admin/audit-log",
      icon: "History"
    }
  ]
};

export const STATUS_BOOKING = [
  "Menunggu Pembayaran",
  "Menunggu Konfirmasi",
  "Dikonfirmasi",
  "Ditolak",
  "Selesai",
  "Dibatalkan"
];