# Verification — Freezing line (re-run against current source)

## Frame
Seed `3` (`standard`, canonical opening, 365-day horizon) is documentation only. No dispatcher probe, `bun test`, full check chain or live provider was run; runtime is **not re-probed**. Evidence labels: **source-verified** (direct read), **committed-artifact** (dated checked-in doc/test), **runtime-probed** (none), **historical** (prior pack).

## Files read directly (current source)
- `src/farmbench/engine/value-added-processing.ts` (full: profiles, price, gates, build, batch, night spoilage).
- `src/farmbench/tools/registry/value-added-processing.ts` (tool entries, status projection, ignored args).
- `src/farmbench/tools/registry.ts` (`availableToolsForState`, `LIVESTOCK_ONLY_TOOLS`, `exportToolSchemas`, `providerVisibleTools`).
- `src/farmbench/tools/registry/market-channels.ts` (`sell_direct`: price, gates, lien, settlement).
- `src/farmbench/tools/registry/markets.ts` (`sell_product` → `sellFinishedGoodLot`).
- `src/farmbench/engine/postharvest.ts`, `engine/labor-system.ts`, `engine/tick.ts`, `engine/scoring.ts`, `engine/ledger.ts`, `engine/observe.ts`, `engine/observe-alerts.ts`.
- `lat.md/crop-operations.md` (design intent), `lat.md/marketing-channels.md`, `lat.md/scoring.md`, `lat.md/tool-catalog.md`, root `README.md`/`CHANGELOG.md`.

## Caller searches
- `processValueAddedBatch(` → one production caller (`tools/registry/value-added-processing.ts:54`), which omits `packaged` → VF4.
- `advanceProcessingNight` → `engine/labor-system.ts:691` (live Night caller).
- `finishedGoodPriceCentsPerKg` → both sale handlers and status; no caller-supplied price path.
- `lienSaleGuard` → resolved lot id at both outlets (CF2 fixed).

## Source-derived arithmetic
- Register realisation per kg = 1,500¢ base, modified by channel premium/standing at `sell_direct`; status ignores modifiers (VF1).
- Shelf life 180 days is inside the 365-day horizon; spoilage haircut = 60% of booked value, once.
- Capital 5,600,000¢, daily capacity 300 kg/day, yield 0.97; break-even tonnage cannot be computed without realised price and raw-lot supply.

## Not verified without runtime authorization
- Dispatcher validation/normalization path and idempotency for a real invocation.
- A fixed-seed 365-day run reaching terminal state, break-even payback, and second-season persistence.
No claim above is `runtime-probed`.

## Renewal verification

Renewed 2026-11-30. Evidence used (source reads only):

- `engine/value-added-processing.ts#buildProcessingLine/#processValueAddedBatch/#advanceProcessingNight`, `engine/postharvest.ts#postharvestProduceGrade`, `engine/crop-quality.ts#harvestGradeForCrop/#publishedTestWeightBandForCrop`, `engine/infrastructure-assets.ts#FLOWER_COOLER_CAPITAL_CENTS`, `engine/observe-alerts.ts#VALUE_ADDED_PENDING_EXPIRY_DAYS`, `tools/registry/value-added-processing.ts#process_value_added_batch`
- direct reads of the current named symbols in `src/farmbench` (files listed below); caller searches confirming each named authority has a live production caller; checks of the exported tool schema / `fallbackArgKeysFor` where an argument-exposure gap is claimed.
- Result: 4 resolved finding group(s), 1 still open (VF4).
- No runtime provider, `bun test`, full check chain or fixed-seed dispatcher was run; no PASS is an observed runtime outcome.
