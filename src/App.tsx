import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Plus, Download, FileText, Search, X, ChevronDown, ChevronRight, Upload, RotateCcw, FilePlus2, Check, AlertTriangle, SlidersHorizontal } from 'lucide-react'
import { MAX_IMPORT_BYTES, useRegister, validate } from './model/store'
import { aboveAppetite, isOpen, needsDecision, reviewOverdue, todayISO, totals } from './model/calc'
import { newRisk } from './model/sample'
import { BANDS, CSF_FUNCTIONS, IMPACT, LEVELS, LIKELIHOOD, SOURCES, STATUSES } from './model/scales'
import type { Risk } from './model/types'
import { money, plural, date } from './lib/format'
import { exportCsv, exportJson, exportXlsx } from './lib/exports'
import HeatMap, { type View } from './components/HeatMap'
import RiskTable, { type Columns } from './components/RiskTable'
import RiskEditor from './components/RiskEditor'
import Report from './components/Report'
import { DecisionNote, Movement, Stamp } from './components/bits'

type Filters = { q: string; fn: string; status: string; owner: string; above: boolean; overdue: boolean }
const NO_FILTERS: Filters = { q: '', fn: 'all', status: 'open', owner: 'all', above: false, overdue: false }

const routeFromHash = () => (window.location.hash === '#report' ? 'report' : 'register')

