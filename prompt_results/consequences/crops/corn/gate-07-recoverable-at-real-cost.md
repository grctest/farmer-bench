# Gate 7 — Recoverable at real cost

Re-verified 2026-12-29 against current source (unchanged since the 2026-12-28 prior audit).

Verdict: **Pass.** Corn damage is recoverable through paid, bounded, live tools:
replant, corrective spray, irrigation, drying/aeration, bin prep/baiting,
isolation, cleanup and disposal. Each action charges real cash/labour/fuel and
leaves residual damage; no free full-value restoration exists.

Run identity: seed `1`, ruleset `standard`, canonical `standard` opening, full
observability, herd detail, baseline perturbation, standard difficulty,
pragmatist stance, 365-day horizon. Evidence class `source-verified`; no runtime
probe.

## Trace tuple

| Field | Live evidence |
|---|---|
| Public tool/action and schema | `plant_field {replant:true}`; `scout_field`; `spray_field`; `irrigate_field`; `fertilise_field`; `manage_storage {action: 'dry'|'dry_batch'|'aerate'|'prep_bin'|'bait'|'clean_bin'|'move'|'set_drying_temp'|'assign_bin_observer'}`; `store_grain`; `terminate_crop`; `donate`. |
| Registration / availability | All live in `TOOL_REGISTRY`; `spray_field`/`irrigate_field`/`fertilise_field` `M/A/E`; `plant_field` `'*'`; `manage_storage` `M/A/E`. |
| Handler | `fieldWorkToolEntries`; `storageToolEntries`; `registry-work-order-planting.ts#createPlantingWorkOrder` (replant economics); `registry/community.ts#donate`. |
| Engine mutation | Replant creates a fresh stand at the current date with a new seed charge; `replantEconomics`/`replantTriggered`; `applySprayWorkOrder` reduces pest/weed pressure; `dryGrainLot`/`aerateGrainLot` change lot moisture/grade; `prepBin`/`baitStoragePests` lower the spoilage multiplier; `cleanStorageStructure` removes dust/combustion risk; `applySprayDriftComplaints` charges neighbours. |
| Scheduler / Night caller | `runSchedulerTick` completion; `market-system.ts` Night pass calls `advanceWetHoldingClocks`, `grainNightShrinkLoss`, `aerateGrainLot`, `siloHeatingRisk`; `createAgronomySystem` handles irrigation and soil. |
| Persisted state | New `cropStand`; `workOrders`; lot moisture/grade/`storageQuality`; `storageStructure` prep/baited stamps; `dryingBatches`; `ledger`; `cashCents`; `notices`. |
| Observation / alert | `crop:crust`, `crop:standing_shatter`, `crop:infection`, `crop:spray_window`, `storage:aeration:<lot>`, `NOTICE-SILO-HEATING`, `NOTICE-WET-LIMIT`; alerts name `manage_storage`/`spray_field`/`get_replant_advice`. |
| Recovery action | The table below records each action and its posted cost. |
| Buyer / disposal gate | `donate` and disposal paths write off refused lots; `sell_spot`/`settle_elevator` prices the recovered lot from state; `storagePestBuyerGate` refuses contaminated lots. |
| Ledger / NAV settlement | `postLedgerEntry`: `seed`/`cash`, `crop_protection`/`cash`, `repairs`/`cash`, `storage`/`cash`, `losses` on disposal; NAV follows `computeNav`. |
| Exact source symbol | `src/farmbench/engine/timing-curves.ts#replantEconomics`, `#replantTriggered`; `src/farmbench/engine/crop-completion.ts#applyPlantCompletion`; `src/farmbench/engine/crop-operations.ts#applySprayWorkOrder`; `src/farmbench/engine/drying.ts#aerateGrainLot`, `#dryGrainLot`, `#dryerBatchOnceKey`, `#recordFinishedDryingBatch`; `src/farmbench/engine/storage-logistics.ts#baitStoragePests`, `#BIN_PREP_COST_CENTS`; `src/farmbench/engine/infrastructure-assets.ts#applyStorageExplosion`, `#cleanStorageStructure`; `src/farmbench/engine/ledger.ts#postLedgerEntry`. |
| Evidence class | `source-verified`. |

## Recovery action table (corn)

