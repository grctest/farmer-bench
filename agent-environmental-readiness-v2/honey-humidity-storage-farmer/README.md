# Honey-humidity-storage farmer — agentic-readiness audit (v2, original re-analysis)

**Verdict: Partially ready (closest to fully ready of the five).** Core gap: storage grade is genuinely weather-driven and reaches lot value/cash, but the storage-day accumulator advances per tick rather than per day and the harvest crystallization flag is caller-supplied; no fixed-seed year demonstrates a storage-quality profit premium.

**Lens.** Warm humid storage downgrades honey, cool storage crystallizes it, and residue holds force processing. Persona: honey-only apiary, fixed seed 1, public tool surface, no live provider.

## What works (verified in current source)

- `advanceHoneyStorage` receives live `wx.relativeHumidityPct` and `wx.tMaxC` (`src/farmbench/engine/bees-winter-storage.ts:101-109`), called from the daily apiary tick (`bees.ts:1116-1135`). The previously flagged gap (RH never reaches storage) is closed.
- `dryStorageSuitability`/`apiaryStorageQuality` (`apiary-quality.ts:206-261, 299-352`) apply temperature/humidity/moisture rules and crystallization (`tempC<10 && days>90`).
- `manage_bees action=storage` is routed (`tools/livestock/registry-livestock-bees.ts:78-79`) and regrades/revalues every honey lot, posting carryover cost to cash (`registry-livestock-bees-storage.ts:16-128`).
- `honeyGrade`/`harvestCapacity`/`extractionLabour` are live (`apiary-quality.ts:123-200, 763-795`), with throughput `HONEY_EXTRACTION_KG_PER_WORKER_DAY=200` (`:12`).
- Residue/withdrawal holds physically block honey sale (`food-safety.ts#apiarySaleBlocked:280-291`, `registry-livestock-sales.ts:573-585`), and harvest stamps `lotHoldUntilTick` (`registry-apiary-harvest.ts:235-241, 326-328`).
- Grade reaches cash via lot `valueCents` and `productQualityMultiplier` (`registry-apiary-harvest.ts:214-234`; `registry-livestock-sales.ts:316-346, 704-710`).

## What is broken or missing

1. **Medium-High** — `advanceHoneyStorage` increments `storageDays` on every tick (4/day), so crystallization/loss accumulates ~4× too fast (`apiary-quality.ts:282`; `bees-winter-storage.ts:102-109`).
2. **Medium** — Harvest `crystallized` is a caller flag (`registry-apiary-harvest.ts:168`) while storage quality derives crystallization internally, creating two grade paths.
3. **Medium** — `manageBeesStorage` defaults temp/humidity/days to 20/55/180 when no honey entry and revalues all honey lots uniformly.
4. **Medium** — Withdrawal holds block *sale*, not processing/extraction; a held lot is still minted and graded.
5. **High** — No fixed-seed profitable storage-quality season; reference seed 1 loses ~$4.7k and has no apiary/storage counterfactual.

## Stage documents

- [Stage 1 — Orientation](stage-1-orientation.md)
- [Stage 2 — Harvest capacity](stage-2-harvest-capacity.md)
- [Stage 3 — Storage conditions](stage-3-storage-conditions.md)
- [Stage 4 — Weather linkage](stage-4-weather-linkage.md)
- [Stage 5 — Residue holds](stage-5-residue-holds.md)
- [Stage 6 — Sale and grade](stage-6-sale-and-grade.md)
- [Stage 7 — Profit](stage-7-profit.md)
- [Findings and fixes](findings-and-fixes.md)

## Key docs / symbols

`lat.md/livestock.md#Apiary`, `lat.md/enterprise-economics.md#Apiary quality`, `lat.md/weather.md#Daily weather`; `apiary-quality.ts#honeyGrade/#dryStorageSuitability/#advanceHoneyStorage/#apiaryStorageQuality/#harvestCapacity`, `bees-winter-storage.ts#settleApiaryWinterAndStorage`, `weather.ts#relativeHumidityForDay`, `registry-livestock-bees-storage.ts#manageBeesStorage`, `food-safety.ts#apiarySaleBlocked/#lotHoldActive`.

## Method / constraints

Design docs read first; each stage checked for exposure, reachability and functional settlement against current source. No source or `lat.md/` modified; no live model provider invoked.
