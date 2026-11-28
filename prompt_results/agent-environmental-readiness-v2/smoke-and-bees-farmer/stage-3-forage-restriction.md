# Stage 3 — Forage restriction (smoke and bees)

**Intent.** A smoke work-window flag should reduce bee flight / forage index (`lat.md/weather.md#Work windows`, `lat.md/livestock.md#Apiary`).

**Source-verified [S].** `apiary-quality.ts#forageIndex:358-408` multiplies by `smokeForageFactor(input.smokeIndex ?? 0)` at `:394`. `bees.ts:919-921` derives `smokeIndex` from the work window and passes it to `forageIndex` at tick (`:1096`) and settlement (`:1516`), so the restriction reaches honey gain and contract settlement.

**Runtime probe [R].** `forageIndex` with a smoke-restricted index is materially below the clean-air value; the same factor scales `forageScale` at pollination settlement (`bees.ts:1518`).

**Findings.** No open finding at this stage — smoke curtails forage and reaches honey/pollination — confirmed live.
