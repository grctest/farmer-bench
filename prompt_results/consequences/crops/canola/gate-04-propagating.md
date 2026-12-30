# Gate 4 — Propagating — canola

Run identity: seed `1`, ruleset `standard`, observability `full`, livestock detail `herd`, perturbation `baseline`, difficulty `standard`, stance `pragmatist`, horizon 365 days (year-boundary at 730). Evidence: **source-verified**; no runtime probe.

**Verdict: Partial (source-verified).**

## Trace tuple

| Field | Evidence |
|---|---|
| Public tool/action and schema | `manage_bees` (hive placement/contract), `plant_field`, `spray_field`, `harvest_field`, `manage_storage`, `sell_spot`, `settle_elevator`, `sell_specialty_ip`. |
| Registration and availability predicate | `TOOL_REGISTRY`; `manage_bees` `M/A/E`; `sell_specialty_ip` in `specialtyMarketToolEntries`. |
| Handler | `canonicalPollinationFactor`; `rentedHivesForField`; `activePollinationContractColonyIds`; `fieldDiseasePressureFromState`; `rotationPathogenPressure`; `binMixingSpreadPct`; `specialtyIdentityGates`; `settledLotPriceCents`. |
| Engine mutation | Hive contracts in `state.apiaryContracts`; apiary colonies; `field.fieldHistory`; `field.weedSeedbank`; `stand.infectionPressure`; `lot.storageQuality`/`storageStructureId`; `field.specialtyIdentity`. |
| Scheduler/Night caller | `runTick` agronomy tick (pollination, infection pressure, weed seedbank); `bees.ts` apiary daily; `market-system.ts` Night (bin mixing, co-stored risk, storage); `scheduler/index.ts` work-order completion. |
| Persisted state | `state.apiary`, `state.apiaryContracts`, `field.fieldHistory`, `field.weedSeedbank`, `stand.infectionPressure`, `lot.storageStructureId`, `lot.storageQuality`, `lot.specialtyIdentity`, `field.specialtyIdentity`, `state.neighbours`. |
| Observation/alert | `field.pollinationPlan` (`get_field_status`), `crop:infection`, `crop:head_rot` (not canola), `storage:aeration`, `SILO_HEATING`, `bloomSprayHiveRisk` on `get_spray_stop_status`/field view; `field:unharvested` is only for the published markers (not canola — see F2). |
| Recovery action | Hive contract/placement; `spray_field`; `sample_lot` + `file_specialty_document`; `manage_storage` `move`; `terminate_crop`; replant. |
| Buyer/disposal gate | `settledLotPriceCents`; `specialtyIdentityGates`; `market-system.ts` graded-lot block; `byproductSaleGate`; `lienSaleGuard`. |
| Ledger/NAV settlement | `postLedgerEntry`; `computeNav`; `assertStateInvariants`. |
| Exact source symbols | `CROP_POLLINATION.canola`, `pollinationFactor`, `requiredHivesPerAcre`, `pollinationHiveDeficit`, `rentedHivesForField`, `activePollinationContractColonyIds`; `fieldDiseasePressureFromState`, `ROTATION_PATHOGEN_HOST_GROUPS.canola='sclerotinia'`, `ROTATION_INTERVAL_YEARS.canola=2`, `DISEASE_PRESSURE_CROP_IDS.has('canola')`; `binMixingSpoilageShare`, `binMixingSpreadPct`, `applyCoStoredRiskIndexesNight`; `specialtyIdentityGates`, `identityPreservedSettlementCents`, `specialtyProgrammePremiumCentsPerBu`. |
| Evidence class | source-verified; committed-artifact (`grain-handling.json`, `canola.json`, `specialty-contracts.ts`). |

## Propagating paths (source-verified)

1. **Hives and pollination**: the apiary is shared (`effectiveHives(state.apiary, foragingColonyIds)`), `rentedHivesForField` reads `apiaryContracts`; one colony's placement/contract changes the flowering canola `pollinationFactor` (range 0.925–1.075) and the harvest `harvestPollinationValueFactor`. A bloom insecticide with foraging colonies trips `bloomSprayHiveRisk` and `harvestBeeHazardFactor` (bee-hazard loss) — coupling via hives is real.
2. **Rotation and pathogen pressure**: `ROTATION_PATHOGEN_HOST_GROUPS.canola='sclerotinia'` puts canola in a shared host group with sunflower/dry_bean; `ROTATION_INTERVAL_YEARS.canola=2`; `rotationPathogenPressure` computes pressure from `fieldHistory` and `rotationQualityCreditEligibleSuccessor('canola')` suppresses only the +2% legume bonus. The canola can propagate sclerotinia pressure into a following sunflower/dry_bean rotation through the shared host group, but **canola's own harvest disease settlement is not wired** (F1) so the canola-side consequence is partial.
3. **Weed seedbank**: `advanceWeedSeedbank` and `mechanicalSeedbankAfter` persist `field.weedSeedbank`; `soilMemoryYieldFactor` prices it next season through `weed` (`1 − 0.15 × seedbank`) and `weedStageFromSeedbank` feeds scouting. This is a real cross-season propagation path for canola fields.
4. **Shared machines and headers**: `combineLossFromSettings`, `headerMismatchOutcome`, `rockIngestionOutcome` apply to canola (`COMBINE_HARVEST_CROPS` includes `canola`); a mismatch/setting error raises combine loss and rotor repair, which is shared through `state.machinery` and fuel/wear.
5. **Bins and co-storage**: `binMixingSpoilageShare` and `applyCoStoredRiskIndexesNight` couple a damp/small-seed canola lot to other lots in the same bin; `siloHeatingRisk` and the storage shrink ledger propagate to neighbour lots in the bin.
6. **Buyers**: an off-type/damp canola lot that fails `specialtyIdentityGates` settles at the commodity quote / failed-lot price; the `canola_oil` programme is binned with `requiresStewardshipAudit:true` — the identity gates are persisted on field/lot, not caller-supplied.

## Limitation

- No canola pest/disease profile means neighbour-field `infectionPressure` propagation for sclerotinia never starts from the canola side (F1). The shared host-group pressure shows up in rotation quality, but canola's live pest/disease leaf-wetness infection path is `0`.
- No unharvested canola carry-over marker means the unharvested stand does not propagate into the next season's fitness (F2).

## Regression pair

- **Positive:** a canola field in the shared sclerotinia host group after sunflower raises next-year sunflower/dry-bean `rotationPathogenPressure` through `fieldHistory` and `ROTATION_PATHOGEN_HOST_GROUPS`.
- **Negative:** planting canola after soybean does not add the +2% quality bonus; `rotationQualityCreditEligibleSuccessor('canola') === false` at the live `refinedRotationQualityFactor` and `legumePredecessorQualityCredit` call sites.
