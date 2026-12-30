# Gate 7 — Recoverable at real cost

**Verdict: Pass** (source-verified)

| Recovery | Public action | Cost / bound | Residual damage | Symbol |
|---|---|---|---|---|
| Re-dry wet barley | `manage_storage { action: 'dry_batch' }` | `planDryerBatch` / `dryerBatchFuelGallons` (fuel), `DRYER_FUEL_GALLONS_PER_BU_PER_POINT`, `MAX_DRYER_BUSHELS_PER_CALL` 5,000 bu; dry-factor conserving (`out = qty × (100−m)/(100−target)`); once-key `dryerBatchOnceKey` | heat damage from `cropHeatDamageShare` above ceiling; `advanceStoredCropQuality` germination decay is not restored | `drying.ts#planDryerBatch`, `#dryerBatchFuelGallons`, `#dryGrainLot` |
| Aeration | `manage_storage { action: 'aerate' }` | aeration equilibrium can only lower moisture; `AERATION_EQUILIBRIUM_VALID_DAYS` expiry; no free re-hydration | `expireAerationEquilibria` retires stale stamps | `drying.ts#aerationEquilibriumMoisturePct`, `storage-logistics.ts#expireAerationEquilibria` |
| Set dryer temp | `manage_storage { action: 'set_drying_temp' }` | capped at `maxDryingAirTempCForCrop` = 60 °C for barley (not 43 — F7) | above-ceiling air damages grain (heat share) | `drying.ts#effectiveDryingAirTempC` |
| Segregate a wet lot | `manage_storage` move / isolate | `CO_STORAGE_ISOLATION_COST_CENTS`; clears `coStoredMateRiskIndexes` | existing neighbours keep their accrued risk | `drying.ts#clearCoStorageStamps` |
| Regrade to feed | any grain outlet (`sell_spot` / `settle_elevator` / `food_hub`) | lower realized price (`feed` 0.12 grade haircut + docks; malting premium not paid) | grade and germination persist | `market-sale-paths.ts#settledLotPriceCents` |
| Contract fallback | `settle_elevator` / `settle_specialty_contract` | `CONTRACT_FALLBACK_FACTOR` 0.8 for unsigned contract-gated crops; malting claim `MALTING_SPEC_REQUIRED` without a protein spec | no premium restoration | `timing-curves.ts#contractSettlementMode`, `specialty-contracts.ts#maltingContractClaimStatus` |
| Replant | `plant_field` (replant flag) | seed cost and `provisionalCropSeedCostCents`; `replantEconomics` recommendation | prior stand quality and shatter are lost | `timing-curves.ts#replantTriggered`, `#replantEconomics` |
| Terminate failed stand | `terminate_crop` | no `fieldHistory` yield row (F4) | stand gone; no legacy marker for barley | `crop-completion.ts` (`terminate_crop` branch) |

All paid actions are charged once (once keys or a persisted stamp) and none restores malting premium for free: germination decay after overheating/wet holding is irreversible (`advanceStoredCropQuality`), and drying only moves moisture to target while preserving the `heatDamageApplied` stamp.

The main caveat is F7: the malting barley drying ceiling is the generic 60 °C, so the "correct" 43 °C malting drying practice is not enforced (and the malting note is not surfaced as a limit).
