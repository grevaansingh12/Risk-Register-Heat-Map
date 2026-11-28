import { useCallback, useEffect, useRef, useState } from 'react'
import { diffNotes, todayISO } from './calc'
import { blankRegister, sampleRegister } from './sample'
import type { Register, Risk } from './types'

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

const LEVEL = (v: unknown) => typeof v === 'number' && Number.isInteger(v) && v >= 1 && v <= 5
const SCORE = (v: unknown) => !!v && typeof v === 'object' && LEVEL((v as Record<string, unknown>).l) && LEVEL((v as Record<string, unknown>).i)
const STR = (v: unknown) => typeof v === 'string'
const NUM_OR_NULL = (v: unknown) => v == null || (typeof v === 'number' && v >= 0 && Number.isFinite(v))

export function validate(data: unknown): { ok: true; reg: Register } | { ok: false; error: string } {
  if (!data || typeof data !== 'object') return { ok: false, error: "That file isn't a Risk Register backup." }
  const d = data as Record<string, unknown>
  if (!Array.isArray(d.risks)) return { ok: false, error: "That file isn't a Risk Register backup: it has no list of risks." }
  const appetite = typeof d.appetite === 'number' && d.appetite >= 1 && d.appetite <= 25 ? d.appetite : 9
  const risks: Risk[] = []
  for (const [n, raw] of d.risks.entries()) {
    const r = raw as Record<string, unknown>
    const where = `Risk ${n + 1}${STR(r?.ref) ? ` (${r.ref})` : ''}`
    if (!r || typeof r !== 'object') return { ok: false, error: `${where} is not a risk.` }
    if (!STR(r.title) || !(r.title as string).trim()) return { ok: false, error: `${where} has no title.` }
    for (const k of ['inherent', 'residual', 'target'])
      if (!SCORE(r[k])) return { ok: false, error: `${where} needs ${k} likelihood and impact from 1 to 5.` }
    if (!NUM_OR_NULL(r.sleInherent) || !NUM_OR_NULL(r.sleResidual))
      return { ok: false, error: `${where} has a dollar estimate that isn't a positive number.` }
    risks.push({
      id: STR(r.id) ? (r.id as string) : `i${n}${Date.now().toString(36)}`,
      ref: STR(r.ref) ? (r.ref as string) : `R-${String(n + 1).padStart(2, '0')}`,
      title: r.title as string,
      statement: STR(r.statement) ? (r.statement as string) : '',
      threat: (['Adversarial', 'Accidental', 'Structural', 'Environmental'].includes(r.threat as string) ? r.threat : 'Adversarial') as Risk['threat'],
      csf: STR(r.csf) ? (r.csf as string) : 'ID.RA',
      owner: STR(r.owner) ? (r.owner as string) : '',
      inherent: r.inherent as Risk['inherent'],
      residual: r.residual as Risk['residual'],
      target: r.target as Risk['target'],
      sleInherent: (r.sleInherent as number | null) ?? null,
      sleResidual: (r.sleResidual as number | null) ?? null,
      treatment: (['Mitigate', 'Accept', 'Transfer', 'Avoid'].includes(r.treatment as string) ? r.treatment : 'Mitigate') as Risk['treatment'],
      status: (['In treatment', 'Monitoring', 'Accepted', 'Closed'].includes(r.status as string) ? r.status : 'In treatment') as Risk['status'],
      plan: STR(r.plan) ? (r.plan as string) : '',
      treatmentDue: STR(r.treatmentDue) ? (r.treatmentDue as string) : null,
      lastReviewed: STR(r.lastReviewed) ? (r.lastReviewed as string) : null,
      nextReview: STR(r.nextReview) ? (r.nextReview as string) : todayISO(),
      acceptance: r.acceptance && typeof r.acceptance === 'object' ? (r.acceptance as Risk['acceptance']) : null,
      kri: r.kri && typeof r.kri === 'object' ? (r.kri as Risk['kri']) : null,
      history: Array.isArray(r.history) ? (r.history as Risk['history']).filter((h) => h && STR(h.at) && STR(h.note)) : [],
    })
  }
  return { ok: true, reg: { version: 1, company: STR(d.company) ? (d.company as string) : 'Harborline Financial', appetite, risks } }
}
