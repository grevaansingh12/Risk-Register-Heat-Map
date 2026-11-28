# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

React + Vite + TypeScript, built as a fully static site, the same stack as app #9 (Breach Cost Forecast). No backend, no API keys, no third-party requests at runtime (fonts are self-hosted). A visitor's edits are kept only in their own browser (localStorage). Deploys from GitHub to GitHub Pages (repo `grevaansingh12/Risk-Register-Heat-Map`). Chosen by Grevaan on 2026-11-28.

## Users

**Primary: hiring managers evaluating Grevaan.** GRC, IT audit, compliance and security team leads who open the app from his portfolio to judge whether he thinks like a risk analyst. They read the register, open a risk, change a score, and check that the scales, appetite and dollar figures are defensible.

**Secondary: recruiters skimming.** In under a minute they need to see what the tool does and that it works.

**In-story user:** a GRC analyst at Harborline Financial (the fictional mid-size U.S. regional fintech shared by apps #5 to #9) preparing the quarterly cyber risk committee pack.

## Product Purpose

A cyber risk register with a 5×5 heat map. Each risk is scored for likelihood and impact before controls (inherent), after current controls (residual) and at a target, using NIST SP 800-30 qualitative scales, and carries an optional dollar estimate (single-loss expectancy, giving annualized loss expectancy: ALE = SLE × ARO). The register shows which risks sit above Harborline's risk appetite and need a treatment plan or a signed acceptance, which reviews are overdue, and how far controls cut expected annual loss. It produces a one-page risk committee report and exports to Excel, CSV and JSON.

Success: a visitor understands the register within a minute, can edit or add a risk and watch the heat map, appetite flags and dollar totals update, and can print a committee report or open the Excel workbook.

## Positioning

Most portfolio risk registers are a spreadsheet with a traffic-light grid. This one shows movement (where each risk started, where controls moved it, where it is meant to end up), ties every score to a written NIST SP 800-30 scale and every risk to a NIST CSF 2.0 function, enforces a stated risk appetite with acceptance sign-offs that expire, and translates scores into dollars with the ALE formula, the cyber-and-finance crossover that runs through Grevaan's portfolio.

## Operating Context

- Opened from Grevaan's portfolio site and from the GitHub README, usually on a laptop, sometimes on a phone.
- Visitors spend one to five minutes: scan the heat map, open a risk or two, try a filter, open the report or the Excel file.
- The committee report is printed or saved as PDF from the browser.
- Interview use: Grevaan walks through a risk from inherent to residual and explains the appetite decision.

## Capabilities and Constraints

- **Sample data:** about 16 realistic risks for Harborline Financial on first open, plus "start blank" and "reset to sample".
- **Scoring:** NIST SP 800-30 five-level scales (Very low to Very high) for likelihood and impact; score = likelihood × impact; inherent, residual and target scores; heat map views for inherent, residual and movement.
- **Vocabulary:** threat source types from NIST SP 800-30 (adversarial, accidental, structural, environmental); each risk mapped to a NIST CSF 2.0 function and category; treatment options accept, mitigate, transfer, avoid (NIST SP 800-39).
- **Dollars:** optional single-loss expectancy per risk for inherent and residual states; annual rate of occurrence taken from the likelihood band; ALE = SLE × ARO; totals before and after controls; a consistency check when a dollar figure falls outside its impact band.
- **Appetite:** an editable appetite threshold; residual risks above it are flagged and need a treatment plan with a due date or an executive acceptance with an expiry date.
- **Reviews:** next-review and treatment due dates; overdue items flagged.
- **Optional detail, kept out of the way:** key risk indicators (metric, current value, threshold) and a per-risk change history. Hidden by default; the visitor can switch them on.
- **Exports:** Excel workbook (formatted register, colored heat map, scales), CSV, JSON backup and import, printable one-page risk committee report.
- **Storage:** localStorage only. Nothing leaves the browser; no tracking.
- Not a commercial product and not legal, audit or insurance advice. Must say so.

## Brand Commitments

Inherited from the portfolio site (Grevaan's personal brand): Confident · Cinematic · Credible. Anti-references: stiff corporate bank (stock photos, navy boxes, no personality) and hacker cliché (green-on-black terminal text, code rain, hooded figures, padlock icons). Author credit: "Built by Grevaan Singh". Visual world chosen by Grevaan on 2026-11-28: audit workpaper (ledger green, graphite, red-pencil tick marks and sign-offs).

## Evidence on Hand

- Frameworks (public, citable): NIST SP 800-30 Rev. 1 (risk assessment scales), NIST SP 800-39 (risk responses), NIST Cybersecurity Framework 2.0 (functions and categories).
- ALE = SLE × ARO is the standard quantitative risk formula.
- Absences that must not be fabricated: no real company data, no real people. Harborline Financial, its risks, owners (named by role only), dollar estimates, appetite statement and KRIs are sample data and are labeled as such.

## Product Principles

1. **Show the movement.** Every risk is read as inherent → residual → target, never as one colored square.
2. **Every score has a written scale.** A reviewer can see what "Likely" or "High impact" means in words and dollars.
3. **Appetite forces a decision.** Above appetite means a dated treatment plan or a signed, expiring acceptance; nothing above appetite sits silently.
4. **Speak to the committee.** Plain-English labels first; framework references one step away.
5. **Private by design.** No network calls, no tracking; edits stay in the visitor's browser. Say so on the page.

## Accessibility & Inclusion

WCAG 2.2 AA. The heat map has a text equivalent (the register table and a summary sentence); color is never the only signal (scores and labels are always written). Full keyboard operation, visible focus, `prefers-reduced-motion` respected. Works down to 360px wide.
