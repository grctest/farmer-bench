# Stage 13 — Profit, invariants and repeatability (`sugar_beet`)

**Result: not verifiable.** Gates E R X F O S source-verified; P not verified. Evidence: source-verified for wiring; **no runtime probe**.

## Evidence matrix

| Claim | Source symbol | Evidence class |
|---|---|---|
| Cost inventory: 55,000 seeds/ac, N 150 lb/ac, lime, weed/defoliation, fuel, freight, insurance, hired work | `catalog/data/products/seed.json#seed-sugar_beet`; `sugar_beet.json`; `crop-operations.ts#machinePhysicsForOrder`; `harvest-logistics.ts#bookCustomCrew` (45,000¢/day); `tools/registry` work-order ledgers | committed-artifact + source-verified |
| Graded sale, receivables, inventory, NAV reconcile once | `market-sale-paths.ts#settledLotPriceCents`; `ledger.ts#postLedgerEntry` (#150); `scoring.ts#scoreFarmRun` (#1291), inventory slice (#771-803), harvest summary | source-verified |
| Grade factor, clamp rot and mandatory plow move the realised figure | `crop-quality.ts#sugarBeetQuality`/`#advanceStoredCropQuality`; `crop-completion.ts#1021` plow 0.85; `harvest-summary.ts#upsertHarvestSummary` | source-verified |
| Second season / 3-year rotation durable | `crop-quality.ts#ROTATION_INTERVAL_YEARS.sugar_beet = 3`, `#rotationPathogenPressure`; `field-history.ts#rotationAcceptance` (four seasons, 0.7 floor); `PLOW_OBLIGATION_HISTORY_MARKERS` | source-verified |
| Guard paths fail safely (late plant, frost harvest, overlong clamp) | `timing-curves.ts#finalPlantingCoverage`/`#FINAL_PLANTING_VOID_FACTOR`; `weather.ts#frostHarvestGate`; `storage.ts#INVALID_CLAMP_HOLD_DAYS`; `assertStateInvariants` | source-verified |
| Fixed-seed 365-day sugar-beet run reaches terminal state | **not performed** — no dispatcher probe authorized; no test run | not verifiable |
| Economic viability of one seed / reference | `35 t/ac × 4,800¢/t` is a paper gross (`sugar_beet.json#yield_ceiling`/`#base_price`); `specialtyCropEconomicsBand` publishes p10/p50/p90 estimates | committed-artifact |

## Complete trace

| Element | Current reality |
|---|---|
| Public tool / action + schema | Whole-cycle surface: `order_input`, `get_crop_guide`, `get_field_status`, `plant_field`, `spray_field`, `irrigate_field`, `fertilise_field`, `set_tillage_system`, `record_crop_plan`, `harvest_field`, `manage_harvest`, `manage_storage`/`store_root_crop`/`protect_clamp`, `sell_spot`/`sell_to_channel`/`settle_specialty_contract`, `sign_marketing_contract`, `get_storage_status`, `get_coop_equity`, `end_day`. Registry schemas via `registry.ts#844-905`/`#1157`. |
| Registration / availability | Single named entries; uniqueness asserted (#908-917); phase/state gates at `availableToolsForState` (#1054); dispatch/idempotency at `runner/dispatcher.ts#944-1047`. |
| Handler → mutation | Work orders settle through `crop-completion.ts`, `crop-completion-harvest.ts`, `crop-operations.ts`; sales through `market-sale-paths.ts`/`sellSpotLot`; all post keyed ledger entries. |
| Scheduler / Night caller | `engine/tick.ts#runTick` runs the 365-day clock; `engine/agronomy.ts` per-tick stand/soil/storage; Night score/NAV at `scoring.ts#scoreFarmRun`; invariants asserted at `tick.ts#117`, `scheduler/index.ts#1578`, `state/invariants.ts#127`. |
| Persisted state / invariant | `FarmState.clock`, `fields[].cropStand`, `inventory`, `ledger`, `scheduled`, `extendedSystems.marketSalePaths`, `HarvestSummaryRecord` (4-year retention); invariants reject duplicate harvest keys, over-sell, non-finite cash. |
| Observation / alert | `get_field_status`/`get_storage_status`/`get_coop_equity`/`get_market_report` and deadline/opportunity notices disclose prerequisites; recovery tools advertised (some hints broken — `SB26-05`). |
| Ledger / NAV | `postLedgerEntry` posts once per keyed event; `scoreFarmRun` sums cash, receivables, inventory and growing-crop value with haircuts; harvest summaries carry revenue/cost/net per crop-year. |
| Evidence class | source-verified for wiring and invariants; no runtime or economic outcome verified. |

## Reconciliation (source-derived, not measured)

- Paper gross: 35 t/ac × 4,800¢/t = 168,000¢/ac before any haircut. This is a catalog
  reference, **not** realised revenue or a profitability claim.
- Realised per-tonne price is engine-derived at harvest
  (`crop-completion-harvest.ts#1465-1469`: `base_price × settledValueFactor − dockage`) and
  at every outlet (`settledLotPriceCents`), with grade haircuts (US No.1 0 / US No.2 0.02 /
  sample 0.15), the 0.75–1.2 value factor, Night clamp sugar/tare decay, the 0.8 unsigned
  fallback and a 0.85 plow-skipped penalty. Each of these is source-live, though the
  premium half of the value factor is currently unwired (`SB26-02`) and one outlet uses the
  wrong base (`SB26-03`).
- Costs (seed, N, lime, weed/defoliator inputs, fuel, freight, insurance, hired custom work)
  post through work-order and sale ledgers; without a fixed-seed run there is no basis to
  assert a positive margin for this entity.

## Repeatability / guard paths (static)

- A second season is structurally supported: rotation history keeps four seasons, sugar-beet
  interval 3 is enforced, pathogen pressure compounds tight sequences, and the next-season
  plow duty holds a follower plant until cleared.
- Guard paths fail closed without a dispatcher run: post-day-130 planting voids coverage and
  applies ×0.7 fitness; frost harvest needs an explicit override; a clamp hold outside 10–30
  is refused; invariants reject double settlement.
- **Technical support and economic viability are reported separately:** technical support is
  partially functional (stages 10–11 caveats); economic viability is **not established** and
  must not be inferred from the scripted reference or from a single seed. A fixed-seed
  365-day probe would be required and was not authorized here.
