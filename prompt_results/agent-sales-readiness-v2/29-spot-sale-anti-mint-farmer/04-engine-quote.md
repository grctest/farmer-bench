# Stage 4 — Engine quote: which price actually settles?

## Stage map

The prompt asks to trace `sellSpotLot` and `counterpartySalePriceCents` to the single authoritative
per-unit price actually paid, and to decide whether the engine-derived quote overrides any caller
value.

Relevant `lat.md` design docs:

- `lat.md/events-markets.md` → Markets and prices.
- `lat.md/enterprise-economics.md` → Chains and sale paths.
- `lat.md/marketing-channels.md` → Advice-led spot decisions.
- `lat.md/glossary.md` → State and scoring / Agronomy and markets.

## The settlement function

`src/farmbench/engine/markets.ts#sellSpotLot` (markets.ts:932–1138) is the one cash-posting spot
primitive:

- `priceIsStateDerived` defaults to **false** (markets.ts:951). When false, the caller's
  `priceCentsPerUnit` is never used: `settlementPriceCents = authoritativePriceCents`
  (markets.ts:1036–1039), where `authoritativePriceCents` comes from
  `src/farmbench/engine/markets.ts#spotQuoteForLot` (markets.ts:1014–1026) and must be positive or the
  sale throws `UNPRICED_CROP` (:1027–1031).
- A `sample`-grade lot is forced to the authoritative quote even when `priceIsStateDerived` is true
  (:1034–1039).
- The named lot is consumed by `src/farmbench/engine/storage-logistics.ts#consumeInventoryQuantity`
  (:1053; storage-logistics.ts:873–917), which throws on unknown lots and over-draws.
- The posting is balanced: proceeds debit + optional drying-fee debit = `crop_sales` credit
  (markets.ts:1053–1093), enforced by `src/farmbench/engine/ledger.ts#postLedgerEntry`
  (ledger.ts:150–190, balance check at :187).

Live callers of `sellSpotLot` (all pass `priceIsStateDerived: true` and derive the price from state):

| Caller | Price source |
| --- | --- |
| `tools/registry/markets-tool-sell-spot.ts#sell_spot` (:769) | `settledLotPriceCents` + certification + advice |
| `engine/markets.ts#sellSpot` (:803) ← `sell_spot` (:759) | same handler price |
| `tools/registry/markets.ts#sellFinishedGoodLot` (:251) | finished-good register |
| `tools/registry/markets.ts` forage sale (:869) | `settledLotPriceCents` + certification |
| `engine/market-system.ts#settleLimitOrdersNight` (:1785) | `spotQuoteForLot` |
| `engine/lease-engine.ts#settleDueCropShare` (:1333) | `cropShareLotPriceCents` |
| `engine/marketing-contracts.ts` forward delivery (:1281) | contract price × standing × grade |
| `tools/registry/market-channels.ts` direct sale (:1259) | `settledLotPriceCents` + channel premium + certification |
| `tools/registry/logistics.ts#settle_elevator` (:1923) | realised destination price + malting + certification |
| `tools/registry/community.ts` co-op delivery (:732), neighbour sale (:1102) | co-op premium / settlement ticket |
| `tools/registry/advanced-systems.ts` negotiated sale (:780) | agreed session price bounded to 0.5×–2× engine mark |

## The dead helper

`src/farmbench/engine/market-system.ts#counterpartySalePriceCents` (:1443–1464) applies buyer
standing to the market quote and fails closed on a unit mismatch. A repository-wide search finds
**no production caller**: it is imported only by
`tests/unit/engine/p2-observation-market-paths.test.ts`. It is not exported through any public facet
either (`src/farmbench/public/engine-markets.ts` does not list it). Its documented role as the
state-derived quote authority is therefore aspirational; the live quote math is duplicated in
`sell_spot`, `spotQuoteForLot` and `settle_elevator`.

## What is broken or missing

### F2 [Medium-High] The pre-sale quote is not the settlement chain

`spotQuoteForLot` (markets.ts:843–928) composes:

1. raw market price,
2. `effectiveGradeForLot(lot)` (:865),
3. `settledLotPriceCents({ marketPriceCentsPerUnit: raw, grade, counterpartyScore: getReputationScore(...) })`
   (:874–895) — grade first, then **raw reputation** from
   `src/farmbench/engine/reputation.ts#getReputationScore` (:150–155).

`sell_spot` composes:

1. `unitPrice = round(rawQuote × getBuyerStanding(...).priceMultiplier)` (:271–274, :310–325,
   :458–463) — **blended standing** (reputation + delivery standing + regulator compliance,
   `src/farmbench/engine/buyer-standing.ts#getBuyerStanding`:153–214) applied first,
2. `settledLotPriceCents({ marketPriceCentsPerUnit: unitPrice, basePriceCentsPerUnit: unitPrice,
   grade: settlementGradeCapForLot(...) })` (:608–674) — standing first, then grade,
3. certification premium and bounded advice multiplier (:691–719).

The two paths therefore differ in multiplier order (rounding), standing authority (raw reputation vs
blended standing), grade authority (`effectiveGradeForLot` vs `settlementGradeCapForLot`) and the
extra certification/advice stages. `get_spot_quote`'s description claims it is "the exact engine
pricing chain used at settlement" (`src/farmbench/tools/registry/quotes.ts`:105–144), and the
observation's `spotQuoteCentsPerUnit` presents the same number as the lot quote
(observe-views.ts:1348). Neither is exact for `sell_spot`. This directly breaks the persona's
reconciliation "cash rose by exactly the engine quote minus friction".

### F4 [Medium] The anti-mint clamp is a caller-asserted boolean

`sellSpotLot`'s protection reduces to: if `priceIsStateDerived` is true, settle `priceCentsPerUnit`
without comparing it to `authoritativePriceCents` (markets.ts:1032–1039). Nothing in the engine verifies
the assertion; it is a boolean argument on a public engine function
(`src/farmbench/public/engine-markets.ts` exports `sellSpotLot`). All current live callers are honest,
but a future caller that forwards a caller-controlled value with `true` mints proceeds silently. The
invariant is enforced by call-site discipline, not by the engine.

### F5 [Medium-Low] `counterpartySalePriceCents` has no live caller

As above. Either it should be the one standing-quote authority used by `sell_spot`, or it is dead
documentation surface.

## Fixes

- Extract one `spotSettlementPriceForLot(state, lotId, buyerId, stages)` used by `get_spot_quote`,
  `buildSalesObservationSlices` and `sell_spot`, returning the full stage breakdown; keep
  `settledLotPriceCents` as the inner grade/value authority.
- Replace `priceIsStateDerived` with a provenance enum (`caller | contract | engine-quote`) plus a
  mandatory `engineQuoteCentsPerUnit`; clamp any non-`caller` price to
  `quote × (1 + maxPublishedPremium)` inside `sellSpotLot`.
- Wire `counterpartySalePriceCents` into the destination quote or delete it and update
  `lat.md/events-markets.md`.

## Stage verdict

**Pass on caller-price override, fail on quote identity.** The engine quote is required to exist and
a caller price is refused by default, but the published quote is not the price the spot tool settles.
