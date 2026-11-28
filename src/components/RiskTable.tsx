import { useMemo, useState } from 'react'
import { ArrowDown, ArrowUp, ChevronsUpDown } from 'lucide-react'
import { aboveAppetite, aleResidual, daysBetween, kriBreached, reviewOverdue, scoreOf } from '../model/calc'
import { csfName } from '../model/scales'
import type { Risk } from '../model/types'
import { date, money } from '../lib/format'
import { LevelPill, Movement, Tick } from './bits'

export type Columns = { csf: boolean; dollars: boolean; kri: boolean }

type SortKey = 'ref' | 'residual' | 'ale' | 'review' | 'owner'

export default function RiskTable({
  risks,
  appetite,
  today,
  columns,
  onOpen,
  flash,
}: {
  risks: Risk[]
  appetite: number
  today: string
  columns: Columns
  onOpen: (id: string) => void
  flash: string | null
}) {
  const [sort, setSort] = useState<{ key: SortKey; dir: 1 | -1 }>({ key: 'residual', dir: -1 })

  const rows = useMemo(() => {
    const v = (r: Risk): number | string => {
      switch (sort.key) {
        case 'ref':
          return r.ref
        case 'residual':
          return scoreOf(r.residual) * 100 + scoreOf(r.inherent)
        case 'ale':
          return aleResidual(r) ?? -1
        case 'review':
          return r.nextReview
        case 'owner':
          return r.owner.toLowerCase()
      }
    }
    return [...risks].sort((a, b) => {
      const x = v(a)
      const y = v(b)
      const c = x < y ? -1 : x > y ? 1 : 0
      return c * sort.dir || a.ref.localeCompare(b.ref)
    })
  }, [risks, sort])

  const head = (key: SortKey, label: string, className = '') => {
    const active = sort.key === key
    return (
      <th scope="col" className={className} aria-sort={active ? (sort.dir === 1 ? 'ascending' : 'descending') : 'none'}>
        <button
          type="button"
          className="th-sort"
          onClick={() =>
            setSort((s) => (s.key === key ? { key, dir: s.dir === 1 ? -1 : 1 } : { key, dir: key === 'ref' || key === 'review' || key === 'owner' ? 1 : -1 }))
          }
        >
          {label}
          {active ? (
            sort.dir === 1 ? <ArrowUp size={14} aria-hidden="true" /> : <ArrowDown size={14} aria-hidden="true" />
          ) : (
            <ChevronsUpDown size={14} aria-hidden="true" className="th-idle" />
          )}
        </button>
      </th>
    )
  }

  if (rows.length === 0) return null

  return (
    <div className="table-wrap">
      <table className="register">
        <caption className="sr-only">
          Risk register, {rows.length} risks, sorted by {sort.key === 'residual' ? 'residual score' : sort.key}. Select a risk to open it.
        </caption>
        <thead>
          <tr>
            {head('ref', 'Ref', 'col-ref')}
            <th scope="col" className="col-risk">Risk</th>
            {head('owner', 'Owner', 'col-owner')}
            {head('residual', 'Score: before → now', 'col-score')}
            <th scope="col" className="col-target">Target</th>
            {columns.dollars && head('ale', 'Loss / yr now', 'col-num')}
            {columns.kri && <th scope="col" className="col-kri">Key risk indicator</th>}
            {head('review', 'Next review', 'col-review')}
            <th scope="col" className="col-status">Status</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => {
            const over = aboveAppetite(r, appetite)
            const overdue = reviewOverdue(r, today)
            const reviewedOk = !overdue && r.lastReviewed != null && r.status !== 'Closed'
            const a = aleResidual(r)
            return (
              <tr key={r.id} className={`${r.status === 'Closed' ? 'is-closed' : ''}${flash === r.id ? ' is-flash' : ''}`}>
                <td className="col-ref" data-label="Ref">
                  <button type="button" className="ref-link" onClick={() => onOpen(r.id)} aria-label={`Open ${r.ref}: ${r.title}`}>
                    {r.ref}
                  </button>
                </td>
                <td className="col-risk" data-label="Risk">
                  <button type="button" className="risk-link" onClick={() => onOpen(r.id)} tabIndex={-1} aria-hidden="true">
                    {r.title}
                  </button>
                  <span className="risk-meta">
                    {r.threat}
                    {columns.csf && (
                      <>
                        {' · '}
                        <abbr title={csfName(r.csf)}>{r.csf}</abbr> <span className="csf-name">{csfName(r.csf)}</span>
                      </>
                    )}
                  </span>
                </td>
                <td className="col-owner" data-label="Owner">
                  {r.owner || <span className="muted">Unassigned</span>}
                </td>
                <td className="col-score" data-label="Before → now">
                  <Movement from={r.inherent} to={r.residual} />
                  <LevelPill s={r.residual} />
                  {over && <span className="flag-over">Above appetite</span>}
                </td>
                <td className="col-target" data-label="Target">
                  <span className="target">{scoreOf(r.target)}</span>
                </td>
                {columns.dollars && (
                  <td className="col-num" data-label="Loss / yr now">
                    {money(a)}
                  </td>
                )}
                {columns.kri && (
                  <td className="col-kri" data-label="Key risk indicator">
                    {r.kri ? (
                      <span className={`kri${kriBreached(r) ? ' is-breach' : ''}`}>
                        <span className="kri-metric">{r.kri.metric}</span>
                        <span className="kri-value">
                          {r.kri.current}
                          {r.kri.unit === '%' ? '%' : ''} <span className="muted">vs {r.kri.higherIsWorse ? '≤' : '≥'} {r.kri.threshold}{r.kri.unit === '%' ? '%' : ''}</span>
                          {kriBreached(r) && <span className="kri-flag"> Breached</span>}
                        </span>
                      </span>
                    ) : (
                      <span className="muted">—</span>
                    )}
                  </td>
                )}
                <td className="col-review" data-label="Next review">
                  {r.status === 'Closed' ? (
                    <span className="muted">Closed</span>
                  ) : overdue ? (
                    <span className="overdue">
                      Overdue {daysBetween(r.nextReview, today)} days
                      <span className="overdue-date">was due {date(r.nextReview)}</span>
                    </span>
                  ) : (
                    <span className="review-ok">
                      {reviewedOk && <Tick />}
                      {date(r.nextReview)}
                    </span>
                  )}
                </td>
                <td className="col-status" data-label="Status">
                  <span className={`status status-${r.status.replace(/\s/g, '-').toLowerCase()}`}>{r.status}</span>
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
