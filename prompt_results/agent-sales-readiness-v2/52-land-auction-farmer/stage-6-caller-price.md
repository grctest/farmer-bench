# Stage 6 — Caller price

## Scope

Attempt a caller-supplied price; confirm the engine-derived quote is
authoritative and the caller price is rejected.

## Source chain

- `bid_on_land_auction` accepts only `auctionId`, `bidCents`, `bidCentsPerAcre`,
  `bid` (`tools/input-schema-fallbacks.json`, `tools` map) and the dispatcher
  validates with a closed schema (`additionalProperties: false`,
  `src/farmbench/tools/registry.ts` line 270).
- The handler ignores `priceCents`, `purchasePriceCents`, `salePriceCents`
  (`land-auctions.ts` lines 418–422) and echoes them in `ignoredArgs`.
- The settlement price is the caller's **bid** (first-price), never a caller
  *quote*; the reserve it must beat is engine/catalog-derived and is returned
  in the response as `reserveCents`, `reserveCentsPerAcre`,
  `engineQuoteCentsPerAcre`.

## Runtime evidence (seed 1)

Probes: `probes/probe-land-auction.seed1.ts` (`callerPrice`) and
`probes/probe-rejections.seed1.ts`.

| Call | Result |
|---|---|
| `bid_on_land_auction` with `priceCents: 1`, `purchasePriceCents: 1`, `salePriceCents: 1` | `VALIDATION_ERROR` — `must NOT have additional properties`; `ignoredArgs: ["priceCents"]` |
| `bid_on_land_auction` with `bidCentsPerAcre` only | accepted as the agent's bid; reserve is engine-derived |
| sale win response | `priceCents: 6963040` (echo of the winning bid), `gateReserveSource: "catalog_reserve"` |
| rent win response | `annualRentCentsPerAcre: 27000` (echo of the winning bid), `gateReserveSource: "engine_soil_cycle"` |

## What works

- A caller-supplied price is rejected before any state change, and the quote
  that matters (the reserve) is always engine/catalog-derived.
- The response echoes both the bid and the derived reserve so the caller can
  see the authority.

## What is broken or missing for an AI agent

- **Low — the handler's `ignoredArgs` path for price keys is unreachable
  through the dispatcher.** Because the schema is closed, the call fails as
  `VALIDATION_ERROR` before `bid_on_land_auction` runs; only `priceCents` is
  reported in `ignoredArgs` and the `purchasePriceCents`/`salePriceCents`
  keys the handler lists are never echoed in a normal response.
- **Low — the rejection message does not name the authoritative reserve.** The
  error is `must NOT have additional properties`; an agent that tries
  `priceCents` is not told "use `bidCents`; the reserve is 6,300,000".

## How to fix

- Either keep the closed schema and update the error/`ignoredArgs` metadata to
  list every ignored price key, or allow the keys through and let the handler
  return the `ignoredArgs` with `copyFrom: 'reserveCents'` guidance.
- Include the derived `reserveCents` / `reserveCentsPerAcre` in the
  validation-failure payload when the failed tool is an auction bid.

