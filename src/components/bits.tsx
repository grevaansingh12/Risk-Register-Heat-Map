import { bandOf, scoreOf, type Decision } from '../model/calc'
import type { Score } from '../model/types'
import { date } from '../lib/format'

export function ScoreBadge({ s, label }: { s: Score; label?: string }) {
  const n = scoreOf(s)
  const b = bandOf(n)
  return (
    <span className={`score band-${b.key}`} title={`${s.l} likelihood × ${s.i} impact = ${n} (${b.name})`}>
      <span className="score-n">{n}</span>
      <span className="score-name">{label ?? b.name}</span>
    </span>
  )
}

/** Risk level only, for places where the score number is already shown. */
export function LevelPill({ s }: { s: Score }) {
  const b = bandOf(scoreOf(s))
  return <span className={`level band-${b.key}`}>{b.name}</span>
}

/** "16 → 12", with the arrow in pencil when the score fell. */
export function Movement({ from, to }: { from: Score; to: Score }) {
  const a = scoreOf(from)
  const b = scoreOf(to)
  return (
    <span className="movement">
      <span className="movement-from">{a}</span>
      <svg className="movement-arrow" width="18" height="10" viewBox="0 0 18 10" aria-hidden="true">
        <path d="M1 5 Q 8 2.5 16 5 M12 2 L16 5 L12 8" />
      </svg>
      <span className="sr-only"> to </span>
      <span className={`movement-to band-text-${bandOf(b).key}`}>{b}</span>
    </span>
  )
}

/** An auditor's tick mark: drawn, not a glyph. */
export function Tick({ className = '' }: { className?: string }) {
  return (
    <svg className={`tick ${className}`} width="16" height="14" viewBox="0 0 16 14" aria-hidden="true">
      <path d="M1.5 7.8 C 3 8.6, 4.4 10.2, 5.6 12.4 C 7.6 7.6, 10.6 3.6, 14.6 1.2" />
    </svg>
  )
}

/** A round sign-off stamp for an accepted risk. */
export function Stamp({ by, until, size = 64 }: { by: string; until: string; size?: number }) {
  const id = `stamp-${by.replace(/\W/g, '')}-${until}`
  return (
    <svg className="stamp" width={size} height={size} viewBox="0 0 64 64" role="img" aria-label={`Accepted by ${by} until ${date(until, true)}`}>
      <defs>
        <path id={id} d="M 32 32 m -22 0 a 22 22 0 1 1 44 0 a 22 22 0 1 1 -44 0" />
      </defs>
      <circle cx="32" cy="32" r="29" className="stamp-ring" />
      <circle cx="32" cy="32" r="16.5" className="stamp-ring thin" />
      <text className="stamp-arc">
        <textPath href={`#${id}`} startOffset="2%">
          ACCEPTED · RISK SIGN-OFF ·
        </textPath>
      </text>
      <text x="32" y="30.5" className="stamp-by" textAnchor="middle">
        {by.length > 6 ? by.slice(0, 6) : by}
      </text>
      <text x="32" y="38.6" className="stamp-date" textAnchor="middle">
        EXP {until.slice(5, 7)}/{until.slice(2, 4)}
      </text>
    </svg>
  )
}

export function DecisionNote({ d }: { d: Decision }) {
  switch (d.kind) {
    case 'none':
      return <span className="decision is-none">Needs a decision: no dated plan or signed acceptance</span>
    case 'expired':
      return (
        <span className="decision is-none">
          Acceptance by {d.by} expired {date(d.expires, true)}
        </span>
      )
    case 'plan':
      return (
        <span className={`decision${d.overdue ? ' is-none' : ''}`}>
          {d.overdue ? 'Plan overdue since' : 'Plan due'} {date(d.due, true)}
        </span>
      )
    case 'accepted':
      return (
        <span className="decision is-accepted">
          Accepted by {d.by} until {date(d.expires, true)}
        </span>
      )
  }
}
