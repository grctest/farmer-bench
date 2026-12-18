# Gate 1 — Triggerable and reachable (oats)

**Gate requirement:** a public plant/harvest/spray/store order or Night path
reaches each omission; the bu/ac seed path must be reachable on plant and
replant.

Identity: default audit identity (seed `1`, `standard`, `full`/`herd`,
`baseline`, `standard`, `pragmatist`, 365-day horizon; `realism_v1` for
cool-site/wet-harvest seams). Runtime not re-probed.

## Trace tuples

### T1.1 Plant oats in-window or into a cold/late seedbed

| Field | Evidence |
|---|---|
| Public tool/action and schema | `plant_field` (`field_work`, order 11, phase `*`), args include `fieldId`, `cropId`, `seedUnits`, optional `seedLotId`, `frostOverride`, `trafficOverride`, zone scope `zoneId`/`zones[]` `[source-verified: src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries]` |
| Registration and availability predicate | Registered in `fieldWorkToolEntries`; `availableToolsForState` narrows by phase and farm state; no oats-specific gate `[source-verified: src/farmbench/tools/registry.ts#TOOL_REGISTRY, #availableToolsForState]` |
| Handler | `createPlantingWorkOrder` → zoned `createZonedPlantingWorkOrder` when the field has zones `[source-verified: src/farmbench/tools/registry-work-order-planting.ts:661, :1800]` |
| Engine mutation | Creates a `plant` work order carrying `WorkOrderEffectData{kind:'plant_crop', seedUnits, seedUnit:'bu/ac', populationFactor, seedQuality, frostStandFailed?}`; completion calls `applyPlantCompletion` and writes a `CropStand` `[source-verified: src/farmbench/engine/crop-completion.ts:784, src/farmbench/engine/scheduler/work-orders.ts#WorkOrderEffectData]` |
| Scheduler/Night caller | `runScheduler` binds resources, settles seed once at dispatch (`seedSettled`), progresses the order; Night also runs `runNightAutomations` `[source-verified: src/farmbench/engine/scheduler/index.ts:1440-1504, :2688]` |
| Persisted state | Work order + `CropStand` on the field; seed inventory/expense; `seedSettled` stamp `[source-verified: src/farmbench/engine/input-market.ts#consumeSeedInventoryForPlantOrder, src/farmbench/tools/registry-work-order-planting.ts#markPlantingSeedSettled]` |
| Observation/alert | `cold_seedbed:<C>` warning when soil temp is below the 4 °C oats gate; frost-gate warning/override requirement; `outside_catalog_window` warning after Apr 25; planting-window deadline with `enablingTool: plant_field` `[source-verified: src/farmbench/tools/registry-work-order-planting.ts:1447-1462, src/farmbench/tools/work-order-planning.ts:267-289, :306-337]` |
| Recovery action | Wait for warmth, use `frostOverride`, re-plant after failure `[source-verified: same]` |
| Buyer/disposal gate | None at planting |
| Ledger/NAV settlement | Seed debit to `seed`, credit `cash` or `inventory`; growing stand enters NAV via `growingCropValueCents` `[source-verified: src/farmbench/tools/registry-work-order-planting.ts#postPlantingSeedExpense, src/farmbench/engine/crop-valuation.ts:42]` |
| Evidence class | source-verified |

### T1.2 Seed at 2.5 bu/ac on plant

- `oats.json` declares one seed rate `{quantity: 2.5, unit: 'bu/ac'}` and a
  0.85 typical final-stand fraction `[committed-artifact:
  src/farmbench/catalog/data/crops/oats.json]`.
- `effectivePlantingSeedRate` returns that single row unchanged
  `[source-verified: src/farmbench/engine/crop-completion.ts:742-758]`.
- `seedUnits = seedRate.quantity × acres`; the seed is consumed in **bushels**
  from `seed-oats` lots (unit `bu`) or priced by `provisionalCropSeedCostCents`
  `[source-verified: src/farmbench/tools/registry-work-order-planting.ts:968-991,
  :1121-1140; src/farmbench/catalog/data/products/seed.json#seed-oats]`.
- Population conversion uses the 32 lb/bu basis:
  `2.5 × 32 × 15,500 = 1,240,000 seeds/ac`; final stand `1,054,000`
  `[source-verified: src/farmbench/catalog/seed-populations.ts:89-98,
  :203-221; src/farmbench/engine/timing-curves.ts:497-503]`.
