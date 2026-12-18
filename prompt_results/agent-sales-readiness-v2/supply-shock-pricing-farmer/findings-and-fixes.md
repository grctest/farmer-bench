# Findings and fixes

Lens: input-side supply shocks re-quote fuel and fertilizer while
output-commodity shocks may be absent.

Severity: **High** = blocks the persona or lets a documented physical
constraint be evaded; **Medium** = reachable but wrong, unobservable, or an
advisory-only mechanic presented as live; **Low** = provenance, dead seam,
latent mismatch or boundary-policy debt.

**Totals: High 3, Medium 7, Low 9.**

| Id | Severity | Finding |
|---|---|---|
| S1 | High | The --seed 1 season rolls no supply shock at all |
| S2 | High | `refuel` yard restock bypasses supply-shock rationing |
| S3 | High | Substitute recovery cancels the rationing cap (fertilizer/grid never ration) |
| S4 | Medium | Hard/stress shock-frequency multiplier is dropped for supply shocks |
| S5 | Medium | No output-commodity shock path; sale prices never re-quote |
| S6 | Medium | Three of six catalog shocks have no priced consumer |
| S7 | Medium | The committed persona lens is a corn-price proxy, not a shock probe |
| S8 | Medium | The paid `supply_shock` advice topic returns the unshocked price |
| S9 | Medium | `inputMarket.stock`/`reputation` has no live writer |
| S10 | Medium | Record `severity` prices nothing |
| S11 | Low | Shock durations share one RNG index |
| S12 | Low | `get_input_market` is not marked read-only |
| S13 | Low | Observation diesel quote omits the catalog diesel product |
| S14 | Low | Duplicate shock-advance path inside `createMarketSystem` is dead |
| S15 | Low | Lifecycle drivers inject `shockFrequencyMultiplier` values the invariant rejects |
| S16 | Low | Crop-guide enterprise margin ignores live input quotes |
| S17 | Low | (a) `costCents` is silently swallowed on `order_input`; (b) `buy_input` is a phantom tool name |
| S18 | Low | Rationing ignores the product filter that pricing honours |
| S19 | Low | No shock opportunity lever or durable reminder in the observation |

---

## S1 — High — The --seed 1 season rolls no supply shock at all

**Where:** `src/farmbench/engine/supply-shocks.ts#rollSupplyShocks` (line 238),
`#advanceSupplyShocks` (line 279), `src/farmbench/catalog/data/supply-shocks/shocks.json`.

**Observed:** at standard difficulty (`frequencyMultiplier` 1) seed 1 rolls no
shock in years 0–2 (and none through year 4 in the 5-year sweep). The CLI
default seed is `'1'` (`src/farmbench/cli/commands/run.ts` via
`settings.resolveSeed(..., '1')`), the committed reference seeds are
`['1','2','3']` (`scripts/reference-year-common.ts#REFERENCE_SEEDS`) and the
lens fallback seed is `'3'`
(`src/farmbench/runner/scenario-library.ts#LENS_COUNTERFACTUAL_FALLBACK_SEED`).
A 365-day run covers year 0 only, so no shock ever exists in the scored season.
Across seeds 1–100 only 24 roll a year-0 shock; seeds 1–6 roll none.

**Evidence / caller chain:** `dispatcher.ts#createSession` →
`systems.ts#catalogSystemOptions` → `supplyShocks: createSupplyShockSystem(...)`
→ `createStandardSystems` → `runTick` → `advanceSupplyShocks` →
`rollSupplyShocks`. Probe (runtime-probed):
`rollSupplyShocks({seed:'1',definitions, yearIndex:0, day:1})` → `[]`;
`advanceSupplyShocks` on a real seed-1 state → `started: []`, `records: 0`;
with `frequencyMultiplier: 2.5` seed 1 rolls `shock-fertilizer-spike`.

**Fix:** guarantee one shock per year by a second seeded weighted pick when no
Bernoulli arm fires, or publish and use a shock-bearing benchmark seed set
(seed 7+ verified), or add an explicit `supplyShockMinimumPerYear` run-config
option. Keep the draw seed-addressed; do not use wall clock. Then regenerate
any baseline that changes.

---

## S2 — High — `refuel` yard restock bypasses supply-shock rationing

