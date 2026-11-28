import { BANDS, IMPACT, LIKELIHOOD, type BandKey } from './scales'
import type { Level, Register, Risk, Score } from './types'

export const scoreOf = (s: Score) => s.l * s.i

export const bandOf = (score: number) => BANDS.find((b) => score >= b.min && score <= b.max) ?? BANDS[0]
export const bandKey = (s: Score): BandKey => bandOf(scoreOf(s)).key

export const aro = (l: Level) => LIKELIHOOD[l].aro

/** Annualized loss expectancy: ALE = SLE × ARO. */
export const ale = (sle: number | null, s: Score) => (sle == null ? null : sle * aro(s.l))

export const aleInherent = (r: Risk) => ale(r.sleInherent, r.inherent)
export const aleResidual = (r: Risk) => ale(r.sleResidual, r.residual)

/** Which impact level a dollar figure falls in. */
export const impactForDollars = (usd: number): Level => {
  for (const l of [1, 2, 3, 4, 5] as Level[]) if (usd < IMPACT[l].max) return l
  return 5
}

/** A dollar estimate that falls outside its impact band is worth a second look. */
export const dollarMismatch = (sle: number | null, impact: Level) =>
  sle != null && sle > 0 && impactForDollars(sle) !== impact

// ---------- dates ----------

export const todayISO = () => toISO(new Date())
export const toISO = (d: Date) => {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}
export const addDays = (iso: string, n: number) => {
  const d = new Date(iso + 'T12:00:00')
  d.setDate(d.getDate() + n)
  return toISO(d)
}
export const daysBetween = (fromISO: string, toISOStr: string) =>
  Math.round((new Date(toISOStr + 'T12:00:00').getTime() - new Date(fromISO + 'T12:00:00').getTime()) / 86_400_000)

// ---------- decisions ----------

export const isOpen = (r: Risk) => r.status !== 'Closed'

export const aboveAppetite = (r: Risk, appetite: number) => isOpen(r) && scoreOf(r.residual) > appetite

export const reviewOverdue = (r: Risk, today: string) => isOpen(r) && r.nextReview < today

export const treatmentOverdue = (r: Risk, today: string) =>
  r.status === 'In treatment' && r.treatmentDue != null && r.treatmentDue < today

export type Decision =
  | { kind: 'none' }
  | { kind: 'plan'; due: string | null; overdue: boolean }
  | { kind: 'accepted'; by: string; expires: string }
  | { kind: 'expired'; by: string; expires: string }

/** For a risk above appetite: what has been decided about it. */
export const decisionFor = (r: Risk, today: string): Decision => {
  if (r.treatment === 'Accept' || r.status === 'Accepted') {
    if (!r.acceptance || !r.acceptance.by) return { kind: 'none' }
    return r.acceptance.expires && r.acceptance.expires < today
      ? { kind: 'expired', by: r.acceptance.by, expires: r.acceptance.expires }
      : { kind: 'accepted', by: r.acceptance.by, expires: r.acceptance.expires }
  }
  if (r.plan.trim() && r.treatmentDue) return { kind: 'plan', due: r.treatmentDue, overdue: treatmentOverdue(r, today) }
  return { kind: 'none' }
}

const decisionRank = (d: Decision) =>
  d.kind === 'none' ? 0 : d.kind === 'expired' ? 1 : d.kind === 'plan' && d.overdue ? 2 : d.kind === 'plan' ? 3 : 4

export const needsDecision = (reg: Register, today: string) =>
  reg.risks
    .filter((r) => aboveAppetite(r, reg.appetite))
    .map((r) => ({ risk: r, decision: decisionFor(r, today) }))
    .sort(
      (a, b) =>
        decisionRank(a.decision) - decisionRank(b.decision) ||
        scoreOf(b.risk.residual) - scoreOf(a.risk.residual) ||
        a.risk.ref.localeCompare(b.risk.ref),
    )

export const kriBreached = (r: Risk) =>
  r.kri != null && (r.kri.higherIsWorse ? r.kri.current > r.kri.threshold : r.kri.current < r.kri.threshold)

// ---------- totals ----------

export type Totals = {
  count: number
  open: number
  above: number
  undecided: number
  overdue: number
  aleBefore: number
  aleAfter: number
  priced: number
}

export const totals = (reg: Register, today: string): Totals => {
  const open = reg.risks.filter(isOpen)
  let aleBefore = 0
  let aleAfter = 0
  let priced = 0
  for (const r of open) {
    const a = aleInherent(r)
    const b = aleResidual(r)
    if (a != null && b != null) {
      aleBefore += a
      aleAfter += b
      priced++
    }
  }
  const above = needsDecision(reg, today)
  return {
    count: reg.risks.length,
    open: open.length,
    above: above.length,
    undecided: above.filter((x) => x.decision.kind === 'none' || x.decision.kind === 'expired').length,
    overdue: open.filter((r) => reviewOverdue(r, today)).length,
    aleBefore,
    aleAfter,
    priced,
  }
}

// ---------- history ----------

const sc = (s: Score) => `${s.l}×${s.i} (${scoreOf(s)})`

/** Plain-English notes for the fields a reviewer cares about. */
export const diffNotes = (before: Risk, after: Risk): string[] => {
  const notes: string[] = []
  const same = (a: Score, b: Score) => a.l === b.l && a.i === b.i
  if (!same(before.inherent, after.inherent)) notes.push(`Inherent ${sc(before.inherent)} → ${sc(after.inherent)}`)
  if (!same(before.residual, after.residual)) notes.push(`Residual ${sc(before.residual)} → ${sc(after.residual)}`)
  if (!same(before.target, after.target)) notes.push(`Target ${sc(before.target)} → ${sc(after.target)}`)
  if (before.status !== after.status) notes.push(`Status ${before.status} → ${after.status}`)
  if (before.treatment !== after.treatment) notes.push(`Treatment ${before.treatment} → ${after.treatment}`)
  if (before.owner !== after.owner) notes.push(`Owner ${before.owner || 'none'} → ${after.owner || 'none'}`)
  if (before.sleResidual !== after.sleResidual) notes.push('Residual dollar estimate updated')
  if (before.lastReviewed !== after.lastReviewed && after.lastReviewed) notes.push('Reviewed')
  if (JSON.stringify(before.acceptance) !== JSON.stringify(after.acceptance) && after.acceptance?.by)
    notes.push(`Acceptance signed by ${after.acceptance.by}, expires ${after.acceptance.expires}`)
  return notes
}
