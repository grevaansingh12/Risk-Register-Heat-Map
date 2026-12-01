import { aboveAppetite, aleInherent, aleResidual, bandOf, decisionFor, scoreOf } from '../model/calc'
import { BANDS, IMPACT, LEVELS, LIKELIHOOD, csfName } from '../model/scales'
import type { Register, Risk } from '../model/types'

export function download(name: string, data: BlobPart, type: string) {
  const url = URL.createObjectURL(new Blob([data], { type }))
  const a = document.createElement('a')
  a.href = url
  a.download = name
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 4000)
}

const stamp = (today: string) => `harborline-risk-register-${today}`

const decisionText = (r: Risk, appetite: number, today: string) => {
  if (!aboveAppetite(r, appetite)) return ''
  const d = decisionFor(r, today)
  switch (d.kind) {
    case 'none':
      return 'Needs a decision'
    case 'expired':
      return `Acceptance by ${d.by} expired ${d.expires}`
    case 'plan':
      return `${d.overdue ? 'Plan overdue' : 'Plan due'} ${d.due}`
    case 'accepted':
      return `Accepted by ${d.by} until ${d.expires}`
  }
}

type Row = Record<string, string | number | null>

function rows(reg: Register, today: string): Row[] {
  return reg.risks.map((r) => ({
    Ref: r.ref,
    Risk: r.title,
    'Risk statement': r.statement,
    'Threat source': r.threat,
    'CSF 2.0 category': `${r.csf} ${csfName(r.csf)}`,
    Owner: r.owner,
    'Inherent likelihood': r.inherent.l,
    'Inherent impact': r.inherent.i,
    'Inherent score': scoreOf(r.inherent),
    'Residual likelihood': r.residual.l,
    'Residual impact': r.residual.i,
    'Residual score': scoreOf(r.residual),
    'Residual level': bandOf(scoreOf(r.residual)).name,
    'Target score': scoreOf(r.target),
    'Above appetite': aboveAppetite(r, reg.appetite) ? 'Yes' : 'No',
    Decision: decisionText(r, reg.appetite, today),
    Treatment: r.treatment,
    Status: r.status,
    Plan: r.plan,
    'Plan due': r.treatmentDue,
    'Last reviewed': r.lastReviewed,
    'Next review': r.nextReview,
    'SLE before (USD)': r.sleInherent,
    'ALE before (USD)': aleInherent(r),
    'SLE now (USD)': r.sleResidual,
    'ALE now (USD)': aleResidual(r),
    KRI: r.kri ? `${r.kri.metric}: ${r.kri.current}${r.kri.unit === '%' ? '%' : ' ' + r.kri.unit} (threshold ${r.kri.threshold})` : '',
  }))
}

