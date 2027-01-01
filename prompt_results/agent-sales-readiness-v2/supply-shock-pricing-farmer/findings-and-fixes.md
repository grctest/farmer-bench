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

## Implementation status

Verified on 2027-01-01 against the current tree. F1, F2 and the catalog half of
F6 were already present in the working tree when this implementation pass
started and were re-verified; F3, F4, F5, F7 and the remaining wiring were
completed here. Every finding is now **Implemented and verified**; none is
blocked.

### F1 — Fertilizer rationing is a no-op because substitute recovery is added to the cap (High)

- **Status:** Implemented and verified.
- **Files/symbols:** `src/farmbench/engine/supply-shocks.ts#rationedSupplyQuantity` (current tree already computes recovery against the shortfall: `base = desired * rationingPct/100`, `recovered = (desired - base) * substituteShare/100`, `substituteUsed` only when `recovered > 0`). `tests/unit/engine/ecosystem-markets-supply-shocks.test.ts` pins the shortfall formula (`60% / 25%` → `70`).
- **Tests:** `tests/unit/agent-sales-readiness-v2-supply-shock-pricing-farmer.test.ts` (`F1 fertilizer substitute rationing`) asserts `10,000 × 75% + manure` → `availableQuantity: 8750, shortfallQuantity: 1250, substituteUsed: true`, and no substitutes → `7500/2500/false`.
- **Probe evidence:** `probes/probe-supply-shock-fixes.ts` (`F1` block: `availableQuantity: 8750, shortfallQuantity: 1250, substituteUsed: true`); `probes/probe-supply-shock-fertilizer.seed13.ts` re-run on 2027-01-01 shows `fertilizer-n` quote `available: 875000`, `rationingPct: 75`, and a 10,000 lb order fills `8750` with `substituteUsed: true`, `costCents: 779625`, cash delta `-779625`.
- **Intentional behavior change:** fertilizer rationing now reduces availability to 87.5% of desired (75% cap plus 50% of the shortfall recovered by manure) instead of leaving it uncapped.

### F2 — Hard/stress difficulty does not scale supply-shock frequency (Medium)

- **Status:** Implemented and verified.
- **Files/symbols:** `src/farmbench/engine/supply-shocks.ts#advanceSupplyShocks` uses `shockFrequencyMultiplierFor(input.state.runConfig)` as the fallback when no explicit `frequencyMultiplier` is passed (current tree).
- **Tests:** `tests/unit/agent-sales-readiness-v2-supply-shock-pricing-farmer.test.ts` (`F2 difficulty-scaled supply-shock frequency`) uses seed 44 with a custom 2%-annual definition: `difficulty: 'stress'` rolls it (2.5× → 5% threshold) while `standard` does not.
- **Probe evidence:** `probes/probe-supply-shock-fixes.ts` (`F2` block: `stressStarted: ["supply-test-stress"]`, `standardStarted: []`).
- **Intentional behavior change:** hard/stress runs now scale supply-shock frequency (1.5× / 2.5×) consistently with weather events.

### F3 — Seed 1 never rolls an input shock, so the suggested fixed-seed season is unexercised (Medium)

- **Status:** Implemented and verified.
- **Files/symbols changed:**
  - `src/farmbench/engine/run-config.ts`: new `supplyShockScenario?: { shockId: string }` selection, stored `activeSupplyShockScenario` state, `normalizeSupplyShockScenario` validator.
  - `src/farmbench/engine/facade.ts#createRun`: arms the named catalog shock at creation (record id `SS-SCENARIO-<shockId>`, `lastUpdateYearIndex: 0`) and refuses an unknown shock id.
  - `prompts/sales-prompts/05-supply-shock-pricing-farmer.md`: seed guidance now names `--seed 10` (fuel) and `--seed 13` (fertilizer) and documents `supplyShockScenario` for deterministic arming, instead of only `--seed 1`.
  - `lat.md/events-markets.md#Supply shocks and competitors`: documents the scenario option and its normalization.
- **Tests:** `tests/unit/agent-sales-readiness-v2-supply-shock-pricing-farmer.test.ts` (`F3 deterministic input-shock scenario on seed 1`) verifies seed 1 + `supplyShockScenario: { shockId: 'shock-fuel-rationing' }` produces an active shock and a 1.5×/60% diesel quote; unknown ids are refused.
- **Probe evidence:** `probes/probe-supply-shock-fixes.ts` (`F3` block: `active: ["shock-fuel-rationing"]`, diesel `unitPriceCents: 180`, `priceMultiplier: 1.5`, `rationingPct: 60`); `probes/probe-supply-shock-roll.ts` still shows seed 1 rolls only `shock-seed-shortage` in year 0 and no fuel/fertilizer shock in years 0–2.
- **Intentional behavior change:** validation runs can now arm an input shock deterministically on any seed without raising catalog probabilities or changing the natural seeded draws.

### F4 — `get_observation` only points at the shock read, it does not include the shock detail or quote (Low)

