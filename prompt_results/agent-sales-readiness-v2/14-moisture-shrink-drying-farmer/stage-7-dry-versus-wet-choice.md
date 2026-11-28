# Stage 7 — Dry versus wet choice

Design intent: both routes must settle real cash under a fixed seed, not just print a notice.

Current source: selling wet routes through `sell_spot` (`markets-tool-sell-spot.ts:103`), which applies buyer-term moisture dockage (`elevator.ts:604`), scale shrink and drying fee (`:453-467`) and grades the lot via `effectiveGradeForLot` (`drying.ts:803-831`). Drying first routes through `store_grain action:dry` (`storage.ts:1538,1285-1293`), which calls `grainGradeAfterDrying` (`crop-quality.ts:1837`) and writes the regraded lot (`storage.ts:717,915`); the regraded lot then settles through the same `sell_spot` chain at a different haircut.

Verdict: **works** — both routes are real settlements with different cash. Committed artifact `docs/reference/scripted-year-baseline.json` records lens `14-moisture-shrink-drying-farmer`, seed 3, cash delta 33482, `pass: true`. [source-verified + committed-artifact]
