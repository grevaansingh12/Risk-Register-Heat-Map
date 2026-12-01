import { useCallback, useEffect, useRef, useState } from 'react'
import { diffNotes, todayISO } from './calc'
import { blankRegister, sampleRegister } from './sample'
import { CSF_CATEGORIES } from './scales'
import type { Acceptance, Kri, Level, Register, Risk, Score } from './types'

const KEY = 'harborline-risk-register-v1'

export type SaveState = 'saved' | 'unavailable'

function load(): { reg: Register; storage: boolean } {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) {
      const parsed = validate(JSON.parse(raw))
      if (parsed.ok) return { reg: parsed.reg, storage: true }
    }
    return { reg: sampleRegister(), storage: true }
  } catch {
    return { reg: sampleRegister(), storage: false }
  }
}

export type Undo = { message: string; restore: Register } | null

export function useRegister() {
  const [{ reg: initial, storage }] = useState(load)
  const [reg, setReg] = useState<Register>(initial)
  const [save, setSave] = useState<SaveState>(storage ? 'saved' : 'unavailable')
  const [undo, setUndo] = useState<Undo>(null)
  const first = useRef(true)

  useEffect(() => {
    if (first.current) {
      first.current = false
      return
    }
    try {
      localStorage.setItem(KEY, JSON.stringify(reg))
      // Mirrors the outcome of writing to an external system (browser storage).
      // oxlint-disable-next-line react/set-state-in-effect
      setSave('saved')
    } catch {
      setSave('unavailable')
    }
  }, [reg])

  const replace = useCallback((next: Register, message?: string) => {
    setReg((prev) => {
      if (message) setUndo({ message, restore: prev })
      return next
    })
  }, [])

  const saveRisk = useCallback((risk: Risk) => {
    setReg((prev) => {
      const today = todayISO()
      const old = prev.risks.find((r) => r.id === risk.id)
      if (!old) return { ...prev, risks: [...prev.risks, risk] }
      const notes = diffNotes(old, risk)
      const history = notes.length ? [...risk.history, ...notes.map((note) => ({ at: today, note }))] : risk.history
      return { ...prev, risks: prev.risks.map((r) => (r.id === risk.id ? { ...risk, history } : r)) }
    })
  }, [])

  const deleteRisk = useCallback((id: string) => {
    setReg((prev) => {
      const r = prev.risks.find((x) => x.id === id)
      setUndo({ message: `${r?.ref ?? 'Risk'} deleted`, restore: prev })
      return { ...prev, risks: prev.risks.filter((x) => x.id !== id) }
    })
  }, [])

  const setAppetite = useCallback((appetite: number) => setReg((prev) => ({ ...prev, appetite })), [])

  return {
    reg,
    save,
    undo,
    saveRisk,
    deleteRisk,
    setAppetite,
    resetSample: () => replace(sampleRegister(), 'Sample register restored'),
    startBlank: () => replace(blankRegister(), 'Register cleared'),
    importRegister: (next: Register) => replace(next, `Imported ${next.risks.length} risks`),
    applyUndo: () => {
      if (undo) setReg(undo.restore)
      setUndo(null)
    },
    dismissUndo: () => setUndo(null),
  }
}

// ---------- import validation ----------
//
// Backups and browser storage are untrusted input: a shared .json file can
// contain anything. Every field is type-checked, length-capped and rebuilt
// from scratch, so a malformed or hostile file is rejected or cleaned before
// it reaches the UI (and before it is saved back to storage).

/** Largest backup file accepted, in bytes. A real register is a few dozen KB. */
export const MAX_IMPORT_BYTES = 1_000_000
const MAX_RISKS = 500
const MAX_HISTORY = 200

const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v)
const LEVEL = (v: unknown): v is Level => typeof v === 'number' && Number.isInteger(v) && v >= 1 && v <= 5
const SCORE = (v: unknown): v is Score => isObj(v) && LEVEL(v.l) && LEVEL(v.i)
const NUM_OR_NULL = (v: unknown) => v == null || (typeof v === 'number' && v >= 0 && v <= 1e12 && Number.isFinite(v))

// Bidirectional-override and other invisible formatting characters can make
// imported text render differently from what is stored ("Trojan Source" style
// spoofing); C0/C1 control characters other than newline and tab are dropped too.
// eslint-disable-next-line no-control-regex
const UNSAFE_CHARS = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F-\u009F​-‏‪-‮⁠-⁩﻿]/g

/** A trimmed, cleaned string capped at max characters, or fallback when not a string. */
function text(v: unknown, max: number, fallback = ''): string {
  if (typeof v !== 'string') return fallback
  return v.replace(UNSAFE_CHARS, '').trim().slice(0, max)
}

