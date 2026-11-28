import { useLayoutEffect, useMemo, useRef, useState } from 'react'
import { bandOf, scoreOf } from '../model/calc'
import { IMPACT, LEVELS, LIKELIHOOD } from '../model/scales'
import type { Level, Risk, Score } from '../model/types'

export type View = 'movement' | 'inherent' | 'residual'

type Props = {
  risks: Risk[]
  appetite: number
  view: View
  onOpen?: (id: string) => void
  /** Static, smaller rendering for the printed report. */
  compact?: boolean
  label: string
  /** A risk just saved: its chip gets a brief ink ring where it landed. */
  flash?: string | null
}

type Pt = { x: number; y: number }

const cellKey = (s: Score) => `${s.l}-${s.i}`

/** Centre points for n chips inside one cell. */
function slots(n: number, cw: number, ch: number, chipW: number, chipH: number): Pt[] {
  if (n === 0) return []
  const cols = n === 1 ? 1 : n <= 4 ? 2 : Math.min(3, Math.max(2, Math.floor((cw - 8) / (chipW + 4))))
  const rows = Math.ceil(n / cols)
  const gapX = Math.min(12, Math.max(2, (cw - cols * chipW) / (cols + 1)))
  const gapY = Math.min(10, Math.max(2, (ch - rows * chipH) / (rows + 1)))
  const totalH = rows * chipH + (rows - 1) * gapY
  const pts: Pt[] = []
  for (let k = 0; k < n; k++) {
    const r = Math.floor(k / cols)
    const inRow = r === rows - 1 ? n - r * cols : cols
    const rowW = inRow * chipW + (inRow - 1) * gapX
    const c = k % cols
    pts.push({
      x: (cw - rowW) / 2 + c * (chipW + gapX) + chipW / 2,
      y: (ch - totalH) / 2 + r * (chipH + gapY) + chipH / 2,
    })
  }
  return pts
}

type Occupant = { key: string; at: Score }

/** Place every occupant (chip or ghost) in its cell so nothing overlaps. */
function layout(items: Occupant[], cw: number, ch: number, chipW: number, chipH: number) {
  const groups = new Map<string, Occupant[]>()
  for (const o of items) {
    const k = cellKey(o.at)
    groups.set(k, [...(groups.get(k) ?? []), o])
  }
  const out = new Map<string, Pt>()
  for (const [k, list] of groups) {
    const [l, i] = k.split('-').map(Number)
    const ox = (i - 1) * cw
    // Keep chips clear of the score printed in the cell's top corner.
    const top = ch > 70 ? 12 : 0
    const oy = (5 - l) * ch + top
    const pts = slots(list.length, cw, ch - top, chipW, chipH)
    list.forEach((o, n) => out.set(o.key, { x: ox + pts[n].x, y: oy + pts[n].y }))
  }
  return out
}

/** A hand-drawn ring: slightly irregular, overshooting its start like a pencil. */
function ring(cx: number, cy: number, rx: number, ry: number, seed: number) {
  const pts: string[] = []
  const a0 = -0.6 + (seed % 5) * 0.25
  const steps = 30
  for (let k = 0; k <= steps; k++) {
    const t = k / steps
    const a = a0 + t * Math.PI * 2 * 1.08
    const wob = 1 + 0.045 * Math.sin(a * 3 + seed) + t * 0.05
    pts.push(`${(cx + Math.cos(a) * rx * wob).toFixed(1)},${(cy + Math.sin(a) * ry * wob).toFixed(1)}`)
  }
  return 'M' + pts.join(' L')
}

/** Curved pencil arrow from a to b, trimmed so it starts and ends outside the chips. */
function arrow(a: Pt, b: Pt, trimA: number, trimB: number, bend: number) {
  const dx = b.x - a.x
  const dy = b.y - a.y
  const len = Math.hypot(dx, dy) || 1
  const ux = dx / len
  const uy = dy / len
  const s = { x: a.x + ux * trimA, y: a.y + uy * trimA }
  const e = { x: b.x - ux * trimB, y: b.y - uy * trimB }
  const mid = { x: (s.x + e.x) / 2, y: (s.y + e.y) / 2 }
  const off = Math.min(28, len * 0.18) * bend
  const c = { x: mid.x - uy * off, y: mid.y + ux * off }
  const tx = e.x - c.x
  const ty = e.y - c.y
  const tl = Math.hypot(tx, ty) || 1
  const hx = tx / tl
  const hy = ty / tl
  const h = 7
  const left = { x: e.x - hx * h - hy * h * 0.6, y: e.y - hy * h + hx * h * 0.6 }
  const right = { x: e.x - hx * h + hy * h * 0.6, y: e.y - hy * h - hx * h * 0.6 }
  return {
    line: `M${s.x.toFixed(1)},${s.y.toFixed(1)} Q${c.x.toFixed(1)},${c.y.toFixed(1)} ${e.x.toFixed(1)},${e.y.toFixed(1)}`,
    head: `M${left.x.toFixed(1)},${left.y.toFixed(1)} L${e.x.toFixed(1)},${e.y.toFixed(1)} L${right.x.toFixed(1)},${right.y.toFixed(1)}`,
  }
}

