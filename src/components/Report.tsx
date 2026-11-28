import { useEffect, useRef, useState } from 'react'
import { ArrowLeft, Printer } from 'lucide-react'
import { aleInherent, aleResidual, kriBreached, needsDecision, reviewOverdue, scoreOf, totals, isOpen, daysBetween } from '../model/calc'
import type { Register } from '../model/types'
import { date, money, plural, quarterLabel } from '../lib/format'
import HeatMap from './HeatMap'
import { DecisionNote, Movement, ScoreBadge } from './bits'

export default function Report({ reg, today, onBack }: { reg: Register; today: string; onBack: () => void }) {
  const h1 = useRef<HTMLHeadingElement>(null)
  const [printNote, setPrintNote] = useState(false)
  useEffect(() => h1.current?.focus(), [])

  const t = totals(reg, today)
  const open = reg.risks.filter(isOpen)
  const decisions = needsDecision(reg, today)
  const overdue = open.filter((r) => reviewOverdue(r, today)).sort((a, b) => a.nextReview.localeCompare(b.nextReview))
  const kris = open.filter(kriBreached)
  const moved = open.filter((r) => scoreOf(r.residual) < scoreOf(r.inherent)).length
  const cut = t.aleBefore - t.aleAfter

  const print = () => {
    try {
      window.print()
    } catch {
      setPrintNote(true)
    }
    // Sandboxed previews silently block print; tell the reader how to save it.
    setTimeout(() => setPrintNote(true), 600)
  }

  return (
    <main id="main" className="report">
      <div className="report-tools no-print">
        <button type="button" className="btn btn-quiet" onClick={onBack}>
          <ArrowLeft size={16} aria-hidden="true" /> Back to the register
        </button>
        <button type="button" className="btn btn-primary" onClick={print}>
          <Printer size={16} aria-hidden="true" /> Print or save as PDF
        </button>
        {printNote && <p className="print-note">If no print window opened, use your browser's Print command (Ctrl or ⌘ + P) and choose "Save as PDF".</p>}
      </div>

      <article className="sheet">
        <header className="sheet-head">
          <h1 ref={h1} tabIndex={-1}>
            {reg.company} cyber risk register, {quarterLabel(today)}
          </h1>
          <dl className="sheet-meta">
            <div>
              <dt>For</dt>
              <dd>Cyber risk committee</dd>
            </div>
            <div>
              <dt>Prepared</dt>
              <dd>{date(today, true)}</dd>
            </div>
            <div>
              <dt>Prepared by</dt>
              <dd>GRC analyst</dd>
            </div>
            <div>
              <dt>Reviewed by</dt>
              <dd className="sign-line">
                <span className="sr-only">Blank, for signature</span>
              </dd>
            </div>
          </dl>
        </header>

        <p className="sheet-lede">
          {plural(t.open, 'open risk')} on the register. Controls brought {plural(moved, 'risk')} to a lower score; {t.above === 0 ? 'none sit' : `${plural(t.above, 'risk')} still ${t.above === 1 ? 'sits' : 'sit'}`} above
          appetite (residual score above {reg.appetite})
          {t.undecided > 0 ? `, and ${t.undecided} of them ${t.undecided === 1 ? 'needs' : 'need'} a decision today` : ''}.
          {t.priced > 0 && (
            <>
              {' '}Expected loss per year falls from <b>{money(t.aleBefore)}</b> before controls to <b>{money(t.aleAfter)}</b> with them, a cut of {money(cut)}.
            </>
          )}
          {t.overdue > 0 && ` Overdue reviews: ${t.overdue}.`}
        </p>

        <section className="sheet-maps" aria-label="Heat maps">
          <div>
            <h2>Before controls</h2>
            <HeatMap risks={open} appetite={reg.appetite} view="inherent" compact label="Inherent heat map. The register below lists every risk and score." />
          </div>
          <div>
            <h2>With current controls</h2>
            <HeatMap risks={open} appetite={reg.appetite} view="residual" compact label="Residual heat map; risks above appetite are circled." />
          </div>
          <p className="sheet-key">Dashed line: appetite boundary. Circled: above appetite after controls.</p>
        </section>

        <section className="sheet-sec">
          <h2>Decisions for the committee</h2>
          {decisions.length === 0 ? (
            <p>No risks sit above appetite. Nothing needs a decision this quarter.</p>
          ) : (
            <table className="sheet-table">
              <thead>
                <tr>
                  <th scope="col">Ref</th>
                  <th scope="col">Risk</th>
                  <th scope="col">Owner</th>
                  <th scope="col">Score</th>
                  <th scope="col" className="num">Loss / yr now</th>
                  <th scope="col">Decision</th>
                </tr>
              </thead>
              <tbody>
                {decisions.map(({ risk: r, decision }) => (
                  <tr key={r.id} className={decision.kind === 'none' || decision.kind === 'expired' ? 'is-ask' : ''}>
                    <td>{r.ref}</td>
                    <td>
                      <b>{r.title}</b>
                      <span className="sheet-plan">{r.plan}</span>
                    </td>
                    <td>{r.owner}</td>
                    <td>
                      <Movement from={r.inherent} to={r.residual} />
                    </td>
                    <td className="num">{money(aleResidual(r))}</td>
                    <td>
                      <DecisionNote d={decision} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>

        <div className="sheet-cols">
          <section className="sheet-sec">
            <h2>Overdue reviews</h2>
            {overdue.length === 0 ? (
              <p>All reviews are up to date.</p>
            ) : (
              <ul className="sheet-list">
                {overdue.map((r) => (
                  <li key={r.id}>
                    <b>{r.ref}</b> {r.title} <span className="muted">· {r.owner} · {daysBetween(r.nextReview, today)} days late</span>
                  </li>
                ))}
              </ul>
            )}
          </section>
          <section className="sheet-sec">
            <h2>Key risk indicators over threshold</h2>
            {kris.length === 0 ? (
              <p>No indicator is over its threshold.</p>
            ) : (
              <ul className="sheet-list">
                {kris.map((r) => (
                  <li key={r.id}>
                    <b>{r.ref}</b> {r.kri!.metric}: {r.kri!.current}
                    {r.kri!.unit === '%' ? '%' : r.kri!.unit === 'days' ? ' days' : ''} <span className="muted">(threshold {r.kri!.threshold}{r.kri!.unit === '%' ? '%' : ''})</span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        <section className="sheet-sec no-print">
          <h2>Largest expected losses after controls</h2>
          <table className="sheet-table">
            <thead>
              <tr>
                <th scope="col">Ref</th>
                <th scope="col">Risk</th>
                <th scope="col">Level now</th>
                <th scope="col" className="num">Before</th>
                <th scope="col" className="num">Now</th>
              </tr>
            </thead>
            <tbody>
              {open
                .filter((r) => aleResidual(r) != null)
                .sort((a, b) => (aleResidual(b) ?? 0) - (aleResidual(a) ?? 0))
                .slice(0, 5)
                .map((r) => (
                  <tr key={r.id}>
                    <td>{r.ref}</td>
                    <td>{r.title}</td>
                    <td>
                      <ScoreBadge s={r.residual} />
                    </td>
                    <td className="num">{money(aleInherent(r))}</td>
                    <td className="num">{money(aleResidual(r))}</td>
                  </tr>
                ))}
            </tbody>
          </table>
        </section>

        <footer className="sheet-foot">
          <p>
            Method: scores are likelihood × impact on five-level scales worded after NIST SP 800-30 Rev. 1. Expected loss per year (ALE) = cost of one occurrence (SLE) × yearly rate (ARO) from the likelihood band. Treatments follow NIST SP 800-39; categories follow NIST CSF 2.0.
          </p>
          <p>Sample data: Harborline Financial is a fictional company. Prepared with Risk Register, built by Grevaan Singh. Not audit or insurance advice.</p>
        </footer>
      </article>
    </main>
  )
}
