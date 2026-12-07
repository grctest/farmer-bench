# Stage 6 — Premium cutting and grading

Setup: seed 42 · current ruleset · standard diversified farm · 365 days · runtime **not re-probed**.

## Evidence matrix
| Gate | Result | Evidence | Source symbol |
|---|---|---|---|
| Exposed | Pass | `harvest_field`, `build_postharvest_line`, `process_harvest_lot` | `src/farmbench/tools/registry.ts#TOOL_REGISTRY` |
| Reachable | Partial | cooler required to settle a cut | `src/farmbench/engine/crop-completion.ts:1445-1477` |
| Executed | Pass | flower settlement + flower_grading line | `crop-completion.ts#applyFlowerHarvestCompletion`, `postharvest.ts:90-91` |
| Effective | Pass | premium grade from state-derived quality; `GRADE_DISCOUNTS` haircuts | `src/farmbench/engine/flower-quality.ts#flowerHarvestGrade`, `src/farmbench/engine/grade-discounts.ts#GRADE_DISCOUNTS` |
| Observable/recoverable | Pass | grade/vase life surfaced | `src/farmbench/engine/zone-observability.ts:612-640` |
| Settled/durable | Pass | unique `FL-` lot per cut; shelf life constant | `postharvest.ts#POSTHARVEST_GRADED_SHELF_LIFE_DAYS` |
| Repeatable/economical | Not verifiable | no probe | — |

## Trace
- **Tool/schema:** harvest and process tools.
- **Registration/availability:** single entries.
- **Handler:** harvest completion; process lot.
- **Engine mutation:** lot minting, grade, bunch→kg conversion.
- **Scheduler/Night caller:** Night decay.
- **Persisted state/invariants:** `flowerQuality`, `lastFlowerDecayOrdinal`.
- **Observation/alert:** zone flower report.
- **Ledger/NAV:** labour + value.
- **Source symbol:** `src/farmbench/engine/flower-quality.ts#flowerHarvestGrade`.

## Stage verdict
**Partially functional.** Premium grades mint from persisted quality and the bunch unit is used throughout, but per-cut labour fallback (HI-06) and the cooler prerequisite remain.
