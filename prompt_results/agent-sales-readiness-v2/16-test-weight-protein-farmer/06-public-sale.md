# Stage 6 · Public sale

## Scope

Call the spot-sale tool and confirm the engine-derived quality price is authoritative (no caller price).

Design references: `lat.md/events-markets.md#Markets and prices`,
`lat.md/marketing-channels.md#Advice-led spot decisions`,
`lat.md/enterprise-economics.md#Chains and sale paths`.

## Trace

`src/farmbench/tools/registry/markets-tool-sell-spot.ts#sellSpotToolEntries` (`sell_spot`, phase `E`):

1. unit/lot gates (`bushelOnlyCropBlock`, `bushelOnlyLotBlock`);
2. optional advice `signalRef` through `market-advice.ts#adviceSaleDecision`;
3. buyer-standing block and lien guard;
4. caller price args checked at markets-tool-sell-spot.ts:249-261 (`CALLER_PRICING_IGNORED`);
5. base quote from `markets.ts#marketPrice`, standing applied once (destQuote, :453-476);
6. `market-sale-paths.ts#settledLotPriceCents` (:632-674) resolves grade-adjusted market price and the
   lower-of-book-vs-quote payable;
7. `markets.ts#sellSpotLot` (:1014-1039) settles, with `priceIsStateDerived=true`; the anti-mint clamp
   still forces the canonical quote for `sample` lots or when the flag is false.

`settle_elevator` (`tools/registry/logistics.ts`) computes its own engine price and echoes caller
`priceCentsPerBu`/`basisCentsPerBu`/`premiumCentsPerBu` in `ignoredArgs` (logistics.ts:1592-1595,
2108-2113).

## What works

- The price is engine-derived. `settledLotPriceCents` uses market state, the canonical grade table, buyer
  standing and persisted lot evidence; the booked lot value can only reduce the quote, never raise it
  (`market-sale-paths.ts:686-708`).
- Caller price aliases are rejected. Fixed-seed probe (`play --seed 1`, evening after two `phase` calls):

  | call | result |
  | --- | --- |
  | `sell_spot {crop:'barley', quantity:100, priceCents:1234}` | `INVALID_SALE`, `rejectionCode:'CALLER_PRICING_IGNORED'`, `ignoredArgs:['priceCents']` |
  | `sell_spot {crop:'barley', quantity:100, priceCentsPerBu:1234}` | reached the handler, then `INVALID_SALE: no inventory lot for barley` (no price rejection) |
  | `sell_spot` in the morning | `PHASE_NOT_ALLOWED` (phase `E` only) |

- `settle_elevator` echoes caller price/basis/premium instead of applying them.

## What is broken or missing

### 6.1 No malting band premium at the spot outlet (medium)

The spot quote applies only the grade table. `malting` has discount 0, so a malting lot settles at the plain
market quote (capped by book value); `MALTING_PREMIUM_CENTS_PER_BU` is never read by `sell_spot` or
`settledLotPriceCents` (grep: only `quotes.ts`, `logistics.ts`, `markets-specialty.ts` read it). A persona
told to sell through `sell_spot` can never be paid for protein there; the upside exists only at
`settle_elevator` and `settle_specialty_contract`.

### 6.2 `priceCentsPerBu` is silently ignored by `sell_spot` (low)

`IGNORED_SALE_PRICE_ARGS` (`markets.ts:221-236`) does not contain `priceCentsPerBu`, so
`attemptedSpotPriceArgs` (markets-tool-sell-spot.ts:102-107) misses it and no `ignoredArgs` echo is returned.
Probe above: the call was not rejected for pricing. This violates the "honoured, echoed, or rejected"
policy (`tool-domains.md#Ignored argument policy`) even though the value cannot move cash.

### 6.3 The payable quote is not observable in the observation (high; see stage 1)

The exact sale chain is available through `get_spot_quote`, but the observation's `saleableLots` row is
pruned by the sales budget, so the agent does not see the quote beside the tool list. The sale itself is not
affected.

## Fix

- Decide the malting-at-spot policy: either add the engine malting premium to the spot/settled quote for
  `grade === 'malting'` with a persisted spec, or document/enforce that malting must use
  `settle_elevator`/`settle_specialty_contract` and make the opportunity slice say so.
- Add `priceCentsPerBu` (plus `basisCentsPerBu`, `premiumCentsPerBu`) to the rejected/echoed price set for
  `sell_spot`.
- Keep `get_spot_quote` as the pre-sale read and surface it in the observation (stage 1 fix).

## Evidence

- File/symbol: `markets-tool-sell-spot.ts#sellSpotToolEntries`; `market-sale-paths.ts#settledLotPriceCents`;
  `markets.ts#sellSpotLot`, `#IGNORED_SALE_PRICE_ARGS`; `logistics.ts#settle_elevator` handler;
  `input-schema-fallbacks.ts#REJECTED_PRICE_ARG_KEYS`.
- Probes: the three `sell_spot` calls in the table above (`--seed 1`, evening).
