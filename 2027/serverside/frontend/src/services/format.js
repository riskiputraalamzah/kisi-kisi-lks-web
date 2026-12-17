const rupiah = new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 })
const dateFormat = new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium', timeZone: 'Asia/Jakarta' })
const timeFormat = new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Jakarta' })
const todayFormat = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Jakarta' })

export const money = (value) => rupiah.format(value)
export const dateLabel = (value) => value ? dateFormat.format(new Date(`${value}T00:00:00+07:00`)) : '—'
export const timeLabel = (value) => timeFormat.format(new Date(value))
export const today = () => todayFormat.format(new Date())
