# Gate 10 — Repeatable and economical

Re-verified 2026-12-29 against current source (unchanged since the 2026-12-28 prior audit).

Verdict: **Partially functional.** A second season can reach a terminal state
without harness faults: the seed inventory/shortfall path fails safely, a failed
stand is gated by `REPLANT_REQUIRED`, a mature unharvested stand blocks
replanting with `FIELD_OCCUPIED`, and `terminate_crop` frees the field. Harvest
and sale paths have deterministic ids and once-keys. The caveats are the missing
unharvested-corn marker (F1), the zoned planting coverage/curve gap (F2), and the
fact that NAV overstates a mature unharvested stand (F3). Economic viability is
**not runtime-verified**; source-derived arithmetic only.

Run identity: seed `1`, ruleset `standard`, canonical `standard` opening, full
observability, herd detail, baseline perturbation, standard difficulty,
pragmatist stance, 365/730-day horizons. Evidence class `source-verified`.

## Trace tuple

| Field | Live evidence |
|---|---|
| Public tool/action and schema | `plant_field`, `harvest_field`, `terminate_crop`, `store_grain`, `manage_storage`, `sell_spot`, `settle_elevator`, `sell_direct`, `donate`, `order_input`, `end_day`/`advance_one_day`. |
| Registration / availability | `TOOL_REGISTRY`; `availableToolsForState` restricts phases; `end_day`/`advance_one_day` advance the horizon. |
| Handler | `scheduler/index.ts`; `fieldWorkToolEntries`; `registry-work-order-planting.ts`; `registry-work-order-harvest.ts`; `storageToolEntries`; `markets`; `logistics`; `community`. |
| Engine mutation | `applyPlantCompletion`, `applyHarvestCompletion`, `advanceCropStandTick`, `evaluateCropKillGates`, `applyCropNutrientUptake`, `grainNightShrinkLoss`, `postLedgerEntry`. |
| Scheduler / Night caller | `runTick` canonical 16-system order (`clock`, `climate`, `events`, `scheduler`, `agronomy`, `livestock`, `apiary`, `aquaculture`, `machinery`, `labor`, `markets`, `supplyShocks`, `competitors`, `finance`, `scoring`, `observation`); `runTick` validates system order and invariants. |
| Persisted state | Stand/field/soil/history, inventory lots, ledger, `harvestSummaries`, `finance` balances/obligations, `runConfig` seed. |
| Observation / alert | `get_observation`/`get_field_status`; alerts; deadlines; `get_upcoming_obligations`. |
| Recovery action | Replant, terminate, spray, dry/aerate, store, sell, donate. |
| Buyer / disposal gate | Same as Gate 8. |
| Ledger / NAV settlement | `postLedgerEntry`, `computeNav`, `forcedLiquidationBreakdown`, `assertStateInvariants`; `bankruptcyReason` gate. |
| Exact source symbol | `src/farmbench/engine/tick.ts#runTick`, `#CANONICAL_SYSTEM_ORDER`; `src/farmbench/engine/systems.ts#createStandardSystems`; `src/farmbench/engine/scoring.ts#computeNav`, `#bankruptcyReason`; `src/farmbench/engine/state/invariants.ts#assertStateInvariants`; `src/farmbench/runner/dispatcher.ts#invokeTool`, `#invokeBatch`, `#createSession`; `src/farmbench/tools/registry.ts#TOOL_REGISTRY`. |
| Evidence class | `source-verified`. |

## Second-season and failure-path checks

- **Second season**: with zones enabled, a planted corn stand is written on the
  planting order and survives to the next year unless harvested/terminated.
  A second `plant_field` on the occupied field returns `FIELD_OCCUPIED`.
  `terminate_crop` clears the stand (but writes no history marker for corn, F1).
- **Failed stand**: `plant_field` without `replant:true` returns
  `REPLANT_REQUIRED` with `replantEconomics`; with `replant:true` it consumes
  seed and creates a fresh stand. No free reset.
- **Harvest before maturity**: tool refuses `CROP_NOT_MATURE`; if a completion
  arrives anyway `applyHarvestCompletion` throws and the scheduler wraps it in
  `failCropSettlement` (fault-contained, not a corrupt state).
- **Seed shortfall**: `requireSeedInventoryForPlantOrder` / `consumeSeedInventoryForPlantOrder`
  refuse `SEED_INVENTORY_SHORTFALL` and leave the order queued; `order_input`
  can replenish. No negative inventory.
- **Full bin**: `applyHarvestCompletion` returns `NOTICE-BIN-FULL` and leaves
  the stand, ledger and inventory untouched, requeueing the order.
- **Bankruptcy**: `bankruptcyReason` consults loan default, payment failure,
  insolvency and persistent negative cash; `computeNav` / forced liquidation are
  stable across resolution.
- **Replay**: addressed in Gate 9 (seed stamp, deterministic lot ids, once keys,
  stand-removal guard).

## Source-derived economics (not a probe)

- Gross ceiling: `40 ac × 220 bu/ac × 460¢/bu = 4,048,000¢` (before
  `typical_final_stand_fraction` 0.955, quality, and harvest loss).
- Harvest-cost basis: `PROVISIONAL_HARVEST_COST_RATE = 0.2`, so the growing-crop
  NAV uses `netPrice = 460 − 92 = 368¢/bu`.
- Seed: catalog `seed-corn` is 1¢/seed × 33,500 seeds/ac = `33,500¢/ac` =
  `1,340,000¢` for 40 acres (provisional; `source: estimate`). N reference is
  148 lb/ac (catalog).
- A Jun 5 planting multiplies the whole-field `plantingFitness` by
  `0.71 × 0.7 = 0.497`; a zoned planting by `0.685`; a frost kill at V6/VT
  before maturity sets `dailyQuality=0` and `cumulativeQuality≤0.02`, so the
  harvest lot is near-zero while the seed cost remains spent.
- A wet 24% bin with 25 °C grain held 48 h: `wetHoldingHours` crosses the wet
  limit; `siloHeatingRisk` fires (>20%, >20 °C, >24 h) and the Night pass prices
  a real bushel loss plus `sample` grade if the mycotoxin index reaches 50.
- Because no dispatcher was run, none of these figures is an assertion about a
  specific scored run; they are source-derived bounds and demonstrate
  directionality.

## Guard-path review

No unhandled throw was found in the corn path that would corrupt state: the
major `throw new TypeError` guards are in `applyPlantCompletion` (invalid order
(acres/seed mismatch), `applyHarvestCompletion` (pre-maturity/lot id),
`harvestToInventory` (unpriced/cover crop), and all are either caught by
`failCropSettlement` in the scheduler or pre-empted by tool gates. The invariant
hub validates ledger, stand, inventory and history on each validated tick.

## Open gaps

- Unharvested-corn history/alert/carryover (F1) persists as an open gap but does
  not crash the run.
- The zoned path final-planting coverage gap (F2) can leave a late corn planting
  without the 0.7 void penalty.
- The NAV mark on an unharvested stand (F3) is durable but wrong.
