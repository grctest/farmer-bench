# Stage 7 — Caller-price rejection

> Is any caller-supplied bid price rejected in favour of the engine-derived
> quote?

**Answer: mostly yes for the sale outlets, with one concrete silent-ignore
hole.** `sell_spot` rejects caller price marks, `settle_elevator` ignores and
echoes them, and the Night limit fill executes at the engine quote. But
`place_limit_order` accepts schema-advertised `priceCentsPerBu`, `dueDay` and
`dueYearIndex` and silently discards them.

## What the design docs claim

- `lat.md/events-markets.md#Markets and prices`: `sellSpotLot` settles a
  caller-supplied price at the authoritative quote "unless the caller marks it
  as engine-derived (sample-grade lots always settle at the engine quote)."
- `lat.md/events-markets.md#Market report rhythm`: the lot-bound bid returns
  "the settleable quote"; the limit fill is evaluated at the Night close.
- `lat.md/tool-domains.md#Ignored argument policy`: "Every declared tool
  argument is honoured by its handler, echoed in the result data, or rejected
  with `unsupportedArgs`; no argument may be silently ignored."

## What the code actually does

- `src/farmbench/engine/markets.ts#IGNORED_SALE_PRICE_ARGS` (lines 221–236)
  declares the caller price aliases that never settle: `priceCents`, `price`,
  `price_cents`, `priceCentsPerUnit`, `price_per_unit`, `salePriceCents`,
  `valueCents`, `value_cents`, `lotValueCents`, `premiumCents`,
  `premiumCentsPerUnit`, `underlyingPriceCents`, `markCents`, `markValueCents`.
- `src/farmbench/tools/registry/markets-tool-sell-spot.ts#sellSpotToolEntries`
  rejects any of those present on the input with
  `INVALID_SALE { rejectionCode: 'CALLER_PRICING_IGNORED', ignoredArgs }`
  (lines 249–261).
- `src/farmbench/engine/markets.ts#sellSpotLot` (lines 932–1090) computes the
  canonical quote and settles:
  `settlementPriceCents = effectiveGrade === 'sample' || !priceIsStateDerived
  ? authoritativePriceCents : priceCentsPerUnit` (lines 1032–1039). A caller
  price therefore never settles unless the engine itself derived it.
- `src/farmbench/tools/registry/logistics.ts` `settle_elevator` (order 54)
  ignores caller `priceCentsPerBu`, `basisCentsPerBu` and `premiumCentsPerBu`
  and echoes them in `ignoredArgs` (lines 2107–2113).
- `src/farmbench/tools/registry/markets.ts#place_limit_order` reads
  `priceCents` (line 413) and `expiresDay` (line 411) only. The provider schema
  for the same tool also advertises `priceCentsPerBu`, `dueDay` and
  `dueYearIndex` (via `COMMON_TOOL_ARG_KEYS`; probe below).
- `src/farmbench/runner/dispatcher.ts#assertSourceDerivedArgs` (lines
  158–184) appends attempted `REJECTED_PRICE_ARG_KEYS` to `ignoredArgs` on a
  successful envelope. `REJECTED_PRICE_ARG_KEYS` (`input-schema-fallbacks.ts`,
  lines 750–762) does not contain `priceCentsPerBu`, so nothing echoes it.

## Live-caller chain

```
provider schema: fallbackArgKeysFor('place_limit_order')
  -> includes priceCentsPerBu, dueDay, dueYearIndex
place_limit_order (tools/registry/markets.ts:378-433)
  -> reads priceCents and expiresDay only
  -> parks amountCents = 0, dueDay = today
dispatcher assertSourceDerivedArgs (runner/dispatcher.ts:158-184)
  -> REJECTED_PRICE_ARG_KEYS has no priceCentsPerBu -> no ignoredArgs
Night: settleLimitOrdersNight (engine/market-system.ts:1681)
  -> limitCents 0 -> canFill false -> expires
```

## Fixed-seed probes (`--seed 1`)

