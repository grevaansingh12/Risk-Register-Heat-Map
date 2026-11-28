---
version: 1
slug: "src-app-tsx"
primary_target: "src/App.tsx"
related_targets: ["src/components/Report.tsx"]
---

Scope: the Risk Register app (register, heat map, risk editor) plus the printable committee report route. Mode: Operate (app), Read (report).

Audience: GRC / audit / security hiring managers and recruiters, through the in-story GRC analyst preparing Harborline Financial's quarterly risk committee pack. Task: see which risks sit above appetite and why, open and edit a risk, export or print the pack. Constraints: static, no network, localStorage only, WCAG 2.2 AA, 360px floor, sample data labeled.

## Direction contract

THESIS: The register is an audit workpaper. Every risk carries a reference, a tick when reviewed and a sign-off when accepted, and the heat map is marked up in red pencil to show where each risk started and where controls moved it. It refuses the category default (white SaaS shell, sidebar, traffic-light grid of counts) and the dark cyber console.

OWN-WORLD: Ledger green and graphite. Bookbinding-green header bar, pale green-grey ledger ground, near-white working panels with sage rules, graphite ink, one red pencil for attention (above appetite, overdue, the movement arrows, tick marks). Heat ramp from sage through straw and ochre to brick and deep red, never neon. Archivo variable: normal width for UI and body, condensed width for column heads, axis labels and refs; tabular figures everywhere numbers sit. Drawn SVG tick marks and a round sign-off stamp; no paper textures.

STORY: The visitor sees Harborline's register and its marked-up heat map, reads that controls moved most risks down and left but four still sit above appetite, opens one, changes a score and watches the map, flags and dollars update, then prints the committee pack or opens the Excel workbook.

FIRST VIEWPORT: Green header (product name, "Harborline Financial · sample data", saved-in-browser status, Export menu, primary "Committee report"). A ruled summary line: risks, above appetite, overdue reviews, expected annual loss before → after controls. Then a 56/44 split: left, the 5×5 heat map (Movement / Inherent / Residual toggle) with the appetite staircase; right, "Needs a decision": the above-appetite risks with score movement, owner and due date. Filters and the register table begin just below the fold.

FORM: Audit workpaper world, chosen by Grevaan from three derived directions plus the category standard (the roll could not run; directions presented through the question tool). Signature move: red-pencil markup on the heat map (graphite ring at inherent, firm red circle at residual, a hand-drawn arrow between) plus drawn audit ticks and sign-off stamps in the register. Motion grammar: the pencil draws (stroke-dashoffset) when the view changes. seed: none (unavailable)

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance
