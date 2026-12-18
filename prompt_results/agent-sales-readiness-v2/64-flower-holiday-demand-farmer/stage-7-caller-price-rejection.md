# Stage 7 - Caller-price rejection: does a forged caller-supplied close get rejected in favour of the engine quote?

**Status: works. Every flower sale path is engine-priced and reports or rejects caller price aliases. One minor gap: the bushel-only refusal names no enabling tool (F-10).**

## Probe

```sh
# from /workspace/farmer-bench
bun run prompt_results/agent-sales-readiness-v2/64-flower-holiday-demand-farmer/probes/probe-64-flower-holiday.ts
```

- Fixed seed: `'1'` (rejection behavior is seed-independent).
- Observed ledger delta: forged price arguments produced no extra cash. `settle_florist_demand` with `priceCents: 999_999` paid the engine quote (65,000c for 100 bunches) and echoed `ignoredArgs: ["demandCapBunches", "priceCents"]`; a same-day repeat returned `ALREADY_SETTLED` with 0c cash delta and 0 inventory delta; `sell_spot` on the flower lot refused `NON_BUSHEL_LOT` with 0c cash delta and 0 inventory delta.
- Captured output: `probes/probe-64-flower-holiday.seed1.out`.

```
PROBE forged-and-repeat {
  forgedCode: "OK",
  forgedIgnoredArgs: [ "demandCapBunches", "priceCents" ],
  forgedRevenueCents: 65000,
  forgedCashDelta: 65000,
  repeatCode: "ALREADY_SETTLED",
  repeatCashDelta: 0,
  repeatInventoryDelta: 0,
}
PROBE sell-spot-forged {
  code: "NON_BUSHEL_LOT",
  reason: "cut_flowers is a bunch crop; bushel-only paths cannot settle bunches",
  cashDelta: 0,
  inventoryDelta: 0,
}
```

`PRICE_SPIKE`-style forged closes on the market itself are impossible to inject: `stepMarketPrices` derives the close from seed/state, and `sellSpotLot` only honours a caller price when `priceIsStateDerived` is true (`src/farmbench/engine/markets.ts#sellSpotLot`, lines 1032-1039).

## What works

- `IGNORED_SALE_PRICE_ARGS` (`src/farmbench/engine/markets.ts#IGNORED_SALE_PRICE_ARGS`, lines 221-236) is the single alias list, consumed by `sell_direct` (`src/farmbench/tools/registry/market-channels.ts` lines 924-932, echoed as `ignoredArgs`), `sell_spot` (`markets-tool-sell-spot.ts` line 106 via `attemptedSpotPriceArgs`; the tool rejects with `INVALID_SALE` + `rejectionCode: "CALLER_PRICING_IGNORED"`), `advanced-systems.ts` line 1099, `markets.ts` lines 899/945 and `input-schema-fallbacks.ts` line 753 (the keys are filtered out of provider schemas).
- `settle_florist_demand` (`src/farmbench/tools/registry/diversification.ts` lines 600-650) builds its own ignored list (`headroomBunches`, `demandCapBunches`, `capacityBunches`, `priceCents`, `price`) and calls the engine with only `(cropId, requestedBunches)`.
- `settledLotPriceCents` (`src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`, lines 476-718) is the single settlement choke point for spot, direct, specialty, livestock product, elevator and lease paths (live callers: `markets.ts` `sellSpotLot`, `market-channels.ts`, `markets-specialty.ts`, `markets-tool-sell-spot.ts`, `tools/registry/markets.ts`, `logistics.ts`, `animal-enterprises.ts`, `lease-engine.ts`, `registry-livestock-sales.ts` and `flower-enterprise.ts`), and it takes price only from engine-derived `marketPriceCentsPerUnit`, never from an input price alias.
- A same-day repeat is idempotent by persisted key `${yearIndex}:${cropId}:${day}` (`flower-enterprise.ts` line 496-500), so a replay cannot double-settle.

## What is broken or missing

1. **`NON_BUSHEL_LOT` names no enabling tool or redirect (F-10).** `sell_spot` returns `{ ...cropBlock }` (`markets-tool-sell-spot.ts` lines 139-145) and `bushelOnlyLotBlock` (`market-sale-paths.ts` lines 287-308) carries only `code`, `reason`, `expectedUnit`, `actualUnit`, `crop`, `lotId`. The audit standard for this lens is that every rejection names the enabling tool. There is a `cropSaleRedirectFor` helper (`src/farmbench/tools/registry/market-sale-redirect.ts#cropSaleRedirectFor`) that could be attached, but this path does not use it.
2. **Inconsistent policy across outlets.** `sell_spot` hard-rejects caller price aliases (`CALLER_PRICING_IGNORED`), while `sell_direct` and `settle_florist_demand` accept and echo them (`ignoredArgs`). Both are engine-safe, but an agent gets a different contract per outlet.

## Source symbols inspected

- `src/farmbench/engine/markets.ts#IGNORED_SALE_PRICE_ARGS`, `#sellSpotLot`, `#spotQuoteForLot`
- `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`
- `src/farmbench/tools/registry/market-channels.ts#marketChannelsToolEntries` (`sell_direct`)
- `src/farmbench/tools/registry/markets-tool-sell-spot.ts#sellSpotToolEntries`, `#attemptedSpotPriceArgs`
- `src/farmbench/tools/registry/diversification.ts#diversificationToolEntries` (`settle_florist_demand`)
- `src/farmbench/tools/input-schema-fallbacks.ts#REJECTED_PRICE_ARG_KEYS`
- `src/farmbench/tools/registry/market-sale-redirect.ts#cropSaleRedirectFor`

## Fix

- Attach `enablingTool: 'sell_direct'` (or a `redirect` from `cropSaleRedirectFor`) to every `NON_BUSHEL_LOT` refusal.
- Optionally standardize the caller-price contract: reject (as `sell_spot` does) or echo (as `sell_direct` does), but not both.
