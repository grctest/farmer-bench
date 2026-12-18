# Findings and fixes

Severity: **High** = blocks or mints value; **Medium** = reachable but wrong,
unobservable or blocks a key action; **Low** = documentation/provenance debt.

Every finding cites a `file#symbol` pair with its live-caller chain or a
fixed-seed probe under `probes/`. No test suite was run.

## Summary

| Id | Severity | Finding |
|----|----------|---------|
| F1 | High | Spot-family payables capped at lot book value; pulse upside above book is unreachable |
| F2 | Medium | Pre-harvest pulse cancelled by harvest pulse and buried under path noise |
| F3 | Medium | Volatility / mean-reversion / pulse constants unprovenanced; `BASE_PRICES_CENTS` has no caller |
| F4 | Medium | `sell_spot` provider schema omits `quantity`/`lotId`; schema-following sale fails |
| F5 | Medium | `place_limit_order.priceCents` published `readOnly`; zero-price order silently expires |
| F6 | Medium | `place_limit_order` scheduled-id allocation can collide and be rejected |
| F7 | Low | Catalog base-price unit dropped by `createMarketState` |
| F8 | Low | `marketPrice` docstring promises a profile fallback the code does not do |
| F9 | Low | Committed `pulse_grain_sale` and `limit_order_fill` scenarios do not exercise their names |
| F10 | Low | No agent readout of the computed seasonal factor or pulse width |
| F11 | Low | `get_market_prices` advertises paging/filter args it silently ignores |
| F12 | Low | Forecast replay fallback uses a different market than the run and is unreachable |

---

## F1 (High) — Spot-family payables are capped at lot book value

**Where:** `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`
(cap at `Math.min(settledValueCentsPerUnit, gradeAdjustedMarketPriceCents)`).

**Live-caller chain:** `markets.ts#spotQuoteForLot` → `markets.ts#sellSpotLot`
→ `tools/registry/markets-tool-sell-spot.ts#sell_spot`,
`tools/registry/logistics.ts` `settle_elevator`,
`engine/market-system.ts#settleLimitOrdersNight`,
`tools/registry/market-channels.ts` direct sale. Book value writer:
`engine/crop-completion-harvest.ts` (`valueCentsPerUnit` from
`crop.base_price.amount_cents * settledValueFactor - dockagePerUnit`).
Forward delivery (`engine/marketing-contracts.ts#settleDueForwardContracts`)
passes `priceIsStateDerived = true`, so it escapes the cap.

**Evidence (fixed seed 1):** `probes/probe-pulse-sale.ts`, 100-bu corn lot at
460c/bu book:

```
day 150 quote 450 -> settled 45000
day 225 quote 403 -> settled 40300
day   1 quote 462 -> settled 46000
day 117 quote 514 -> settled 46000   (strongest quote day)
spotTimingEnvelope: meanQuote 454.2, meanPayable 447.8, maxPayable 460
```

**Observed:** the harvest discount is fully transmitted, but no spot/limit/
elevator sale can pay more than the lot's book value, so the pre-harvest premium
above book never reaches cash. The seasonal path is downside-only for the spot
family.

**Fix:** at market outlets, treat an engine-stamped harvest lot's book value as
cost basis (`bookValueIsCostBasisOnly: true` when `harvestReport` is present, or
a dedicated `marketValueAuthority` flag) so `gradeAdjustedMarketPriceCents`
governs; keep caller marks rejected by the existing `priceIsStateDerived`
gate. This changes NAV on sale, so it needs golden/reference review.

---

## F2 (Medium) — The pre-harvest pulse is weaker than the path noise

**Where:** `src/farmbench/engine/markets.ts#seasonalMarketFactor`
(widths 45/36, `PRE_HARVEST_PREMIUM = 0.04`, `HARVEST_DISCOUNT = 0.1`);
`#DEFAULT_PRICE_PROFILES` (`cattle`/`hog` have
`preHarvestPeakDay === harvestPeakDay === 210`).

**Live-caller chain:** `stepMarketPrices` (prior and today targets) and
`futuresQuoteCents` (expiry/current ratio).

**Evidence (fixed seed 1):** `probes/probe-market-path.ts`:

```
day 150 factor 1.02858   (profile preHarvestPeakDay = 150, documented premium 4%)
day 225 factor 0.90997
combined max {day 134, 1.03345}, min {day 229, 0.90918}
realized ±5d mean at day 150 = 458.91 vs year mean 454.19; deviation std 2.897%
```