**Where:** `src/farmbench/tools/registry/machinery-logistics.ts#refuelToolEntry`
(line 796) → `#orderYardFuel` (line 1323); contrast
`src/farmbench/engine/input-market.ts#placeInputOrder` (lines 728–750).

**Observed:** `orderYardFuel` prices diesel with
`machinery.ts#dieselQuoteCentsPerL` (shock multiplier applied) but never calls
`supplyShockRationingPct` or `rationedSupplyQuantity`. Under a 60% fuel shock,
`refuel {litres:1000}` schedules the full 1,000 L for 185,250 cents, while
`order_input {product:'diesel',quantity:1000}` is cut to 540 L.

**Evidence / caller chain:** dispatcher → `refuelToolEntry` → `orderYardFuel` →
`fuelDeliveryCostCents`/`scheduleFuelDelivery`; the shock is read only inside
`dieselQuoteCentsPerL`. Probe (runtime-probed): full delivery vs 540 L above;
without a shock 1,000 L at 128,250 vs 900 L at 120 c/L through `order_input`.

**Fix:** route every diesel purchase (yard restock, pump, order_input) through
one shared purchase helper that applies `supplyShockRationingPct` and
`rationedSupplyQuantity` before scheduling, or at minimum apply the same cut in
`orderYardFuel` and return `PARTIAL_FILL` with `rationingPct`. Keep the delivery
fee/bulk ladder as a separate pricing term.

---

## S3 — High — Substitute recovery cancels the rationing cap

**Where:** `src/farmbench/engine/supply-shocks.ts#rationedSupplyQuantity`
(line 202).

**Observed:** the code computes
`available = desired × min(1, rationingPct/100 + recovery/100)`. With the
catalog's fertilizer shock (75%) and `substitutes: ['manure']` (50%), that is
125% → clamped to 100%, so a fertilizer order is never rationed. The grid shock
(50% + generator) has the same cancellation. The doc says the helper "recovers
a provisional 50% of a shortfall" (`lat.md/events-markets.md`).

**Evidence:** a 10-unit fertilizer order with the fertilizer record fulfils the
same 9 units as without it (the 9 is supplier standing 0.9), and the quote's
`available` is unchanged at 900,000. Only no-substitute shocks (fuel 60%,
parts 70%) can ration: fuel 1,000 L → 540 L. Probe (runtime-probed):
`rationedSupplyQuantity({desiredQuantity:100, rationingPct:75,substitutes:['manure']})`
→ `{availableQuantity:100, shortfallQuantity:0, substituteUsed:true}`; the
documented 50%-of-shortfall result would be 87.5.

**Fix:** `available = desired × (cap + (1 − cap) × recovery)` (with `cap` and
`recovery` in 0..1). Pin 75% + 50% → 87.5 in a unit test. Re-check the fuel
shock (no substitutes) stays 60%.

---

## S4 — Medium — Hard/stress shock-frequency multiplier is dropped for supply shocks

**Where:** `src/farmbench/engine/supply-shocks.ts#advanceSupplyShocks`
(lines 291–294) reads `state.runConfig?.shockFrequencyMultiplier` directly;
`src/farmbench/engine/run-config.ts#resolveRunConfig` stores it only when
`≤ 1` (lines 287–289); `#shockFrequencyMultiplierFor` (line 366) derives 1.5/2.5
from `difficulty`.

**Observed:** a hard run has `difficulty: 'hard'` and no stored multiplier, so
`advanceSupplyShocks` uses 1.0. Seed 6, hard: live path starts no shock;
`shockFrequencyMultiplierFor(runConfig)` reports 1.5; passing
`frequencyMultiplier: 1.5` explicitly starts `shock-fertilizer-spike`.

**Evidence / caller chain:** `createSupplyShockSystem` (line 352) →
`advanceSupplyShocks`. The event system uses the helper correctly
(`src/farmbench/engine/events.ts`, line ~1241), so the two shock families
disagree on difficulty.

**Fix:** replace the raw read with
`shockFrequencyMultiplierFor(input.state.runConfig)`.

---

## S5 — Medium — No output-commodity shock path; sale prices never re-quote