export default function App() {
  const store = useRegister()
  const { reg } = store
  const today = todayISO()
  const [route, setRoute] = useState(routeFromHash)
  const [view, setView] = useState<View>('movement')
  const [filters, setFilters] = useState<Filters>(NO_FILTERS)
  const [columns, setColumns] = useState<Columns>({ csf: true, dollars: true, kri: false })
  const [filtersOpen, setFiltersOpen] = useState(false)
  const [editing, setEditing] = useState<{ risk: Risk; isNew: boolean } | null>(null)
  const [flash, setFlash] = useState<string | null>(null)
  const [notice, setNotice] = useState<{ text: string; tone: 'ok' | 'error' } | null>(null)
  const returnFocus = useRef<HTMLElement | null>(null)

  useEffect(() => {
    const on = () => setRoute(routeFromHash())
    window.addEventListener('hashchange', on)
    return () => window.removeEventListener('hashchange', on)
  }, [])

  useEffect(() => {
    document.title = route === 'report' ? `Committee report · ${reg.company} risk register` : `Risk Register · ${reg.company} (sample)`
    if (route === 'register') window.scrollTo({ top: 0 })
  }, [route, reg.company])

  useEffect(() => {
    if (!flash) return
    const t = setTimeout(() => setFlash(null), 2400)
    return () => clearTimeout(t)
  }, [flash])

  useEffect(() => {
    if (!store.undo && !notice) return
    const t = setTimeout(() => {
      store.dismissUndo()
      setNotice(null)
    }, 9000)
    return () => clearTimeout(t)
  }, [store.undo, notice, store])

  const t = totals(reg, today)

  // Briefly mark the ledger figures an edit just changed.
  const sig = { open: t.open, above: `${t.above}/${t.undecided}`, overdue: t.overdue, ale: `${Math.round(t.aleBefore)}/${Math.round(t.aleAfter)}` }
  const prevSig = useRef(sig)
  const [ticked, setTicked] = useState<string[]>([])
  const sigKey = JSON.stringify(sig)
  useEffect(() => {
    const prev = prevSig.current
    const now = JSON.parse(sigKey) as typeof sig
    prevSig.current = now
    const changed = (Object.keys(now) as (keyof typeof sig)[]).filter((k) => now[k] !== prev[k])
    if (!changed.length) return
    setTicked(changed)
    const timer = setTimeout(() => setTicked([]), 1400)
    return () => clearTimeout(timer)
  }, [sigKey])
  const decisions = needsDecision(reg, today)
  const owners = [...new Set(reg.risks.map((r) => r.owner).filter(Boolean))].sort()

  const q = filters.q.trim().toLowerCase()
  const filtered = reg.risks.filter((r) => {
    if (filters.status === 'open' && !isOpen(r)) return false
    if (filters.status !== 'open' && filters.status !== 'all' && r.status !== filters.status) return false
    if (filters.fn !== 'all' && !r.csf.startsWith(filters.fn)) return false
    if (filters.owner !== 'all' && r.owner !== filters.owner) return false
    if (filters.above && !aboveAppetite(r, reg.appetite)) return false
    if (filters.overdue && !reviewOverdue(r, today)) return false
    if (q && !`${r.ref} ${r.title} ${r.statement} ${r.owner} ${r.csf} ${r.plan}`.toLowerCase().includes(q)) return false
    return true
  })
  const onMap = filtered.filter(isOpen)
  const filtering = JSON.stringify(filters) !== JSON.stringify(NO_FILTERS)

  const open = (id: string) => {
    const r = reg.risks.find((x) => x.id === id)
    if (!r) return
    returnFocus.current = document.activeElement as HTMLElement
    setEditing({ risk: r, isNew: false })
  }
  const add = () => {
    returnFocus.current = document.activeElement as HTMLElement
    setEditing({ risk: newRisk(reg, today), isNew: true })
  }
  const closeEditor = () => {
    setEditing(null)
    requestAnimationFrame(() => returnFocus.current?.focus())
  }

  const goReport = () => {
    window.location.hash = '#report'
  }
  const goRegister = () => {
    history.pushState(null, '', window.location.pathname + window.location.search)
    setRoute('register')
  }

  const mapLabel = `${view === 'movement' ? 'Movement' : view === 'inherent' ? 'Inherent' : 'Residual'} heat map of ${plural(onMap.length, 'open risk')}. ${
    view === 'inherent' ? '' : `${plural(onMap.filter((r) => aboveAppetite(r, reg.appetite)).length, 'risk')} above appetite: ${onMap.filter((r) => aboveAppetite(r, reg.appetite)).map((r) => r.ref).join(', ') || 'none'}.`
  } Every risk and score is also listed in the register table.`

  if (route === 'report') return <Report reg={reg} today={today} onBack={goRegister} />

  return (
    <>
      <a className="skip" href="#register">
        Skip to the register table
      </a>
      <header className="bar">
        <div className="bar-inner">
          <div className="brand">
            <svg className="brand-mark" width="30" height="30" viewBox="0 0 30 30" aria-hidden="true">
              <rect x="1" y="1" width="28" height="28" rx="6" />
              <path d="M1 10.5 H29 M1 19.5 H29 M10.5 1 V29 M19.5 1 V29" className="brand-grid" />
              <path d="M18.4 5.5 C 21.5 4, 25.5 6, 24.6 9.6 C 23.6 13.2, 18.6 13.4, 17.2 11 C 16.2 9.2, 17 7, 19.5 5.6" className="brand-ring" />
            </svg>
            <div>
              <p className="brand-name">Risk Register</p>
              <p className="brand-org">{reg.company} · sample data</p>
            </div>
          </div>
          <div className="bar-actions">
            <p className={`save-state${store.save === 'unavailable' ? ' is-off' : ''}`} role="status">
              {store.save === 'saved' ? (
                <>
                  <Check size={14} aria-hidden="true" /> Saved in this browser
                </>
              ) : (
                <>
                  <AlertTriangle size={14} aria-hidden="true" /> Not saved: browser storage is off
                </>
              )}
            </p>
            <ExportMenu
              onXlsx={() => exportXlsx(reg, today).catch(() => setNotice({ text: 'The Excel export failed. Try CSV instead.', tone: 'error' }))}
              onCsv={() => exportCsv(reg, today)}
              onJson={() => exportJson(reg, today)}
              onImport={(text) => {
                if (text == null) {
                  setNotice({ text: 'That file is too large to be a Risk Register backup (limit 1 MB).', tone: 'error' })
                  return
                }
                try {
                  const res = validate(JSON.parse(text))
                  if (res.ok) store.importRegister(res.reg)
                  else setNotice({ text: res.error, tone: 'error' })
                } catch {
                  setNotice({ text: "That file isn't valid JSON, so it can't be imported.", tone: 'error' })
                }
              }}
              onReset={store.resetSample}
              onBlank={store.startBlank}
            />
            <button type="button" className="btn btn-on-bar" onClick={goReport}>
              <FileText size={17} aria-hidden="true" /> Committee report
            </button>
          </div>
        </div>
      </header>

      <main id="main" className="app">
        <section className="intro" aria-labelledby="intro-h">
          <h1 id="intro-h" className="intro-h">
            Which cyber risks sit above Harborline's appetite, and what is being done about them.
          </h1>
          <p className="intro-p">
            A risk register for a fictional regional fintech. Each risk is scored before and after controls on NIST SP 800-30 scales, mapped to NIST CSF 2.0, and priced in dollars. Anything still above
            the board's appetite needs a dated plan or a signed acceptance. <a href="#method-h">How scoring works</a>
          </p>
          <dl className="ledger">
            <div>
              <dt>Open risks</dt>
              <dd className={ticked.includes('open') ? 'is-tick' : ''}>{t.open}</dd>
            </div>
            <div className={t.above ? 'is-attn' : ''}>
              <dt>Above appetite</dt>
              <dd className={ticked.includes('above') ? 'is-tick' : ''}>
                {t.above}
                {t.undecided > 0 && <span className="ledger-sub">{t.undecided} undecided</span>}
              </dd>
            </div>
            <div className={t.overdue ? 'is-attn' : ''}>
              <dt>Reviews overdue</dt>
              <dd className={ticked.includes('overdue') ? 'is-tick' : ''}>{t.overdue}</dd>
            </div>
            <div className="ledger-wide">
              <dt>Expected loss per year</dt>
              <dd className={ticked.includes('ale') ? 'is-tick' : ''}>
                {t.priced ? (
                  <>
                    <span className="ledger-from">{money(t.aleBefore)}</span>
                    <svg className="ledger-arrow" width="34" height="14" viewBox="0 0 34 14" aria-hidden="true">
                      <path d="M2 8 Q 16 3 31 7 M25 2.8 L31 7 L25.6 11" />
                    </svg>
                    <span className="sr-only"> before controls, </span>
                    {money(t.aleAfter)}
                    <span className="sr-only"> with controls</span>
                    <span className="ledger-sub">before → with controls</span>
                  </>
                ) : (
                  '—'
                )}
              </dd>
            </div>
          </dl>
        </section>

        <div className="split">
          <section className="panel map-panel" aria-labelledby="map-h">
            <div className="panel-head">
              <h2 id="map-h">Heat map</h2>
              <div className="seg" role="group" aria-label="Heat map view">
                {(
                  [
                    ['movement', 'Movement'],
                    ['inherent', 'Before controls'],
                    ['residual', 'Now'],
                  ] as [View, string][]
                ).map(([v, l]) => (
                  <button key={v} type="button" aria-pressed={view === v} onClick={() => setView(v)}>
                    {l}
                  </button>
                ))}
              </div>
            </div>
            {onMap.length === 0 && (
              <p className="map-empty">{reg.risks.length === 0 ? 'No risks yet. Add the first one to see it on the map.' : 'No open risks match the filters.'}</p>
            )}
            <HeatMap risks={onMap} appetite={reg.appetite} view={view} onOpen={open} label={mapLabel} flash={flash} />
            <ul className="map-key" aria-label="Key">
              <li>
                <span className="key-appetite" aria-hidden="true" /> Appetite: score {reg.appetite} or lower
              </li>
              <li>
                <svg width="26" height="16" viewBox="0 0 26 16" aria-hidden="true">
                  <path className="key-ring" d="M5 9 C 4 3, 20 1, 22 7 C 24 13, 6 15, 4 9.5 C 3.5 7, 7 4.5, 10 4" />
                </svg>
                Above appetite
              </li>
              {view === 'movement' && (
                <li>
                  <svg width="30" height="14" viewBox="0 0 30 14" aria-hidden="true">
                    <path className="key-arrow" d="M2 9 Q 14 3 27 6 M22 2.5 L27 6 L22.5 10" />
                  </svg>
                  Moved by controls
                </li>
              )}
            </ul>
          </section>

          <section className="panel decide-panel" aria-labelledby="decide-h">
            <div className="panel-head">
              <h2 id="decide-h">Above appetite</h2>
              <p className="panel-count">{plural(decisions.length, 'risk')}</p>
            </div>
            {decisions.length === 0 ? (
              <p className="empty-note">Nothing sits above appetite. Every open risk scores {reg.appetite} or lower after controls.</p>
            ) : (
              <ol className="decide-list">
                {decisions.map(({ risk: r, decision }) => (
                  <li key={r.id} className={`decide${decision.kind === 'none' || decision.kind === 'expired' ? ' is-ask' : ''}`}>
                    <button type="button" className="decide-btn" onClick={() => open(r.id)}>
                      <span className="decide-ref">{r.ref}</span>
                      <span className="decide-title">{r.title}</span>
                      <span className="decide-meta">
                        <Movement from={r.inherent} to={r.residual} />
                        <span className="decide-owner">{r.owner}</span>
                      </span>
                      <DecisionNote d={decision} />
                      <ChevronRight className="decide-go" size={18} aria-hidden="true" />
                    </button>
                    {decision.kind === 'accepted' && <Stamp by={decision.by} until={decision.expires} size={58} />}
                  </li>
                ))}
              </ol>
            )}
          </section>
        </div>

        <section className="panel register-panel" id="register" aria-labelledby="reg-h" tabIndex={-1}>
          <div className="panel-head">
            <h2 id="reg-h">Register</h2>
            <button type="button" className="btn btn-primary" onClick={add}>
              <Plus size={17} aria-hidden="true" /> New risk
            </button>
          </div>

          <button type="button" className="btn btn-quiet filters-toggle" aria-expanded={filtersOpen} aria-controls="filters" onClick={() => setFiltersOpen((o) => !o)}>
            <SlidersHorizontal size={16} aria-hidden="true" /> Filters{filtering ? ' (on)' : ''}
            <ChevronDown size={16} aria-hidden="true" className="filters-chev" />
          </button>
          <div className={`filters${filtersOpen ? ' is-open' : ''}`} id="filters" role="search" aria-label="Filter risks">
            <div className="search">
              <Search size={16} aria-hidden="true" />
              <label className="sr-only" htmlFor="q">
                Search risks
              </label>
              <input id="q" type="search" placeholder="Search risks, owners, plans" value={filters.q} onChange={(e) => setFilters({ ...filters, q: e.target.value })} />
            </div>
            <Select id="f-fn" label="CSF function" value={filters.fn} onChange={(fn) => setFilters({ ...filters, fn })}>
              <option value="all">All functions</option>
              {CSF_FUNCTIONS.map((f) => (
                <option key={f.code} value={f.code}>
                  {f.name} ({f.code})
                </option>
              ))}
            </Select>
            <Select id="f-st" label="Status" value={filters.status} onChange={(status) => setFilters({ ...filters, status })}>
              <option value="open">Open risks</option>
              <option value="all">All, including closed</option>
              {STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </Select>
            <Select id="f-ow" label="Owner" value={filters.owner} onChange={(owner) => setFilters({ ...filters, owner })}>
              <option value="all">All owners</option>
              {owners.map((o) => (
                <option key={o}>{o}</option>
              ))}
            </Select>
            <div className="toggles">
              <label className="chip-check">
                <input type="checkbox" checked={filters.above} onChange={(e) => setFilters({ ...filters, above: e.target.checked })} />
                Above appetite
              </label>
              <label className="chip-check">
                <input type="checkbox" checked={filters.overdue} onChange={(e) => setFilters({ ...filters, overdue: e.target.checked })} />
                Review overdue
              </label>
            </div>
          </div>

          <div className="table-tools">
            <p className="showing" role="status">
              {filtering ? `Showing ${filtered.length} of ${reg.risks.length} risks` : `${plural(filtered.length, 'open risk')}`}
              {filtering && (
                <button type="button" className="link-btn" onClick={() => setFilters(NO_FILTERS)}>
                  <X size={14} aria-hidden="true" /> Clear filters
                </button>
              )}
            </p>
            <fieldset className="cols">
              <legend>Show</legend>
              <label className="chip-check">
                <input type="checkbox" checked={columns.csf} onChange={(e) => setColumns({ ...columns, csf: e.target.checked })} />
                CSF category
              </label>
              <label className="chip-check">
                <input type="checkbox" checked={columns.dollars} onChange={(e) => setColumns({ ...columns, dollars: e.target.checked })} />
                Dollars
              </label>
              <label className="chip-check">
                <input type="checkbox" checked={columns.kri} onChange={(e) => setColumns({ ...columns, kri: e.target.checked })} />
                Key risk indicators
              </label>
            </fieldset>
          </div>

          <RiskTable risks={filtered} appetite={reg.appetite} today={today} columns={columns} onOpen={open} flash={flash} />

          {filtered.length === 0 && (
            <div className="table-empty">
              {reg.risks.length === 0 ? (
                <>
                  <p>
                    <b>The register is empty.</b> Add a risk with a name, a before-and-after score and an owner, or bring back the Harborline sample.
                  </p>
                  <div className="row-actions">
                    <button type="button" className="btn btn-primary" onClick={add}>
                      <Plus size={17} aria-hidden="true" /> Add the first risk
                    </button>
                    <button type="button" className="btn btn-quiet" onClick={store.resetSample}>
                      <RotateCcw size={16} aria-hidden="true" /> Restore the sample
                    </button>
                  </div>
                </>
              ) : (
                <p>
                  No risks match these filters.{' '}
                  <button type="button" className="link-btn" onClick={() => setFilters(NO_FILTERS)}>
                    Clear filters
                  </button>
                </p>
              )}
            </div>
          )}
        </section>

        <Method appetite={reg.appetite} onAppetite={store.setAppetite} />
      </main>

      <footer className="foot">
        <p>
          Built by <a href="https://grevaansingh12.github.io/Portfolio/">Grevaan Singh</a> · <a href="https://github.com/grevaansingh12/Risk-Register-Heat-Map">Code on GitHub</a>
        </p>
        <p>Private by design: no accounts, no tracking, no network calls. Your edits stay in this browser. Sample data, not audit or insurance advice.</p>
      </footer>

      <RiskEditor
        key={editing ? editing.risk.id : 'closed'}
        risk={editing?.risk ?? null}
        isNew={editing?.isNew ?? false}
        appetite={reg.appetite}
        today={today}
        onClose={closeEditor}
        onSave={(r) => {
          store.saveRisk(r)
          setFlash(r.id)
          setNotice({ text: `${r.ref} ${editing?.isNew ? 'added to the register' : 'saved'}`, tone: 'ok' })
          closeEditor()
        }}
        onDelete={(id) => {
          store.deleteRisk(id)
          setEditing(null)
          requestAnimationFrame(() => document.getElementById('reg-h')?.focus())
        }}
      />

      <div className="toast-region" aria-live="polite">
        {store.undo ? (
          <div className="toast">
            <span>{store.undo.message}</span>
            <button type="button" onClick={store.applyUndo}>
              Undo
            </button>
            <button type="button" className="toast-x" onClick={store.dismissUndo} aria-label="Dismiss">
              <X size={16} aria-hidden="true" />
            </button>
          </div>
        ) : notice ? (
          <div className={`toast${notice.tone === 'error' ? ' is-error' : ''}`} role={notice.tone === 'error' ? 'alert' : undefined}>
            <span>{notice.text}</span>
            <button type="button" className="toast-x" onClick={() => setNotice(null)} aria-label="Dismiss">
              <X size={16} aria-hidden="true" />
            </button>
          </div>
        ) : null}
      </div>
    </>
  )
}

function Select({ id, label, value, onChange, children }: { id: string; label: string; value: string; onChange: (v: string) => void; children: ReactNode }) {
  return (
    <div className="select">
      <label htmlFor={id}>{label}</label>
      <select id={id} value={value} onChange={(e) => onChange(e.target.value)}>
        {children}
      </select>
    </div>
  )
}

function ExportMenu(p: { onXlsx: () => void; onCsv: () => void; onJson: () => void; onImport: (text: string | null) => void; onReset: () => void; onBlank: () => void }) {
  const [openMenu, setOpen] = useState(false)
  const wrap = useRef<HTMLDivElement>(null)
  const btn = useRef<HTMLButtonElement>(null)
  const file = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (!openMenu) return
    wrap.current?.querySelector<HTMLButtonElement>('.menu button')?.focus()
    const onDown = (e: PointerEvent) => !wrap.current?.contains(e.target as Node) && setOpen(false)
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false)
        btn.current?.focus()
      }
    }
    document.addEventListener('pointerdown', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('pointerdown', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [openMenu])

  const run = (fn: () => void) => () => {
    setOpen(false)
    fn()
    btn.current?.focus()
  }

  return (
    <div className="menu-wrap" ref={wrap}>
      <button ref={btn} type="button" className="btn btn-bar-quiet" aria-expanded={openMenu} aria-controls="export-menu" onClick={() => setOpen((o) => !o)}>
        <Download size={16} aria-hidden="true" /> Export <ChevronDown size={14} aria-hidden="true" />
      </button>
      <div id="export-menu" className="menu" hidden={!openMenu}>
        <p className="menu-label">Download</p>
        <button type="button" onClick={run(p.onXlsx)}>
          Excel workbook <span>.xlsx with live formulas and a colored heat map</span>
        </button>
        <button type="button" onClick={run(p.onCsv)}>
          CSV <span>plain table for any tool</span>
        </button>
        <button type="button" onClick={run(p.onJson)}>
          JSON backup <span>the whole register, to import later</span>
        </button>
        <p className="menu-label">Data</p>
        <button
          type="button"
          onClick={() => {
            setOpen(false)
            file.current?.click()
          }}
        >
          <Upload size={15} aria-hidden="true" /> Import a JSON backup
        </button>
        <button type="button" onClick={run(p.onReset)}>
          <RotateCcw size={15} aria-hidden="true" /> Reset to the Harborline sample
        </button>
        <button type="button" onClick={run(p.onBlank)}>
          <FilePlus2 size={15} aria-hidden="true" /> Start a blank register
        </button>
      </div>
      <input
        ref={file}
        type="file"
        accept="application/json,.json"
        className="sr-only"
        tabIndex={-1}
        aria-hidden="true"
        onChange={async (e) => {
          const f = e.target.files?.[0]
          e.target.value = ''
          if (!f) return
          // Refuse oversized files before reading them into memory.
          if (f.size > MAX_IMPORT_BYTES) p.onImport(null)
          else p.onImport(await f.text())
        }}
      />
    </div>
  )
}