| Action | Tool | Cost / boundedness | Residual damage |
|---|---|---|---|
| Replant a failed/thin corn stand | `plant_field {replant:true}` (opt. `seed_units`, machine/operator) | Consumes seed inventory or books `seed`/`cash` at the engine's seed cost; `replantEconomics` requires remaining GDD; `replantTriggered` deadline day 145 / threshold 18,000 plants/ac. Fails or is uneconomic after the deadline. | Prior `plantingFitness`/frost exposure is gone, but the new stand starts with current soil N/water/compaction/seedbank; no refund of the first seed. |
| Corrective spray (disease/insect/weed) | `scout_field` → `spray_field` | Product consumed at label rate; requires operator certs; `sprayCoverageEfficacy` and `applySprayDriftComplaints` price setup/drift; `sprayResistanceDecision` may block a same-mode repeat. | Existing `infectionPressure`/damage remains; only future pressure is reduced. A label violation is persisted. |
| N correction | `get_corn_mrtn_n_rate_band` → `fertilise_field` | Fertilizer inventory consumed; `fertilizerNutrientApplication` applies only the retained fraction (timing/incorporation/leaching). | Previous N loss is not recovered; over-application raises burn risk and cost. |
| Water correction | `irrigate_field` | Requires a water right and pumping energy; `resolveIrrigationCallerInputs` echoes caller inputs. | Past ET deficit has already lowered `cumulativeQuality`; irrigation cannot restore it. |
| Wet-grain drying | `manage_storage` `dry` / `dry_batch` | `dryerBatchFuelGallons` × fuel cost + service (`DRYER_SERVICE_COST_CENTS`); `MAX_DRYER_BUSHELS_PER_CALL` 5,000 bu cap; heat damage if air >60 °C (35 °C for dry beans, not corn); `dryerBatchOnceKey` is replay-idempotent. | Drying removes moisture but cannot restore lost bushels or upgrade already-aged grade beyond `grainGradeAfterDrying`. |
| Aeration | `manage_storage` `aerate` | `AERATION_FAN_COST_CENTS_PER_HOUR = 120` per hour, capped at `AERATION_MAX_FAN_HOURS_PER_DAY = 24` per lot-day; requires in-service fan + bushel structure + handling profile; `withAerationMetadata` persists only if equilibrium is approached. | Lowers mycotoxin risk/grade only as far as equilibrium allows; a hot wet lot stays damaged. |
| Bin preparation / bait / clean | `manage_storage` `prep_bin` (2,500¢ + owner hours), `bait` (paid), `clean_bin` (cleanup fee) | `BIN_PREP_MULTIPLIER_PREPPED = 0.6`, `BAITED = 0.45`; `BIN_PREP_COST_CENTS = 2,500`; `cleanStorageStructure` charges a cleanup fee and clears dust/combustion risk once. | Spoilage already priced by prior Nights remains; a re-prep only affects future Nights. |
| Isolate a wet co-stored lot | `manage_storage` `move` | `CO_STORAGE_ISOLATION_COST_CENTS = 500` once per lot/day; `transferGrainLot` enforces destination capacity and handling class. | Contagion already passed to mates is not reversed; only future uplift stops. |
| Terminate a failed/unharvestable stand | `terminate_crop` | Work order requires machine/operator; clears `cropStand`. | `terminate_crop` writes **no** field-history row; for corn the unharvested season leaves no marker (F1). |
| Refused/damaged lot disposal | `donate` / `dispose_expired_finished_good` for processed goods | `donate` writes inventory to zero with no cash; daily intake cap; `lotSettlementGuard` blocks held/pledged lots. | No sale revenue; any lost value is booked as loss/inventory write-down. |

## Once-only and bounded evidence

- `dryerBatchOnceKey` and `recordFinishedDryingBatch` prevent a replayed `dry_batch`
  from double-charging fuel/service; `AERATION_MAX_FAN_HOURS_PER_DAY` plus the
  lot-stamped `lastAerationAir` prevent a repeat call from minting a second dry
  fan charge.
- `baitStoragePests` returns `baited:false` when already baited; `cleanStorageStructure`
  refuses when no asset or when the fee exceeds cash.
- The `plant_field` seed settlement stamps `seedSettled` on dispatch, so a
  duplicate completion cannot double-book seed.
- `replantEconomics` (source-derived from GDD remaining, expected yield, price and
  cost) can return `abandon`; the implementation does not force a free replant.

## Residual / failure notes

- If a stand is killed by frost after a late planting, the full seed cost of the
  first stand is sunk; a replant is only allowed through `replant:true` and is
  charged again. This is correct consequential behaviour.
- `terminate_crop` is the only exit for an unharvested corn stand; because it
  writes no history/marker (F1), the recovery erases the unharvested carryover.
- No recovery restores `cumulativeQuality` or `biologicalYieldPerAcre` after a
  stress event; `growingCropValueCents` also fails to account for `shatterPct` (F3).
