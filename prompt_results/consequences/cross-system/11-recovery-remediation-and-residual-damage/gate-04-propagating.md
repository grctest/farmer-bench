# Gate 4 - Propagating

**Verdict: PASS**

**Evidence class: source-verified.**

Recovery and residual damage reach sibling lots, herd cohorts, other machines, fields, buyers, insurance markers and NAV through real callers, not through a report-only projection.

## Trace tuple

| Entity path | Trigger | Propagation caller | Receiver | Persisted carrier | Source symbol | Evidence |
|---|---|---|---|---|---|---|
| Machine → field | unclean changeover with `uncleanOverride` | `applySprayWorkOrder` → `recordContamination` | field efficacy debit and the machine map | `contaminationByField`, `contaminationByMachine` | `src/farmbench/engine/crop-operations.ts#applySprayWorkOrder`; `src/farmbench/engine/sprayer-hygiene.ts#recordContamination` | source-verified |
| Machine → sibling machine | clean one sprayer | `cleanSprayer` recomputes the field debit from the strongest remaining machine | another machine's field debit survives | `contaminationByMachine` | `src/farmbench/engine/sprayer-hygiene.ts#cleanSprayer` | source-verified |
| Herd → replacement herd | buy/replace while stamped | `migrateRetiredHerdStamps` re-keys withdrawal ownership and carries disease/quarantine/evasion/material vector | new herd id | `herd.treatments[].groupId`, `herd.disease`, `quarantineUntilDay` | `src/farmbench/tools/livestock/registry-livestock-sales.ts#migrateRetiredHerdStamps`; `src/farmbench/engine/livestock-movements.ts#migrateHerdHealthStamps` | source-verified |
| Herd → lot | weaning/sale | `weanedPremiumCentsFromLot` releases premium as units sell | finished/raw lot | `lot.weanedPremiumCents` | `src/farmbench/engine/livestock-value.ts#weanedPremiumCentsFromLot` | source-verified |
| Lot → every outlet | persisted grade/hold/quarantine/residue | `sharedOutletLotBlock` → `lotConsumptionBlock` | donation, neighbour sale, feed, slaughter, salvage, insurance, collateral | `lot.grade`, `lot.quarantined`, `lot.lotHoldUntilTick`, `lot.residueTestResult`, `lot.refusalReason` | `src/farmbench/engine/food-safety.ts#sharedOutletLotBlock`, `#lotConsumptionBlock` | source-verified |
| Lot → NAV | persisted residue result | `collectRawSums` → `environmentalQualityBreakdown` | holding and forced NAV buckets | `inventory[].residueTestResult` | `src/farmbench/engine/scoring.ts#environmentalQualityBreakdown` | source-verified |
| Bin → co-stored mates | warm wet lot | `applyCoStoredRiskIndexesNight` → `coStoredMycotoxinRisk` | mate grade at every grain outlet | `coStoredMateRiskIndexes` | `src/farmbench/engine/drying.ts#applyCoStoredRiskIndexesNight`, `#effectiveGradeForLot` | source-verified |
| Sale → buyer standing | missed delivery / residue fine | `applyDeliveryWindowMisses`; residue rejection (`buyerStanding - 10`) | counterparty score used by price and terms | `extendedSystems.marketSalePaths.counterpartyStanding` | `src/farmbench/engine/market-system.ts#applyDeliveryWindowMisses`; `src/farmbench/tools/livestock/registry-livestock-sales.ts` residue branch | source-verified |
| Sale → standing once | elevator settlement | `applyReputationTermsToSettlement` once on the ticket price | buyer terms multiplier | settlement ticket | `src/farmbench/engine/elevator.ts#applyReputationTermsToSettlement`, `#elevatorSettlementWithReputation` | source-verified |
| Apiary residue → all honey outlets | forced treatment with honey | `apiarySaleBlocked` | spot, neighbour, contract honey | `apiary[].colony.chemicalResidueViolation`, `honeyWithdrawalUntilTick` | `src/farmbench/engine/food-safety.ts#apiarySaleBlocked` | source-verified |
| Insurance marker | prevented planting filed | `preventedPlantingClaimKey`/`#preventedPlantingPaidKey` | scheduled indemnity and later settlements | `programsState.funds` | `src/farmbench/engine/insurance-engine.ts#preventedPlantingPaidKey` | source-verified |

## Verdict detail

- The cross-entity case required by the prompt is real: cleaning one sprayer cannot erase another machine's field debit because `cleanSprayer` recomputes `contaminationByField` from the remaining machine entries (`src/farmbench/engine/sprayer-hygiene.ts#cleanSprayer`).
- Replacement carrying prior loss is real: a new herd receives outstanding withdrawal courses, quarantine and disease stamps (`migrateRetiredHerdStamps`).
- One propagation is a defect: a residue-failed raw lot's stamp does not reach the processed output (H-02), so the failure stops propagating at the processing line instead of following the lot.
- NAV receives the residue bucket once per persisted lot result, clamped, in both bases (`environmentalQuality` haircut 0 keeps only write-downs in the forced basis).