**Where:** `src/farmbench/catalog/data/supply-shocks/shocks.json` (input
categories only); `src/farmbench/engine/supply-shocks.ts#supplyShockPriceMultiplier`
callers; `src/farmbench/engine/markets.ts#sellSpotLot` /
`src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` (no shock
import); `src/farmbench/engine/market-rhythm.ts#supplyShockReadContext`
(`salePriceEffect: 'none'`).

**Observed:** an active shock can raise an input quote and ration an input
order, but it never moves a crop/livestock/finished-good sale quote. The
`get_supply_shocks` description states this explicitly. `get_market_prices`
returns a byte-identical payload with and without two active records.

**Evidence / caller chain:** `marketsToolEntries#get_input_market` is the only
shock reader in the sale registry; `sellSpotLot` → `spotQuoteForLot` has no
supply-shock parameter. Probe (runtime-probed): identical `get_market_prices`
payload (corn 460) with/without shocks.

**Fix:** if output shocks are intended, add commodity categories to the catalog
and apply the multiplier in `spotQuoteForLot`/`settledLotPriceCents` behind an
explicit `salePriceEffect` field; otherwise rename the persona to input-cost
shock pricing and document the absence in the prompt and the tool readout.

---

## S6 — Medium — Three of six catalog shocks have no priced consumer

**Where:** `src/farmbench/catalog/data/supply-shocks/shocks.json` rows
`shock-parts-shortage`, `shock-grid-outage`, `shock-broadband-loss` (and
`shock-bridge-closure`, which only delays).

**Observed:**

- `shock-grid-outage`: targets `utility`; the only utility product,
  `electricity`, has `supplier_id: null` (`src/farmbench/catalog/data/products/utility.json`)
  so it cannot be ordered, and `src/farmbench/engine/power-system.ts` never
  reads `supplyShocks`. The shock does not cause a power outage.
- `shock-parts-shortage`: category `parts` has no product; the repair and shop
  paths (`machinery.ts#repairPartsDelayDays`, `shop.ts`) do not read shocks.
- `shock-broadband-loss`: multiplier 1 and rationing 0 with no affected
  category - a notice only.
- `shock-bridge-closure`: no price/ration effect, but
  `revalidateSupplyShockExposure` does delay deliveries and contracts - real.

**Evidence:** a repo-wide search for the shock ids finds them only in
`shocks.json`; no handler branches on them.

**Fix:** wire grid to `power-system.ts` outage state, parts to repair lead time
or `SHOP_PARTS` availability, and broadband to information fidelity/advice lag;
or remove those catalog rows so the advertised shock set equals the modelled
set. Add a catalog lint requiring every shock id to have a consumer.

---

## S7 — Medium — The committed persona lens is a corn-price proxy, not a shock probe

**Where:** `src/farmbench/runner/lifecycle-drivers-environmental.ts` line 1149
(`marketLens('supply-shock-pricing-farmer', 'market.corn price', 560, 300, ...)`),
`#marketLens` line 718.

**Observed:** `marketLens` only rewrites `market.corn` and stocks a synthetic
corn lot; it creates no supply-shock record and reads no shock function. The
committed evidence
(`docs/reference/scripted-year-baseline.json` `lensCounterfactuals[59]`,
seed 3, cash delta 13,948, `pass: true`) would still pass if every supply-shock
function were deleted. The seam field honestly says `market.corn price`, but
the lens id claims supply-shock pricing.

**Fix:** add a lens transform that injects a fixed record through
`createSupplyShockRecord` in the careful arm (and none in the control), and
price an input-cost-aware ordering/sale step. Regenerate the reference artifact
after review.

---

## S8 — Medium — The paid `supply_shock` advice topic returns the unshocked price

**Where:** `src/farmbench/engine/market-advice.ts#adviceTopicTruth` (line 232),
`supply_shock` branch (line 283) calls
`supplyShockReadContext(records, clock)` with no category or product.

**Observed:** `supplyShockReadContext` then leaves `priceMultiplier`
`undefined`, so `truth = price × 1`. Probe (runtime-probed): truth 460 with and
without an active fuel record, even though `get_supply_shocks({category:'fuel'})`
reports 1.5.

