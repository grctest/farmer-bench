# Stage 2 - Dynamics and live callers

Verdict: **Fully functional** (source-verified). Runtime not re-probed.

## Evidence matrix

| Gate | Requirement | Source reality | Evidence |
|---|---|---|---|
| Formula | `daily = min(0.5, 0.02 + OM x 0.006)`, `current x (1 - daily)^days`, clamp 0..1 | Implemented exactly with range guards | `src/farmbench/engine/soil.ts#decayHerbicideCarryover` (1324-1343) |
| Live caller | Called from `agronomy.ts` | Every agronomy tick with `days = 1/4` and the field's organic matter | `src/farmbench/engine/agronomy.ts` (1465-1469); `AGRONOMY_TICKS_PER_DAY` (442) |
| Persisted | Written back | `...(herbicideCarryover === undefined ? {} : { herbicideCarryover })` | `agronomy.ts` (1543) |
| Loading caller | Spray completion increases it | `min(1, current + (rate/labelMax) x 0.25 + (underDosed ? 0.1 : 0))` | `src/farmbench/engine/crop-operations.ts` (1158-1163) |
| Consequential | Feeds settlement | Plant-back gate, planting fitness and `soilMemoryYieldFactor` | `field-work.ts` (320-360); `crop-completion.ts` (830); `yield.ts` (377) |
| Invariant | Bounds survive | `assertFieldChemicalState` | `invariants.ts` (629-650) |

## Trace

Spray completion stamps the residue; each agronomy tick decays it by organic matter; the field patch persists it; the invariant bounds it. At 3% organic matter the daily decay is ~3.8%, so a full-rate spray (0.25) falls below 0.1 in ~24 days and below 0.02 in ~68 days.

## Findings

None.
