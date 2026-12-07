# Stage 4 - Suppression

Trace active releases through pest-specific suppression, crop quality, agronomy ticks, harvest yield and settlement without suppressing non-target guilds.

## Evidence matrix

| Gate | Result | Evidence |
| --- | --- | --- |
| Exposed | Pass | `beneficialSuppression` and `cropRelevantBeneficialSuppression` are exported; agronomy consumes the latter. |
| Reachable | Pass | Requires an active release and a planted crop with a relevant pest profile. |
| Executed | Pass | The factor is passed into `fieldPestQuality` each tick. |
| Effective | Partial | Only the settled dominant guild can be suppressed; a release targeting another present guild is inert. |
| Observable/recoverable | Partial | Advisory response can claim suppression without present pressure. |
| Settled/durable | Pass | Quality feeds the stand and harvest; release expiry is clock-based. |
| Repeatable/economical | Partial | Bounded efficacy does not stack; cost may not repay. |

## Trace

- **Tool/schema:** no separate tool; settlement in `createAgronomySystem`.
- **Registration/availability:** agronomy system is assembled in `src/farmbench/engine/systems.ts:187`.
- **Handler/engine mutation:** `cropRelevantBeneficialSuppression` narrows to crop-relevant pest ids, then to supplied `activePestIds` if present; it takes the minimum suppression across those ids, returning exactly 1 for no relevant or no supplied pest (`src/farmbench/engine/beneficials.ts:335-357`). `beneficialSuppression` takes the strongest efficacy among releases targeting one pest and floors at `MIN_SUPPRESSION` 0.4 (`360-383`).
- **Agronomy caller:** `fieldPestSuppression(field, cropId, clock, activePestIds)` is called with `[settledProfile.id]` or `[]` (`src/farmbench/engine/agronomy.ts:1655-1660`). `settledProfile` is the single dominant profile from `profileForCropState` (`1603-1618`). `fieldPestQuality` applies the factor as `1 - (1 - quality) * beneficialFactor` (`984-1024`).
- **Scheduler/Night caller:** per-tick agronomy.
- **Persisted state/invariants:** reads active releases; no new state.
- **Observation/alert:** active release view and release response.
- **Ledger/NAV:** indirect through quality, yield and crop value.
- **Source symbol:** `src/farmbench/engine/agronomy.ts#fieldPestSuppression`; `#fieldPestQuality`; `src/farmbench/engine/beneficials.ts#cropRelevantBeneficialSuppression`.
- **Evidence class:** source-verified.

## Stage result

Suppression is pest-specific and non-target guilds are not suppressed. Because settlement passes only one dominant guild, a release matched to a secondary present guild does not change quality (IC-61-2). The release response can report a suppression factor for target guilds that are not present (IC-61-2 advisory half).
