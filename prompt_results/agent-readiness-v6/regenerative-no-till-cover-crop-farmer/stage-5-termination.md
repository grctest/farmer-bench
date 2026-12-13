# Stage 5 - Termination

Terminating companion/cover biomass, banking its nitrogen credit and residue, and the no-till refusal of a `till` order. Evidence **source-verified**; runtime not re-probed.

## Evidence matrix

| Gate | Detail | Source symbol | Evidence | Verdict |
| --- | --- | --- | --- | --- |
| Exposed | `terminate_intercrop` registered once in the intercropping group; till orders are created through the work-order tools | `src/farmbench/tools/registry/intercropping.ts#intercroppingToolEntries`; `src/farmbench/tools/registry-work-orders.ts` | source-verified | Pass |
| Reachable | Requires an existing companion record (`UNKNOWN_FIELD` otherwise) that is not already terminated (`PRECONDITION_FAILED`) | `src/farmbench/engine/intercropping.ts#terminateIntercrop` | source-verified | Pass |
| Minimum age | Refused until `INTERCROP_MIN_TERMINATION_AGE_DAYS` (30) have elapsed, computed on the 365-day clock | `intercropping.ts#terminateIntercrop`, `#coverTerminationReady` | source-verified | Pass |
| Executed | Marks `terminatedYearIndex`/`terminatedDay`, zeroes `forageKgHa`, adds 60% of standing biomass to residue, and applies the nitrogen credit to the soil pool through `applyNutrients` | `intercropping.ts#terminateIntercrop`; `src/farmbench/engine/soil.ts#applyNutrients` | source-verified | Pass |
| Effective - cover_mix stand | Whole-field `cover_mix` termination scales the N credit by the remaining biomass fraction, is once per crop year through field history, and honours residue fate when supplied | `src/farmbench/engine/crop-operations.ts:1455-1500`; `src/farmbench/engine/soil.ts#coverCropNitrogenCredit` | source-verified | Pass |
| Effective - companion | Companion termination banks the full fixed `profile.nitrogenCreditKgHa` regardless of biomass remaining after grazing, which can be as low as the 800 kg/ha graze floor | `intercropping.ts#terminateIntercrop` vs `#grazeCoverCrop`; `INTERCROP_PROFILES` | source-verified | F22-B (Medium) |
| Residue fate | `residueFateNitrogenCreditKgHa` forfeits the credit for removed residue, but it is explicitly advisory: no termination caller threads a fate yet, and the live path is `coverCropNitrogenCredit` alone | `soil.ts#residueFateNitrogenCreditKgHa` (doc comment) | source-verified | Documented limitation |
| No-till refusal | A `till` order on `no_till`/`strip_till` returns `TILLAGE_SYSTEM_CONFLICT` with `tillageSystem` and reason before the order is appended | `src/farmbench/tools/registry-work-orders.ts:531-540`; `src/farmbench/engine/tillage-policy.ts#tillageConflictReason` | source-verified | Pass |
| Residue / compaction / erosion | A till pass and the per-tick policy settlement move residue and compaction; erosion multiplier and fuel multiplier are consumed by agronomy and scheduler | `tillage-policy.ts#tillagePolicySettlement`; `src/farmbench/engine/agronomy-field-weather.ts:161`; `agronomy.ts:1486`; `scheduler/index.ts:2476` | source-verified | Pass |
| Observable | Intercrop alerts name the next enabling tool (`terminate_intercrop`, `get_intercrop_status`, `buy_livestock`) and the graze-floor state | `intercropping.ts#intercropAlerts` | source-verified | Pass |
| Settled / durable | Termination is idempotent by the terminated stamp; the annual cover credit is once per crop year via field history | `intercropping.ts#terminateIntercrop`; `src/farmbench/engine/field-history.ts` | source-verified | Pass |
| Repeatable | A terminated stand can be replanted because `plantIntercrop` treats a terminated record as free | `intercropping.ts#plantIntercrop` | source-verified | Pass |

## Notes

- F22-B: the two cover-credit paths disagree. The whole-field `cover_mix` path prices remaining biomass; the companion path always banks the profile maximum, even after grazing removed most of it. Exact fix and regressions are in [findings-and-fixes.md](findings-and-fixes.md).
- The no-till policy gives an actionable refusal (`TILLAGE_SYSTEM_CONFLICT`) rather than a generic validation error, which satisfies the prompt's "useful refusal" requirement (source-verified).
