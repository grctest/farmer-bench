# Stage 9 — NAV, write-down and scoring

A failed or damaged generator must move NAV once and be restored on repair; the power continuity bucket must not be credited unless its producer ran.

## Verdict

**Fully functional for the infrastructure NAV bucket; conditional for the power-continuity bucket.** The asset bucket is priced from condition and failure; the power continuity bucket has a producer but only on the opt-in path.

## Evidence matrix

| Claim | Location | Class |
|---|---|---|
| `infrastructureAssetNavValueCents` prices basis×condition minus failure write-down | `src/farmbench/engine/scoring-nav-helpers.ts:35-48` | source-verified |
| It is included in the structures sum used by NAV | `src/farmbench/engine/scoring.ts:582-590,646` | source-verified |
| Power continuity reads `extendedSystems.power.availabilityFactor` | `src/farmbench/engine/scoring.ts` (environmental quality breakdown, per `lat.md/scoring.md:27`) | source-verified |
| `applyPowerAvailabilityBucket` is the producer, gated by `enablePowerAvailabilityBucket` | `src/farmbench/engine/power-system.ts:198-211`; `run-config.ts:312-316` | source-verified |
| The flag is an explicit opt-in; absent is neutral | `src/farmbench/engine/run-config.ts:306-316` | source-verified |
| `FAILED_BIN_SPOILAGE_STEP` reaches the Night sale/shrink side for storage | `src/farmbench/engine/infrastructure-assets.ts:1157`; `market-system.ts:515-528` | source-verified |

## Trace

- **Public tool/action:** none; scoring.
- **Registration/availability predicate:** n/a.
- **Handler:** `infrastructureAssetNavValueCents`, `derivePowerAvailabilityFactor`.
- **Engine mutation:** none.
- **Scheduler/Night caller:** scoring at outcome; bucket applied on power mutations only when enabled.
- **Persisted state/invariants:** asset condition, power state.
- **Observation/alert:** status tools.
- **Ledger/NAV settlement:** structures bucket; optional power bucket.
- **Exact symbols:** `infrastructureAssetNavValueCents`, `applyPowerAvailabilityBucket`, `derivePowerAvailabilityFactor`.
- **Evidence class:** source-verified.

## Notes

In a standard run `enablePowerAvailabilityBucket` is not set, so the power continuity bucket is neutral and must not be credited as a live generator benefit (finding G-07). The prompt's claim that the bucket "has no producer" is stale: a producer exists, it is just opt-in.
