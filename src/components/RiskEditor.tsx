import { useEffect, useId, useRef, useState, type ReactNode } from 'react'
import { X, Trash2, Check } from 'lucide-react'
import { addDays, ale, aro, dollarMismatch, impactForDollars, scoreOf } from '../model/calc'
import { CSF_CATEGORIES, CSF_FUNCTIONS, IMPACT, LEVELS, LIKELIHOOD, STATUSES, THREATS, TREATMENTS } from '../model/scales'
import type { Level, Risk, Score } from '../model/types'
import { date, money } from '../lib/format'
import { ScoreBadge, Tick } from './bits'

type Props = {
  risk: Risk | null
  isNew: boolean
  appetite: number
  today: string
  onSave: (r: Risk) => void
  onDelete: (id: string) => void
  onClose: () => void
}

function Field({ label, hint, error, children, id }: { label: string; hint?: string; error?: string; children: ReactNode; id: string }) {
  return (
    <div className={`field${error ? ' has-error' : ''}`}>
      <label htmlFor={id}>{label}</label>
      {children}
      {hint && !error && (
        <p className="field-hint" id={`${id}-hint`}>
          {hint}
        </p>
      )}
      {error && (
        <p className="field-error" id={`${id}-err`} role="alert">
          {error}
        </p>
      )}
    </div>
  )
}

function ScoreField({ name, legend, value, onChange, note }: { name: string; legend: string; value: Score; onChange: (s: Score) => void; note?: ReactNode }) {
  const base = useId()
  return (
    <fieldset className="score-field">
      <legend>{legend}</legend>
      <div className="score-row">
        <div className="field">
          <label htmlFor={`${base}-l`}>Likelihood</label>
          <select id={`${base}-l`} name={`${name}-l`} value={value.l} onChange={(e) => onChange({ ...value, l: Number(e.target.value) as Level })}>
            {[...LEVELS].reverse().map((l) => (
              <option key={l} value={l}>
                {l} · {LIKELIHOOD[l].name} ({LIKELIHOOD[l].band.replace(' a year', '')})
              </option>
            ))}
          </select>
        </div>
        <span className="score-times" aria-hidden="true">
          ×
        </span>
        <div className="field">
          <label htmlFor={`${base}-i`}>Impact</label>
          <select id={`${base}-i`} name={`${name}-i`} value={value.i} onChange={(e) => onChange({ ...value, i: Number(e.target.value) as Level })}>
            {[...LEVELS].reverse().map((i) => (
              <option key={i} value={i}>
                {i} · {IMPACT[i].name} ({IMPACT[i].band})
              </option>
            ))}
          </select>
        </div>
        <span className="score-eq" aria-hidden="true">
          =
        </span>
        <span className="score-out" aria-live="polite">
          <ScoreBadge s={value} />
        </span>
      </div>
      {note}
    </fieldset>
  )
}

function DollarInput({ id, value, onChange, describedBy }: { id: string; value: number | null; onChange: (v: number | null) => void; describedBy?: string }) {
  return (
    <span className="dollar">
      <span aria-hidden="true">$</span>
      <input
        id={id}
        inputMode="numeric"
        autoComplete="off"
        value={value == null ? '' : value.toLocaleString('en-US')}
        aria-describedby={describedBy}
        onChange={(e) => {
          const digits = e.target.value.replace(/[^\d]/g, '')
          onChange(digits === '' ? null : Math.min(Number(digits), 1e12))
        }}
        placeholder="Not estimated"
      />
    </span>
  )
}

