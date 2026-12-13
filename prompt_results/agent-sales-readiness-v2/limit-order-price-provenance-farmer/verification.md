# Verification - limit-order-price-provenance farmer

## Fixed evidence setup

- Seed 1 (`--seed 1`), current ruleset, standard opening scenario, horizon
  365 days. Runtime **not re-probed**: this batch is source-only, so no
  dispatcher probe, app run or live model provider was used.

## Verified in source

- `place_limit_order` parks a `limit_order` scheduled item with
  `amountCents = priceCents`, no cash, `fillsAt: 'night_close'`
  (`src/farmbench/tools/registry/markets.ts:366-420`); id from
  `scheduled.length` (`:398`); no `dueYearIndex` (`:397-407`).
- `settleLimitOrdersNight` fills at the engine spot quote and settles cash via
  `sellSpotLot` (`src/farmbench/engine/market-system.ts:1685-1835`), called at
  `:559`; due year read at `:1743-1746`.
- No stop-order implementation in `src`.
- `BASE_PRICES_CENTS` derives from code-literal profiles
  (`src/farmbench/engine/markets.ts:343-480`); `createMarketState` accepts
  catalog prices and provenance (`:490-533`); the scenario supplies them
  (`src/farmbench/engine/scenario.ts:638-665`, `:776`).
- `PROVISIONAL_REGISTER` and `REQUIRED_SOURCE_CONSTANT_IDS` contain no market
  base-price ids (`src/farmbench/catalog/provisional.ts`,
  `src/farmbench/catalog/source-register.ts:1517-...`).
- `lat` knowledge-graph CLI/search was unavailable in this environment (no
  index/embedding key), so grounding is direct source reading plus the
  non-test `lat.md` docs listed in the prompt.

## Could not verify

- A real 365-day fill sequence and cash delta at seed 1 (needs the harness).
- Whether duplicate ids or immediate expiry occur in an actual scripted season
  (the paths are source-verified, not run).

## Commands / queries used

- `grep -rn "place_limit_order|settleLimitOrdersNight|limit_order" src`
- `grep -rn "stop_order|stopOrder|stop_loss" src`
- `grep -rn "BASE_PRICES_CENTS|DEFAULT_PRICE_PROFILES|marketBasePrices" src`
- `grep -rn "REQUIRED_SOURCE_CONSTANT_IDS|PROVISIONAL_REGISTER" src/farmbench/catalog`
- Direct reads of `markets.ts`, `market-system.ts`, `record-state.ts`,
  `scenario.ts`, `provisional.ts`, `source-register.ts`.

## Evidence-class summary

- source-verified: all findings.
- committed-artifact: none.
- runtime-probed: none.
- historical: none.
