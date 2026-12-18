# Stage 6 — Timing decision: can the agent observe a pulse and sell at the engine quote?

## What the docs promise

`lat.md/events-markets.md#Markets and prices`: sales settle against inventory
lots at state-derived quotes; `sellSpotLot` settles a caller-supplied price at
the authoritative grade-adjusted quote unless the caller marks it
engine-derived. `lat.md/marketing-channels.md#Marketing channels`: every path
prices from engine state. `lat.md/validity.md`: an advisory-only helper is a
finding, not a passing result.

## Tools in the loop

| Tool | Phase | Role |
|------|-------|------|
| `get_market_prices` | `*` | whole `MarketState`: prices, profiles, `lastClose`, `closeHistory` |
| `get_futures_curve` | `*` | spot + seasonal/carry term structure |
| `get_spot_quote` | `*` | `spotQuoteForLot` with `enablingTool: sell_spot` |
| `sell_spot` | `E` | spot sale through `sellSpotLot` |
| `place_limit_order` | `M/A/E` | resting order filled at the Night close |
| `sign_marketing_contract` / `price_hta` | `M/A/E` | lock a forward/HTA price |
| `buy_futures` / `close_position` / `open_option` | `M/A/E` | cash-settled hedge on the same seasonal marks |

## What works

- A spot sale settles at the engine quote, not a caller number.
  `probes/probe-spot-sale.ts` at seed 1, day 1 evening: quote 460c →
  `priceCentsPerUnit: 460`, `grossRevenueCents: 46000`, `cashDeltaCents: 45885`
  (115c friction), buyer standing 50 → 51.
- Limit orders fill at the engine quote when the close crosses the order's
  limit, not at the limit price (`market-system.ts#settleLimitOrdersNight`,
  `quoteCents >= limitCents`, sale at `quoteCents`).
- Forward/HTA delivery bypasses the spot book cap because the contract price is
  passed as state-derived (`marketing-contracts.ts#settleDueForwardContracts`,
  `sellSpotLot(..., true)`), so a pre-harvest lock can realize the seasonal
  premium. Futures/options marks use the same seasonal term structure
  (`markets.ts#futuresMarkPriceCents` → `futuresQuoteCents`).

## What is broken / missing

### 1. Spot-family payables are capped at lot book value (High)

`market-sale-paths.ts#settledLotPriceCents` resolves
`payable = min(settledValueCentsPerUnit, gradeAdjustedMarketPriceCents)` for
ordinary lots. Live callers: `markets.ts#spotQuoteForLot` → `sellSpotLot` →
`sell_spot`, `settle_elevator`, `settleLimitOrdersNight`, `sell_direct`. Book
value is stamped at harvest from the **static** catalog base price
(`crop-completion-harvest.ts` line 1465: `crop.base_price.amount_cents *
settledValueFactor - dockage`), not from the seasonal close.

`probes/probe-pulse-sale.ts` (100-bu corn lot, book 460c/bu):

```
day 150 quote 450 -> settled 45000
day 225 quote 403 -> settled 40300
day   1 quote 462 -> settled 46000
day 117 quote 514 -> settled 46000   <-- strongest quote day, capped at book
spotTimingEnvelope: daysQuoteAtOrAboveBook 180, meanQuote 454.2,
                    meanPayable 447.8, maxPayable 460
```

So the harvest discount is fully borne while the pre-harvest premium above book
is unreachable through the spot family. The seasonal path is downside-only for
spot timing; only forward/HTA/futures transmit the upside.

### 2. `sell_spot` provider schema omits the arguments the handler needs (Medium)

`fallbackInputSchema` narrows mutation keys by matching the tool description
(`registry.ts` `mutationToolArgKeys`, lines 400-412). The `sell_spot`
description never mentions quantity or lot, so the published schema contains
`crop`, `crop_id`, `action`, `verb`, `dry_run` and unrelated keys, but not
`quantity` or `lotId`. Probe (dispatcher, evening):

```
sell_spot {crop: 'corn'}                     -> INVALID_SALE "sale quantity must be finite and positive"
sell_spot {crop: 'corn', quantity: 100}      -> OK
```

A schema-following native tool caller cannot express a working sale.

### 3. `place_limit_order.priceCents` is published as `readOnly` (Medium)

`input-schema-fallbacks.ts#toolArgSchema` marks every key in the global
`READ_ONLY_IGNORED_ARG_KEYS` as `readOnly`, and that set contains `priceCents`.
For `place_limit_order`, `priceCents` is the order threshold. Probe
`probes/probe-limit-order-schema.ts`:

```
publishedPriceCentsSchema: { type: 'number', readOnly: true }
place_limit_order {} -> OK, SCHED-1, amountCents 0
after Night -> LIMIT_ORDER_EXPIRED
```

The order is accepted, does nothing, and disappears at Night.

### 4. Scheduled-id allocation can collide (Medium)

`markets.ts` line 410 allocates `SCHED-${state.scheduled.length + 1}`. After a
resting order is removed, a new order can reuse a live id, and
`invariants.ts` requires unique scheduled ids. Probe
`probes/probe-limit-order-id.ts` with a resting `SCHED-2`:

```
place_limit_order -> VALIDATION_ERROR / INVARIANT_VIOLATION
                     "state contains duplicate scheduled item IDs"
```

The dispatcher rejects it before commit, so the run survives, but the timing
tool is blocked until the colliding item clears.

## Fix

1. For engine-stamped harvest lots, treat book value as cost basis at the
   market outlet (`bookValueIsCostBasisOnly: true` when `harvestReport` is
   present) so the engine quote governs; keep caller marks rejected. Requires
   golden/reference review because NAV on sale changes.
2. Add `quantity`, `lotId`, `signalRef`, `scheduleHaul`, `enforceDelivery` to
   the `sell_spot` schema (description or `TOOL_ARG_KEYS_BY_NAME`) and
   `REQUIRED_TOOL_ARGS.sell_spot = [['quantity']]`.
3. Make `readOnly` per-tool: consult `PRICE_ARGS_USED_BY_TOOL` before applying
   `READ_ONLY_IGNORED_ARG_KEYS`; require `priceCents > 0` at placement.
4. Allocate `SCHED-` ids from a high-water mark (`core/ids.ts#nextSequenceAfter`
   is the published helper for exactly this) instead of array length.
