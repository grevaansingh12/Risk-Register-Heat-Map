# Risk Register + Heat Map

**Live app:** https://grevaansingh12.github.io/Risk-Register-Heat-Map/

A cyber risk register for **Harborline Financial**, a fictional mid-size U.S. regional fintech. Each risk is scored for likelihood and impact before controls (inherent), with current controls (residual) and at a target, on NIST SP 800-30 scales; mapped to a NIST CSF 2.0 category; and priced in dollars with ALE = SLE × ARO. Anything still above the board's risk appetite needs a dated treatment plan or a signed, expiring acceptance.

Built by Grevaan Singh as a GRC portfolio project.

## What it does

- **5×5 heat map with movement.** A "Movement" view draws each risk's path from its inherent position to its residual position, circles every risk still above appetite, and marks the appetite boundary. "Before controls" and "Now" views show each state on its own.
- **Risk appetite that forces a decision.** Residual scores above the appetite (default 9, editable) are listed for the committee with their status: no decision, plan due, plan overdue, accepted (with a sign-off stamp) or acceptance expired.
- **Dollars.** Single-loss expectancy before and after controls, annual rate of occurrence from the likelihood band, and expected annual loss per risk and in total. The editor flags a dollar figure that falls outside its impact band.
- **Reviews.** Next-review and plan due dates, overdue flags, "mark reviewed today", and a change history that logs score, status, owner, treatment and review changes.
- **Optional detail.** Key risk indicators (metric, reading, threshold) and the change history stay out of the way until switched on or opened.
- **Exports.** Excel workbook with live formulas (scores, appetite flag, ARO, ALE, totals) and a colored heat-map sheet; CSV; JSON backup and import (validated, with plain-English errors); a printable one-page risk committee report.
- **Undo** for delete, reset, blank register and import.

## What the sample shows

| | Value |
|---|---|
| Open risks | 15 (plus 1 closed) |
| Moved to a lower score by controls | 12 |
| Above appetite after controls | 5 (1 still needs a decision) |
| Expected loss per year, before → with controls | $17.6M → $5.88M |

Every company detail, owner, score, dollar figure and KRI is illustrative. Owners are roles, not people.

## Method

- **Scales:** five levels for likelihood and impact, worded after NIST SP 800-30 Rev. 1 (Tables G-5 and H-3). Probability bands, dollar bands and score bands are Harborline sample conventions.
- **Score** = likelihood × impact (1–25). Levels: 1–2 Very low, 3–4 Low, 5–9 Moderate, 10–16 High, 20–25 Very high.
- **Treatments:** accept, mitigate, transfer, avoid (NIST SP 800-39).
- **Categories:** NIST CSF 2.0 functions and categories (Govern, Identify, Protect, Detect, Respond, Recover).
- **Dollars:** ALE = SLE × ARO, with ARO = 0.03 / 0.12 / 0.35 / 0.65 / 0.9 for likelihood 1–5.

## Privacy and security

- Fully static. No backend, no accounts, no analytics, no third-party requests; fonts are self-hosted.
- A Content Security Policy blocks inline scripts and all network connections (`connect-src 'none'`).
- Edits are saved only in the visitor's own browser (localStorage). Clearing site data removes them.
- CSV export neutralizes spreadsheet formula injection in text cells.

## Quality checks

- Accessibility: axe-core (WCAG 2.2 AA rules) shows 0 violations on the register, the editor and the report at 1440px and 390px. Keyboard operable, visible focus, every heat-map chip is a labelled button, and the table is the text equivalent of the map.
- Reduced motion: drawing, gliding and sliding are switched off; colour and opacity feedback stay.
- Excel export checked in LibreOffice (no formula errors).
- The committee report prints on one US Letter page.

## Run it locally

```bash
npm install
npm run dev
```

`npm run build` writes the static site to `dist/`. Every push to `main` deploys to GitHub Pages through `.github/workflows/deploy.yml`.

## Built with

React 19, TypeScript, Vite, ExcelJS (loaded only when exporting to Excel), Archivo variable font, Lucide icons. Built with Claude; scoring model, sample data and findings checked by me.

Not legal, audit or insurance advice.