/** A real calendar date in YYYY-MM-DD form, or null. */
function isoDate(v: unknown): string | null {
  if (typeof v !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(v)) return null
  const [y, m, d] = v.split('-').map(Number)
  const dt = new Date(Date.UTC(y, m - 1, d))
  return y >= 1900 && y <= 2200 && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d ? v : null
}

const oneOf = <T extends string>(v: unknown, allowed: readonly T[], fallback: T): T => (allowed.includes(v as T) ? (v as T) : fallback)

const CSF_CODES = CSF_CATEGORIES.map((c) => c.code)

function acceptance(v: unknown): Acceptance | null {
  if (!isObj(v)) return null
  const by = text(v.by, 80)
  const on = isoDate(v.on)
  const expires = isoDate(v.expires)
  if (!by || !on || !expires) return null
  return { by, on, expires, rationale: text(v.rationale, 1000) }
}

function kri(v: unknown): Kri | null {
  if (!isObj(v)) return null
  const metric = text(v.metric, 120)
  const num = (n: unknown) => (typeof n === 'number' && Number.isFinite(n) && Math.abs(n) <= 1e9 ? n : null)
  const current = num(v.current)
  const threshold = num(v.threshold)
  if (!metric || current == null || threshold == null) return null
  return { metric, current, threshold, unit: oneOf(v.unit, ['%', 'count', 'days'] as const, 'count'), higherIsWorse: v.higherIsWorse !== false }
}

export function validate(data: unknown): { ok: true; reg: Register } | { ok: false; error: string } {
  if (!isObj(data)) return { ok: false, error: "That file isn't a Risk Register backup." }
  if (!Array.isArray(data.risks)) return { ok: false, error: "That file isn't a Risk Register backup: it has no list of risks." }
  if (data.risks.length > MAX_RISKS) return { ok: false, error: `That backup has ${data.risks.length} risks; the register holds up to ${MAX_RISKS}.` }
  const appetite = typeof data.appetite === 'number' && data.appetite >= 1 && data.appetite <= 25 ? Math.round(data.appetite) : 9
  const risks: Risk[] = []
  const seen = new Set<string>()
  for (const [n, r] of data.risks.entries()) {
    const label = text(isObj(r) ? r.ref : null, 12)
    const where = `Risk ${n + 1}${label ? ` (${label})` : ''}`
    if (!isObj(r)) return { ok: false, error: `${where} is not a risk.` }
    const title = text(r.title, 200)
    if (!title) return { ok: false, error: `${where} has no title.` }
    for (const k of ['inherent', 'residual', 'target'] as const)
      if (!SCORE(r[k])) return { ok: false, error: `${where} needs ${k} likelihood and impact from 1 to 5.` }
    if (!NUM_OR_NULL(r.sleInherent) || !NUM_OR_NULL(r.sleResidual))
      return { ok: false, error: `${where} has a dollar estimate that isn't a positive number.` }
    // IDs are React keys and edit targets: keep them short, simple and unique.
    let id = typeof r.id === 'string' && /^[A-Za-z0-9_-]{1,40}$/.test(r.id) ? r.id : ''
    if (!id || seen.has(id)) id = `i${n}${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`
    seen.add(id)
    const score = (s: Score): Score => ({ l: s.l, i: s.i })
    risks.push({
      id,
      ref: label || `R-${String(n + 1).padStart(2, '0')}`,
      title,
      statement: text(r.statement, 2000),
      threat: oneOf(r.threat, ['Adversarial', 'Accidental', 'Structural', 'Environmental'] as const, 'Adversarial'),
      csf: oneOf(r.csf, CSF_CODES, 'ID.RA'),
      owner: text(r.owner, 80),
      inherent: score(r.inherent as Score),
      residual: score(r.residual as Score),
      target: score(r.target as Score),
      sleInherent: (r.sleInherent as number | null) ?? null,
      sleResidual: (r.sleResidual as number | null) ?? null,
      treatment: oneOf(r.treatment, ['Mitigate', 'Accept', 'Transfer', 'Avoid'] as const, 'Mitigate'),
      status: oneOf(r.status, ['In treatment', 'Monitoring', 'Accepted', 'Closed'] as const, 'In treatment'),
      plan: text(r.plan, 2000),
      treatmentDue: isoDate(r.treatmentDue),
      lastReviewed: isoDate(r.lastReviewed),
      nextReview: isoDate(r.nextReview) ?? todayISO(),
      acceptance: acceptance(r.acceptance),
      kri: kri(r.kri),
      history: (Array.isArray(r.history) ? r.history : [])
        .flatMap((h) => {
          const at = isObj(h) ? isoDate(h.at) : null
          const note = isObj(h) ? text(h.note, 500) : ''
          return at && note ? [{ at, note }] : []
        })
        .slice(-MAX_HISTORY),
    })
  }
  return { ok: true, reg: { version: 1, company: text(data.company, 80, 'Harborline Financial') || 'Harborline Financial', appetite, risks } }
}
