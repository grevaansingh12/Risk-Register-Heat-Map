---
name: Audit workpaper
surface: Risk Register (register app + printable committee report)
mode: Operate (method section and report are Read)
---

# DESIGN.md: Risk Register

A cyber risk register drawn like an audit workpaper: every risk has a reference, a tick when it has been reviewed, a sign-off stamp when it is accepted, and the heat map is marked up in red pencil to show where each risk started and where controls moved it. Ledger green and graphite on a pale green-grey ground; one red pencil for attention. Recorded from the built app on 2026-11-28.

## Color

Strategy: Restrained shell with a committed heat ramp. The bookbinding-green header carries the identity; color otherwise does jobs only: the five risk levels, the red pencil (above appetite, overdue, movement), green ink (actions, accepted decisions) and focus.

| Token | Value | Role |
|---|---|---|
| `--ground` | `#e9eee7` | Page ground (ledger green-grey) |
| `--panel` | `#fbfcfa` | Working panels, inputs, chips |
| `--panel-2` | `#f2f5f0` | Second neutral: filters, table head, drawer head and foot |
| `--rule` / `--rule-strong` | `#cbd5c7` / `#a3b29e` | Hairlines / input borders, hover borders |
| `--ink` | `#18201c` | Text, appetite line, top rules |
| `--ink-soft` | `#35403a` | Secondary text |
| `--muted` | `#56635c` | Metadata (≥5:1 on panel and ground) |
| `--green` | `#1f3d31` | Header bar (bookbinding green) |
| `--green-2` / `--green-3` | `#24533f` / `#2d6650` | Primary actions, links, pressed segments, stamp ink / focus ring |
| `--green-wash` | `#dde9e0` | Selected chips, menu hover, accepted status |
| `--pencil` / `--pencil-deep` | `#b3261e` / `#8e1b14` | Above appetite, overdue, undecided, tick marks / movement arrows |
| `--pencil-wash` | `#f8e4df` | Query notes in the editor |
| `--band-vl` … `--band-vh` | `#dce6d5` `#e8e6bf` `#f1d48c` `#e6a46b` `#cf6b52` | Risk levels: sage, straw, ochre, terracotta, brick |
| `--t-vl` … `--t-vh` | `#2f5d3a` `#5c5714` `#6e5200` `#8c3f0c` `#9c2418` | Text versions of the levels (residual score numbers) |

Level is never carried by color alone: every score is written as a number and a level name.

## Type

One family: **Archivo Variable** (weight and width axes), self-hosted via `@fontsource-variable/archivo/wdth.css`. Normal width for UI and body; condensed width (75–85%) for column heads, axis labels, refs, chips and metadata, the ledger-column voice. Tabular figures everywhere.

| Use | Size / weight |
|---|---|
| Intro heading | 1.75rem / 700, −0.02em |
| Ledger figures | 2rem / 700 |
| Panel and method headings | 1.1875–1.375rem / 700 |
| Body, inputs, table | 0.9375rem / 400–600 |
| Labels, meta | 0.8125rem |
| Column heads, ledger labels | 0.75rem / 650, condensed 78%, uppercase, +0.07em |

## Signature elements

1. **Red-pencil heat map.** Movement view: a dashed graphite ring at each risk's inherent position, a hand-drawn curved arrow in pencil to its residual chip, and an irregular pencil ring around every chip still above appetite. The appetite boundary is a dashed ink staircase. Pointing at or focusing a chip dims every other mark and names the risk below the map.
2. **The ledger line.** Four figures under a heavy top rule, separated by hairlines, with the before figure struck through in red pencil.
3. **Audit marks.** A drawn tick beside reviews that are current; a rotated round sign-off stamp in green ink (accepted by, expiry) on accepted risks.

## Components

- Panels: `--panel`, 14px radius, 1px rule border, soft offset shadow. Never nested.
- Buttons: 40px, 10px radius. Primary green-2 with a green drop shadow; quiet = transparent with a rule-strong border; on-bar = panel fill with green text; danger = pencil.
- Segmented control and chip checkboxes: pill shaped; selected state is green fill (segments) or green wash with a green border (chips).
- Inputs and selects: 40px, 10px radius, green focus ring with a 3px halo; errors are pencil red with a written message.
- Register table: condensed uppercase heads over a 2px ink rule, sortable heads with `aria-sort`; on phones each row becomes a labelled card.
- Editor: a right-hand drawer built on `<dialog>`, sections separated by rules, a green-bordered acceptance fieldset, collapsible KRI and change history.
- Report: a white letter sheet, one printed page, with two compact heat maps and the committee's decisions.

## Motion

Grammar: the pencil draws. Arrows and rings draw in with `stroke-dashoffset` (560–720ms, staggered 55–90ms) when the movement or residual view appears; chips glide between cells (FLIP, 460ms, `cubic-bezier(0.22, 1, 0.36, 1)`); a saved risk gets a green ink ring where it lands, the changed ledger figures get a brief straw wash, and the table row flashes. Drawer 320ms slide, menus 180ms. Reduced motion: no drawing, gliding or sliding; colour and opacity feedback stay.

## Do and don't

- Do keep the world to type, palette, density and the pencil markup; controls stay standard web controls.
- Do write every score as a number and a level name.
- Don't add paper textures, ruled-paper backgrounds or handwriting fonts.
- Don't use the red pencil for decoration: it means attention.
- Don't add eyebrow labels above headings.
