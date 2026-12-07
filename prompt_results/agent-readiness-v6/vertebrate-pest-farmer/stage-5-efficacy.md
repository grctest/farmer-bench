# Stage 5 - Efficacy

Trace control decay and stage-weighted vertebrate damage through crop quality and harvest.

## Evidence matrix

| Gate | Result | Evidence |
| --- | --- | --- |
| Exposed | Pass | `controlEfficacy`, `wildlifeDamageRemainingForSpecies` and `wildlifeFieldFactor` are exported. |
| Reachable | Pass | Active controls on a planted field. |
| Executed | Pass | Agronomy passes `wildlifeFieldFactor` into `fieldPestQuality`. |
| Effective | Pass | Controls reduce the damage share; they never add damage. |
| Observable/recoverable | Pass | Status publishes control efficacy and field damage factor. |
| Settled/durable | Pass | Efficacy is elapsed-time derived; no mutable counter to corrupt. |
| Repeatable/economical | Partial | Controls expire; reinstall is possible but payback is not guaranteed. |

## Trace

- **Tool/schema:** no separate efficacy tool; `get_wildlife_status` reads it.
- **Registration/availability:** agronomy system assembled in `src/farmbench/engine/systems.ts:187`.
- **Handler/engine mutation:** `controlEfficacy` returns 0 past persistence, else `max(0, efficacy - elapsed * habituationPerDay)` (`src/farmbench/engine/wildlife.ts:273-293`). `wildlifeDamageRemainingForSpecies` takes the best single remaining share, never stacking controls (`412-431`). `wildlifeFieldFactor` returns 1 with no seam or no planted stand; otherwise sums species pressure * damage per animal-day * remaining, gated by vulnerability and economic threshold, capped at 0.18 (`506-532`).
- **Scheduler/Night caller:** per-tick agronomy.
- **Persisted state/invariants:** reads controls and observation seam; no new state.
- **Observation/alert:** `get_wildlife_status` publishes each control's efficacy and payback decision (`src/farmbench/tools/registry/wildlife.ts:232-260`).
- **Ledger/NAV:** indirect through yield and crop value.
- **Source symbol:** `src/farmbench/engine/wildlife.ts#wildlifeFieldFactor`; `#controlEfficacy`; `#wildlifeDamageRemainingForSpecies`.
- **Evidence class:** source-verified.

## Stage result

Efficacy is correctly bounded and control-only: two controls do not stack below the best single efficacy, and an absent seam returns exactly 1. Damage still follows hidden seeded pressure once the seam exists (IC-62-1).
