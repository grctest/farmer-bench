# Stage 1 — Orientation

**Question:** can the agent see active supply shocks and current fuel/fertilizer
quotes before committing to a sale?

## What works

The public surface exposes the shock state through three reads:

- `get_supply_shocks` (`src/farmbench/tools/registry/advanced-systems.ts#supplyShocksTool`,
  backed by `src/farmbench/engine/market-rhythm.ts#supplyShockReadContext`)
  returns `active`, `expired`, `severity`, optional category-scoped
  `priceMultiplier`/`rationingPct`, and an explicit
  `context: "input-cost"` / `salePriceEffect: "none"` disclosure.
- `get_input_market` (`src/farmbench/tools/registry/markets.ts#marketsToolEntries`,
  `order: 74`) returns every product quote plus `activeShocks`; each quote
  carries `basePriceCents`, `unitPriceCents`, `priceMultiplier`, `rationingPct`,
  `available`, `shockIds`, `substitutes`, `priceShockApplied` and
  `strikeExpected`. The read path is
  `src/farmbench/tools/registry/market-input-quote.ts#inputMarketQuote`; it
  applies the same shock, macro and seeded supplier draws as the order path.
- `get_observation` (`src/farmbench/engine/observe.ts#buildObservation`) puts a
  `SUPPLY_SHOCK_STARTED` notice in `notices` with
  `enablingTool: "get_input_market"`, includes buyer reputation rows in
  `reputation` and contract buyer terms/standing in the sales slice, and shows
  saleable lots via `src/farmbench/engine/observe-views.ts#buildSalesObservationSlices`
  with `netQuoteCentsPerUnit`, `buyerStandingMultiplier`,
  `spotQuoteCentsPerUnit` and `enablingTool: "sell_spot"`.

`lat.md/events-markets.md#Supply shocks and competitors` and
`lat.md/marketing-channels.md#Input market quote derivation` describe this
boundary. `lat.md/enterprise-economics.md#Chains and sale paths` confirms that
sale prices come from engine market state, not from input shocks; the
`salePriceEffect: "none"` field makes that explicit for the agent.

## Runtime evidence

Fixed-seed dispatcher probe
`probes/probe-supply-shock-orientation.seed10.ts` (seed 10, day 2 morning,
after the year-0 night roll):

- `get_supply_shocks` returned the active `SS-0-shock-fuel-rationing` record
  (`category: "fuel"`, `priceMultiplier: 1.5`, `rationingPct: 60`,
  `expiresDay: 29`, `affectedProductIds: ["diesel"]`).
- `get_input_market` returned diesel `basePriceCents: 120`,
  `unitPriceCents: 180`, `priceMultiplier: 1.5`, `rationingPct: 60`,
  `available: 27000`, `shockIds: ["shock-fuel-rationing"]`; fertilizer remained
  at 55/60/55 with multiplier 1.
- `get_observation` carried
  `NOTICE-SHOCK-START-SS-0-shock-fuel-rationing` with
  `enablingTool: "get_input_market"`. The dedicated sale probe
  `probes/probe-supply-shock-sale.seed10.ts` (lot `L-000-CORN`) showed a
  saleable lot with `netQuoteCentsPerUnit: 461`,
  `buyerStandingMultiplier: 1`, `enablingTool: "sell_spot"` while the fuel
  shock was active.

## Gaps and caveats

- `get_observation` does not inline the active shock record or the input quotes;
  it only emits a notice whose `enablingTool` is `get_input_market`. An agent
  that reads only the top-level observation payload must make one follow-up call
  to see magnitude, duration and quotes. This is consistent with the
  enabling-tool design, but it is worth surfacing in the prompt/persona so thin
  agents do not skip the follow-up.
- The sales slice caps `saleableLots` at
  `SALES_SLICE_LIMIT` (4) sorted by lot id
  (`src/farmbench/engine/observe-views-slices.ts#SALES_SLICE_LIMIT`). Lots added
  after the first four ids do not appear in `get_observation.sales`; the agent
  must read inventory or the lot quote tool to discover them. My seed-10 probe
  reproduced this: adding `L-OBS-CORN` did not surface it because four earlier
  `L-0xx` lots filled the slice.
- The observation's `v6.fuel.quoteCentsPerL` helper (from
  `src/farmbench/engine/observe.ts#v6ObservationViews` /
  `src/farmbench/engine/machinery.ts#dieselQuoteCentsPerL`) includes the
  catalog supply-shock multiplier and macro leg but not the supplier-standing
  discount or the seeded supplier price shock. `get_input_market` is the
  authority for a settleable quote.

## Verdict

**Partial pass.** Shocks and quotes are observable before a sale through
`get_supply_shocks` and `get_input_market`, and the observation notices point
to the enabling tool. There is no top-level shock/quote readout inside
`get_observation` and the sales slice is bounded to four lots.