const csvCell = (v: string | number | null) => {
  if (v == null) return ''
  const s = String(v)
  // Neutralise spreadsheet formula injection (CWE-1236) in exported text: a
  // cell starting with = + - @ (or a tab, CR or full-width variant, even after
  // leading spaces) is prefixed with ' so Excel and Sheets show it as text.
  const safe = typeof v === 'string' && /^[\s\u3000]*[=+\-@\t\r\uFF1D\uFF0B\uFF0D\uFF20]/.test(s) ? `'${s}` : s
  return /[",\n\r]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe
}

export function exportCsv(reg: Register, today: string) {
  const data = rows(reg, today)
  const head = Object.keys(data[0] ?? rows({ ...reg, risks: [] }, today)[0] ?? { Ref: '' })
  const lines = [head.map(csvCell).join(','), ...data.map((r) => head.map((h) => csvCell(r[h])).join(','))]
  download(`${stamp(today)}.csv`, '﻿' + lines.join('\r\n'), 'text/csv;charset=utf-8')
}

export function exportJson(reg: Register, today: string) {
  download(`${stamp(today)}.json`, JSON.stringify({ ...reg, exportedAt: today }, null, 2), 'application/json')
}

// ---------- Excel ----------

const FILL: Record<string, string> = { vl: 'FFDCE6D5', l: 'FFE8E6BF', m: 'FFF1D48C', h: 'FFE6A46B', vh: 'FFCF6B52' }
const GREEN = 'FF1F3D31'
const RULE = 'FFCBD5C7'

export async function exportXlsx(reg: Register, today: string) {
  const { default: ExcelJS } = await import('exceljs')
  const wb = new ExcelJS.Workbook()
  wb.creator = 'Risk Register · built by Grevaan Singh'
  wb.created = new Date()

  const thin = { style: 'thin' as const, color: { argb: RULE } }
  const border = { top: thin, bottom: thin, left: thin, right: thin }
  const headStyle = (cell: import('exceljs').Cell) => {
    cell.font = { bold: true, color: { argb: 'FFFFFFFF' } }
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: GREEN } }
    cell.alignment = { vertical: 'middle', wrapText: true }
    cell.border = border
  }

  // --- Scales (first so formulas can point at the appetite cell) ---
  const sc = wb.addWorksheet('Scales')
  sc.columns = [{ width: 10 }, { width: 14 }, { width: 22 }, { width: 18 }, { width: 14 }]
  sc.addRow(['Risk appetite (highest residual score accepted without a decision)'])
  sc.getCell('A1').font = { bold: true }
  sc.addRow(['Appetite', reg.appetite])
  sc.getCell('B2').font = { bold: true, size: 13 }
  wb.definedNames.add('Scales!$B$2', 'Appetite')
  sc.addRow([])
  const lh = sc.addRow(['Level', 'Likelihood', 'Wording (NIST SP 800-30)', 'Chance in a year', 'ARO used'])
  lh.eachCell(headStyle)
  for (const l of [...LEVELS].reverse()) {
    const row = sc.addRow([l, LIKELIHOOD[l].name, LIKELIHOOD[l].words, LIKELIHOOD[l].band, LIKELIHOOD[l].aro])
    row.getCell(5).numFmt = '0.00'
  }
  sc.addRow([])
  const ih = sc.addRow(['Level', 'Impact', 'Wording (NIST SP 800-30)', 'Cost of one event', ''])
  ih.eachCell((c, n) => n <= 4 && headStyle(c))
  for (const i of [...LEVELS].reverse()) sc.addRow([i, IMPACT[i].name, IMPACT[i].words, IMPACT[i].band])
  sc.addRow([])
  const bh = sc.addRow(['Score', 'Risk level'])
  bh.eachCell(headStyle)
  for (const b of BANDS) {
    const row = sc.addRow([`${b.min}–${b.max}`, b.name])
    row.getCell(2).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: FILL[b.key] } }
  }
  sc.addRow([])
  sc.addRow(['Score = likelihood × impact. ALE (expected loss per year) = SLE (cost of one event) × ARO.'])
  sc.addRow(['Wording follows NIST SP 800-30 Rev. 1; probability and dollar bands are Harborline sample conventions.'])

  // --- Register ---
  const ws = wb.addWorksheet('Register', { views: [{ state: 'frozen', xSplit: 2, ySplit: 1 }] })
  const cols: { header: string; key: string; width: number }[] = [
    { header: 'Ref', key: 'ref', width: 7 },
    { header: 'Risk', key: 'title', width: 40 },
    { header: 'Risk statement', key: 'statement', width: 56 },
    { header: 'Threat source', key: 'threat', width: 13 },
    { header: 'CSF 2.0', key: 'csf', width: 9 },
    { header: 'Owner', key: 'owner', width: 22 },
    { header: 'Inh. L', key: 'il', width: 7 },
    { header: 'Inh. I', key: 'ii', width: 7 },
    { header: 'Inh. score', key: 'is', width: 9 },
    { header: 'Res. L', key: 'rl', width: 7 },
    { header: 'Res. I', key: 'ri', width: 7 },
    { header: 'Res. score', key: 'rs', width: 9 },
    { header: 'Target', key: 'ts', width: 8 },
    { header: 'Above appetite', key: 'above', width: 10 },
    { header: 'Decision', key: 'decision', width: 30 },
    { header: 'Treatment', key: 'treatment', width: 11 },
    { header: 'Status', key: 'status', width: 13 },
    { header: 'Plan / controls', key: 'plan', width: 56 },
    { header: 'Plan due', key: 'due', width: 12 },
    { header: 'Next review', key: 'review', width: 12 },
    { header: 'SLE before', key: 'sle1', width: 13 },
    { header: 'ARO before', key: 'aro1', width: 9 },
    { header: 'ALE before', key: 'ale1', width: 13 },
    { header: 'SLE now', key: 'sle2', width: 13 },
    { header: 'ARO now', key: 'aro2', width: 9 },
    { header: 'ALE now', key: 'ale2', width: 13 },
  ]
  ws.columns = cols
  ws.getRow(1).height = 30
  ws.getRow(1).eachCell(headStyle)
  const aroF = (cell: string) => `CHOOSE(${cell},${[1, 2, 3, 4, 5].map((l) => LIKELIHOOD[l as 1].aro).join(',')})`
  const asDate = (iso: string | null) => (iso ? new Date(iso + 'T12:00:00') : null)

  reg.risks.forEach((r, n) => {
    const x = n + 2
    const row = ws.addRow({
      ref: r.ref,
      title: r.title,
      statement: r.statement,
      threat: r.threat,
      csf: r.csf,
      owner: r.owner,
      il: r.inherent.l,
      ii: r.inherent.i,
      is: { formula: `G${x}*H${x}`, result: scoreOf(r.inherent) },
      rl: r.residual.l,
      ri: r.residual.i,
      rs: { formula: `J${x}*K${x}`, result: scoreOf(r.residual) },
      ts: scoreOf(r.target),
      above: { formula: `IF(AND(Q${x}<>"Closed",L${x}>Appetite),"Yes","No")`, result: aboveAppetite(r, reg.appetite) ? 'Yes' : 'No' },
      decision: decisionText(r, reg.appetite, today),
      treatment: r.treatment,
      status: r.status,
      plan: r.plan,
      due: asDate(r.treatmentDue),
      review: asDate(r.nextReview),
      sle1: r.sleInherent,
      aro1: { formula: aroF(`G${x}`), result: LIKELIHOOD[r.inherent.l].aro },
      ale1: r.sleInherent == null ? null : { formula: `U${x}*V${x}`, result: aleInherent(r) ?? 0 },
      sle2: r.sleResidual,
      aro2: { formula: aroF(`J${x}`), result: LIKELIHOOD[r.residual.l].aro },
      ale2: r.sleResidual == null ? null : { formula: `X${x}*Y${x}`, result: aleResidual(r) ?? 0 },
    })
    row.alignment = { vertical: 'top', wrapText: true }
    row.eachCell({ includeEmpty: true }, (c) => (c.border = border))
    row.getCell('is').fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: FILL[bandOf(scoreOf(r.inherent)).key] } }
    row.getCell('rs').fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: FILL[bandOf(scoreOf(r.residual)).key] } }
    row.getCell('ts').fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: FILL[bandOf(scoreOf(r.target)).key] } }
    for (const k of ['sle1', 'ale1', 'sle2', 'ale2']) row.getCell(k).numFmt = '$#,##0'
    for (const k of ['aro1', 'aro2']) row.getCell(k).numFmt = '0.00'
    for (const k of ['due', 'review']) row.getCell(k).numFmt = 'd mmm yyyy'
    if (r.status === 'Closed') row.font = { color: { argb: 'FF6B756F' } }
  })
  const last = reg.risks.length + 1
  if (reg.risks.length) {
    const t = ws.addRow({ title: 'Total, open risks with dollar estimates' })
    t.font = { bold: true }
    const openRisks = reg.risks.filter((r) => r.status !== 'Closed')
    const sum = (f: (r: Risk) => number | null) => openRisks.reduce((a, r) => a + (f(r) ?? 0), 0)
    t.getCell('ale1').value = { formula: `SUMIFS(W2:W${last},Q2:Q${last},"<>Closed")`, result: sum(aleInherent) }
    t.getCell('ale2').value = { formula: `SUMIFS(Z2:Z${last},Q2:Q${last},"<>Closed")`, result: sum(aleResidual) }
    for (const k of ['ale1', 'ale2']) t.getCell(k).numFmt = '$#,##0'
  }
  ws.autoFilter = { from: 'A1', to: { row: Math.max(1, last), column: cols.length } }

  // --- Heat map ---
  const hm = wb.addWorksheet('Heat map')
  const open = reg.risks.filter((r) => r.status !== 'Closed')
  const grid = (title: string, startCol: number, pick: (r: Risk) => Risk['inherent']) => {
    hm.getCell(1, startCol).value = title
    hm.getCell(1, startCol).font = { bold: true, size: 13 }
    for (const l of [...LEVELS].reverse()) {
      const rowN = 3 + (5 - l)
      const lab = hm.getCell(rowN, startCol)
      lab.value = `${l} ${LIKELIHOOD[l].name}`
      lab.font = { bold: true }
      lab.alignment = { vertical: 'middle' }
      for (const i of LEVELS) {
        const c = hm.getCell(rowN, startCol + i)
        const ids = open.filter((r) => pick(r).l === l && pick(r).i === i).map((r) => r.ref)
        c.value = ids.join('\n')
        c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: FILL[bandOf(l * i).key] } }
        c.alignment = { wrapText: true, vertical: 'middle', horizontal: 'center' }
        c.border = l * i > reg.appetite ? { ...border, top: { style: 'medium', color: { argb: 'FF8E1B14' } } } : border
        c.font = l * i > reg.appetite ? { bold: true } : {}
      }
      hm.getRow(rowN).height = 54
    }
    for (const i of LEVELS) {
      const c = hm.getCell(8, startCol + i)
      c.value = `${i} ${IMPACT[i].name}`
      c.font = { bold: true }
      c.alignment = { horizontal: 'center' }
    }
    hm.getCell(9, startCol + 3).value = 'Impact →'
    hm.getCell(2, startCol).value = 'Likelihood ↓'
  }
  hm.columns = Array.from({ length: 13 }, (_, k) => ({ width: k === 0 || k === 7 ? 14 : k === 6 ? 4 : 12 }))
  grid('Before controls (inherent)', 1, (r) => r.inherent)
  grid('With current controls (residual)', 8, (r) => r.residual)
  hm.getCell(11, 1).value = `Bold cells sit above appetite (score above ${reg.appetite}). Closed risks are left off.`

  // --- About ---
  const ab = wb.addWorksheet('About')
  ab.columns = [{ width: 110 }]
  ;[
    `${reg.company} cyber risk register, exported ${today}.`,
    'SAMPLE DATA: Harborline Financial is a fictional company. Risks, owners, scores and dollar figures are illustrative.',
    'Scores and ALE columns are live formulas: change a likelihood or impact and the score, appetite flag and expected loss recalculate.',
    'Built by Grevaan Singh · https://github.com/grevaansingh12/Risk-Register-Heat-Map',
    'Not legal, audit or insurance advice.',
  ].forEach((t) => ab.addRow([t]))

  // Tab order: Register, Heat map, Scales, About.
  ;[ws, hm, sc, ab].forEach((sheet, n) => ((sheet as unknown as { orderNo: number }).orderNo = n + 1))
  wb.views = [{ x: 0, y: 0, width: 10000, height: 20000, firstSheet: 0, activeTab: 0, visibility: 'visible' }]

  const buf = await wb.xlsx.writeBuffer()
  download(`${stamp(today)}.xlsx`, buf, 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet')
}
