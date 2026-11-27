# Stage 8 — Evidence and settlement

## Question

Does the delayed, noisy value reach cash and state, rather than instant ground truth?

## Intended contract

`lat.md/precision-agronomy.md#Soil testing:17-24` and root `README.md`: published helpers must have live callers and real settlement effects.

## Evidence

- **Runtime-probed:** seed-1 submission: cash `10,000,000→9,997,000` (only the −3,000¢ fee), soil nitrate `95→95`; at availability day 3 the report publishes a 47.5875 kg/ha credit but no state/cash change occurs.
- **Source-verified:** the only state writes from the tool are the ledger/fee, `field.soilTests` append, optional worker fatigue, and the (unreachable-at-submission) `applyNutrientFlux` block (`field-work.ts:790-832`). `interpolateSoilTestIdw` and `soilTestNitrateCredit` are read-only consumers in `observe.ts`.
- **Source-verified:** `src/farmbench/engine/tick.ts#CANONICAL_SYSTEM_ORDER:26-44` has no soil-test settlement system; `src/farmbench/persistence/snapshot-storage.ts` persists soil tests via `state_json` only.
- **Verified non-finding:** the "credit applied before availability" seam alleged in older folders is absent from current source (Stage 3); it is replaced by the "credit never applied after availability" defect.

## Verdict

**Broken for value capture.** The information is observable and correctly delayed, but its economic effect is a fee; delayed value never settles. Finding F3 in [findings-and-fixes.md](findings-and-fixes.md).
