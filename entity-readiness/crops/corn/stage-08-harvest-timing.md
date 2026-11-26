# Stage 8 — Harvest timing: right, too early, too late

Persona: seed `3`, ruleset `standard`, opening `standard`, horizon 365 d. Runtime not re-probed.

**Stage verdict: Partially functional (technical, source-verified).** Field moisture,
drydown, moisture-coupled loss, shatter/lodging and the published drydown forecast are
live and visible; the specifically named `foragePriceFactor` is unwired (F-CORN-02) and
early-cut forage has no priced premium.

## Evidence matrix

| Claim | Class | Source |
|---|---|---|
| Harvest window Sep 20 – Nov 10; typical 20–28%; ideal 15–20%; safe 13–15% | S | `catalog/data/crops/corn.json:45-58`; `catalog/data/grain-handling.json` corn profile |
| `estimateFieldHarvestMoisturePct` live | S | `engine/harvest-moisture.ts:30`; called in `crop-completion.ts` and observability |
| `moistureCoupledHarvestLossPct` consumed at settlement | S | `harvest-moisture.ts#342`; `crop-completion.ts:844` |
| `drydownMoisture`, `moistureDiscountCents`, `shatterLossFactor`, `lodgingLossFactor` | S | `harvest.ts#91,#136`; `timing-curves.ts#497,#514`; `crop-completion.ts` |
| Drydown forecast visible before booking combine | S | `observability.ts#predictedHarvestMoistureFor:349-357`, description `:190` |
| `foragePriceFactor` unwired | S | `harvest.ts#foragePriceFactor:385` (F-CORN-02) |

## Full trace

- **Public tool / action + schema.** `get_field_status` publishes `predictedHarvestMoisture`
  (`tools/registry/observability.ts:190,349-357`); `harvest_field` / `create_harvest_work_order`
  accept `fieldId`, `cropId`, `machineId`, `headerId`, `moisturePct`, `use` keys in
  `tools/registry-work-order-harvest.ts` and `tools/registry/field-work.ts`, registered once
  in `tools/registry.ts#TOOL_REGISTRY:380`. `manage_storage` exposes `dry_batch` for the
  recovery path. Validation `runner/tool-validation.ts#validateToolArgs:39`; aliases
  `tools/registry-types.ts#normalizeToolArgKeys:276`.
- **Registration / availability predicate.** `availableToolsForState:498` applies phase
  and capacity; `providerVisibleTools:520` hides placeholders. Harvest requires a bound
  machine/header (stage 9), so an agent first sees the drydown forecast, then books.
- **Handler.** `tools/registry-work-order-harvest.ts` builds harvest effects; observability
  computes the seven-day moisture forecast with `estimateFieldHarvestMoisturePct` and
  calibrated drydown (`calibrated-weather.ts#CALIBRATED_DRYDOWN`).
- **Engine mutation.** `crop-completion.ts#applyCropWorkOrderCompletion` calls
  `estimateFieldHarvestMoisturePct`, `moistureCoupledHarvestLossPct:844` and the
  shatter/lodging factors, then `harvestToInventory:418` mints a graded lot with
  `moisturePct` and `valueCents`. `drydownMoisture:91` and `moistureDiscountCents:136`
  price wet grain. `foragePriceFactor:385` has no caller (F-CORN-02).
- **Scheduler / Night caller.** `engine/scheduler/index.ts#createSchedulerSystem` runs the
  harvest order; Night stored-quality update `crop-quality.ts#advanceStoredCropQuality:465`
  at `agronomy.ts:1363-1366`; wet-holding clocks in `market-system.ts:233`.
- **Persisted state + invariants.** Lot `moisturePct`, `grade`, `valueCents`,
  `storageStructureId` (`state/storage-state.ts`); `assertStateInvariants:89` and
  `assertStorageState` guard integer quantities and lot uniqueness.
- **Observation / alert.** `predictedHarvestMoisture`, `crustLossPct`, `hailDamagePct`,
  `floweringHotDays`, `fieldHistory` on `get_field_status`; severe-moisture rejection names
  `manage_storage` → `dry_batch` (`markets-tool-sell-spot.ts:313-326`).
- **Ledger / NAV settlement.** Harvest grade/moisture flow into
  `settledLotPriceCents` (`market-sale-paths.ts:108`) and the stage-10 sale paths;
  `scoring.ts#scoreFarmRun:813` values graded inventory. Early-cut forage premium is not
  realized (F-CORN-02).
- **Exact symbols.** `harvest-moisture.ts:30,342`; `harvest.ts:91,136,385,418`;
  `timing-curves.ts:497,514`; `crop-completion.ts:844`; `observability.ts:190,349`.

## Gate assessment

Exposed ✓ · Reachable ✓ · Executed ✓ · Effective ✓ except early-cut forage premium ·
Observable+recoverable ✓ · Settled+durable ✓ · Repeatable+economical — not runtime-probed.
