# Stage 13 — Profit, invariants and repeatability

## Scope

Reconcile a fixed-seed 365-day barley year (90 lb/ac seed, 80 lb/ac N, lime,
crop protection, fuel, drying, freight, insurance, custom work) through graded
sale, receivables, inventory and NAV; 95 bu/ac × 450 ¢/bu (~$427/ac) is a stale
catalog illustration; repeat a second season for rotation/Fusarium, stubble/straw
residue and mulch bonus durability; guard paths (late planting, protein
overshoot, wet harvest, hot bin) fail safely.

## Evidence matrix

| Gate | Result | Evidence (source-verified) |
|---|---|---|
| Exposed | pass | All producing/selling tools from stages 2–12; `scoreFarmRun`, finance/NAV reads. |
| Reachable | pass | `createRun`/`buildStartingState` canonical opening; `runTick` loop; 365-day phase clock (`clock.ts`). |
| Executed | pass (source) | `tick.ts#runTick` runs agronomy, market, machinery, finance, ledger and invariants each tick; `postLedgerEntry`, `scoreFarmRun`, `assertStateInvariants`. |
| Effective | pass (structure) | Economic levers: malting premium (150¢/bu + grade discount 0 vs feed 0.12), protein pass/fail, moisture dock, storage shrink/spoilage, contract fallback 0.8, drying fuel. F-01/F-04 currently break the malting path (see below). |
| Observable | pass | `get_farm_summary`, ledger, finance reports, `get_field_status`, `get_storage_status`, `get_market_report`, score/finance reads. |
| Settled / durable | pass | Double-entry ledger, single-post keys, `assertStateInvariants` (occ 29), harvest summaries (4-year retention), year rollover state. |
| Repeatable / economical | **not verified** | No fixed-seed run executed; no profitability claim made. |

## Loop trace

| Link | Source |
|---|---|
| Tool / action | Full season via `plant_field`, `fertilise_field`, `spray_field`, `harvest_field`, `manage_storage`, `sell_spot`/`settle_elevator`/`settle_specialty_contract` |
| Schema | per-stage schemas above |
| Registration | `tools/registry.ts` (single registry, `exportToolSchemas`, `availableToolsForState`) |
| Availability | `availableToolsForState` + phase locks + inventory/cash/machine capacity |
| Handler | `invokeTool` → handler → engine mutation |
| Engine mutation | all stage mutations plus `tick.ts#runTick` systems |
| Scheduler / Night | `scheduler/work-orders.ts`, `runNightAutomations`, `market-system.ts` |
| Persisted state | `FarmState` incl. fields, crop stands, inventory lots, ledger, `harvestSummaries`, `dryingBatches` |
| Observation / alerts | `buildObservation` and domain tools |
| Ledger / NAV | `postLedgerEntry`, `scoreFarmRun` (holding and forced-liquidation NAV) |
| Evidence | `source-verified` |

## Checks and analysis

- Revenue reference: 95 bu/ac × 450¢ = $427.50/ac gross feed-bid illustration
  only (`barley.json` yield ceiling/base price). Malting premium +150¢/bu
  (~$142/ac at 95 bu) and feed grade discount −12% are realised only through
  settlement; moisture dock and shrink reduce it.
- Cost items all exist: seed (`products/seed.json` + seed lots), N fertilizer,
  lime, crop protection, fuel, drying (`dryerBatchFuelGallons`), freight
  (elevator handling fee), insurance, custom work (`manage_harvest`).
- Invariants: `assertStateInvariants` recomputes references, loads and money
  bounds; `assertHarvestSummaryState` and `assertDryingBatchState` enforce
  harvest/drying records; no barley-specific invariant hole found.
- Repeatability: field history retains 4 seasons; `rotationPathogenPressure`
  loads `barley`'s Fusarium host group into a second barley year;
  `stubble_crop` residue and `lastMulchYearIndex` persist; `straw_yielding` straw
  lot minted annually.
- Guard paths (source): late planting → `finalPlantingCoverage` `void_uninsured`
  ×0.7; protein overshoot → `maltingBarleyQuality` feed; wet harvest → >15%
  refusal until dried; hot bin → `siloHeatingRisk` + `grainNightShrinkLoss`.
- **Blockers to a true malting profit path**: F-01 (field moisture locks feed
  grading), F-04 (pre-plant N not in the protein program), F-02 (germination
  always passes), F-03 (drying ceiling unforced). Under these, a fixed-seed run
  cannot reliably demonstrate the malting-premium economics.

## Findings

- F-01, F-02, F-03, F-04 (High); F-05 (Medium); F-06, F-07, F-08 (Low).

## Overall verdict

**Partially functional** — technical support is broad and mostly wired, but the
malting loop's core economic gate is mis-evaluated at harvest, pre-plant N is
not tracked, and the 43 °C drying ceiling is unenforced. Economic viability is
**not verified** because no fixed-seed probe was run.
