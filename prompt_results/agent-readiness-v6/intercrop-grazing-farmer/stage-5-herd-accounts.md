# Stage 5 - Herd accounts

Goal: trace grazed feed into `feedReserveKg`/`feedReserveValueCents`, manure into `manureKg` and field N, then through `allocateSequentialShares`, `reserveCoverageDays` and `advanceHerdForTick`; verify `manureHandlingEconomics` has a live caller before treating it as settlement.

## Fixed setup

Seed `1`, `realism_v1`, canonical opening, 365 days. No probe run: runtime not re-probed.

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Feed reserve credit | `src/farmbench/engine/intercropping.ts:395-408` adds kg and 30c/kg value | source-verified |
| Reserve value is an asset | `src/farmbench/engine/scoring.ts:795-812` (NAV inventory bucket) | source-verified |
| Reserve consumption | `src/farmbench/engine/livestock-tick.ts:682-704`: consumed reserve value posts feed expense/inventory credit; insufficient feed lowers production | source-verified |
| Proportional sharing | `src/farmbench/engine/livestock-reserves.ts#allocateSequentialShares` shares scarce feed/water by need, not id order | source-verified |
| Coverage projection | `src/farmbench/engine/livestock-reserves.ts#reserveCoverageDays` (999 sentinel for unbounded) | source-verified |
| Night tick | `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick` recomputes sufficiency, condition and mortality from the same persisted quantities | source-verified |
| Manure to herd | `intercropping.ts:404-407` adds `manureKgHa * areaHa` to `herd.manureKg` | source-verified |
| Manure to field N | `intercropping.ts:382-387` applies `manureKgHa * 0.02` kg N/ha (hardcoded) - F-60-03 | source-verified |
| Manure nutrient authority | `src/farmbench/engine/manure-application.ts#calculateManureNutrients` and `MANURE_PROFILE_BANDS` are the canonical conversion; not used here | source-verified |
| Manure economics caller | `src/farmbench/engine/grazing.ts#manureHandlingEconomics` is called at `src/farmbench/tools/livestock/registry-livestock.ts:3129` (live tool read), not by grazing settlement | source-verified |
| Fractional reserves | reserve kg and value are rounded to 2 decimals on each write; invariants require finite non-negative values (`src/farmbench/engine/state/invariants-livestock.ts#assertLivestock`) | source-verified |

## Trace

`graze_cover_crop` -> feed reserve (kg + value) and manure -> Night `advanceHerdForTick` -> `allocateSequentialShares`/sufficiency -> condition, production, mortality -> feed expense. The reserve value minted by the area-scaled credit (F-60-01) is carried as a NAV asset until consumed.

## Verdict

Functional with a unit defect (source-verified; the defect is F-60-01 in stage 3).