- **Caveat (F8):** `seedUnits` must be a whole number, and the caller must pass
  it explicitly (`numberArg` defaults to 0). At 40 acres, 100 bu is integral;
  on fractional-acre zones the default `2.5 × acres` is usually fractional and
  is refused with `seedUnits must be a whole-number quantity`
  `[source-verified: src/farmbench/tools/registry-work-order-planting.ts:974-991,
  :2024-2039; src/farmbench/tools/registry-types.ts#numberArg]`.

### T1.3 Seed on replant

- A failed or `replantRecommended` stand accepts `replant: true`; the same
  `createPlantingWorkOrder` path prices and charges a fresh seed amount, and a
  second order id cannot reuse the `seedSettled` stamp
  `[source-verified: src/farmbench/tools/registry-work-order-planting.ts:841-885,
  :1430-1585; src/farmbench/engine/scheduler/index.ts:1440-1504]`.
- `get_replant_advice` is the enabling read for the decision
  `[source-verified: src/farmbench/tools/registry/observability.ts:2734]`.

### T1.4 Harvest, late harvest, never harvest

- `harvest_field` (`field_work`, order 18, phase `*`) creates a harvest
  order; `harvestHorizonDaysForCrop('oats')` is 365 and the catalog window is
  Jul 5–25 with `year_offset 0` `[source-verified:
  src/farmbench/tools/registry/field-work.ts:646-649;
  src/farmbench/tools/registry-work-order-harvest.ts:195-200;
  committed-artifact: src/farmbench/catalog/data/crops/oats.json]`.
- A harvest day outside the window is warned, not refused
  `[source-verified: src/farmbench/tools/registry-work-order-harvest.ts:625;
  src/farmbench/tools/work-order-planning.ts:267-289]`.
- Never harvesting leaves the `CropStand` on the field; there is no year-end
  sweep that clears it (`advancePhase` rolls the calendar only)
  `[source-verified: src/farmbench/engine/clock.ts:99-131]`.

### T1.5 Spray / skip scouting

- `spray_field` (`field_work`, order 15, phase `M/A/E`) is registered and
  reachable `[source-verified: src/farmbench/tools/registry/field-work.ts:370-381]`.
- For a crop with no pest profile the scouting prerequisite is skipped
  `[source-verified: lat.md/crops.md:15 (describing
  src/farmbench/tools/registry/field-work-resistance.ts#sprayThresholdBlock)]`.
- **Oats has no entry in `PEST_PROFILES`**, so the disease consequence of a
  skipped scout cannot be reached for oats (see F1)
  `[source-verified: src/farmbench/engine/pests.ts:339-507]`.

### T1.6 Store wet oats, dry, aerate

- `manage_storage` (`storage`, order 25, phase `M/A/E`) exposes
  `store`, `dry_batch`, `aerate`, `prep_bin`, `bait`, `move`, `enter_bin`
  `[source-verified: src/farmbench/tools/registry/storage.ts:2104-2120,
  :2346-2412]`.
- Night storage/grade path runs in `createMarketSystem` on the `night` phase
  `[source-verified: src/farmbench/engine/market-system.ts:526-755]`.

### T1.7 Nurse crop with no harvest

- `plant_intercrop` / `terminate_intercrop` (`field_work`, orders 151/153,
  phase `M/A/E`) are registered, and `oats_nurse` is a published companion
  profile `[source-verified: src/farmbench/tools/registry/intercropping.ts:
  26-29, :89-92; src/farmbench/engine/intercropping.ts:62-68]`.
- Termination banks N and residue only; it mints no grain or straw lot
  `[source-verified: src/farmbench/engine/intercropping.ts:427-475]`.
- **Caveat (F7):** the tool text says `oats-nurse` while the registered id is
  `oats_nurse` `[source-verified:
  src/farmbench/tools/registry/intercropping.ts:31]`.

## Verdict

**Pass for reachability, with caveats.** Every audited omission has a public
order or Night path that reaches it, and the 2.5 bu/ac seed path is reachable on
both plant and replant. The two caveats are agent friction, not dead paths:
fractional-acre zone seeding needs an explicit integer `seedUnits` (F8), and the
nurse-crop id in the description does not match the registry (F7). The
pest/disease omission is *reachable* (a spray can be skipped) but its
consequence is not implemented for oats (F1, Gate 4/6).
