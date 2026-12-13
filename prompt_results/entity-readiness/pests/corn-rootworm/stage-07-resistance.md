# Stage 7 - Resistance across seasons

Question: is `resistanceFactorAfterSpray` live in the agronomy and spatial spray paths while `projectResistanceTrajectory` remains advisory?

## Evidence matrix

| Gate | Claim | Evidence | Class | Result |
|---|---|---|---|---|
| Exposed | published constants | `src/farmbench/engine/application-constraints.ts:1794-1797,1835` (`RESISTANCE_SAME_MODE_TRIP = 2`, `RESISTANCE_UNDERDOSE_INCREMENT = 0.15`, `RESISTANCE_ACCRUAL_PER_SAME_MODE_PASS = 0.06`) | source-verified | pass |
| Executed | live in agronomy resistance rebuild | `application-constraints.ts:1805-1826`; `src/farmbench/engine/agronomy.ts:620-730` (`fieldMoaResistance`) | source-verified | pass |
| Executed | live in spatial spray health | `src/farmbench/engine/spatial-nutrients-spray-health.ts:861` | source-verified | pass |
| Executed | stamped on completed passes | `src/farmbench/engine/crop-operations.ts:209` (`resistanceStampAfterPass`) | source-verified | pass |
| Effective | reduces spray reset and is published | `agronomy.ts:1052,1685`; `src/farmbench/engine/observe-alerts.ts:3556`; `src/farmbench/tools/registry/field-work-resistance.ts:32` | source-verified | pass |
| Honest | projection is advisory only | `src/farmbench/engine/pests.ts:1192-1248` (`projectResistanceTrajectory`, no production caller) | source-verified | pass |

## Trace

`fieldMoaResistance` replays completed sprays in completion order, resets the same-mode streak at year boundaries, lets mechanical weed passes relieve resistance, and applies under-dose, same-mode-trip and tank-mix increments. The resulting peak (clamped to 0.5 in the quality call) reduces the efficacy of a spray reset in `fieldPestQuality` and is reported to the agent. `projectResistanceTrajectory` is a hypothetical multi-season calculator with no caller. For corn rootworm the mechanism is mode-of-action based, not species-specific: a repeated insecticide mode on corn accrues resistance and a rotated mode does not. Repeated same-mode sprays therefore persist a real penalty.

## Verdict

Resistance: **fully functional**.
