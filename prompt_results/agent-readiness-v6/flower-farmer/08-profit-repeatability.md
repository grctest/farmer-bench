# Stage 8 - Profit and repeatability

Fixed setup: seed 42, standard ruleset, standard opening scenario, 365-day
horizon. Runtime not re-probed. Evidence class: **source-verified** for
plumbing; economic result **not established**.

## Verdict

**Partially functional.** Costs and revenues all have ledger homes and a second planting-to-sale cycle reuses the same paths across a year boundary. Whether the enterprise is profitable is not established: the catalog economics are estimate/low confidence and no run was made.

## Evidence matrix

| Gate | Public tool/action | Schema/registration | Handler | Mutation | Scheduler/Night caller | Persisted state/invariants | Observation/alert | Ledger/NAV | Exact source symbol | Class |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Effective | seed/plug cost | `order_input`, transplants | inputs/transplant entries | cash | - | - | - | cash | `tools/registry/inputs.ts#inputsToolEntries`; `transplants.ts:18-70` | source-verified |
| Effective | hand-cut labour | - | `postFlowerCutLabour` | wage liability | Night payroll | posting key | - | cash/wages | `engine/labor.ts:235+` | source-verified |
| Effective | cooler cost | capital + 900 c/day | build + Night | cash | Night | structure | - | cash | `infrastructure-assets.ts:387, 667, 701` | source-verified |
| Effective | spoilage | - | `advancePostharvestNight` | write-down | Night | graded lot | expiry notice | cash-neutral | `postharvest.ts#advancePostharvestNight` | source-verified |
| Effective | bunch revenue | `sell_direct`/`sell_product` | sale path | cash | - | inventory | `FLOWER_SETTLEMENT` notice | cash | `market-sale-paths.ts#settledLotPriceCents`; `flower-enterprise.ts#advanceFlowerEnterpriseNight` | source-verified |
| Observable | enterprise budget | - | `flowerEnterpriseBudget` | none | - | reads ledger | margin, cull share, enabling tools | - | `engine/flower-enterprise.ts#flowerEnterpriseBudget` | source-verified |
| Settled | NAV | - | `scoreFarmRun` | terminal mark | season end | dual basis | outcome | holding/forced | `scoring.ts#scoreFarmRun` | source-verified |
| Durable | year boundary | - | `assertStateInvariants` | validation | every tick | stands/lots/structures | - | - | `state/invariants.ts#assertStateInvariants` | source-verified |
| Repeatable | second cycle | same tools | same handlers | new stand/lots | next season | persisted | - | - | `flower-contract.ts#createFlowerCuttingState` | source-verified |

## Trace

- Cost stack: seed or plug purchase, cut labour per year-cut key, cooler capital plus base energy/handling, packing/processing labour and energy, cull loss. Revenue: florist bunch sales at the 18% channel premium, cull sales at -60%.
- `flowerEnterpriseBudget` aggregates ledger-settled bunch revenue against the per-crop cost stack with posting-id provenance, and `flowerEnterpriseObservation` publishes margin and cull share with enabling tools (`engine/flower-enterprise.ts#flowerEnterpriseBudget`, `#flowerEnterpriseObservation`).
- The second cycle is the same code path: a new stand with a fresh cutting state, new order ids and lots, across the year boundary; invariants validate stands, lots and structures every tick.
- Terminal value enters both NAV bases through `scoreFarmRun`.

## Findings

- **FL-01 (Medium, economic).** Catalog yield (12,000 / 5,400 bunch/ac), price (650 / 900 c/bunch), channel capacity and all flower provenance are `estimate`/`low` (`lat.md/flowers.md#Catalog identity and units`; `markets.json`). The enterprise is mechanically complete, but economic viability cannot be established from source, and a break-even calculation on provisional numbers is not proof.
- **FL-02 (Medium, cross-reference).** The cooler is a mandatory fixed cost at the first cut.
- **FL-03 (Low, cross-reference).** No separate flower NAV line; value is carried in inventory and growing-crop buckets.

## Technical vs economic result

- Technical support: **partially functional** - the loop executes end to end in source.
- Economic viability: **not established** - no fixed-seed season was run, and the catalog magnitudes are provisional.
