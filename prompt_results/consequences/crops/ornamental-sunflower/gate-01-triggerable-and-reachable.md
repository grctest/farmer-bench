# Gate 1 — Triggerable and reachable (`sunflower_flowers`)

Verdict: **Pass** (source-verified; runtime not re-probed).

Every omission, delay, unpollinated bloom, mistimed cut, warm hold and bypass named by the
prompt is reachable from a registered public tool or the Night tick, not only from a helper.
Two caveats are carried: the `hold_flowers` recovery hint resolves to a tool that refuses
flower lots (F4), and the zoned cut path skips the whole-field cooler gate (F2).

## Trace tuple

- **Public tool/action and schema.** `plant_field`, `harvest_field` / `create_harvest_work_order`,
  `manage_bees`, `irrigate_field`, `fertilize` (`fertilize_soil`), `manage_storage`
  (`action: hold_flowers`), `settle_florist_demand`, `sell_direct` (`florist_direct`,
  `flower_cull`), `sell_product` (redirects raw crop lots), `build_structure`
  (`structureKind: flower_cooler`), `repair_structure`, `get_flower_enterprise_budget`,
  `get_field_status`, `get_inventory`, `get_notices`, `end_day`/`end_phase`.
  Tools are registered through `src/farmbench/tools/registry.ts#TOOL_REGISTRY` and filtered
  by `#availableToolsForState`.
- **Registration/availability predicate.** `availableToolsForState` gates by phase and domain
  prerequisites; `settle_florist_demand` is phase `M/A/E` and always registered;
  `hold_flowers` is an action of `manage_storage` (order 25, `M/A/E`); `hold_produce` is a
  separate order-26.6 tool. The apiary/livestock mutation surface appears only once the
  apiary domain exists (`hasDomain`), so `manage_bees` needs a hive/colony or rental path.
- **Handler.** `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries`,
  `src/farmbench/tools/registry-work-order-harvest.ts#createHarvestWorkOrder` /
  `#createZonedHarvestWorkOrder`, `src/farmbench/tools/registry/storage.ts#storageToolEntries`
  (`#holdFlowers`), `src/farmbench/tools/registry/diversification.ts#diversificationToolEntries`
  (`settle_florist_demand`), `src/farmbench/tools/registry/market-channels.ts#marketChannelsToolEntries`.
- **Engine mutation.** `src/farmbench/engine/crop-completion.ts#applyFlowerHarvestCompletion`
  (bunch lot, cut counter, stand reset/clear, harvest summary, cut labour),
  `src/farmbench/engine/crop-zone-commit.ts#applyZoneDECommit` (zoned cut),
  `src/farmbench/engine/flower-enterprise.ts#settleFloristDemand`, `#disposeFlowerLot`,
  `src/farmbench/tools/registry/storage.ts#holdFlowers` (`storageStructureId`, setpoints),
  `src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality`.
- **Scheduler/Night caller.** `src/farmbench/engine/scheduler/index.ts#runScheduler` completes
  harvest orders and calls `applyCropWorkOrderCompletion`; Night runs
  `advanceStoredCropQuality` from `src/farmbench/engine/agronomy.ts` (line 2196),
  `advanceFlowerEnterpriseNight` from `src/farmbench/engine/labor-system.ts:534`, and
  `postFlowerCoolerOperatingCost` from `src/farmbench/engine/market-system.ts:551`.
- **Persisted state.** `CropStand.flowerCutting` (`cutsThisYear`, `cycleStartYearIndex`,
  `cycleStartDay`, `windows`), stand `stage`/`gddAccrued`/`cumulativeQuality`;
  inventory lots (`grade`, `storageQuality.flowerQuality`, `storageStructureId`,
  `storedYearIndex/storedDay`); `extendedSystems.flowerCutLabour.postings`;
  `extendedSystems.flowerDemand.settlements`; structures and infrastructure assets; ledger.
- **Observation/alert.** Field status and `harvestExplainView` (`pollinationPct`,
  `yieldLimiters`), `get_flower_enterprise_budget` (`flowerEnterpriseBudget` /
  `flowerEnterpriseObservation`), `flowerCoolerAlerts` (`COOLER_FULL`, `COOLING_REQUIRED`),
  `FLOWER_EXPIRY_DEADLINE`/`FLOWER_EXPIRED`/`FLOWER_SETTLEMENT` Night notices, frost and
  flowering-heat alerts, planting-window deadlines.