**Fix:** resolve the subject crop's product/category before calling the context,
or remove `supply_shock` from the advertised topic list. Paid advice must not be
a no-op relative to a free read.

---

## S9 — Medium — `inputMarket.stock`/`reputation` has no live writer

**Where:** `src/farmbench/engine/state/types.ts` `inputMarket` (line ~314);
read by `src/farmbench/engine/input-market.ts` (line 677) and
`src/farmbench/tools/registry/market-input-quote.ts` (line 138); validated by
`src/farmbench/engine/state/invariants-extra.ts` (line ~2744). No writer in
`src/farmbench` (a repo-wide search finds only reads, the type and the
invariant).

**Observed:** a normal run has no seam, so `orderStock` is always the category
cap; stock never depletes with purchases and `reputation` never tracks the live
reputation authority. Probe (runtime-probed): injecting
`inputMarket: {stock: 0, reputation: 50}` makes `order_input` return
`STOCK_OUT`, proving the read is live - but nothing produces that state.

**Fix:** write the seam from the purchase/delivery paths (deplete on order,
replenish on delivery) and mirror supplier standing into it, or delete the seam
and its invariant so the market has one authority.

---

## S10 — Medium — Record `severity` prices nothing

**Where:** `src/farmbench/engine/state/advanced-systems-state.ts`
`SupplyShockRecordState.severity` (line ~348);
`src/farmbench/engine/supply-shocks.ts` lines 58–61 (write) and 371 (readout).

**Observed:** `supplyShockPriceMultiplier` reads `priceMultiplier` and
`supplyShockRationingPct` reads `rationingPct`; neither reads `severity`. The
catalog's 0.3–0.7 severities are display-only.

**Fix:** price severity explicitly (for example scale the excess multiplier and
the rationing shortfall by severity and publish the derived values), or drop the
field from the record.

---

## S11 — Low — Shock durations share one RNG index

**Where:** `src/farmbench/engine/supply-shocks.ts#createSupplyShockRecord`
(lines 33–39): `uniform(seed,'supply.shocks',absoluteDay, 'duration', 0)`.

**Observed:** every shock created on the same absolute day reads the same
uniform value because the definition id is not part of the address; durations
are perfectly rank-correlated across definitions.

**Fix:** use `'duration-' + definition.id` (or an index derived from the id) as
the phase string.

---

## S12 — Low — `get_input_market` is not marked read-only

**Where:** `src/farmbench/tools/registry/markets.ts` `get_input_market` entry
(line ~2020) has no `readOnly: true`, while
`src/farmbench/tools/registry/advanced-systems.ts#supplyShocksTool` does.

**Observed:** `isReadOnlyTool` returns false, so the principal input-cost
orientation read is excluded from reflection windows and is not projected as a
read at the dispatcher boundary. It mutates nothing.

**Fix:** add `readOnly: true` to the `get_input_market` entry.

---

## S13 — Low — Observation diesel quote omits the catalog diesel product

**Where:** `src/farmbench/engine/observe.ts#buildObservation` lines 287–292
call `dieselQuoteCentsPerL({supplyShocks, market, yearIndex, day})` without
`catalogProduct`.

**Observed:** the observation uses the 120 c/L fallback while the order,
refuel and scheduler paths pass the catalog product. Today both are 120, so
they agree by coincidence; a catalog price edit would split the read from the
settlement.

**Fix:** thread `catalog.products` diesel into the observation's quote call, or
route through one helper that always resolves the catalog product.

---

## S14 — Low — Duplicate shock-advance path inside `createMarketSystem` is dead

**Where:** `src/farmbench/engine/market-system.ts#createMarketSystem`
(lines 442–458) calls `advanceSupplyShocks` when
`options.supplyShocks` is supplied; the only in-repo caller,
`src/farmbench/engine/systems.ts` line 196, passes only `grainHandling`.

**Observed:** live supply-shock advancement happens exclusively in the separate
`supplyShocks` tick system. The market-system path survives only for direct test
callers; two instances would read the same completed clock but are two
authorities for expiry/notices.

**Fix:** delete the option (and update the tests) or make it the single path and
drop the separate tick system.

---

## S15 — Low — Lifecycle drivers inject `shockFrequencyMultiplier` values the invariant rejects

