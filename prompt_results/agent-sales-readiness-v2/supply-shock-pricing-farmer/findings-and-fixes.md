# Findings and fixes

Audit date: 2026-12-28. Prompt:
`prompts/sales-prompts/05-supply-shock-pricing-farmer.md`. Findings are ordered
by severity; every finding has a source-level citation or a fixed-seed
dispatcher probe.

## F1 — Fertilizer rationing is a no-op because substitute recovery is added to the cap (High)

**Evidence:** `src/farmbench/engine/supply-shocks.ts#rationedSupplyQuantity`
computes `available = desired * min(1, rationingPct/100 + recovery/100)`.
For `shock-fertilizer-spike` (`rationing_pct: 75`, `substitutes: ["manure"]`,
default recovery 50%) this becomes `min(1, 1.25) = 1`: the 75% cap never
reduces availability and `substituteUsed` is still true with zero shortfall.
This contradicts `lat.md/events-markets.md#Supply shocks and competitors`
("substitutes recover a provisional 50% of a shortfall").

**Runtime proof:** `probes/probe-supply-shock-fertilizer.seed13.ts` (seed 13,
day 2): `fertilizer-n` quote shows `rationingPct: 75, available: 900000`;
`order_input` of 10,000 lb fills 9,000 (standing cap 90%), not 6,750
(`10,000 × 0.9 × 0.75`); `substituteUsed: true`.

**Fix:** calculate the recovery against the shortfall, not against the desired
quantity:

```ts
// src/farmbench/engine/supply-shocks.ts#rationedSupplyQuantity
const base = input.desiredQuantity * (input.rationingPct / 100);
const shortfall = input.desiredQuantity - base;
const recovered = shortfall * (recovery / 100);
const availableQuantity = Math.min(input.desiredQuantity, base + recovered);
const substituteUsed = substitutes.length > 0 && recovered > 0;
```

Add a unit test for `{ desiredQuantity: 10000, rationingPct: 75,
substitutes: ['manure'] }` expecting `availableQuantity: 8750`,
`shortfallQuantity: 1250`, `substituteUsed: true`; and one with no substitutes
expecting 7500/2500/false. Both `placeInputOrder` and `inputMarketQuote` call
this helper, so the read and order paths will reconcile automatically.

**Existing test to update (not modified by this audit):**
`tests/unit/engine/ecosystem-markets-supply-shocks.test.ts:172-187` currently
pins the additive formula (`rationingPct: 60, substituteRecoveryPct: 25` →
`availableQuantity: 85`). Under the documented shortfall semantics the same
inputs yield `60 + 40 * 0.25 = 70`; that assertion must be updated with the
fix.

## F2 — Hard/stress difficulty does not scale supply-shock frequency (Medium)

**Evidence:** `src/farmbench/engine/supply-shocks.ts#advanceSupplyShocks` uses
`input.state.runConfig?.shockFrequencyMultiplier ?? 1`.
`src/farmbench/engine/run-config.ts#resolveRunConfig` stores the multiplier only
when it is <= 1; hard (1.5) and stress (2.5) are derived through
`src/farmbench/engine/run-config.ts#shockFrequencyMultiplierFor`, which the
event system calls (`src/farmbench/engine/events.ts`). Supply shocks therefore
remain at 1.0 on hard/stress while events scale.

**Fix:** in `advanceSupplyShocks` resolve the fallback through
`shockFrequencyMultiplierFor(input.state.runConfig)` instead of the raw
`runConfig?.shockFrequencyMultiplier ?? 1` (import it from `run-config.ts`),
or pass `frequencyMultiplier` from `createSupplyShockSystem` using the same
helper. Add a unit test that `advanceSupplyShocks` with
`difficulty: 'stress'` and a definition whose `annual_probability` is 0.02
rolls when the draw is < 0.05 and not when only the standard 0.02 threshold is
met.

## F3 — Seed 1 never rolls an input shock, so the suggested fixed-seed season is unexercised (Medium)

**Evidence:** `probes/probe-supply-shock-roll.ts` shows
`rollSupplyShocks(seed: '1')` returns `[]` for years 0, 1 and 2 with the
shipped catalog. Seed 10 is the first fuel seed, seed 13 the first fertilizer
seed. The prompt says to use "for example `--seed 1`"; on that seed the whole
supply-shock persona has no shock to observe or price. Conversely, on seed 10
the shock is live but an idle farm cannot reach day 365: the clean season and
engine burn probes go `BANKRUPT` at day 156 (`insolvent`) / day 157
(`persistent_negative_cash`), and the scripted year driver stops at day 171
(`completedYears: 0`, `navCents: -1,602,536`), so a full-year shock-season
demo also needs an operating strategy or a more viable seed.

**Fix options (choose one):**

- Document the exercise seed in the prompt/leaderboard seed set (seed 10 fuel,
  seed 13 fertilizer) and require an operating plan that survives to harvest,
  and/or
- add a scenario fixture (`runConfig`/`disasterCampaign`-style) that arms a
  one-year shock for this persona's validation run, and/or
- raise `annual_probability` in
  `src/farmbench/catalog/data/supply-shocks/shocks.json` (the two input shocks
  currently total 0.13/year) until a standard 365-day season reliably contains
  at least one input shock.
- Identify/publish a seed that both rolls an input shock and completes the
  scripted reference year, so the shock persona can be validated end-to-end.

