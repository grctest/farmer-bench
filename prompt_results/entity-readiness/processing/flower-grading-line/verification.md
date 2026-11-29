# Verification — flower grading line (re-run against current source)

## Frame
Seed 7 (`standard`, default opening, 365-day horizon) is documentation only. No dispatcher probe, `bun test`, check chain or live provider was run; runtime **not re-probed**. Labels: **source-verified**, **committed-artifact**, **runtime-probed** (none), **historical**.

## Files read directly
`src/farmbench/engine/postharvest.ts` (full), `value-added-processing.ts` (profiles, packaged, gate, price), `flower-quality.ts`, `grade-discounts.ts`, `market-sale-paths.ts`, `direct-channels.ts`, `crop-quality.ts:1005-1079`, `agronomy.ts:1581`, `labor-system.ts:691-692`, `scoring.ts#computeNav:540-542`, `tools/registry/storage.ts#holdFlowers:1039-1134`, `tools/registry/crop-animal-expansion.ts:60-189`, `tools/registry/value-added-processing.ts`, `tools/registry/market-channels.ts`, `tools/registry/markets.ts`, `tools/registry/markets-specialty.ts:1151-1173`, `catalog/data/markets/markets.json:91-120`, plus `lat.md/crop-operations.md`, `lat.md/flowers.md` and root README/CHANGELOG.

## Caller searches
- `processValueAddedBatch(` → one four-argument tool caller; `packaged` never true (FG-04).
- `advanceFlowerQuality` → `crop-quality.ts:1040-1049` → `agronomy.ts:1581` (live night caller).
- `holdFlowers` → `storage.ts:1538` (live tool); `processHarvestLot` never calls it (FG-02).
- `CULL_GRADE`/`channelAcceptsGrade` → `market-channels.ts:536-551`; florist programme filter → `markets-specialty.ts:1151-1173` (FG-01 resolved).

## Source-derived arithmetic
Florist discounts 0/0.08/0.22/0.65 enforce a strictly descending a>b>c quote; cull is routed to the dedicated `flower_cull` channel at -60% premium, never to `florist_direct` (accepted grades a/b/c). Grading capital 350,000¢; bouquet capital 1,800,000¢ at 4,200¢/kg register.

## Not verified without runtime authorization
Dispatcher normalization/idempotency, fixed-seed profitability, realised grade mix, second-season persistence and invariant survival across a real tick. No claim above is `runtime-probed`.
