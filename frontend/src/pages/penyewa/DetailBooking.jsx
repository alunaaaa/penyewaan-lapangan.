import { Link, useParams } from 'react-router-dom'
import {
  ArrowLeft,
  Printer
} from 'lucide-react'

import PageHeader from '../../components/PageHeader'
import StatusBadge from '../../components/StatusBadge'
import { bookingStorage } from '../../api/client'
import {
  formatTanggal,
  formatRupiah
} from '../../utils/format'

export default function DetailBooking() {
  const { id } = useParams()

  const booking =
    bookingStorage.getById(id)

  if (!booking) {
    return (
      <div className="figma-detail-page">
        <section className="figma-detail-empty">
          <h3>
            Booking tidak ditemukan
          </h3>

          <p>
            Data booking yang dicari
            tidak tersedia.
          </p>

          <Link
            to="/penyewa/booking"
            className="figma-outline-button"
          >
            Kembali ke Riwayat
          </Link>
        </section>
      </div>
    )
  }

  return (
    <div className="figma-detail-page">
      <PageHeader
        title="FORM KONFIRMASI BOOKING"
        action={
          <div className="figma-detail-actions">
            <Link
              to="/penyewa/booking"
              className="figma-outline-button"
            >
              <ArrowLeft size={14} />
              KEMBALI
            </Link>

            <Link
              to={`/bukti/${booking.id}`}
              className="figma-black-button"
            >
              <Printer size={14} />
              CETAK / BUKTI
            </Link>
          </div>
        }
      />

      <div className="figma-confirm-layout">
        <div className="figma-confirm-left">
          <section className="figma-confirm-card">
            <div className="figma-card-title">
              <span>01.</span>
              <h2>DATA PEMESAN</h2>
            </div>

            <div className="figma-detail-grid">
              <div>
                <span>NAMA PEMESAN</span>
                <strong>
                  {booking.customerName ||
                    '-'}
                </strong>
              </div>

              <div>
                <span>STATUS / ROLE</span>
                <strong>
                  PENYEWA
                </strong>
              </div>

              <div>
                <span>KODE BOOKING</span>
                <strong>
                  {booking.bookingCode ||
                    '-'}
                </strong>
              </div>

              <div>
                <span>METODE BAYAR</span>
                <strong>
                  {booking.paymentMethod ||
                    'Bayar di Tempat (Tunai)'}
                </strong>
              </div>

              <div className="full">
                <span>CATATAN BOOKING</span>
                <strong>
                  {booking.note ||
                    'Tidak ada catatan tambahan.'}
                </strong>
              </div>
            </div>
          </section>

          <section className="figma-confirm-card">
            <div className="figma-card-title">
              <span>02.</span>
              <h2>DETAIL JADWAL</h2>
            </div>

            <div className="figma-detail-table">
              <div>
                <span>LAPANGAN</span>
                <strong>
                  {booking.fieldName ||
                    '-'}
                </strong>
              </div>

              <div>
                <span>TANGGAL</span>
                <strong>
                  {formatTanggal(
                    booking.date
                  )}
                </strong>
              </div>

              <div>
                <span>JAM MULAI</span>
                <strong>
                  {booking.startTime ||
                    '-'}
                </strong>
              </div>

              <div>
                <span>JAM SELESAI</span>
                <strong>
                  {booking.endTime ||
                    '-'}
                </strong>
              </div>

              <div>
                <span>DURASI</span>
                <strong>
                  {booking.duration ||
                    0}{' '}
                  JAM
                </strong>
              </div>
            </div>
          </section>
        </div>

        <aside className="figma-confirm-right">
          <section className="figma-confirm-card">
            <div className="figma-card-title">
              <span>RINGKASAN BIAYA</span>
            </div>

            <div className="figma-price-list">
              <div>
                <span>Lapangan</span>
                <strong>
                  {booking.fieldName ||
                    '-'}
                </strong>
              </div>

              <div>
                <span>Tarif / Jam</span>
                <strong>
                  {booking.duration
                    ? formatRupiah(
                        booking.totalPrice /
                          booking.duration
                      )
                    : '-'}
                </strong>
              </div>

              <div>
                <span>Durasi</span>
                <strong>
                  {booking.duration ||
                    0}{' '}
                  jam
                </strong>
              </div>

              <div className="total">
                <span>TOTAL TAGIHAN</span>
                <strong>
                  {formatRupiah(
                    booking.totalPrice ||
                      0
                  )}
                </strong>
              </div>
            </div>
          </section>

          <section className="figma-confirm-card">
            <div className="figma-card-title">
              <span>STATUS BOOKING</span>
            </div>

            <div className="figma-status-box">
              <StatusBadge
                status={
                  booking.status
                }
              />
            </div>
          </section>

          <Link
            to={`/bukti/${booking.id}`}
            className="figma-save-button"
          >
            <span>
              SIMPAN / LIHAT BUKTI BOOKING
            </span>

            <ArrowLeft
              size={15}
              style={{
                transform:
                  'rotate(180deg)'
              }}
            />
          </Link>
        </aside>
      </div>
    </div>
  )
}