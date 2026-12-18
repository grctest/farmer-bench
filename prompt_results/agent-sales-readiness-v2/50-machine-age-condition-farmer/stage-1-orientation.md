# Stage 1 - Orientation

**Question:** does `buildObservation` surface engine hours, condition and full-condition value before a decision?

**Status: partial.** Condition is surfaced; engine hours and full-condition value are not.

## What the docs promise

`lat.md/tools.md#Observations` says `buildObservation` projects fields, herds, machinery readiness, alerts and bounded sales slices into one `Observation`, and that every projected number states its basis. `lat.md/machinery-labor.md#Machinery wear` makes condition, engine hours and the `fullConditionValueCents` basis the machine facts an agent manages.

## What the code does (live chain)

- `src/farmbench/engine/observe.ts#buildObservation` publishes `infrastructure.machines` (`observe.ts:3119-3131`) with `condition`, `grounded`, `available`, `outOfService`, `readyTick`, `coldStartRiskPct`, `mudWorkHours` and an optional `enablingTool`. No `engineHours`, no `fullConditionValueCents`, no `ageYears`.
- `src/farmbench/engine/observe-views.ts#projectAssetWatch` (`observe-views.ts:2544-2569`) adds a machine row with `condition` and `serviceState`, and names `repair_machine` whenever a machine is blocked or degraded.
- `src/farmbench/engine/observe-views.ts` (`observe-views.ts:1889-1897`) publishes `assetSales.machines` with `quoteCents` (the same `realisticResaleValueCents(machine, condition, clock)` the direct-sale handler uses) and `bookCents`, with `enablingTool: 'sell_machine'`.
- `get_machinery_status` (`src/farmbench/tools/registry/machinery.ts:638-825`) is the only surface that publishes `engineHours` (line 695), `fullConditionValueCents` (814), `saleQuoteCents` (816) and `estimatedAgeYears` (817).
- `get_nav_breakdown` (`src/farmbench/tools/registry/observability.ts:1450-1520`) publishes the machinery bucket on both bases.

## What works

- Condition and service state reach the agent passively, and a blocked machine always names the enabling repair tool.
- Sale opportunities for machines surface with an engine quote and the enabling tool - but only the first `SALES_SLICE_LIMIT = 4` machines by id (`observe-views-slices.ts:41`), and the whole sales projection is pruned to a 900-character budget (`observe-views-slices.ts:48-92`), with `assetSales` fifth in the prune order.
- NAV itself is readable at any phase through `get_nav_breakdown`, so the valuation outcome is observable before a decision.

## What is broken or missing for an AI agent

1. **Hours and full-condition value are not in the passive observation.** The agent must spend a round on `get_machinery_status` to learn the hours that drive age or the basis that drives repair value. `buildObservation` has no `engineHours` reference at all (grep of `observe.ts` returns none).
2. **Bounded sales slices can hide the machine the agent needs.** With nine opening machines, only four appear in `assetSales`, and the 900-character budget may delete `assetSales` entirely before `auctions`.
3. **The observation auction preview does not match settlement.** `observe-views.ts:1507-1518` books the hammer from `machineBookValueCents` (purchase cost when stamped), omits acquisition dates, and seeds the noise from `energyWeatherSeedForState` (the published weather seed, `src/farmbench/engine/diversified-enterprises.ts:131-138`), while `settle_machine_auction` (`src/farmbench/tools/registry/machinery-auction.ts:213-229`) uses `fullConditionValueCents`, passes acquisition dates and draws on the run seed from the tool context. For a used purchase the preview can be roughly half the settled hammer, and the noise is a different draw.

## Fixes

- Add `engineHours`, `ageYears` (from `machineAgeYearsAt(machine, state.clock)`) and `fullConditionValueCents` to the `infrastructure.machines` row in `src/farmbench/engine/observe.ts#buildObservation`; they are already computed by the status tool and cost one map pass.
- Raise `SALES_SLICE_LIMIT` for machinery or give machinery its own slice key so equipment is not pruned behind grain marketing slices (`src/farmbench/engine/observe-views-slices.ts#SALES_SLICE_PRUNE_ORDER`).
- Make the observation auction preview call `auctionHammerWithReserve` with `bookCents: fullConditionValueCents(machine)` and the persisted `acquisitionYearIndex`/`acquisitionDay`, exactly as `get_auction_quote` does (`src/farmbench/tools/registry/quotes.ts:558-574`).

## Evidence

| Claim | Evidence |
|---|---|
| Condition surfaced, hours not | source-verified: `observe.ts:3119-3131`, no `engineHours` in `observe.ts` |
| Sale quote + enabling tool | source-verified: `observe-views.ts:1889-1897` |
| Slice caps | source-verified: `observe-views-slices.ts:41,48` |
| Preview/settlement mismatch | source-verified: `observe-views.ts:1507-1518` vs `machinery-auction.ts:213-229` |
