# Stage 1 - Orientation

Question: *are lot moisture, dockage and defect flags visible in observation before a haul is booked?*

Verdict: **Not functional in the default observation.** The data is computed, but the whole sales projection is pruned away before the agent sees it. Dedicated read tools still expose raw inventory, but the curated flags do not survive.

Design-doc basis: `lat.md/events-markets.md` (Markets and prices), `lat.md/marketing-channels.md` (Elevator and freight), `lat.md/tools.md` (Observations), `lat.md/tool-catalog.md` (Markets and logistics).

## Evidence matrix

| Gate | Status | Basis |
| --- | --- | --- |
| Exposed | Partial | `get_inventory` returns raw lots (`src/farmbench/tools/registry/observe.ts#observeToolEntries`, `get_inventory` entry at order 2); `get_elevator_matrix` and `get_elevator_slots` are registered |
| Reachable | Partial | `get_inventory` works; `get_elevator_matrix`'s crop/quantity mode is unreachable because no quantity key is exposed (see F-23) |
| Executed | Yes | probe `orientation` calls `get_observation` on seed 1 |
| Effective | **No** | `observation.sales` is absent; `buildSalesObservationSlices(state, true)` returns `undefined` |
| Observable | **No** | `SaleableLotObservation` fields (`moisturePct`, `crackedGrainPct`, `binMixingDockagePct`, `dockagePct`, `inspectionRecommended`) never reach the agent |
| Settled/durable | n/a | Orientation is read-only |
| Repeatable/economical | Yes | one cheap read |

## Trace

- Tool/schema: `get_observation` (order 0), `get_inventory` (order 2), `get_elevator_matrix` (order 54.25), `get_elevator_slots` (order 137). All phase `'*'` (`src/farmbench/tools/registry/observe.ts#observeToolEntries`, `src/farmbench/tools/registry/logistics.ts#getElevatorMatrix`, `src/farmbench/tools/registry/foundation.ts#foundationToolEntries`).
- Registration/availability: no `available` predicate; always in the phase set.
- Handler: `src/farmbench/engine/observe.ts#buildObservation` includes `sales` only when `salesView !== undefined` (`observe.ts:4353`); `salesView` is built at `src/farmbench/engine/observe-views.ts#buildSalesObservationSlices` (`observe-views.ts:5338`).
- Engine mutation: none (read-only), but the projection is bounded by `src/farmbench/engine/observe-views-slices.ts#boundSalesSlices`.
- Scheduler/Night caller: n/a.
- Persisted state/invariants: reads `state.inventory`; no writes.
- Observation/alert: `haulOrderAlerts` names `settle_elevator` only for proposed/queued haul orders (`src/farmbench/engine/observe-alerts.ts#haulOrderAlerts`, lines 2982-3001); no alert fires once grain is *at* the elevator.
- Ledger/NAV: none.

## Probe evidence (`seed 1`, `bun /tmp/opencode/elevator-probe.ts orientation`)

```
unbudgetedSalesChars: 6674
budgetedSalesKeys:   null
unbudgetedSalesKeys: ["saleableLots","buyerStanding","assetSales","elevator","buyerTerms"]
saleableLotRowChars: 738
hasSalesSlice:       false
```

A second probe on the untouched opening state (no added lots) gives the same result: 4 inventory lots, 6,674 unbudgeted chars, `budgetedKeys: null`.

## Why

`SALES_SLICE_CHAR_BUDGET` is 900 (`src/farmbench/engine/observe-views-slices.ts:48`) while one `SaleableLotObservation` row is 738 chars and the opening projection is 6,674. `boundSalesSlices` (`observe-views-slices.ts:82-92`) deletes slices in `SALES_SLICE_PRUNE_ORDER` (`observe-views-slices.ts:51-69`) until the JSON fits; `saleableLots` is 7th in that order and even a single row plus earlier slices blows the budget, so everything (including the elevator slot and buyer-terms slices) is deleted and the function returns `undefined`.

## What works

- Raw lots, including `moisturePct` and `storageStructureId`, are readable through `get_inventory`.
- The `storage` observation slice always reaches the agent (`src/farmbench/engine/observe.ts:4386`) and publishes each stored lot's moisture and mycotoxin/heating risk through `src/farmbench/engine/drying.ts#grainStorageRiskReadout` (`drying.ts:1755`). So basic lot orientation exists; what is lost is the sale-decision layer (payable quote, grade rate, standing, dockage preview, inspection recommendation, buyer terms, elevator slots).
- The intent is fully implemented: `elevatorDockagePreview` computes cracked share, mixing share and an inspection recommendation (`src/farmbench/engine/observe-views-slices.ts:334-389`).
- `settle_elevator` and `get_elevator_matrix` are advertised as profit opportunities when relevant (`src/farmbench/engine/profit-opportunities.ts:332-339`, `618-621`).

## What is broken or missing

1. **F-01** - the sales slice is always pruned, so the orientation data is invisible.
2. **F-23** - `get_elevator_matrix` cannot be used in its crop/quantity mode.
3. The only `enablingTool` on a saleable lot is `sell_spot` (`observe-views.ts:1363`), even for a lot already at the elevator where `settle_elevator` is the ticket path; `get_elevator_matrix` and `quote_elevator_inspection` are never named in the observation.
4. `elevatorDockagePreview`'s `binMixingDockagePct` mirrors `binMixingDockageCents`, which settlement never charges (see stage 3); `inspectionRecommended` uses `PROVISIONAL_GRAIN_TEMPERATURE_C` rather than the lot's recorded bin temperature.

## How to fix

- Raise or re-scope `SALES_SLICE_CHAR_BUDGET`, and change the prune order so `saleableLots` is last (or never pruned); trim the row shape (the lot row repeats market/catalog provenance per row) instead of dropping the section.
- Add an `atElevator` flag and choose `settle_elevator` as `enablingTool` when `storageStructureId === 'elevator'`, otherwise `sell_spot`; mention `get_elevator_matrix` for destination choice and `quote_elevator_inspection` for defect pricing.
- Reuse `lotBinTemperatureC` in `elevatorDockagePreview` so the preview and settlement score the same lot at the same temperature.

## Regression scenarios

- Positive: with one grain lot in inventory, `observation.sales.saleableLots` is present with moisture, cracked share, mixing share and an enabling tool, and the serialized projection is within budget.
- Negative: with a large inventory, only low-priority slices are dropped; `saleableLots` is never dropped, and a lot at the elevator points at `settle_elevator`.
