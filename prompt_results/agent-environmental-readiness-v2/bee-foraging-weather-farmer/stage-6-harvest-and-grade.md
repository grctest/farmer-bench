# Stage 6 — Harvest and grade

**Question:** does weather-depressed nectar reduce extractable honey, grade and cash?

**Source-verified mechanics:**
- `src/farmbench/tools/livestock/registry-livestock-bees.ts:156` routes `manage_bees action=harvest` to `harvestApiaryHoney` (`registry-apiary-harvest.ts:62`); evening phase required (`:65-72`), withdrawal gate (`:77-96`).
- `registry-apiary-harvest.ts:114-166` — `harvestCapacity({honeyKg, bookedExtractionKg, bookedStorageKg})` (`apiary-quality.ts:817-...`) caps `harvestableKg = min(honeyKg, extractionCapacity, storageCapacity)`; unbooked colonies split the farm defaults. Weather-depressed `honeyKg` therefore flows straight into a smaller extracted lot.
- `:180-200` — pays `extractionLabour` from persisted honey volume; `:206-250` — `honeyGrade` is computed from **persisted** `honeyMoisturePct`, `floralPurityPct`, `smokeTaintPct`, `crystallized`, `residueViolation`; caller grade args are ignored (`ignoredGradeArgs` at `:203-211`); the lot takes the worst candidate grade via `gradeMultiplier` (`:244-250`).
- `:344,376` — the lot and result carry `grade`; sale settlement uses catalog price × grade multiplier through `sellLivestockProduct`/`sell_product` (see cold-chain audit stage 6).

**Assessment:** Extractable honey and cash are genuinely weather-dependent (smaller `honeyKg`). **Grade is not**: `honeyGrade` has no `forageIndex`/weather input, so a rain-depressed but dry, pure lot keeps grade A and sells at full unit price for a smaller quantity. The prompt's "weather ... reduce grade" is **not** source-verified.

**Fix (LOW):** if weather should move grade, feed persisted `smokeTaintPct`/`honeyMoisturePct` already driven by smoke/storage weather (bees.ts:919-923, `apiary-quality.ts#advanceHoneyStorage`) — document that the path is indirect rather than adding a second weather term.
