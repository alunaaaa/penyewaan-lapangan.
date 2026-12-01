
import { useState } from 'react'
import { UserRound, Mail, Phone } from 'lucide-react'
import PageHeader from '../../components/PageHeader'
import Alert from '../../components/Alert'
import { useAuth } from '../../context/AuthContext'

export default function ProfilPenyewa() {
  const { user } = useAuth()

  const [form, setForm] = useState({
    name: user?.name || '',
    email: user?.email || '',
    phone: user?.phone || ''
  })

  const [message, setMessage] = useState('')

  const handleSubmit = (event) => {
    event.preventDefault()

    const users = JSON.parse(
      localStorage.getItem('booking_users') || '[]'
    )

    const updatedUsers = users.map((item) =>
      item.id === user.id
        ? { ...item, ...form }
        : item
    )

    localStorage.setItem(
      'booking_users',
      JSON.stringify(updatedUsers)
    )

    localStorage.setItem(
      'booking_user',
      JSON.stringify({ ...user, ...form })
    )

    setMessage('Profil berhasil diperbarui.')
    window.location.reload()
  }

  return (
    <div>
      <PageHeader
        title="Profil Saya"
        description="Kelola informasi akun Anda."
      />

      <section className="content-card profile-form-card">
        {message && <Alert type="success" message={message} />}

        <div className="profile-avatar profile-avatar-large">
          {(user?.name || 'U').charAt(0).toUpperCase()}
        </div>

        <form className="auth-form" onSubmit={handleSubmit}>
          <div className="form-group">
            <label htmlFor="name">Nama Lengkap</label>
            <div className="input-icon-wrapper">
              <UserRound size={18} />
              <input
                id="name"
                value={form.name}
                onChange={(event) =>
                  setForm({ ...form, name: event.target.value })
                }
                required
              />
            </div>
          </div>

          <div className="form-group">
            <label htmlFor="email">Email</label>
            <div className="input-icon-wrapper">
              <Mail size={18} />
              <input
                id="email"
                type="email"
                value={form.email}
                onChange={(event) =>
                  setForm({ ...form, email: event.target.value })
                }
                required
              />
            </div>
          </div>

          <div className="form-group">
            <label htmlFor="phone">Nomor Telepon</label>
            <div className="input-icon-wrapper">
              <Phone size={18} />
              <input
                id="phone"
                value={form.phone}
                onChange={(event) =>
                  setForm({ ...form, phone: event.target.value })
                }
              />
            </div>
          </div>

          <button type="submit" className="button-primary">
            Simpan Perubahan
          </button>
        </form>
      </section>
    </div>
  )
}