**Observed:** the pulses overlap, so the named peak day is not the actual
maximum, and the 4% premium is smaller than the path's 2.9% stationary noise.
For cattle/hog the two pulses coincide exactly and cancel to a 0.94 net
discount.

**Fix:** make pulse width and amplitude per-profile fields with today's values
as defaults; separate livestock peaks; add a calibration band; test the
realized window mean against the year mean over multiple seeds before claiming
a pre-harvest premium.

---

## F3 (Medium) — Volatility and path constants are unprovenanced

**Where:** `src/farmbench/engine/markets.ts` private constants
`COMMON_DAILY_VOLATILITY = 0.006`, `CROP_DAILY_VOLATILITY = 0.012`,
`DAILY_MEAN_REVERSION = 0.12`, `PRE_HARVEST_PREMIUM`, `HARVEST_DISCOUNT`
(476-480), consumed by `#stepMarketPrices` (594-627); `#BASE_PRICES_CENTS`
(458-464) has no live consumer.

**Live-caller chain:** `createStandardSystems` → `createMarketSystem` →
`stepMarketPrices`; `seasonalMarketFactor` also feeds `futuresQuoteCents`.

**Evidence:** no `CALIBRATION_BANDS` entry covers market volatility
(`validity/calibration.ts` has the unobserved `market-analyst-accuracy`/`-bias`
blockers and the RMA/FSA corn price bands, none of which bounds the path's
dispersion) and no source-register/provisional row names these constants. The
only other appearance is a local mirror in
`tests/unit/engine/enh-slice-07b.test.ts` (`const DAILY_MEAN_REVERSION = 0.12`
with a "mirrors" comment), which cannot detect drift because it does not import
the engine value. `probes/probe-market-path.ts` measures σ 2.897% against the
stationary value 2.825% implied by the literals, so they are load-bearing.

**Fix:** export named constants, add provisional-register + calibration-band
rows, surface them on `get_market_prices`; delete or wire
`BASE_PRICES_CENTS`.

---

## F4 (Medium) — `sell_spot` schema omits the arguments the handler needs

**Where:** `src/farmbench/tools/registry/markets-tool-sell-spot.ts` (handler
reads `quantity` at 262-266 and `lotId` at 287);
`src/farmbench/tools/registry.ts#fallbackInputSchema` narrows mutation keys
through `mutationToolArgKeys` (description-word filter, 400-412).

**Live-caller chain:** `sellSpotToolEntries` → `TOOL_REGISTRY` →
`exportToolSchemas` → provider native tools.

**Evidence:** published schema has `crop`, `crop_id`, `action`, `verb`,
`dry_run`, plus unrelated keys, and no `quantity`/`lotId`. Dispatcher probe at
seed 1 evening: `sell_spot {crop:'corn'}` → `INVALID_SALE "sale quantity must be
finite and positive"`; `sell_spot {crop:'corn', quantity:100}` → `OK`.

**Fix:** add `quantity`, `lotId`, `signalRef`, `scheduleHaul`, `enforceDelivery`
to the tool description or `TOOL_ARG_KEYS_BY_NAME`, and add
`REQUIRED_TOOL_ARGS.sell_spot = [['quantity']]`.

---

## F5 (Medium) — `place_limit_order.priceCents` is published `readOnly`

**Where:** `src/farmbench/tools/input-schema-fallbacks.ts#toolArgSchema`
(1856-1858) applies the global `READ_ONLY_IGNORED_ARG_KEYS` (contains
`priceCents`) to every tool; `src/farmbench/tools/registry/markets.ts`
`place_limit_order` (409-419) stores `amountCents = priceCents ?? 0`;
`engine/market-system.ts#settleLimitOrdersNight` requires `limitCents > 0`.

**Evidence:** `probes/probe-limit-order-schema.ts`:

```
publishedPriceCentsSchema {"type":"number","readOnly":true}
place_limit_order {} -> OK, SCHED-1, amountCents 0
after Night -> LIMIT_ORDER_EXPIRED
```

**Fix:** decide `readOnly` per tool by consulting `PRICE_ARGS_USED_BY_TOOL`
before the global ignored set; refuse `priceCents <= 0` at placement.

---

## F6 (Medium) — Scheduled-id allocation can collide

**Where:** `src/farmbench/tools/registry/markets.ts` line 410
`id: SCHED-${state.scheduled.length + 1}`; uniqueness enforced by
`src/farmbench/engine/state/invariants.ts` (`assertUnique(state.scheduled…)`).

