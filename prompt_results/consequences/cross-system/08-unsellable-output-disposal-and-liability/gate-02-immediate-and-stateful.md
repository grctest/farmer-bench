# Gate 2 — Immediate and stateful

The first effect changes persisted grade/hold/withdrawal/waste/policy/inventory state that disposal and sale gates read. Evidence class: **source-verified**.

## Trace tuples

### U-COND contaminated egg lot

| Field | Value |
|---|---|
| Public tool / schema | `dispose_contaminated_eggs` (`lotId`); contamination itself is stamped by collection/Night |
| Registration | species-husbandry tool group |
| Handler | `src/farmbench/tools/registry/species-husbandry.ts` |
| Engine mutation | `eggContaminationPct` on `storageQuality` (or lot field); the tool removes the lot |
| Night caller | `floorEggNightPatch` ages floor eggs into contamination |
| Persisted state | clamped 0..1 share |
| Observation / alert | `FLOOR_EGG_DEGRADED`, `contaminatedEggLots` via `get_species_status` |
| Recovery | `dispose_contaminated_eggs` at 2,500 c, once-keyed |
| Gate | `lotGradeHoldQuarantineBlock` refuses any positive share; `EGG_LOT_CONTAMINATION_REFUSAL_SHARE` is 0 |
| Ledger / NAV | losses debit / cash credit 2,500 c; the lot leaves inventory |
| Exact symbol | `src/farmbench/engine/food-safety.ts#disposeContaminatedEggs` |

### U-EXP expired finished good

| Field | Value |
|---|---|
| Public tool | `dispose_expired_finished_good` (`lotId`) |
| Handler | `value-added-processing.ts#disposeExpiredFinishedGood`, `postharvest.ts#disposeExpiredGradedLot` |
| Engine mutation | expiry stamp and one shelf-life haircut by `advanceProcessingNight`, then removal and write-off |
| Persisted state | lot shelf life, batch output record |
| Recovery | disposal posts `LOT_DISPOSAL_COST_CENTS`, removes the lot and frees batch capacity |
| Gate | `gradedLotSaleGate` / `finishedGoodSaleGate` return `EXPIRED_PRODUCT` |
| Exact symbol | `src/farmbench/engine/value-added-processing.ts#disposeExpiredFinishedGood` |

### U-DEAD dead stock

| Field | Value |
|---|---|
| Public tool | `manage_predation action:dispose` (`herdId`, `method`) |
| Handler | `predation.ts#chooseDisposalMethod` |
| Engine mutation | cash debit (render 1,800 / compost 400 / bury 600 c), one `dispose` care task, `disposalMethod` stamp |
| Night caller | `advancePredationNight` publishes the dead-stock overdue notice from `deadStockDisposalGate` |
| Persisted state | death movement rows, care `recentTasks`, `predation.disposalMethod` |
| Observation / alert | `DEAD_STOCK_OVERDUE` notice with `manage_predation` enabling tool |
| Recovery | paid disposal (one carcass per task) |
| Gate | attractant `1 + min(0.5, uncollected × 0.1)`; disease intro multiplier reads the method |
| Ledger / NAV | veterinary expense debit / cash credit; no asset created |
| Exact symbol | `predation.ts#DISPOSAL_METHODS`, `#uncollectedCarcassCount`, `#predationIntroductionMultiplier` |

### U-SPILL reportable spill

| Field | Value |
|---|---|
| Public tool | `contain_spill`, `collect_waste` (operations domain) |
| Engine mutation | spill record `quantity`, `containedAt` stamp |
| Night caller | `advanceWasteNightTick` posts the capped liability + notices |
| Persisted state | `extendedSystems.waste.spills[]`, `programsState.applications` stamps |
| Observation | `SPILL_PENALTY` + `COMMUNITY_COMPLAINT` notices, `contain_spill` enabling tool |
| Recovery | contain within `SPILL_RESPONSE_HOURS` (24 h) |
| Gate | `spillReportable` at threshold 1 |
| Ledger / NAV | fines debit / cash credit, capped by `WASTE_NIGHT_LIABILITY_CAP_CENTS` |
| Exact symbol | `waste-system.ts#advanceWasteNightTick`, `#wasteNightLiabilityAccrualCents` |

### U-INS insurance loss

| Field | Value |
|---|---|
| Public tool | `report_crop_loss`, `claim_non_crop_loss`, `appeal_insurance_denial` |
| Engine mutation | notice and adjuster hold day, documents-complete flags, claim year |
| Persisted state | `insurance.policies[]` claim fields |
| Observation | `CLAIM_LATE` / `INSURANCE_CLAIM_FILED` codes |
| Recovery | complete documents, appeal within 60 days |
| Gate | `claimNoticeMet`, `coinsurancePenaltyFactor`, `cropClaimReadiness` |
| Ledger / NAV | capped indemnity, once per `preventedPlantingPaidKey` |
| Exact symbol | `insurance-engine.ts#indemnityCentsFromPolicy`, `non-crop-insurance.ts#claimPayoutCents` |

## Verdict

Gate 2 passes: every unsound state is a persisted stamp read by a named gate or Night pass, and each recovery is a registered action.
