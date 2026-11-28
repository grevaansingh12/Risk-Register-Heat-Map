const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

/** "$2.4M", "$750K", "$0". */
export function money(n: number | null | undefined): string {
  if (n == null || Number.isNaN(n)) return '—'
  const a = Math.abs(n)
  const sign = n < 0 ? '−' : ''
  if (a >= 1_000_000) {
    const v = a / 1_000_000
    return `${sign}$${v >= 10 ? v.toFixed(1).replace(/\.0$/, '') : v.toFixed(2).replace(/0$/, '').replace(/\.$/, '')}M`
  }
  if (a >= 1_000) return `${sign}$${Math.round(a / 1_000)}K`
  return `${sign}$${Math.round(a)}`
}

/** "$2,400,000" for inputs and exports. */
export const moneyFull = (n: number) => '$' + Math.round(n).toLocaleString('en-US')

/** "14 Mar 2027" (year shown only when it differs from this year, unless forced). */
export function date(iso: string | null | undefined, withYear = false): string {
  if (!iso) return '—'
  const [y, m, d] = iso.split('-').map(Number)
  const thisYear = new Date().getFullYear()
  return `${d} ${MONTHS[m - 1]}${withYear || y !== thisYear ? ` ${y}` : ''}`
}

export const plural = (n: number, one: string, many = one + 's') => `${n} ${n === 1 ? one : many}`

export const quarterLabel = (iso: string) => {
  const [y, m] = iso.split('-').map(Number)
  return `Q${Math.floor((m - 1) / 3) + 1} ${y}`
}
