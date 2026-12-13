# Stage 2 - Dynamics and live callers

Verdict: **Fully functional** (source-verified). Runtime not re-probed.

## Evidence matrix

| Gate | Requirement | Source reality | Evidence |
|---|---|---|---|
| Constants | `RESISTANCE_SAME_MODE_TRIP = 2`, `RESISTANCE_UNDERDOSE_INCREMENT = 0.15`, +0.05 tank-mix | Implemented: streak >= 2 adds `0.1 x (streak - 1)`, under-dose +0.15, conflict +0.05, clamp 0..1 | `src/farmbench/engine/application-constraints.ts#resistanceFactorAfterSpray` (1794-1826) |
| Live caller 1 | `agronomy.ts` | `fieldMoaResistance` folds prior-year and current-year orders | `src/farmbench/engine/agronomy.ts` (620-730) |
| Live caller 2 | `spatial-nutrients-spray-health.ts` | Called in the zone spray kernel with the prior resistance | `src/farmbench/engine/spatial-nutrients-spray-health.ts` (861) |
| Persisted penalty | Grows with repeated same-mode passes | Mechanic pass stamp accrues via `resistanceStampAfterPass` | `src/farmbench/engine/crop-operations.ts` (205-212) |
| Relief | Mechanical passes reduce resistance | `MECHANICAL_RESISTANCE_RELIEF_PER_PASS` subtracts per weed order | `agronomy.ts` (642-654) |
| Year reset | Streak resets at the year boundary | `priorYearSpraysByMode` separates completion years | `agronomy.ts` (530-566) |
| Consequential | Reduces efficacy / gates spray | `Math.min(0.5, resistance.resistance)` into `fieldPestQuality`; `RESISTANCE_LIMIT` block | `agronomy.ts` (1669-1671); `field-work-resistance.ts` (24-33, 260-262) |

## Trace

Completed spray order -> persisted `effectData` -> `fieldMoaResistance` -> per-mode factor -> scouting read, spray gate and pest-quality efficacy. Under-dosing and tank-mix conflicts are read from the stored effect flags (`sprayResistanceFlags`), not from caller labels.

## Findings

None.
