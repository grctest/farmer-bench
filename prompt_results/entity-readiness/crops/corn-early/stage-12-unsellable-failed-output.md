# Stage 12 - Unsellable and failed output

## Verdict

**Partially functional.** The inherited severe-moisture gate, mycotoxin/sample risk, IP failed-lot discount, 0.8 contract fallback and once-only settlement are real. Two Low seams: the harvest-mint cleanout gate is unwired (CE-06) and the legacy water-stress helper is advisory (CE-07).

## Evidence matrix

| Gate | Evidence | Exact symbol | Class |
|---|---|---|---|
| Severe moisture | Inherited 22% corn gate; all outlets return `ELEVATOR_REJECTED` with drying path | `src/farmbench/engine/elevator.ts#assertLotSaleable` | source-verified |
| Sample/mycotoxin | Mycotoxin risk -> sample grade -> grade multiplier | `mycotoxinRiskIndex`, `bin-entry.ts`, `gradeMultiplier` | source-verified |
| IP failure | Off-type/cleanout failure loses premium and applies the failed-lot discount | `specialtyIdentityGates`, `identityPreservedSettlementCents` | source-verified |
| **Cleanout seam** | `grainPathCleanoutMetFor` has no caller; the mint only honours a caller-set `grainPathCleanoutMet === false`; cleanout evidence is derived in the specialty readout. | `src/farmbench/engine/harvest.ts#grainPathCleanoutMetFor` (line 783, comment 899), `src/farmbench/tools/registry/markets-specialty.ts` (lines 313-344) | source-verified (CE-06) |
| Contract fallback | `CONTRACT_FALLBACK_FACTOR = 0.8` when no open contract; `contractSettlementMode` selects it | `src/farmbench/engine/crop-completion-harvest.ts` (lines 737-743) | source-verified |
| Drying/reconditioning | Wet lots can be dried and re-offered through storage | `manage_storage` (`dry_batch`) | source-verified |
| No cash mint / no double sale | Refused lots leave state unchanged; sold lots are consumed and invariants validate inventory | `assertStateInvariants`, sale handlers | source-verified |
| **Advisory helper** | `waterStressFactor` is exported but advisory; the live effect is `etDeficitYieldFactor` | `src/farmbench/engine/yield.ts#waterStressFactor`, `src/farmbench/validity/authority-map.ts` | source-verified (CE-07) |
| Insurance path | Because `corn_early` currently has an RMA profile, `finalPlantingCoverage` can price a late plant; if it were moved to non-RMA, coverage would be `no_deadline_priced` and no prevented-planting path would exist | `timing-curves.ts#finalPlantingCoverage` | source-verified |

## Trace

A failed hybrid lot has defined exits: dry and re-offer, sell at a lower grade, settle at the 0.8 fallback, or be rejected by the severe gate without state damage. The IP layer prices failure as a discount rather than a crash. The remaining seams are about where cleanout and water-stress evidence are sourced; neither mints cash nor duplicates a sale.

## Findings

- **CE-06 (Low)** - `grainPathCleanoutMetFor` is unwired at the harvest mint.
- **CE-07 (Low)** - `waterStressFactor` remains advisory-only.