Session, seed 1:

```
place_limit_order {productId:'corn', quantity:100, priceCentsPerBu:600, expiresDay:30}
  -> OK {"id":"SCHED-1","amountCents":0,"status":"resting"}     # no ignoredArgs field
```

Sale paths:

```
sell_spot {crop:'corn', lotId:'L-PROBE-CORN', quantity:10, priceCents:9999}
  -> INVALID_SALE {"rejectionCode":"CALLER_PRICING_IGNORED",
                   "ignoredArgs":["priceCents"],"field":"priceCents",
                   "reason":"spot price is engine-controlled"}
sell_spot {crop:'corn', lotId:'L-PROBE-EARLY', quantity:10}
  -> settles at the canonical quote (4000c gross), never a caller number
settle_elevator {lotId:'L-PROBE-ELEV', priceCentsPerBu:9999}
  -> OK {"ignoredArgs":["priceCentsPerBu"],"realized":460,"net":400000}
```

## What works

- `sell_spot` refuses the documented price aliases before any cash movement.
- `sellSpotLot` is fail-closed on price authority: without the engine-derived
  flag only the canonical quote can settle, and sample-grade lots always take
  the engine quote.
- `settle_elevator` follows the echo policy for the price args it ignores.
- The Night limit fill passes the engine quote with `priceIsStateDerived: true`
  (Stage 6), so the caller's limit is only a threshold.

## What is broken or missing for an AI agent

1. **`priceCentsPerBu` is advertised but silently ignored by
   `place_limit_order`** (`F-PRICE-1`, medium). The natural grain-price alias
   produces a resting order with `amountCents: 0` that can never fill, with no
   `ignoredArgs` disclosure. The same alias is accepted-but-unread by
   `sell_spot` (it is not in `IGNORED_SALE_PRICE_ARGS`, so the rejection at
   `markets-tool-sell-spot.ts:249` does not fire).
2. **`dueDay`/`dueYearIndex` are advertised but ignored** (`F-PRICE-2`, medium).
   The handler reads `expiresDay` and never persists a year; an agent using the
   engine's own scheduled-item vocabulary gets a same-day expiry.
3. **The ignored-argument policy is not enforced for the migration union**
   (`F-PRICE-3`, low). The policy relies on `COMMON_TOOL_ARG_KEYS` being
   "provisionally honoured"; `FARMBENCH_STRICT_SCHEMAS=1` narrows it, but the
   default agent surface still accepts keys that are neither read nor echoed.

## Fix

- Add `priceCentsPerBu` (and the remaining unread price aliases) to
  `REJECTED_PRICE_ARG_KEYS`, or to a per-tool rejected set, and echo them from
  `place_limit_order`.
- Accept `dueDay`/`dueYearIndex` as `expiresDay`/`expiresYearIndex` aliases in
  `place_limit_order`, or remove them from its schema.
- Make `manage_markets` and `place_limit_order` strict-schema tools so
  unclassified keys are `unsupportedArgs` instead of silently discarded.

## Evidence

| Claim | Evidence | Kind |
|---|---|---|
| Spot rejects caller price marks | `markets-tool-sell-spot.ts` 249–261; `engine/markets.ts` 221–236 | source-verified |
| Settlement refuses caller price unless engine-derived | `engine/markets.ts#sellSpotLot` 1032–1039 | source-verified |
| Elevator echoes caller price | `tools/registry/logistics.ts` 2107–2113 | source-verified |
| Limit fill uses engine quote | `engine/market-system.ts` 1731–1738, 1784–1800 | source-verified |
| `priceCentsPerBu` is in the limit schema | `fallbackArgKeysFor('place_limit_order')` probe | runtime-probed (helper) |
| It is silently ignored | seed 1 dispatcher probe → `amountCents: 0`, no `ignoredArgs` | runtime-probed |
| No global echo | `input-schema-fallbacks.ts` 750–762; `runner/dispatcher.ts` 158–184 | source-verified |