- **Recovery action.** Hive placement/hire (`manage_bees`), irrigation, N, re-cut in the next
  window, `manage_storage action=hold_flowers`, `build_structure`/`repair_structure` for the
  cooler, paid cull exit (`disposeFlowerLot` through forced sale/donation/processing or the
  cull channel), reseed only on a failed stand.
- **Buyer/disposal gate.** `florist_direct` (a/b/c only, 2,400 bunches/day, 18 % premium),
  `flower_cull` (cull only, −60 %, 900/day), `settle_florist_demand` (annual cap, a/b/c),
  paid `disposeFlowerLot` at 25¢/bunch; bushel-only outlets refuse via
  `bushelOnlyLotBlock`/`NON_BUSHEL_LOT`.
- **Ledger/NAV settlement.** `postLedgerEntry` for cut labour, cooler build/operating cost,
  florist and direct sales, disposal losses; `flowerEnterpriseBudget` reads the same postings;
  NAV through `computeNav`/`rawNavSums` (inventory at `valueCents`, structures at resale basis).
- **Exact source symbols.** `flower-contract.ts#flowerHarvestReady`,
  `#flowerCutWindowAllows`, `#createFlowerCuttingState`; `phenology.ts#flowerStandHarvestReady`,
  `#flowerCutCycleForYear`; `crop-completion.ts#applyFlowerHarvestCompletion`;
  `crop-zones.ts#harvestZone`; `flower-enterprise.ts#settleFloristDemand`, `#disposeFlowerLot`.
- **Evidence class.** source-verified (`src/farmbench/**`); committed-artifact (`sunflower_flowers.json`,
  `tests/unit/flowers.test.ts`, `tests/flower-demand.test.ts`).

## Per-entity verdicts

| Sub-entity | Immediate damage | Delayed degradation | Propagation | Persistence | Observation | Paid recovery | Valuation/refusal | Settlement |
|---|---|---|---|---|---|---|---|---|
| Crop `sunflower_flowers` | Yes — planting opens a stand and history seam | Yes — GDD/stress are tick-driven | Yes — hive and rotation paths reach it | Partial — history written only at final cut | Yes — status/budget/heat/frost | Yes — hive, water, N | Yes — bunch-only | Yes — harvest summary |
| Stand on a field | Yes — cut counter persists on each cut | Yes — per-cut GDD and window delay | Yes — shared crew/capacity | Partial — allowance renews at rollover (F11) | Yes — stage/window/cut count | Yes — next window, reseed | Yes — remaining-cuts NAV | Yes — one labour posting per key |
| Bunch lot | Yes — grade/vase life stamped at mint | Yes — nightly monotone decay | Partial — shared cooler, no flower contagion | Yes — grade/vase life held on lot | Yes — expiry notices | Yes — re-cool; no free regrade | Partial — cull leftover keeps value (F7) | Yes — once per settlement |
| Rotation/florist outlet | Yes — settlement record | Yes — cap exhaustion | Partial — sclerotinia shared at planting only (F6) | Yes — settlement keys retained | Yes — headroom in budget | Yes — other channel/disposal | Yes — cap, cull exclusion, no bushel alias | Yes — `${year}:${crop}:${day}` key |

## Reachability notes

- Whole-field cut: `harvest_field` → `flowerStandHarvestReady` → `applyFlowerHarvestCompletion`.
  A cut booked in-window is re-gated at completion, so a closed window or exhausted cycle throws
  instead of settling (`crop-completion.ts:1402-1412`).
- Zoned cut: `create_harvest_work_order` on a zoned field → `createZonedHarvestWorkOrder` →
  `applyZoneDECommit` (no `flowerCoolingGate` in that branch).
- Warm hold: `manage_storage action=hold_flowers` is optional; skip it and the Night decay pass
  still ages the lot (`advanceStoredCropQuality`), because the harvest stamp already carries
  cooler setpoints. Cooler failure is reachable through `structuresWearNight` and asset inspection.
- Bypass: `sell_direct` to `florist_direct`/`flower_cull`, `settle_florist_demand`, donation,
  processing, forced sale and oilseed conversion are all reachable; see Gate 8 for refusals.
