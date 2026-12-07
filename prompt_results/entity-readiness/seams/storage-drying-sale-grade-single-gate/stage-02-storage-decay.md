# Stage 2 — Storage decay

`advanceStoredCropQuality` changes grade and temperature on the documented
Night cadence.

## Evidence matrix

| Attribute | Value | Evidence |
|---|---|---|
| Engine | `advanceStoredCropQuality(lots, clock, structures)` | source-verified `src/farmbench/engine/crop-quality.ts:1218` |
| Caller / cadence | Night only: `context.completedClock.phase === 'night'` | source-verified `src/farmbench/engine/agronomy.ts:2137-2144` |
| Persisted inputs | `lot.storageQuality` snapshot (`storedYearIndex`, `storedDay`, holding temp/RH) | source-verified `crop-quality.ts:1226-1252`, `:1253-1290` |
| Idempotency | skips when `last*DecayOrdinal >= currentOrdinal` | source-verified `crop-quality.ts:1243-1248` |
| Grade rewrite | writes `grade`, `valueCents`, `storageQuality` | source-verified `crop-quality.ts:1307-1319` |
| Downstream gate | `effectiveGradeForLot` consumes persisted grade/moisture/donRisk | source-verified `src/farmbench/engine/drying.ts:970-1064` |

## Trace

On each completed Night the agronomy pass calls `advanceStoredCropQuality`
(`agronomy.ts:2139`) with the inventory and structures. The function reads the
lot's persisted storability record, computes elapsed days from the ordinal
(`crop-quality.ts:1223-1252`), applies the commodity's decay model, and rewrites
grade/value/`storageQuality` with an ordinal watermark so a replayed Night does
not double-decay (`:1243-1248`, `:1318`).

## Gates

- Exposed: **pass** (Night system, no tool).
- Executed: **pass** (real state rewrite, ordinal-idempotent).
- Effective: **pass** (grade and value move from persisted state).
- Observable: **pass** (storage risk readouts and the sale-grade gate see the rewritten grade).
- Limitation: lots without a `storageQuality` record are untouched (`:1226`); not verified whether every stored lot receives one.
