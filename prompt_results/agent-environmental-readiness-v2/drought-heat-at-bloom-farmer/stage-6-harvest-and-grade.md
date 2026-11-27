# Stage 6 — Harvest and grade (drought-heat at bloom)

**Intent.** Drought-depressed nectar must change extractable honey and cash (`lat.md/enterprise-economics.md#Apiary quality`).

**Source-verified chain.** `tools/livestock/registry-apiary-harvest.ts#harvestApiaryHoney:62` runs only in the evening phase (`:68`), excludes rented colonies (`:75-82`), sums `colony.honeyKg` (depressed by the drought-scaled `forageIndex` in earlier stages) and gates it with `apiary-quality.ts#harvestCapacity:817` (default 200 kg extraction / 500 kg storage). Runtime probe: 1000 kg honey → 200 kg harvestable, both capacities binding. Extraction labour is `extractionLabour:178` at 200 kg/worker-day (`HONEY_EXTRACTION_KG_PER_WORKER_DAY:12`). Grade uses persisted `honeyMoisturePct`/`honeyFloralPurityPct`, smoke taint and crystallization (`apiary-quality.ts#honeyGrade:123`, `apiaryStorageQuality:299`), and the lot's payable value is `baseValueCents * lotGradeMultiplier` (`:253`), posted to inventory/livestock_sales (`:317-331`). **Caller-supplied grade args are ignored** and reported via `ignoredArgs` (`:207-215, 383-385`).

**Finding (Low/Medium) — stale observation fields.** `observe.ts:533-546` grades honey from `view.moisturePct`/`view.floralPurityPct`/`view.smokeTaintPct`, but `ApiaryState` stores `honeyMoisturePct`/`honeyFloralPurityPct` (`bees.ts:197-198`). The food-safety honey view therefore reports default 18 %/90 %/0 rather than persisted state, hiding drought/taint effects in that readout. **Fix:** read the `honey*` field names in `observe.ts:533-546`.

**Verdict:** extraction, storage and grade settlement are real and cash-bearing; the grade-readout field mismatch is a perception defect, not a settlement one.