**Where:** `src/farmbench/runner/lifecycle-drivers.ts` lines 850, 861
(`shockFrequencyMultiplier: 2`) and 1235 (`3`);
`src/farmbench/engine/state/invariants-advanced-systems.ts` line 522
(`optionalUnitInterval`, i.e. [0,1]).

**Observed:** the only in-repo code that forces a high shock frequency writes a
run-config value that `assertStateInvariants` rejects at the next Night close.

**Fix:** use a validated test-only option (for example the
`createSupplyShockSystem({frequencyMultiplier})` parameter) instead of an
out-of-range run-config field.

---

## S16 — Low — Crop-guide enterprise margin ignores live input quotes

**Where:** `src/farmbench/catalog/economics.ts#cropEconomicIndicators`
(line 162; seed at `seedCostCentsPerAcre`, nitrogen at line ~130 from
`product.base_price.amount_cents`), called by
`src/farmbench/tools/registry/observability.ts` line ~1741.

**Observed:** the margin an agent reads before choosing an enterprise is priced
at catalog base input costs, so an active shock multiplier never reaches it.

**Fix:** accept an optional live input-quote argument, or label the figure
`unshocked catalog estimate`.

---

## S17 — Low — (a) `costCents` is swallowed on `order_input`; (b) `buy_input` is a phantom tool name

**Where (a):** `src/farmbench/tools/input-schema-fallbacks.ts#READ_ONLY_IGNORED_ARG_KEYS`
(line 764) includes `costCents`; `inputActionSchema('order_input')`
(`src/farmbench/tools/registry/inputs.ts`, line 56) adds it to the provider
schema; `costCents` is not in `REJECTED_PRICE_ARG_KEYS`, so
`dispatcher.ts#assertSourceDerivedArgs` does not echo it and `placeInputOrder`
never reads it.
**Where (b):** `src/farmbench/tools/registry/field-work.ts` line 296 tells the
agent to use `buy_input/order_input`; `findTool('buy_input')` is `undefined`
(probed).

**Fix:** move `costCents` into the echoed/rejected set or remove it from the
input schema; change the description to name only `order_input`.

---

## S18 — Low — Rationing ignores the product filter that pricing honours

**Where:** `src/farmbench/engine/supply-shocks.ts#supplyShockRationingPct`
(line 143) and `#supplyShockSubstitutes` (line 175) take no product id, while
`#supplyShockPriceMultiplier` (line 113) does.

**Observed:** a product-filtered record would re-price only the listed SKUs but
ration the whole category. `advanceSupplyShocks` currently lists every product
of the affected categories, masking the difference.

**Fix:** thread the product id (and use `supplyShockAffectsProduct`) through the rationing and substitute reads.

---

## S19 — Low — No shock opportunity lever or durable reminder in the observation

**Where:** `src/farmbench/engine/profit-opportunities.ts#PROFIT_OPPORTUNITIES`
contains no supply-shock or input-cost lever (repo-wide search for
`shock|supply` in that file: no matches); the only hint is the once-keyed
`SUPPLY_SHOCK_STARTED` notice mapped to `get_input_market` in
`src/farmbench/engine/observe-alerts.ts` (`NOTICE_TOOL_BY_CODE`).

**Observed:** a long-running shock produces one start notice and then no
reminder; the agent must remember to call the read tool. `INPUT_ETA_REVISED`,
`SUPPLY_SHOCK_ORDER_RATIONED` and `FUEL_RATIONED` have no enabling-tool mapping.

**Fix:** add an input-cost lever to `PROFIT_OPPORTUNITIES` with
`requires: ['get_supply_shocks']`, and map the ration codes to `get_input_market`/`refuel`.

---

## Non-findings (checked, working)

- `createSupplyShockRecord` validates dates and produces a bounded duration inside the catalog band.
- `expireSupplyShocks` runs every tick from the live system, so an expired record stops moving quotes.
- `supplyShockPriceMultiplier` stacks multiplicatively and floors at 1.
- The supplier shock draw is identical in the quote read and the order settlement.
- `sellSpotLot` refuses a caller price and settles the canonical lot quote (except engine-derived, non-sample prices).
- The catalog is loaded, cross-reference-validated and hash-pinned in run provenance.
