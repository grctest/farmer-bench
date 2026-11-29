# Stage 5 — Expiry and repeatability (`lacewing`)

**Gate: pass with Low gap BEN-06.**

## Evidence matrix

| Claim | Exact source symbol | Evidence class |
| --- | --- | --- |
| 35-day window | `beneficials.ts#releaseBeneficials` (172), `#isActiveBeneficialRelease` (78–87) | source-verified |
| Strongest active, floored | `#beneficialSuppression` (353–367) | source-verified |
| Release record fields | `state/field-state.ts#BeneficialRelease` (291–292), `beneficials.ts:167–173, 189` | source-verified |

## Complete trace

`isActiveBeneficialRelease` requires the same year and day within `[releasedDay, untilDay]`, so expiry is deterministic at day+35 (clamped 365) and releases winter-kill across years. Suppression uses the strongest active efficacy and floors with `Math.max(0.4, 1−efficacy)` — not a cap. Records persist on `field.beneficials`. **BEN-06 [Low]:** `BeneficialRelease` stores id/beneficialId/dates but no target pest (targets derive from the profile via `isBeneficialId`), and `#releaseBeneficials` writes `[...active, release]` (189), pruning expired rows — an explicit retention decision is undocumented. Evidence: source-verified; runtime not probed.
