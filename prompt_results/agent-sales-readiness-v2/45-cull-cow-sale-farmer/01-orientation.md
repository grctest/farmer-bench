# 01 — Orientation

**Question.** Does `buildObservation` surface herd animals, cull eligibility and any cull price before a sale?

**Answer.** No. The observation carries the herds, but the cull eligibility/quote slice it builds (`sales.culls`) is pruned out of the public projection, and the `sell_cull` opportunity points at the processor outlet, not the no-counterparty cull sale.

## What works

- `get_observation` is exposed on day 1 (`src/farmbench/tools/registry/observe.ts#observeToolEntries`, tool `get_observation` → `src/farmbench/engine/observe.ts#buildObservation`). It projects `herds` (probe: `get_herd_status` returns `avgWeightKg`, `conditionScore`, `healthPct`, `scc`, `lactationDay`, `breeding`, `daysOpen`, `mastitis`, plus `standstill` and `withdrawal` sub-objects).
- `observation.opportunities` includes `sell_cull` ("Sell a cull or market-ready animal at the engine quote"), and `manage_livestock` is surfaced as the `herd` opportunity.
- The sales projection does build a correct cull slice: `src/farmbench/engine/observe-views.ts#buildSalesObservationSlices` maps `cullClassForHerd` over `state.livestock`, filters out `prime`, and emits `readQuoteCentsPerHead`, `priceMultiplier`, `priceNote`, `reason` and `enablingTool: 'manage_livestock action:sell'`. With `applyBudget = false` the probe sees `sales.culls` populated (313 chars for one dairy cow).
- `lat.md/livestock.md#Herd detail and withdrawal chain` promises a typed herd projection; that part (condition, health, withdrawal, standstill) matches the code.

## What is broken or missing

- **`sales.culls` never reaches the agent (`F-04`).** `buildSalesObservationSlices` ends in `boundSalesSlices` (`src/farmbench/engine/observe-views-slices.ts#boundSalesSlices`), which prunes slices until `JSON.stringify(slices).length <= SALES_SLICE_CHAR_BUDGET` (900). `culls` sits at position 15 of 17 in `SALES_SLICE_PRUNE_ORDER`, behind the `SALES_SLICE_FLOOR` (`saleableLots`, `assetSales`, `parkedOrders`, `customHire`, `elevator`). Seed-1 probe on a state with one high-SCC dairy cow:
  - `buildSalesObservationSlices(state)` → keys `saleableLots, gradeDiscountLadder, assetSales, elevator` (`culls` absent)
  - `buildSalesObservationSlices(state, false)` → `culls` present, unbounded length 12,395 chars
  - `get_observation` → `sales.culls === undefined`
  An agent reading the observation cannot see that any animal is cull-class or what it is worth.
- **`sell_cull` points at the wrong outlet (`F-05`).** `src/farmbench/engine/profit-opportunities.ts` defines `id: 'sell_cull'` with `tool: 'send_to_processing'` and `requires: 'a cull-class or market-ready herd and a processor slot'`. It never names `manage_livestock action:sell` (the no-counterparty cull sale) or `cull_livestock`. The prompt's "no-counterparty path" is invisible from the opportunity list.
- **No per-herd cull class in `get_herd_status` (`F-06`).** The herd record has no `cullClass`, `monthsLate` or `cullValueCents`; `daysSinceBirth` (the age authority for layer/beef cull class) is also absent from the wire projection. Seed-1 probe: herd keys include `avgWeightKg`, `conditionScore`, `scc`, `lactationDay` but not `daysSinceBirth` or `cullClass`.
- `get_cull_quote` is the only read-only cull quote tool and it does not derive the state cull class (see 02 and 03).

## Status

- Evidence class: `source-verified` + `runtime-probed (seed 1)`
- Outcome: **broken** — cull opportunities and cull prices are not discoverable from the observation.
