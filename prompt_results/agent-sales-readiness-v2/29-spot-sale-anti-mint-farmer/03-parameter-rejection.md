# 03 — Parameter rejection

**Stage question:** does the sale schema strip or reject a caller `priceCents`
or quote field, with an error naming the enabling tool?

## Evidence class

- Source: `source-verified`
- Runtime: `runtime-probed` (`run/probe-anti-mint-loop.ts`, `--seed 1`)

## What works

`attemptedSpotPriceArgs` (`markets-tool-sell-spot.ts:89`) compares the input
against `IGNORED_SALE_PRICE_ARGS` (`src/farmbench/engine/markets.ts:221`) and
returns `INVALID_SALE` before any quote, inventory or ledger mutation. Seed-1
dispatcher results (`PRICE_REJECTION`):

| Caller field | Result | rejectionCode |
|---|---|---|
| `priceCents: 9999` | `INVALID_SALE` | `CALLER_PRICING_IGNORED` |
| `price: 9999` | `INVALID_SALE` | `CALLER_PRICING_IGNORED` |
| `priceCentsPerUnit: 9999` | `INVALID_SALE` | `CALLER_PRICING_IGNORED` |
| `quoteCents: 9999` | `VALIDATION_ERROR` (`additional properties`) | — |

The rejection echoes `ignoredArgs: ["priceCents"]`, `field: "priceCents"` and
`reason: "spot price is engine-controlled"`. No cash moves.

## What is broken

### P-1 — a family of price aliases is silently ignored instead of rejected (Medium)

`IGNORED_SALE_PRICE_ARGS` is a fixed list of 14 names. The tool's
`validationInputSchema` accepts many more price-like properties, so a caller
can pass them and the sale eventually returns `OK`, echoing the alias in
`ignoredArgs` (or not at all) rather than raising
`CALLER_PRICING_IGNORED`. Seed-1 probe (all with `quantity: 100`, corn at
460 c/bu):

| Caller field | Result | cash delta |
|---|---|---|
| `unitPriceCents: 99999` | `OK` | 45,276 c (engine quote) |
| `priceCentsPerKg: 99999` | `OK` | 45,276 c |
| `priceCentsPerHead: 99999` | `OK` | 45,276 c |
| `priceCentsPerLb: 99999` | `OK` | 45,276 c |
| `priceCentsPerBu: 99999` | `OK` | 45,276 c |

The **anti-mint invariant still holds** — every alias settled at the identical
engine-quote proceeds — but the stage's documented "reject a caller price"
contract is incomplete, and an agent training on the surface sees `OK` for a
forged price. `REJECTED_PRICE_ARG_KEYS`
(`src/farmbench/tools/input-schema-fallbacks.ts:941`) is built from
`IGNORED_SALE_PRICE_ARGS` and therefore has the same hole.

Fix: derive a single canonical `CALLER_PRICE_ALIASES` set (the union of
`IGNORED_SALE_PRICE_ARGS` and the per-unit/lb/kg/head variants in
`PRODUCT_PRICE_ARGS`, minus args the tool actually reads) and use it both for
rejection in `sell_spot` and for `REJECTED_PRICE_ARG_KEYS` in the schema
fallback.

### P-2 — `CALLER_PRICING_IGNORED` has no `enablingTool` (Low)

Every other sale rejection in the same handler names a repair tool
(`enablingTool` on `buyerStandingBlock`, lien, lot hold, `DELIVERY_REQUIRED`,
etc.). The pricing rejection payload has `rejectionCode`, `ignoredArgs`, `field`
and `reason` but `hasEnablingTool: false` in the probe. The prompt asks for an
error naming the enabling tool.

Fix: add `enablingTool: "sell_spot"` (or the pricing read `get_market_prices`)
and a `retryWithoutArgs` hint to the `CALLER_PRICING_IGNORED` payload.

## Bottom line

The core rule works for the documented `priceCents`/`price` aliases and no
forged price changed proceeds. Rejection is incomplete for `*PriceCents*`
per-unit aliases and omits the enabling-tool convention. See
[findings-and-fixes.md](findings-and-fixes.md) F-03 and F-04.

