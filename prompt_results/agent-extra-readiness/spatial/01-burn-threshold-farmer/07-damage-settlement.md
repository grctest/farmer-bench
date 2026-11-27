# Stage 7 — Damage settlement

Question: does a burned cell reduce `qDayRollup` quality, yield or NAV in the same seeded run?

## Source-verified settlement path

Night close: `grid-tick.ts#closeNightChunks:761` writes per-cell `qDay` via `closeDayCell`, `:788` calls `qDayRollup`, and `:871-877` stores `state.gridQuality.fields[fieldId] = { qDay, qDayByZone, day, checksum }`.

Consumers:

- `src/farmbench/engine/crop-completion.ts:1297,1503` calls `grid-tick.ts#gridQualityFactorFor:189-202`, which reads `state.gridQuality?.fields[fieldId]` and returns a clamped quality factor. This is the canonical yield/harvest path, so grid quality **does** reach settlement in the current tree (the older audit's "test-only rollup" claim is stale).
- `src/farmbench/engine/realism/zone-nav.ts#zoneCropValues:37-66` multiplies zone growing/perennial value by `state.gridQuality.fields[fieldId].qDayByZone[zoneId]`, and `src/farmbench/engine/scoring.ts#cropAssetValues:1103` calls it from `computeNav`.

## Runtime probe [runtime-probed]

`state2.ts`: a cropped realism field (1 m, 161,800 cells) Night tick closed 52 chunks, produced `qDayByZone {Z-01: 1}`, `fieldQDay: 1`, wrote one `gridQuality` field, and `gridQualityFactorFor` returned 1. The probe used a synthetic crop stand with no burn, so it proves the write path, not a quality debit. `pure.ts` proved `qDayForCell` with nutrient 0.3 → 0.818 (geometric blend); the dilution case at stage 4 shows how a burned cell is averaged.

## What is broken

- Burn input is disconnected from tool applications (F1), so the quality that reaches yield/NAV is driven by seeded soil noise, not by what the agent applied.
- `nutrientQByZone` and `qDayByZone` are written into `gridQuality` but no tool exposes them (stage 1), so the agent cannot verify the debit that changed NAV.
- `sprayDepositCell` is unwired; grid physical quality is hail-only (`grid-tick.ts:638`), so a local over-spray cannot debit cell quality on the grid path.

## Fix

Wire tool applications into cell rasters (F1), pass worked masks into `qDayRollup` (F2), call `sprayDepositCell` in `updateDirtyChunks`, and expose `qDayByZone`/`nutrientQByZone` through `get_grid_status`.
