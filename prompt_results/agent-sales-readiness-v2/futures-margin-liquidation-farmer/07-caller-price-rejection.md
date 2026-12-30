# 07 — Caller-price rejection

Is a caller-supplied entry or mark price rejected in favour of the engine close?

## What works

- **`buy_futures` ignores caller prices.** The handler derives `entryPrice` from `futuresQuoteCents(market, crop, validQuoteDay, day, yearIndex, expiryYearIndex)` before reading any price-like argument (`src/farmbench/tools/registry/markets.ts:1634`). The response reports `quoteSource: 'engine-term-structure'` and `spotPriceCents` from live market state.
- **`close_position` ignores caller prices.** It derives `exitPrice` from `futuresMarkPriceCents(market, position, yearIndex, day)` (`markets.ts:1783`) and reports `markSource: 'engine-futures-mark'`.
- The dispatcher echoes a known rejected price alias (`priceCents`) in `ignoredArgs` via `assertSourceDerivedArgs` (`src/farmbench/runner/dispatcher.ts:160`); unknown keys not in the display schema (e.g. `exitPriceCents`) are rejected by the boundary schema (`additionalProperties: false`).

## Seed-1 probe evidence

| Call | Forged argument | Result |
|---|---|---|
| `buy_futures` | `priceCentsPerBu: 1`, `entryPriceCents: 1`, `priceCents: 1` | `OK`; `entryPriceCents: 463` (engine), margin 296,320; `ignoredArgs: ["priceCents"]`; the other two were accepted and silently ignored |
| `close_position` | `priceCents: 1` | `OK`; `exitPriceCents: 465` (engine mark, spot 461), `pnlCents: -4000`, `ignoredArgs: ["priceCents"]` |
| `close_position` | `exitPriceCents: 1` | `VALIDATION_ERROR: must NOT have additional properties` (boundary rejection) |

Settlement cash matched the engine mark, never the forged price (`CLOSE_POSITION_WITH_FORGED_PRICE` cash delta 144,294 from the engine P&L; late close used exit 473 vs spot 471).

## What is broken or missing

1. **Silent `priceCentsPerBu` acceptance.** The `buy_futures` input schema declares `priceCentsPerBu` (from the shared vocabulary, `src/farmbench/tools/input-schema-fallbacks.json`), the handler never reads it, and it is not in `REJECTED_PRICE_ARG_KEYS`, so it does not appear in `ignoredArgs`. The engine quote still wins, but the tool contract says nothing about the ignored value.
2. **Silent `entryPriceCents` acceptance.** The permissive validation schema (`validationInputSchema`) accepts the extra key and the handler/schemas leave it unclassified; the call succeeds with no `ignoredArgs` echo. It cannot affect settlement, but it violates the "honoured or echoed" policy.
3. **`get_futures_curve` has a schema/handler mismatch** that is adjacent to this stage: the handler supports `crop`/`cropId` and `deliveryDays`, but the schema only declares `crop_id` and an unused `days` key (see 01-orientation).

## Fixes

- Add `priceCentsPerBu`, `entryPriceCents`, `exitPriceCents` to the rejected-price echo set (or remove them from the generated tool schema) so a supplied price is always either rejected with `unsupportedArgs` or echoed in `ignoredArgs`.
- Surface the `futuresQuoteCents` engine quote in the `buy_futures` result plus the quoted delivery day so the agent can see the exact basis.
- Align `get_futures_curve`'s schema with its handler (`crop`/`cropId`/`crop_id`, `deliveryDays`).

## Evidence

- Source: `src/farmbench/tools/registry/markets.ts#buy_futures`, `#close_position`; `src/farmbench/engine/markets.ts#futuresQuoteCents`, `#futuresMarkPriceCents`; `src/farmbench/tools/input-schema-fallbacks.ts#REJECTED_PRICE_ARG_KEYS`; `src/farmbench/runner/dispatcher.ts#assertSourceDerivedArgs`.
- Probe: `BUY_FUTURES_SHORT_WITH_FORGED_PRICE`, `CLOSE_POSITION_WITH_FORGED_PRICE`, `LATE_VOLUNTARY_CLOSE`, `FUTURES_CURVE*`.
- Docs: `lat.md/marketing-channels.md` (engine-derived price authority), `lat.md/events-markets.md#Contracts and futures`.