export default function RiskEditor({ risk, isNew, appetite, today, onSave, onDelete, onClose }: Props) {
  const ref = useRef<HTMLDialogElement>(null)
  const [draft, setDraft] = useState<Risk | null>(risk)
  const [tried, setTried] = useState(false)
  const [confirmDiscard, setConfirmDiscard] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const uid = useId()

  // The parent remounts this editor (key) for each risk, so state starts fresh.
  useEffect(() => {
    const d = ref.current
    if (d && risk && !d.open) d.showModal()
  }, [risk])

  if (!draft) return <dialog ref={ref} className="editor" aria-label="Risk editor" />

  const dirty = JSON.stringify(draft) !== JSON.stringify(risk)
  const set = <K extends keyof Risk>(k: K, v: Risk[K]) => setDraft((d) => (d ? { ...d, [k]: v } : d))
  const accepting = draft.treatment === 'Accept' || draft.status === 'Accepted'
  const over = scoreOf(draft.residual) > appetite

  const errors: Record<string, string> = {}
  if (!draft.title.trim()) errors.title = 'Give the risk a short name, e.g. "Ransomware on file servers".'
  if (accepting && !draft.acceptance?.by.trim()) errors.acceptBy = 'An accepted risk needs the executive who signed it off.'
  if (accepting && !draft.acceptance?.expires) errors.acceptExp = 'Acceptances expire. Pick the date it must be looked at again.'
  if (!draft.nextReview) errors.review = 'Every open risk needs a next review date.'
  const hasErrors = Object.keys(errors).length > 0
  const err = (k: string) => (tried ? errors[k] : undefined)

  const requestClose = () => {
    if (dirty) setConfirmDiscard(true)
    else onClose()
  }

  const submit = () => {
    setTried(true)
    if (hasErrors) {
      const firstKey = ['title', 'acceptBy', 'acceptExp', 'review'].find((k) => errors[k])
      const map: Record<string, string> = { title: `${uid}-title`, acceptBy: `${uid}-aby`, acceptExp: `${uid}-aexp`, review: `${uid}-next` }
      if (firstKey) document.getElementById(map[firstKey])?.focus()
      return
    }
    onSave({ ...draft, title: draft.title.trim() })
  }

  const inhAle = ale(draft.sleInherent, draft.inherent)
  const resAle = ale(draft.sleResidual, draft.residual)
  const mismatch = (sle: number | null, i: Level) =>
    dollarMismatch(sle, i) ? (
      <p className="field-query">
        <span className="query-mark" aria-hidden="true">?</span> {money(sle)} sits in the {IMPACT[impactForDollars(sle!)].name.toLowerCase()} band ({IMPACT[impactForDollars(sle!)].band}), but impact is scored {IMPACT[i].name.toLowerCase()}. Check one of them.
      </p>
    ) : null

  return (
    <dialog
      ref={ref}
      className="editor"
      aria-labelledby={`${uid}-h`}
      onCancel={(e) => {
        e.preventDefault()
        requestClose()
      }}
      onClick={(e) => {
        if (e.target === ref.current) requestClose()
      }}
    >
      <form
        className="editor-inner"
        noValidate
        onSubmit={(e) => {
          e.preventDefault()
          submit()
        }}
      >
        <header className="editor-head">
          <div>
            <p className="editor-ref">{draft.ref}</p>
            <h2 id={`${uid}-h`}>{isNew ? 'New risk' : draft.title || 'Untitled risk'}</h2>
          </div>
          <button type="button" className="icon-btn" onClick={requestClose} aria-label="Close without saving">
            <X size={20} aria-hidden="true" />
          </button>
        </header>

        <div className="editor-body">
          <section className="ed-sec" aria-labelledby={`${uid}-s1`}>
            <h3 id={`${uid}-s1`}>The risk</h3>
            <Field id={`${uid}-title`} label="Name" error={err('title')}>
              <input
                id={`${uid}-title`}
                value={draft.title}
                maxLength={90}
                onChange={(e) => set('title', e.target.value)}
                aria-invalid={!!err('title')}
                aria-describedby={err('title') ? `${uid}-title-err` : undefined}
              />
            </Field>
            <Field id={`${uid}-st`} label="Risk statement" hint="Who or what causes it, what they exploit, and what happens to Harborline.">
              <textarea id={`${uid}-st`} rows={3} value={draft.statement} onChange={(e) => set('statement', e.target.value)} aria-describedby={`${uid}-st-hint`} />
            </Field>
            <div className="grid-2">
              <Field id={`${uid}-th`} label="Threat source (NIST SP 800-30)" hint={THREATS.find((t) => t.value === draft.threat)?.hint}>
                <select id={`${uid}-th`} value={draft.threat} onChange={(e) => set('threat', e.target.value as Risk['threat'])} aria-describedby={`${uid}-th-hint`}>
                  {THREATS.map((t) => (
                    <option key={t.value}>{t.value}</option>
                  ))}
                </select>
              </Field>
              <Field id={`${uid}-csf`} label="NIST CSF 2.0 category">
                <select id={`${uid}-csf`} value={draft.csf} onChange={(e) => set('csf', e.target.value)}>
                  {CSF_FUNCTIONS.map((f) => (
                    <optgroup key={f.code} label={`${f.name} (${f.code})`}>
                      {CSF_CATEGORIES.filter((c) => c.code.startsWith(f.code)).map((c) => (
                        <option key={c.code} value={c.code}>
                          {c.code} · {c.name}
                        </option>
                      ))}
                    </optgroup>
                  ))}
                </select>
              </Field>
            </div>
            <Field id={`${uid}-own`} label="Owner" hint="A role, not a person, e.g. CISO or Head of IT Operations.">
              <input id={`${uid}-own`} value={draft.owner} maxLength={60} onChange={(e) => set('owner', e.target.value)} aria-describedby={`${uid}-own-hint`} />
            </Field>
          </section>

          <section className="ed-sec" aria-labelledby={`${uid}-s2`}>
            <h3 id={`${uid}-s2`}>Scores</h3>
            <ScoreField name="inh" legend="Before controls (inherent)" value={draft.inherent} onChange={(s) => set('inherent', s)} />
            <ScoreField
              name="res"
              legend="With current controls (residual)"
              value={draft.residual}
              onChange={(s) => set('residual', s)}
              note={
                over ? (
                  <p className="field-query is-over">Above appetite (score above {appetite}). Needs a dated treatment plan or a signed acceptance.</p>
                ) : (
                  <p className="field-hint">Within appetite (score {appetite} or lower).</p>
                )
              }
            />
            <ScoreField name="tgt" legend="Target after the plan" value={draft.target} onChange={(s) => set('target', s)} />
          </section>

          <section className="ed-sec" aria-labelledby={`${uid}-s3`}>
            <h3 id={`${uid}-s3`}>Dollars</h3>
            <p className="ed-lede">
              Single-loss expectancy (SLE) is what one occurrence would cost. Expected loss per year (ALE) = SLE × the yearly rate (ARO) from the likelihood score.
            </p>
            <div className="grid-2">
              <div className="field">
                <label htmlFor={`${uid}-sle1`}>Cost of one occurrence, before controls</label>
                <DollarInput id={`${uid}-sle1`} value={draft.sleInherent} onChange={(v) => set('sleInherent', v)} describedBy={`${uid}-ale1`} />
                <p className="field-hint" id={`${uid}-ale1`}>
                  × {aro(draft.inherent.l)} a year = <b>{money(inhAle)}</b> expected per year
                </p>
                {mismatch(draft.sleInherent, draft.inherent.i)}
              </div>
              <div className="field">
                <label htmlFor={`${uid}-sle2`}>Cost of one occurrence, with controls</label>
                <DollarInput id={`${uid}-sle2`} value={draft.sleResidual} onChange={(v) => set('sleResidual', v)} describedBy={`${uid}-ale2`} />
                <p className="field-hint" id={`${uid}-ale2`}>
                  × {aro(draft.residual.l)} a year = <b>{money(resAle)}</b> expected per year
                </p>
                {mismatch(draft.sleResidual, draft.residual.i)}
              </div>
            </div>
            {inhAle != null && resAle != null && (
              <p className="ed-result">
                {inhAle - resAle > 0 ? (
                  <>
                    Controls take <b>{money(inhAle - resAle)}</b> a year off expected loss for this risk.
                  </>
                ) : inhAle - resAle < 0 ? (
                  <>
                    Expected loss is <b>{money(resAle - inhAle)}</b> a year higher with controls than without. Check the scores.
                  </>
                ) : (
                  'Current controls do not change expected loss for this risk yet.'
                )}
              </p>
            )}
          </section>

          <section className="ed-sec" aria-labelledby={`${uid}-s4`}>
            <h3 id={`${uid}-s4`}>Treatment and decision</h3>
            <div className="grid-2">
              <Field id={`${uid}-tr`} label="Treatment (NIST SP 800-39)" hint={TREATMENTS.find((t) => t.value === draft.treatment)?.hint}>
                <select
                  id={`${uid}-tr`}
                  value={draft.treatment}
                  aria-describedby={`${uid}-tr-hint`}
                  onChange={(e) => {
                    const t = e.target.value as Risk['treatment']
                    setDraft((d) =>
                      d
                        ? {
                            ...d,
                            treatment: t,
                            status: t === 'Accept' ? 'Accepted' : d.status === 'Accepted' ? 'In treatment' : d.status,
                            acceptance: t === 'Accept' ? (d.acceptance ?? { by: '', on: today, expires: addDays(today, 180), rationale: '' }) : d.acceptance,
                          }
                        : d,
                    )
                  }}
                >
                  {TREATMENTS.map((t) => (
                    <option key={t.value}>{t.value}</option>
                  ))}
                </select>
              </Field>
              <Field id={`${uid}-stt`} label="Status">
                <select id={`${uid}-stt`} value={draft.status} onChange={(e) => set('status', e.target.value as Risk['status'])}>
                  {STATUSES.map((s) => (
                    <option key={s}>{s}</option>
                  ))}
                </select>
              </Field>
            </div>
            <Field id={`${uid}-plan`} label={accepting ? 'Compensating controls' : 'Plan and current controls'}>
              <textarea id={`${uid}-plan`} rows={3} value={draft.plan} onChange={(e) => set('plan', e.target.value)} />
            </Field>
            {!accepting && (
              <Field id={`${uid}-due`} label="Plan due date" hint={over ? 'Required for a risk above appetite to count as decided.' : undefined}>
                <input id={`${uid}-due`} type="date" value={draft.treatmentDue ?? ''} onChange={(e) => set('treatmentDue', e.target.value || null)} aria-describedby={over ? `${uid}-due-hint` : undefined} />
              </Field>
            )}
            {accepting && (
              <fieldset className="acceptance">
                <legend>Risk acceptance sign-off</legend>
                <div className="grid-2">
                  <Field id={`${uid}-aby`} label="Accepted by" error={err('acceptBy')} hint="The accountable executive, e.g. CIO.">
                    <input
                      id={`${uid}-aby`}
                      value={draft.acceptance?.by ?? ''}
                      aria-invalid={!!err('acceptBy')}
                      aria-describedby={err('acceptBy') ? `${uid}-aby-err` : `${uid}-aby-hint`}
                      onChange={(e) => set('acceptance', { ...(draft.acceptance ?? { on: today, expires: addDays(today, 180), rationale: '' }), by: e.target.value } as Risk['acceptance'])}
                    />
                  </Field>
                  <Field id={`${uid}-aexp`} label="Acceptance expires" error={err('acceptExp')}>
                    <input
                      id={`${uid}-aexp`}
                      type="date"
                      value={draft.acceptance?.expires ?? ''}
                      aria-invalid={!!err('acceptExp')}
                      aria-describedby={err('acceptExp') ? `${uid}-aexp-err` : undefined}
                      onChange={(e) => set('acceptance', { ...(draft.acceptance ?? { by: '', on: today, rationale: '' }), expires: e.target.value } as Risk['acceptance'])}
                    />
                  </Field>
                </div>
                <Field id={`${uid}-arat`} label="Why it is acceptable">
                  <textarea
                    id={`${uid}-arat`}
                    rows={2}
                    value={draft.acceptance?.rationale ?? ''}
                    onChange={(e) => set('acceptance', { ...(draft.acceptance ?? { by: '', on: today, expires: addDays(today, 180) }), rationale: e.target.value } as Risk['acceptance'])}
                  />
                </Field>
              </fieldset>
            )}
          </section>

          <section className="ed-sec" aria-labelledby={`${uid}-s5`}>
            <h3 id={`${uid}-s5`}>Review</h3>
            <div className="grid-2 align-end">
              <Field id={`${uid}-next`} label="Next review" error={err('review')}>
                <input
                  id={`${uid}-next`}
                  type="date"
                  value={draft.nextReview}
                  aria-invalid={!!err('review')}
                  aria-describedby={err('review') ? `${uid}-next-err` : undefined}
                  onChange={(e) => set('nextReview', e.target.value)}
                />
              </Field>
              <div className="review-now">
                <button
                  type="button"
                  className="btn btn-quiet"
                  onClick={() => setDraft((d) => (d ? { ...d, lastReviewed: today, nextReview: addDays(today, 90) } : d))}
                >
                  <Check size={16} aria-hidden="true" /> Mark reviewed today
                </button>
                <p className="field-hint has-icon">
                  {draft.lastReviewed ? (
                    <>
                      <Tick /> Last reviewed {date(draft.lastReviewed, true)}
                    </>
                  ) : (
                    'Not reviewed yet'
                  )}
                </p>
              </div>
            </div>
          </section>

          <details className="ed-more" open={!!draft.kri}>
            <summary>Key risk indicator {draft.kri ? `· ${draft.kri.metric}` : '(optional)'}</summary>
            <div className="ed-more-body">
              <label className="check">
                <input
                  type="checkbox"
                  checked={!!draft.kri}
                  onChange={(e) => set('kri', e.target.checked ? { metric: '', current: 0, threshold: 0, unit: '%', higherIsWorse: true } : null)}
                />
                Track a measurable indicator for this risk
              </label>
              {draft.kri && (
                <>
                  <Field id={`${uid}-km`} label="What is measured">
                    <input id={`${uid}-km`} value={draft.kri.metric} onChange={(e) => set('kri', { ...draft.kri!, metric: e.target.value })} />
                  </Field>
                  <div className="grid-3">
                    <Field id={`${uid}-kc`} label="Current reading">
                      <input id={`${uid}-kc`} type="number" inputMode="decimal" value={draft.kri.current} onChange={(e) => set('kri', { ...draft.kri!, current: Number(e.target.value) })} />
                    </Field>
                    <Field id={`${uid}-kt`} label="Threshold">
                      <input id={`${uid}-kt`} type="number" inputMode="decimal" value={draft.kri.threshold} onChange={(e) => set('kri', { ...draft.kri!, threshold: Number(e.target.value) })} />
                    </Field>
                    <Field id={`${uid}-ku`} label="Unit">
                      <select id={`${uid}-ku`} value={draft.kri.unit} onChange={(e) => set('kri', { ...draft.kri!, unit: e.target.value as '%' })}>
                        <option value="%">%</option>
                        <option value="count">count</option>
                        <option value="days">days</option>
                      </select>
                    </Field>
                  </div>
                  <label className="check">
                    <input type="checkbox" checked={!draft.kri.higherIsWorse} onChange={(e) => set('kri', { ...draft.kri!, higherIsWorse: !e.target.checked })} />
                    Breached when the reading falls below the threshold (e.g. coverage %)
                  </label>
                </>
              )}
            </div>
          </details>

          {!isNew && (
            <details className="ed-more">
              <summary>Change history ({draft.history.length})</summary>
              <ol className="history">
                {[...draft.history].reverse().map((h, n) => (
                  <li key={n}>
                    <time dateTime={h.at}>{date(h.at, true)}</time>
                    <span>{h.note}</span>
                  </li>
                ))}
                {draft.history.length === 0 && <li className="muted">No changes recorded yet.</li>}
              </ol>
              <p className="field-hint">Score, status, owner, treatment and review changes are logged when you save.</p>
            </details>
          )}
        </div>

        <footer className="editor-foot">
          {confirmDiscard ? (
            <div className="confirm" role="alert">
              <span>Discard your changes to {draft.ref}?</span>
              <button type="button" className="btn btn-danger" onClick={onClose}>
                Discard
              </button>
              <button type="button" className="btn btn-quiet" onClick={() => setConfirmDiscard(false)} autoFocus>
                Keep editing
              </button>
            </div>
          ) : confirmDelete ? (
            <div className="confirm" role="alert">
              <span>Delete {draft.ref}? You can undo straight after.</span>
              <button type="button" className="btn btn-danger" onClick={() => onDelete(draft.id)}>
                Delete
              </button>
              <button type="button" className="btn btn-quiet" onClick={() => setConfirmDelete(false)} autoFocus>
                Cancel
              </button>
            </div>
          ) : (
            <>
              {!isNew && (
                <button type="button" className="btn btn-quiet btn-del" onClick={() => setConfirmDelete(true)}>
                  <Trash2 size={16} aria-hidden="true" /> Delete
                </button>
              )}
              <span className="spacer" />
              {tried && hasErrors && <span className="foot-error">Fix the marked fields to save.</span>}
              <button type="button" className="btn btn-quiet" onClick={requestClose}>
                Cancel
              </button>
              <button type="submit" className="btn btn-primary" disabled={!dirty && !isNew}>
                {isNew ? 'Add to register' : 'Save changes'}
              </button>
            </>
          )}
        </footer>
      </form>
    </dialog>
  )
}