- **Status:** Implemented and verified.
- **Files/symbols changed:** `src/farmbench/engine/observe.ts#Observation` adds `activeSupplyShocks`; `buildObservation` publishes active records inline with `severity`, `context: "input-cost"`, `salePriceEffect: "none"` and `enablingTool: "get_input_market"` (records carry `id`, `category`, `priceMultiplier`, `rationingPct`, `expiresDay`). `lat.md/tools.md#Observations` documents the readout.
- **Tests:** `tests/unit/agent-sales-readiness-v2-supply-shock-pricing-farmer.test.ts` (`F4 inline active supply-shock observation`) checks the inline record and disclosure fields.
- **Probe evidence:** `probes/probe-supply-shock-fixes.ts` (`F4` block: `activeSupplyShocks: ["shock-fuel-rationing"]`, `salePriceEffect: "none"`, `enablingTool: "get_input_market"`).
- **Intentional behavior change:** an agent that never follows the `SUPPLY_SHOCK_STARTED` notice now still sees the active shock magnitude, ration and expiry directly in `get_observation`.

### F5 — `saleableLots` is capped at four lots sorted by id, hiding later lots from the observation (Low)

- **Status:** Implemented and verified.
- **Files/symbols changed:** `src/farmbench/engine/observe.ts#SalesObservation` adds `saleableLotsTotal`; `src/farmbench/engine/observe-views.ts#buildSalesObservationSlices` sets it and retains the marketable/graded-first ranking, `saleableLotsDropped` and `inventoryLookupTool: "get_inventory"` when rows are dropped. `lat.md/tools.md#Observations` documents the ranking, totals and lookup tool.
- **Tests:** `tests/unit/agent-sales-readiness-v2-supply-shock-pricing-farmer.test.ts` (`F5 bounded saleable-lot slice honesty`) builds five inert diesel lots plus a graded corn lot `Z-LATE-CORN` and asserts `saleableLotsTotal: 6`, `saleableLotsDropped: 2`, `inventoryLookupTool: 'get_inventory'`, and that the later graded lot appears in the four-row slice.
- **Probe evidence:** existing audit evidence that later lots were hidden remains in `probes/probe-supply-shock-orientation.seed10.ts`; the new test demonstrates the fixed discovery behavior.
- **Intentional behavior change:** the sales slice is no longer a pure id-limited slice; marketable/graded lots are ranked first and truncation is reported honestly.

### F6 — Supplier price shock is catalog-wired only for diesel (Low / scope)

- **Status:** Implemented and verified.
- **Files/symbols:** no catalog change was needed in this pass because the current tree already sets `price_shock_events: true` on `coop_standard`, `seed_alt`, `feed_mill` and `fuel_terminal` in `src/farmbench/catalog/data/products/manifest.json`. The quote/order wiring in `src/farmbench/tools/registry/market-input-quote.ts#inputMarketQuote` and `src/farmbench/engine/input-market.ts#placeInputOrder` reads that flag.
- **Tests:** `tests/unit/agent-sales-readiness-v2-supply-shock-pricing-farmer.test.ts` (`F6 fertilizer supplier price shock`) verifies `fertilizer-n` (`coop_standard`) quotes `priceShockApplied: true` on seed 20 and that an order settles the same shocked unit price.
- **Probe evidence:** `probes/probe-supply-shock-fixes.ts` (`F6` block: `supplierId: "coop_standard"`, `priceShockEvents: true`, `priceShockApplied: true`, `unitPriceCents: 69`).

### F7 — `revalidateSupplyShockExposure` never runs on shock expiry (Low)

- **Status:** Implemented and verified.
- **Files/symbols changed:** `src/farmbench/engine/supply-shocks.ts#advanceSupplyShocks` now calls `revalidateSupplyShockExposure` only when `started.length > 0`; the helper docstring states that a delivery rationed when a shock starts stays reduced after expiry (and transport/bridge delays are not rolled back). `lat.md/events-markets.md#Supply shocks and competitors` records the same rule.
- **Tests:** `tests/unit/agent-sales-readiness-v2-supply-shock-pricing-farmer.test.ts` (`F7 shock expiry keeps rationed deliveries stable`) starts a fuel shock, rationed a 100 L delivery to 60, advances to the expiry-only day and asserts the scheduled quantity stays 60 and cash is unchanged (no second refund).
- **Probe evidence:** the same test exercises `advanceSupplyShocks` expiry directly; the original audit's expiry evidence remains in `probes/probe-supply-shock-season.seed10.ts`.
- **Intentional behavior change:** the caller guard and comment now match the implemented start-only revalidation semantics.

### Informational notes

- `get_supply_shocks` still publishes category-scoped `priceMultiplier`/`rationingPct` only when a category (optionally productId) is supplied; `get_input_market` remains the settleable per-product quote authority. `get_input_market` continues to echo unsupported filters in `ignoredArgs` rather than silently narrowing nothing. No code change was needed for either note.

