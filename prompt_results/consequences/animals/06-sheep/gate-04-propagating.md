# Gate 4 — Propagating

**Verdict: partially pass (source-verified).** Propagation within the flock and to the
coupled guardians/paddocks is real; propagation to a distinct lamb crop is aggregate-only.

## Real propagation paths

| From | To | Mechanism | Source |
|---|---|---|---|
| Paddock parasite load | grazing herd | `intakeFactor` cuts gain/yield; `healthPenaltyPerDay` cuts health; `consequenceMortality` adds deaths | `livestock-husbandry.ts#parasiteLoadForHerd`; `livestock-tick.ts`:840-952 |
| Overgrazed paddock | neighbouring rotations / same herd | ceiling degrades for the whole paddock and recovers only with rest; a herd may strip one paddock per day and move on | `grazing.ts#grazePaddock`, `#advancePaddocksNight`, `housing.ts` one-bout-per-day gate |
| Herd disease | pen-mates and individuals | aggregate `advanceHerdDisease` and per-head `advanceAnimalsSeir`; pen SEIR is the single prevalence authority when a detail seam exists | `livestock-disease.ts#advanceHerdDisease`; `livestock-detail-tick.ts#penSeirPrevalencePct` |
| Herd disease / hygiene | next herd | `predationIntroductionMultiplier` feeds the disease introduction hazard | `predation.ts#predictionIntroductionMultiplier` (:1056), consumed `livestock-disease.ts#advanceHerdDisease` |
| Predator pressure | other herds | a guardian dog assigned to herd X contributes `assignedGuardianReduction` to X, not to its own herd; a killed dog loses deterrence for every herd referencing it | `predation.ts#assignedGuardianReduction`, `#advancePredationNight` |
| Dead stock | disease and predators | uncollected carcasses raise attractance `+0.1` each (max `+0.5`) and disease introduction; disposal method scales both | `predation.ts#uncollectedCarcassCount`, `#DISPOSAL_METHODS` |
| Stale bedding | pen ammonia and gain | `ammoniaPpmForHerd` → health penalty and mortality add-on | `livestock-husbandry.ts#ammoniaPpmForHerd` |
| Copper carrier lot | every sheep fed from it | `transferMaterialVectorExposure` stamps a farm-level episode and herd marker that block the sale gate for `14` fresh days | `livestock-movements.ts#transferMaterialVectorExposure`, `#MATERIAL_VECTOR_MARKER_FRESH_DAYS` |
| Shearing | heat/fly pressure | shorn fleece recovers half the heat-intake loss and cuts flystrike habitat | `livestock-husbandry.ts#shearReliefActive`; `livestock-tick.ts`:276-282 |

## Limits

- The lamb crop is not a separate herd: births add head and `newbornHead` to the ewe
  herd (`livestock-tick.ts` `recordHerdBirth`), so dam disease/copper state is inherited
  through the same herd record. `weanEligibility`/`weanedSaleProductId` can move young
  stock to a `lamb` product lot, but there is no lamb cohort with independent state.
- Wool contamination does not spread to other lots; there is no wool-store vector.
- No runtime probe: propagation rates above are source-derived.

Evidence class: source-verified (paths), committed-artifact (herd-detail caps).
