# Stage 7 — Caller-price rejection

**Question:** is a caller-supplied forecast price rejected in favour of the
engine-derived close?

**Docs read:** `lat.md/marketing-channels.md#Forward contracts and collections`,
`lat.md/crops.md#Engine-authoritative settlement`,
`lat.md/tools.md#Tool contracts and perception`.

## What works

- **Spot sale.** `sellSpotToolEntries` rejects any caller price alias with
  `INVALID_SALE` / `rejectionCode: CALLER_PRICING_IGNORED` before settlement
  (`src/farmbench/tools/registry/markets-tool-sell-spot.ts`, lines 249–261), using
  `IGNORED_SALE_PRICE_ARGS` (`src/farmbench/engine/markets.ts`, lines 221–236). The
  payable price is built from `settledLotPriceCents` and the engine quote
  (lines 632–719); the only caller input that can move it is a delivered advice
  `signalRef`, and that is capped at 1%.
- **Provider schema.** `fallbackArgKeysFor`
  (`src/farmbench/tools/input-schema-fallbacks.ts`, lines 1399–1420) filters
  `REJECTED_PRICE_ARG_KEYS` (line 752) except for tools that genuinely read a price key
  (`PRICE_ARGS_USED_BY_TOOL`, lines 782–793). `sell_spot` therefore does not advertise
  `priceCents`, even though the raw per-tool table in
  `src/farmbench/tools/input-schema-fallbacks.json` lists it. `place_limit_order` is
  allowed `priceCents` because there it is a crossing threshold, not an executed price.
- **Elevator settlement.** `settle_elevator` prices a lot from the engine market quote
  (`src/farmbench/tools/registry/logistics.ts`, lines 1552–1592). A caller price reaches
  only the no-lot legacy calculator, which returns `PREVIEW_ONLY` with
  `reason: 'no lot: no cash, ledger or inventory mutation'` (lines 1414–1431).
- **Limit orders.** The limit is only a threshold; the fill price is
  `spotQuoteForLot` (`src/farmbench/engine/market-system.ts`, lines 1734–1765, 1784–1800).
- **Forecast calibration.** The realized value comes only from the resolver
  (`src/farmbench/engine/marketing-plan.ts`, lines 482–490); the submission's own
  `value` is the scored forecast, never the actual. No tool argument lets an agent
  supply the realized close.

## What is broken or missing for an AI agent

1. **`settle_elevator` still advertises caller price keys** (`priceCentsPerBu`,
   `basisCentsPerBu`, `premiumCentsPerBu`) in its provider schema because they are not in
   `REJECTED_PRICE_ARG_KEYS`; they are accepted only as an echo/legacy-calculator input.
   An agent can send them and receive a preview number that looks like a settlement
   (`.data.settlementCents`) even though it is `PREVIEW_ONLY`. This is honest by code but
   easy to misread.
2. **Same-day hindsight is a caller-controlled "actual".** Although the realized value is
   engine-derived, the agent chooses the target day, and target day = today is scored
   against a close already recorded (stage 4). That is the forecast-side equivalent of a
   caller-supplied price: the caller picks the moment when the engine value is already
   known.

## How to fix

- Return the legacy calculator as `data: { preview: { settlementCents }, ... }` (or drop
  the `settlementCents` key) so it cannot be mistaken for a settled amount, and add
  `priceCentsPerBu`/`basisCentsPerBu`/`premiumCentsPerBu` to the documented echo set.
- Reject `targetAbsolute <= currentAbsolute` in `createForecastSubmission` so the
  realized close is always strictly later than the submission.
