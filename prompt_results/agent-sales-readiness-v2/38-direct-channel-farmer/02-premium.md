# Stage 2 — Premium

Do `directPremiumPct` and `directSalePriceCents` set an engine-derived price the
sale settles from?

## Live caller chain

- `src/farmbench/engine/direct-channels.ts#directPremiumPct` (line 92) returns
  `headlinePremiumPct * clamp(standing,0,100) / 100`.
- It is called by `src/farmbench/engine/direct-channels.ts#directSalePriceCents`
  (line 101), and by the read model
  `src/farmbench/tools/registry/quotes.ts#getMarketChannels` (line 359) to
  publish `effectivePremiumPct`.
- `directSalePriceCents` is called once inside the live sale handler:
  `src/farmbench/tools/registry/market-channels.ts#marketChannelsToolEntries`
  → `sell_direct` (line 1293), with
  `basePrice` (market quote), `channelPremiumPct(channel.price_premium_pct)`, and
  `standing = getBuyerStanding(state, channelId).score` (line 1056-1057).
- The resulting `channelPrice` is handed to `settledLotPriceCents` as
  `marketPriceCentsPerUnit` (lines 1305-1340), then the certification premium
  (line 1352) and rounding become the `price` passed to `sellSpotLot` (line
  1370), which posts the cash. `sellSpotLot` is given
  `treatAsEngineDerived: true`, so the price is not re-derived a second time.

So the headline premium is genuinely engine-derived, scaled once by standing, and
settled from that price. No caller price reaches it.

## Runtime evidence (seed 1)

`sell_direct` on `direct_csa`, 100 bu corn, standing 50:

| Field | Value |
|---|---|
| `basePriceCentsPerUnit` | 460 |
| `priceCentsPerUnit` | 511 |
| implied premium | `460 × (1 + 22×50/100/100) = 460 × 1.11 = 510.6 → 511` |
| `revenueCents` | 51,100 |

Probe (`probe-direct-channels.seed1.ts`, label `sale_100bu`):

```json
{"code":"OK","priceCentsPerUnit":511,"basePriceCentsPerUnit":460,
 "standing":50,"nextStanding":48,"labourCents":4500,
 "revenueCents":51100,"remainingCapacity":500}
```

A second sale after the blended standing moved to 52 (`probe-direct-channels-2.seed1.ts`,
label `next_sale_after_standing_52`) prices at 513:

```json
{"standing":52,"price":513,"base":460}
```

That is `460 × (1 + 22×52/100/100) = 460 × 1.1144 = 512.6 → 513`. Standing
does feed the next premium (about 2¢/bu per 2 standing points at this base).

## Caller-supplied price and premium are refused

- `priceCentsPerUnit` / `priceCents` are in
  `src/farmbench/engine/markets.ts#IGNORED_SALE_PRICE_ARGS`. Passing
  `priceCentsPerUnit: 999999` returns `OK` at the engine price with
  `ignoredArgs: ["priceCentsPerUnit"]` (probe `caller_price_only`):

  ```json
  {"label":"caller_price_only","code":"OK","priceCentsPerUnit":511,
   "ignoredArgs":["priceCentsPerUnit"],"basePriceCentsPerUnit":460}
  ```

- **`premiumPct` is not in `IGNORED_SALE_PRICE_ARGS`** and is not an accepted
  argument, so `sell_direct { premiumPct: 75 }` fails validation with
  `VALIDATION_ERROR` and the whole call is refused (probe label
  `caller_supplied_price`). The caller premium is refused, which is the desired
  outcome, but the error is the generic unsupported-argument rejection rather
  than a price-rejection code.

## What is broken or missing

### 1. Livestock direct sales ignore standing in the premium (MEDIUM)

The `sell_direct` livestock branch (`sellDirectLivestockProduct`, lines
1124-1137) computes:

```ts
const premiumPct = channelPremiumPct(channel.price_premium_pct);
const channelRevenue = Math.round(baseRevenue * (1 + premiumPct / 100));
```

It uses the raw headline premium and never calls `directPremiumPct` or
`directSalePriceCents`. `standing` is read at line 1056 but only used for the
`standing` / `nextStanding` readout and delta; it does not scale the paid
premium. This is a source-verified defect (the seed-1 egg probe stopped at the
unrelated `TRACEABILITY_INCOMPLETE` gate before settlement).

**Fix.** Replace the livestock branch's premium math with
`directSalePriceCents(baseRevenuePerUnit, channelPremiumPct(channel.price_premium_pct), standing)`
(or apply `directPremiumPct(premiumPct, standing)` consistently) so a livestock
product gets the same standing-scaled premium as a crop lot.

### 2. Caller premium rejection is not labelled as a pricing rejection (LOW)

Adding `'premiumPct'`, `'premiumPercent'`, `'premium_pct'` to
`IGNORED_SALE_PRICE_ARGS` (or returning `CALLER_PRICING_IGNORED` like
`sell_spot`) would let an agent distinguish "my premium was ignored, the engine
price was used" from an unrelated schema error.

## Evidence table

| Check | Evidence class | Result |
|---|---|---|
| `directPremiumPct` drives `directSalePriceCents` and the channel read | `source-verified` (caller chain, lines above) | pass |
| `directSalePriceCents` is the price `sellSpotLot` settles from | `source-verified` + `runtime-probed` (511 = 460×1.11) | pass |
| Standing changes the next premium price | `runtime-probed` (511 @50 → 513 @52) | pass |
| Caller-supplied price refused | `runtime-probed` (`caller_price_only` → ignoredArgs, engine price 511) | pass |
| Caller-supplied premium refused | `runtime-probed` (`premiumPct` → VALIDATION_ERROR) | pass |
| Livestock direct sale scales premium by standing | `source-verified` (`market-channels.ts:1130-1135`) | **fail** |

