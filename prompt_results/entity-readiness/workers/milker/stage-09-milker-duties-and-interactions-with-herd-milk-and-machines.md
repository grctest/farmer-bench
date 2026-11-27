# Stage 9 — Milker duties and interactions with herd, milk and machines

**Stage verdict: Partially functional.** Milking changes milk yield and quality; parlor condition modulates work rate; `buildObservation` does not consolidate tank/SCC/withdrawal worker view.

## Gate results

| Gate | Result | Basis |
|---|---|---|
| Exposed | PASS | herd tools |
| Reachable | PASS | parlor target |
| Executed | PASS | yield/quality |
| Effective | PARTIAL | observation partial |
| Observable and recoverable | PARTIAL | alerts partial |
| Settled and durable | PASS | persist |
| Repeatable and economical | PASS | repeatable |

## Evidence matrix

| Material claim | Source symbol (file:line) | Evidence class |
|---|---|---|
| SCC/mastitis/tank-temperature/withdrawal gates real | `engine/dairy-operations.ts:44,447-517` | source-verified |
| Milking cadence 2–3/day modelled (`dailyMilkKg`) | `engine/dairy-operations.ts:62-68` | source-verified |
| `parlorCondition` work-rate factor | `engine/livestock-tick-helpers.ts:543` | source-verified |

## Full trace

- **Handler.** Dairy operations mutate milk lots/health. _[source-verified]_
- **Observation.** Herd reads expose tank/SCC. _[source-verified]_

## Consequence

Quality gates are real; worker-centric observation is not consolidated.