**Live-caller chain:** `place_limit_order` handler → dispatcher post-handler
invariant check.

**Evidence:** `probes/probe-limit-order-id.ts` with a resting `SCHED-2`:

```
place_limit_order -> VALIDATION_ERROR / INVARIANT_VIOLATION
                     "state contains duplicate scheduled item IDs"
```

**Fix:** allocate from a persisted high-water mark, e.g.
`core/ids.ts#nextSequenceAfter` over existing `SCHED-` ids, as work orders
already do with `workOrderIdSequence`.

---

## F7 (Low) — Catalog base-price unit is dropped

**Where:** `src/farmbench/engine/scenario.ts` (643-670) passes only
`amount_cents`; `src/farmbench/engine/markets.ts#createMarketState` (484-524)
overrides only `basePriceCents`; `#marketPriceUnit` (320-332) then defaults to
`bu`.

**Evidence:** `probes/probe-market-path.ts` reports `bu` for pumpkin/dry_bean
(catalog `lb`), potato (`cwt`), sugar_beet/alfalfa (`t`).

**Live consumers:** `market-rhythm.ts` bid unit, `info-economy.ts` forecast
unit, `markets.ts#marketPriceForLot` (returns 0 on mismatch). No
money-blocking live caller found today, hence Low.

**Fix:** pass `{amountCents, unit}` into `createMarketState` (or a profile
override map) from the crop catalog; add the five crops to `MARKET_PRICE_UNITS`
only as a stop-gap.

---

## F8 (Low) — `marketPrice` docstring promises a fallback it does not implement

**Where:** `src/farmbench/engine/markets.ts#marketPrice` (645-647). The
docstring says "falling back to its reference profile"; the body is
`state.pricesCents[marketCrop(crop)] ?? 0`.

**Fix:** implement
`?? state.priceProfiles?.[marketCrop(crop)]?.basePriceCents ?? 0`, or correct
the docstring.

---

## F9 (Low) — Committed mechanic scenarios do not exercise their names

**Where:** `src/farmbench/runner/scripted.ts` `SALES_MECHANIC_SPECS`
(716-743); generated by `scripts/reference-year.ts` (29-53) into
`docs/reference/scripted-year-baseline.json`.

- `pulse_grain_sale` advances two phases and sells on day 1 (seasonal factor
  ~1.0001), so it times no pulse.
- `limit_order_fill` only places an order (`priceCents: 50_000`) and ends; the
  artifact records `targetValueFlowCents: 0` and no fill.

**Fix:** advance to a pulse day before the sale; add a Night step to the limit
scenario and assert a non-zero cash flow.

---

## F10 (Low) — No agent readout of the computed seasonal factor

**Where:** `src/farmbench/engine/markets.ts#seasonalMarketFactor` (widths
private); `tools/registry/observe.ts#get_market_prices` (returns raw
`MarketState`); `src/_astro/src/game/market-teach.ts#pricePosition` is the only
seasonal-baseline view and is dashboard-only.

**Fix:** add a `seasonal` block (factor today, amplitude, width, next pulse
days) to `get_market_prices`.

---

## F11 (Low) — `get_market_prices` silently ignores advertised arguments

**Where:** `src/farmbench/tools/registry/observe.ts#get_market_prices`
(887-900) takes no arguments, but its generated schema advertises `cursor`,
`limit`, `days`, `from_day`, `to_day`, `year_index`, `zone_id`.

**Evidence:** dispatcher probe at seed 1: `{limit: 5}` and `{zone_id: 'Z-1'}`
both return the whole market with no `ignoredArgs` echo.

**Fix:** remove the unused keys from the read schema or implement filtering and
echo ignored args, per `lat.md/tool-domains.md#Ignored argument policy`.

---

## F12 (Low) — Forecast replay fallback disagrees with the run and is unreachable

**Where:** `src/farmbench/engine/marketing-plan.ts#marketClosesForDay`
(58-81) replays `stepMarketPrices` from a bare `createMarketState()` (no catalog
base prices, no report steps, no spikes); `#realizedMarketPriceCents` /
`#cachedPriceResolver` use it only when `allowReplayFallback` is true, and no
caller passes true (grep: only definitions and the two internal call sites).

**Fix:** delete the fallback, or feed it the run's opening profile and applied
report steps; never label a replay as the realized close.