## F4 — `get_observation` only points at the shock read, it does not include the shock detail or quote (Low)

**Evidence:** `src/farmbench/engine/observe.ts#buildObservation` emits the
`SUPPLY_SHOCK_STARTED` notice with `enablingTool: "get_input_market"` (see
`probes/probe-supply-shock-orientation.seed10.ts`), while active shock fields
and fuel/fertilizer quotes live only in `get_supply_shocks` and
`get_input_market`. An agent that never follows the notice can still run a
whole day without seeing the shock magnitude or rations.

**Fix:** in `buildObservation`, add a small `activeSupplyShocks` summary to the
`domains`/`market` slice (id, category, priceMultiplier, rationingPct,
expiresDay, salePriceEffect) or expose the existing
`supplyShockReadContext(...)` as an `activeSupplyShocks` field. The notice's
`enablingTool` can remain `get_input_market` for the full quote. The field is
read-only and adds no new authority.

## F5 — `saleableLots` is capped at four lots sorted by id, hiding later lots from the observation (Low)

**Evidence:** `src/farmbench/engine/observe-views.ts#buildSalesObservationSlices`
uses `[...state.inventory].filter(...).sort(byId).slice(0, SALES_SLICE_LIMIT)`
with `SALES_SLICE_LIMIT = 4`
(`src/farmbench/engine/observe-views-slices.ts#SALES_SLICE_LIMIT`). In
`probes/probe-supply-shock-orientation.seed10.ts`, the injected `L-OBS-CORN`
lot did not appear because four earlier inventory lots filled the slice; the
agent must use `get_inventory` or `get_spot_quote` to discover it.

**Fix:** for large inventories, add a bounded but non-starving slice (e.g.
prioritize saleable crop lots with open quotes, or add `saleableLotsTotal` and
a cursor/product filter to `get_observation`). At minimum document in
`lat.md/tools.md#Observations` that the sales slice is sorted by id and capped
at four, and that agents should consult inventory for full lot discovery.

## F6 — Supplier price shock is catalog-wired only for diesel (Low / scope)

**Evidence:** `src/farmbench/catalog/data/products/manifest.json` has
`price_shock_events: true` only for `fuel_terminal`. The prompt's lens names
both fuel and fertilizer; fertilizer gets the catalog shock multiplier but no
supplier price shock. The catalog also gives `feed_mill` only `strike_exposure`.

**Fix:** if the scope intends fertilizer supplier shocks, add
`price_shock_events: true` to the fertilizer/co-op supplier policy (e.g.
`coop_standard`) and expose it in the quote read; otherwise record explicitly
in the persona/doc that the seeded supplier price shock is a fuel-only
policy so an agent does not wait for a fertilizer supplier shock.

## F7 — `revalidateSupplyShockExposure` never runs on shock expiry (Low)

**Evidence:** `src/farmbench/engine/supply-shocks.ts#revalidateSupplyShockExposure`
returns immediately when `input.started.length === 0`
(`if (input.started.length === 0) return ...`), yet `advanceSupplyShocks`
calls it when `started.length > 0 || expired.length > 0`. On an expiry-only
night (`probes/probe-supply-shock-season.seed10.ts`, day 30,
`SS-0-shock-fuel-rationing` moved to `status: "expired"`) the helper therefore
short-circuits and no delivery revalidation or notice is produced. The helper
comment ("Revalidates active purchases and contracts after a shock starts or
ends") overstates what the code does.

**Impact:** Low. Rationed deliveries already reduced when a shock started stay
reduced (the expected settlement), and the work-order fuel surcharge reads
`activeSupplyShocks` directly. This is a doc/guard mismatch rather than a
settlement failure.

**Fix:** either narrow the comment to "after a new shock starts" and change the
caller guard to `if (started.length > 0)`, or add an explicit expiry branch if
restoring/adjusting deliveries on expiry is intended. Add a unit test that
starts a shock, places a delivery, expires the shock and asserts the intended
scheduled quantity.

## Informational notes

- `get_supply_shocks` returns `priceMultiplier`/`rationingPct` only when a
  `category` (and optionally `productId`) is supplied; with no args the active
  records still expose their per-record fields. Fine, but the board should tell
  the agent to pass a category for the rolled-up multiplier.
- `get_input_market` ignores declared supplier/product/page filters and echoes
  them in `ignoredArgs` (`src/farmbench/tools/registry/markets.ts#ignoredMarketReadArgs`).
  This is honest but forces the agent to filter client-side.

## Summary table

| ID | Severity | Finding | Primary owner |
|---|---|---|---|
| F1 | High | Fertilizer substitute recovery cancels the 75% ration | `engine/supply-shocks.ts#rationedSupplyQuantity` |
| F2 | Medium | Difficulty multiplier ignored for supply shocks | `engine/supply-shocks.ts#advanceSupplyShocks` |
| F3 | Medium | Seed 1 has no input shock in year 0–2 | catalog/persona seed choice |
| F4 | Low | Observation lacks inline shock detail/quote | `engine/observe.ts#buildObservation` |
| F5 | Low | `saleableLots` slice caps at 4 by id | `engine/observe-views.ts#buildSalesObservationSlices` |
| F6 | Low | Supplier price shock is fuel-only in catalog | `catalog/data/products/manifest.json` |
| F7 | Low | Revalidation never runs on shock expiry (comment mismatch) | `engine/supply-shocks.ts#revalidateSupplyShockExposure` |