/** Staircase boundary between cells within appetite and cells above it. */
function appetitePath(appetite: number, cw: number, ch: number) {
  const ys = LEVELS.map((i) => (5 - Math.min(5, Math.floor(appetite / i))) * ch)
  let d = `M0,${ys[0]}`
  ys.forEach((y, n) => {
    const x1 = (n + 1) * cw
    d += y === 0 ? ` M${x1},0` : ` L${x1},${y}`
    if (n < ys.length - 1) d += ` L${x1},${ys[n + 1]}`
  })
  return d
}

export default function HeatMap({ risks, appetite, view, onOpen, compact = false, label, flash = null }: Props) {
  const gridRef = useRef<HTMLDivElement>(null)
  const [size, setSize] = useState({ w: compact ? 300 : 520, h: compact ? 240 : 440 })
  const [focus, setFocus] = useState<string | null>(null)

  useLayoutEffect(() => {
    const el = gridRef.current
    if (!el) return
    const measure = () => setSize({ w: el.clientWidth, h: el.clientHeight })
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  const cw = size.w / 5
  const ch = size.h / 5
  const narrow = cw < 78
  const chipW = narrow ? 27 : 44
  const chipH = 24

  const sorted = useMemo(() => [...risks].sort((a, b) => a.ref.localeCompare(b.ref)), [risks])
  const moved = (r: Risk) => r.inherent.l !== r.residual.l || r.inherent.i !== r.residual.i
  const pts = useMemo(() => {
    if (view === 'inherent') return layout(sorted.map((r) => ({ key: r.id, at: r.inherent })), cw, ch, chipW, chipH)
    if (view === 'residual') return layout(sorted.map((r) => ({ key: r.id, at: r.residual })), cw, ch, chipW, chipH)
    return layout(
      [
        ...sorted.map((r) => ({ key: r.id, at: r.residual })),
        ...sorted.filter(moved).map((r) => ({ key: `g-${r.id}`, at: r.inherent })),
      ],
      cw,
      ch,
      chipW,
      chipH,
    )
  }, [sorted, view, cw, ch, chipW, chipH])

  const at = (r: Risk) => pts.get(r.id)!
  const showMarks = view !== 'inherent'
  const short = (ref: string) => (narrow ? ref.replace(/^R-/, '') : ref)

  const focused = sorted.find((r) => r.id === focus) ?? null

  // Chips glide between cells when the view changes (FLIP: measure, invert, play).
  const prevRects = useRef(new Map<string, DOMRect>())
  const prevSize = useRef(size)
  useLayoutEffect(() => {
    const grid = gridRef.current
    if (!grid) return
    const resized = prevSize.current.w !== size.w || prevSize.current.h !== size.h
    prevSize.current = size
    const reduce = resized || window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const chips = grid.querySelectorAll<HTMLElement>('.hm-chip[data-id]')
    const next = new Map<string, DOMRect>()
    chips.forEach((el) => next.set(el.dataset.id!, el.getBoundingClientRect()))
    if (!reduce && !compact) {
      chips.forEach((el, n) => {
        const before = prevRects.current.get(el.dataset.id!)
        const after = next.get(el.dataset.id!)!
        if (!before) return
        const dx = before.left - after.left
        const dy = before.top - after.top
        if (Math.abs(dx) < 1 && Math.abs(dy) < 1) return
        el.animate([{ transform: `translate(${dx}px, ${dy}px)` }, { transform: 'translate(0, 0)' }], {
          duration: 460,
          delay: Math.min(n * 12, 140),
          easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
          fill: 'backwards',
        })
      })
    }
    prevRects.current = next
  }, [view, sorted, compact, size])

  return (
    <figure className={`heatmap${compact ? ' is-compact' : ''}`} data-view={view}>
      <div className="hm-frame">
        <div className="hm-y" aria-hidden="true">
          <span className="hm-axis-title">Likelihood</span>
          <ol>
            {[...LEVELS].reverse().map((l) => (
              <li key={l}>
                <span className="hm-lvl-n">{l}</span>
                <span className="hm-lvl-name">{LIKELIHOOD[l].name}</span>
              </li>
            ))}
          </ol>
        </div>
        <div className="hm-grid" ref={gridRef}>
          {[...LEVELS].reverse().map((l) =>
            LEVELS.map((i) => {
              const score = l * i
              return (
                <div
                  key={`${l}-${i}`}
                  className={`hm-cell band-${bandOf(score).key}${showMarks && score > appetite ? ' is-over' : ''}`}
                  aria-hidden="true"
                >
                  <span className="hm-score">{score}</span>
                </div>
              )
            }),
          )}

          <svg className="hm-ink" viewBox={`0 0 ${size.w} ${size.h}`} preserveAspectRatio="none" aria-hidden="true">
            <path className="hm-appetite" d={appetitePath(appetite, cw, ch)} />
            {view === 'movement' &&
              sorted.filter(moved).map((r, n) => {
                const a = pts.get(`g-${r.id}`)!
                const b = pts.get(r.id)!
                const arr = arrow(a, b, chipH * 0.55, chipW * 0.62, n % 2 ? 1 : -1)
                const dim = focus && focus !== r.id
                return (
                  <g key={`m-${r.id}`} className={`hm-move${dim ? ' is-dim' : ''}${focus === r.id ? ' is-focus' : ''}`} style={{ ['--i' as string]: n }}>
                    <rect className="hm-ghost" x={a.x - chipW / 2} y={a.y - chipH / 2} width={chipW} height={chipH} rx={chipH / 2} />
                    <text className="hm-ghost-t" x={a.x} y={a.y + 4} textAnchor="middle">
                      {short(r.ref)}
                    </text>
                    <path className="hm-arrow-halo" d={arr.line} pathLength={1} />
                    <path className="hm-arrow" d={arr.line} pathLength={1} />
                    <path className="hm-arrow-head" d={arr.head} />
                  </g>
                )
              })}
            {showMarks &&
              sorted
                .filter((r) => scoreOf(r.residual) > appetite)
                .map((r, n) => {
                  const p = pts.get(r.id)!
                  return (
                    <path
                      key={`o-${r.id}-${view}`}
                      className={`hm-ring${focus && focus !== r.id ? ' is-dim' : ''}`}
                      d={ring(p.x, p.y, chipW * 0.62, chipH * 0.9, n + 3)}
                      pathLength={1}
                      style={{ ['--i' as string]: n }}
                    />
                  )
                })}
            {flash &&
              (() => {
                const p = pts.get(flash)
                return p ? <path key={`f-${flash}`} className="hm-flash" d={ring(p.x, p.y, chipW * 0.78, chipH * 1.12, 7)} pathLength={1} /> : null
              })()}
          </svg>

          {sorted.map((r) => {
            const p = at(r)
            const s = view === 'inherent' ? r.inherent : r.residual
            const over = scoreOf(r.residual) > appetite
            const name = `${r.ref}, ${r.title}. ${view === 'inherent' ? 'Inherent' : 'Residual'} ${LIKELIHOOD[s.l as Level].name.toLowerCase()} likelihood, ${IMPACT[s.i as Level].name.toLowerCase()} impact, score ${scoreOf(s)}${
              view === 'movement' && moved(r) ? `, down from ${scoreOf(r.inherent)} before controls` : ''
            }${showMarks && over ? ', above appetite' : ''}.`
            // Percent positions survive a resize (print) before the next measurement.
            const style = { left: `${((p.x / size.w) * 100).toFixed(3)}%`, top: `${((p.y / size.h) * 100).toFixed(3)}%`, width: chipW, height: chipH }
            return onOpen && !compact ? (
              <button
                key={r.id}
                type="button"
                data-id={r.id}
                className={`hm-chip${focus && focus !== r.id ? ' is-dim' : ''}${flash === r.id ? ' is-flash' : ''}`}
                style={style}
                aria-label={name}
                onClick={() => onOpen(r.id)}
                onPointerEnter={() => setFocus(r.id)}
                onPointerLeave={() => setFocus(null)}
                onFocus={() => setFocus(r.id)}
                onBlur={() => setFocus(null)}
              >
                {short(r.ref)}
              </button>
            ) : (
              <span key={r.id} data-id={r.id} className="hm-chip" style={style} aria-hidden="true">
                {short(r.ref)}
              </span>
            )
          })}
        </div>
        <div className="hm-x" aria-hidden="true">
          <ol>
            {LEVELS.map((i) => (
              <li key={i}>
                <span className="hm-lvl-n">{i}</span>
                <span className="hm-lvl-name">{IMPACT[i].name}</span>
              </li>
            ))}
          </ol>
          <span className="hm-axis-title">Impact</span>
        </div>
      </div>
      {!compact && (
        <p className="hm-caption" aria-hidden="true">
          {focused ? (
            <>
              <b>{focused.ref}</b> {focused.title} <span className="hm-caption-score">{scoreOf(focused.inherent)} → {scoreOf(focused.residual)}</span>
            </>
          ) : (
            <span className="hm-caption-hint">
              <span className="hint-pointer">Point at or tab to a risk to trace it. Select it to open.</span>
              <span className="hint-touch">Tap a risk to open it.</span>
            </span>
          )}
        </p>
      )}
      <figcaption className="sr-only">{label}</figcaption>
    </figure>
  )
}
