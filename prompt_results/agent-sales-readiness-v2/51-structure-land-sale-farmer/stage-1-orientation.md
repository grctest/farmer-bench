# Stage 1 — Orientation

The agent must see which parcels it owns, what each structure is worth, and whether a growing crop blocks a sale before it spends a tool call. Current source publishes a dedicated `sales.assetSales` slice with land quotes and structure resale values, but the structure list is capped at four of the six starting assets and no sale-blocked reason is surfaced.

## What works

- `buildObservation` (`src/farmbench/engine/observe.ts:1179-1249`) folds `salesView` from `buildSalesObservationSlices` (`src/farmbench/engine/observe-views.ts:1971,2076`) into the observation, so sale-oriented state reaches the agent in one read. [[lat.md/tools#Observations]]
- The parcel slice lists owned parcels with `quoteCents`, `basisCents`, `netCashCents` and `enablingTool: 'sell_land'` (`observe-views.ts:781-804`), all derived from the same engine helpers the sale handler uses (`parcel-transfers.ts:80-96`).
- Structure rows expose `resaleValueCents` and `condition` (`observe-views.ts:805-813`), which now match the NAV condition write-down (`src/farmbench/engine/scoring.ts:273-282`). [[lat.md/scoring#NAV and outcomes]]
- Field crop identity/stage is visible in the field view, so a diligent agent can infer a stand exists before calling `sell_land`.

## What is broken or missing for an AI agent

- **F-04:** `SALES_SLICE_LIMIT = 4` (`observe-views.ts:206`) truncates the six starting structures (`src/farmbench/engine/scenario.ts:59-108`); two are invisible from observation.
- Structure rows point at `get_structure_status` (`observe-views.ts:812`), which itself only advertises `repair_structure` (`src/farmbench/tools/registry/infrastructure.ts:243`) — a dead-end affordance for realization.
- Parcel rows carry no `saleBlockedReason`, `standStage` or recovery tool; the only discovery is a failing `sell_land` call (`src/farmbench/tools/registry/leases.ts:383-410`).
- **F-02:** the `sell_structure` profit opportunity advertises `tool: 'sell_land'` (`src/farmbench/engine/profit-opportunities.ts:314-319`), so an opportunity-led agent calls the wrong tool.

## How to fix

1. Raise the structure sales slice (or expose a count/cursor) so all six assets are visible.
2. Set each structure row's `enablingTool` to `sell_structure` and add `saleQuoteCents`/`saleBlockedReason`.
3. Split the `sell_structure`/`sell_land` opportunities so each `enablingTool` resolves to a registered tool.

## Evidence

`src/farmbench/engine/observe.ts:1179-1249`; `observe-views.ts:206,781-825,1971,2076`; `src/farmbench/engine/profit-opportunities.ts:314-319,465-471,651-654`; `src/farmbench/tools/registry/infrastructure.ts:222-245`; `src/farmbench/engine/scenario.ts:59-108`. Probe unavailable (EIO), see folder README and F-10.
