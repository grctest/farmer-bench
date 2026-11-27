# Stage 7 — Crop and spray outcome

Question: do per-cell values reach crop development/yield and any spray outcome, and does `driftExposure01` have a consumer?

## Source-verified consumers

- **Water/thermal → quality:** `grid-tick.ts:582-662` writes moisture and six quality channels; `:761-765` closes `qDay`; `:871-877` stores it in `state.gridQuality`.
- **Quality → crop/yield:** `src/farmbench/engine/crop-completion.ts:1297,1503` calls `grid-tick.ts#gridQualityFactorFor:189-202`, which reads `state.gridQuality` — so per-cell weather does reach crop completion.
- **Quality → NAV:** `src/farmbench/engine/realism/zone-nav.ts#zoneCropValues:37-66` multiplies zone crop value by `qDayByZone`; `scoring.ts#cropAssetValues:1103` calls it (`computeNav`).
- **Spray:** field-level drift uses `weather.ts#driftSetbackDistanceM` / `#driftDepositionFactor` in label checks (`crop-operations.ts`, `lat.md/weather.md#Field weather`). The grid path has no spray consumer: `grid-tick.ts:638` debits physical quality only for hail, and `kernels.ts#sprayDepositCell:201` has no caller.

## Runtime probe [runtime-probed]

`state2.ts`: realism cropped Night tick wrote `gridQuality.fields['F-001']` with `qDayByZone {Z-01: 1}` and `gridQualityFactorFor = 1`. This proves the write path, not a nonzero weather debit (the probe used neutral quality inputs). `pure.ts` confirmed `driftExposure01 = 0` at the sampled cell and no consumer in source.

## Verdict

Per-cell weather reaches water, thermal, physical quality and then crop completion/NAV. It does **not** reach any spray outcome: `driftExposure01` is advisory-only (F1), and the grid spray kernel is dead (F5 in `findings-and-fixes.md`).

## Fix

Feed `driftExposure01` into `sprayDepositCell`/`crop-operations` deposit retention, call `sprayDepositCell` in `updateDirtyChunks`, and add a seeded test comparing sprayed cell quality with and without downwind exposure.
