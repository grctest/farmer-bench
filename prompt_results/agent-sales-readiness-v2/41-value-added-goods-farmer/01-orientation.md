# Orientation

## Scope

Do observation and processing reads expose line yields, finished lots, grades and shelf life before a sale?

## What works

- `get_value_added_status` is exposed and read-only. On the seed-1 probe it returned one owned cheese line, all 8 `PROCESSING_LINES` profiles (yield, capacity, labour, energy, shelf life, sale price, input aliases), and the finished lot with `salePriceCentsPerKg: 8500`, `expectedRevenueCents: 93500`, `shelfLifeRemainingDays: 60` and `spoilageSharePct: 0` (`src/farmbench/tools/registry/value-added-processing.ts:193-320`, probe `PROBE readouts`).
- `buildObservation` publishes a `valueAdded` block. In the probe it contained `hasLines`, `lineCount`, `lines`, `batches`, `finishedLots` (with `lotId`, `registerPriceCentsPerKg: 8500`, `estimatedRevenueCents: 93500`, and `grade` spread from the lot) and `lineCatalog` (`src/farmbench/engine/observe.ts:6534-6538`, `src/farmbench/engine/observe-alerts.ts:2619-2795`).
- The observation's `opportunities` slice on the probe included `{ id: "value_added_batch", tool: "process_value_added_batch" }`; `get_profit_levers` publishes both `value_added_line` (`build_processing_line`) and `value_added_batch` levers (`src/farmbench/engine/profit-opportunities.ts:34-42`, `:421-422`).
- A finished-only state (`buildSalesObservationSlices(..., false)` with only the finished lot) quotes the register price correctly: `basePriceCentsPerUnit: 8500`, `netQuoteCentsPerUnit: 8500`, `buyerStandingMultiplier: 1` (probe).
- All five value-added tools are admitted on the opening seed-1 state in the Morning phase: `build_processing_line`, `process_value_added_batch`, `get_value_added_status`, `dispose_expired_finished_good`, `decommission_processing_line`; `sell_product` and `sell_direct` are also admitted (`src/farmbench/tools/registry.ts:1096-1125`, probe `PROBE availability`).
- `sell_product` is exposed when processed inventory, a value-added line, or a batch exists even with no livestock (`src/farmbench/tools/registry.ts:1096-1125`). `send_to_processing` / livestock-only tools remain herd-gated.
- Finished lot grade is persisted (`grade: "artisan"` for the cheese run) and exposed in `observation.valueAdded.finishedLots`; the process response lists `ignoredArgs` for caller-supplied grade/price marks (`src/farmbench/engine/value-added-processing.ts:1171-1200`).

## What is broken or missing

- **Finished goods are absent from `observation.sales.saleableLots` on the default seed-1 farm.** `buildSalesObservationSlices` filters `state.inventory` to positive-quantity lots, sorts by id and takes `slice(0, SALES_SLICE_LIMIT)` (4) before pricing (`src/farmbench/engine/observe-views.ts:1596-1609`). The opening `L-001..L-004` consumables occupy the slice, so the new `VAL-LOT-*` lot is dropped. Probe: `observationSaleableLotIds: ["L-001"]`, `unboundedSaleableIds: ["L-001","L-002","L-003","L-004"]`, `observationFinishedLotVisible: false`. The separate `valueAdded.finishedLots` readout is the only place the finished quote appears.
- **Finished-lot rows have no enabling tool for a saleable lot.** `valueAddedObservation.finishedLots` adds `enablingTool` only for `spoiled` lots (`src/farmbench/engine/observe-alerts.ts:2720-2760`); there is no `enablingTool: "sell_product"` (or `sell_direct`) on an in-date finished lot, and no finished-good sale lever in `get_profit_levers`. The process tool's `redirect: ['sell_direct']` is the only hint (`src/farmbench/tools/registry/value-added-processing.ts:167-172`).
- **The finished-good sale quote is only indirectly visible.** `saleableLots` caps at `SALES_SLICE_LIMIT` and then a character budget; there is no `saleableLotsDropped` counter, so an agent cannot tell whether the finished lot is missing because it is unsellable or because the slice was truncated.
- **Buyer terms are not on the finished-good row.** The `saleableLots` row for a finished good carries `buyerStandingMultiplier` (probe: 1 with elevator standing 50); direct-channel standing and terms for `sell_direct` are not surfaced beside the finished lot, so the agent must infer them from `reputation`.

## Evidence

- Source: `src/farmbench/engine/observe-views.ts#buildSalesObservationSlices` (line 1574), `src/farmbench/engine/observe-alerts.ts#valueAddedObservation` (line 2619), `src/farmbench/engine/observe.ts#buildObservation` (line 5509), `src/farmbench/tools/registry.ts#availableToolsForState` (line 1093), `src/farmbench/tools/registry/value-added-processing.ts:193-320`.
- Probe (`--seed 1`): `PROBE opening`, `PROBE availability`, `PROBE readouts` in [probes-current/probe-value-added.seed1.out](probes-current/probe-value-added.seed1.out), and the observation key/valueAdded readout in [probes-current/probe-obs.seed1.out](probes-current/probe-obs.seed1.out).

## Status

- Evidence class: `source-verified` and `runtime-probed`
- Outcome: **partial** — line profiles, finished lots, grade and shelf life are readable, but the main sales slice drops finished lots and the finished-lot readout does not attach a sale enabling tool.