function Method({ appetite, onAppetite }: { appetite: number; onAppetite: (n: number) => void }) {
  return (
    <section className="method" aria-labelledby="method-h">
      <h2 id="method-h">How scoring works</h2>
      <div className="method-grid">
        <div>
          <h3>Likelihood in a year</h3>
          <table className="scale">
            <thead>
              <tr>
                <th scope="col">Level</th>
                <th scope="col">Means</th>
                <th scope="col" className="num">Rate used</th>
              </tr>
            </thead>
            <tbody>
              {[...LEVELS].reverse().map((l) => (
                <tr key={l}>
                  <td>
                    <b>{l}</b> {LIKELIHOOD[l].name}
                  </td>
                  <td>
                    {LIKELIHOOD[l].words}, {LIKELIHOOD[l].band}
                  </td>
                  <td className="num">{LIKELIHOOD[l].aro}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div>
          <h3>Impact of one occurrence</h3>
          <table className="scale">
            <thead>
              <tr>
                <th scope="col">Level</th>
                <th scope="col">Means</th>
                <th scope="col" className="num">Cost</th>
              </tr>
            </thead>
            <tbody>
              {[...LEVELS].reverse().map((i) => (
                <tr key={i}>
                  <td>
                    <b>{i}</b> {IMPACT[i].name}
                  </td>
                  <td>{IMPACT[i].words}</td>
                  <td className="num">{IMPACT[i].band}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="method-notes">
          <h3>Score, level and appetite</h3>
          <p>Score = likelihood × impact, from 1 to 25.</p>
          <ul className="bands">
            {BANDS.map((b) => (
              <li key={b.key}>
                <span className={`band-swatch band-${b.key}`} aria-hidden="true" />
                {b.min}–{b.max} {b.name}
              </li>
            ))}
          </ul>
          <div className="appetite-field">
            <label htmlFor="appetite">Risk appetite: highest residual score accepted without a decision</label>
            <input
              id="appetite"
              type="number"
              min={1}
              max={24}
              value={appetite}
              onChange={(e) => {
                const n = Math.round(Number(e.target.value))
                if (n >= 1 && n <= 24) onAppetite(n)
              }}
            />
          </div>
          <p>
            Sample appetite statement: Harborline accepts residual cyber risk up to Moderate (score {appetite} or lower). Anything higher needs a treatment plan with a due date, or an acceptance
            signed by an executive that expires within a year.
          </p>
          <h3>Dollars</h3>
          <p>
            Expected loss per year (ALE) = cost of one occurrence (SLE) × yearly rate (ARO) for the likelihood level. Totals count open risks that have both estimates.
          </p>
          <h3>Sources</h3>
          <ul className="sources">
            {SOURCES.map((s) => (
              <li key={s.href}>
                <a href={s.href}>{s.label}</a>
              </li>
            ))}
          </ul>
          <p className="muted">Wording follows NIST; probability bands, dollar bands and score bands are Harborline sample conventions. Today is {date(todayISO(), true)}.</p>
        </div>
      </div>
    </section>
  )
}

