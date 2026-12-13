# Stage 2 - Storage decay

`advanceStoredCropQuality` regrades and records loss at Night, and the market
Night pass prices the physical grain shrink.

## Evidence matrix

| Attribute | Value | Evidence |
|---|---|---|
| Engine | `advanceStoredCropQuality` | source-verified `src/farmbench/engine/crop-quality.ts:1218-1592` |
| Night caller | agronomy system, `completedClock.phase === 'night'` | source-verified `src/farmbench/engine/agronomy.ts:2147-2153` |
| Grain regrade | `grainGradeAfterStorageDays(grade, elapsed, storageSensitive)` | source-verified `crop-quality.ts:1484-1505`, `:1531-1540` |
| Grade ladder write | `grade` replaced only when it changed | source-verified `crop-quality.ts:1505`, `:1588-1590` |
| Loss share | `storageLossPct` monotone, incremental `keep` | source-verified `crop-quality.ts:1488-1500`, `:1540-1550` |
| Market shrink | canonical `grainNightShrinkLoss` (wet bin, prep multiplier, mixing share, heating) | source-verified `src/farmbench/engine/market-system.ts:625-700`, `src/farmbench/engine/drying.ts:723-750` |
| Single-writer guard | market pass does not overwrite `storageLossPct` for lots with a storability record | source-verified `market-system.ts:733-751` |
| Temperature | `grainTemperatureC` from bin entry, read by risk and heating | source-verified `market-system.ts:673-686`, `drying.ts:1383-1479` |
| Co-storage risk stamp | refreshed at Night | source-verified `market-system.ts:756-758` |

## Trace

At every Night close the agronomy pass walks `state.inventory` and, for lots
with a storability record, advances elapsed-time loss and regrades from the
persisted stored date. The market Night pass independently prices grain/oilseed
shrink from moisture, wet hours, prep state and bin mixing, writing quantity and
value but leaving `storageLossPct` to the crop-quality sweep when a storability
record exists (`market-system.ts:733-751`). Root lots are skipped by the market
pass so only the agronomy pass shrinks them (`:616-625`).

## Gates

- Exposed: **pass** - Night system, not a tool.
- Reachable: **pass** - any stored lot.
- Executed: **pass** - both writers run in the same Night tick on disjoint fields.
- Effective: **pass** - grade changes from elapsed storage days, not a caller label.
- Observable: **pass** - grade and storage loss appear on the lot and status views.
- Durable: **pass** - persisted on the lot; the year ordinal is absolute
  (`yearIndex * 365 + day`, `crop-quality.ts:1226`).
