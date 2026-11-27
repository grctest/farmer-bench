# Honey-humidity-storage farmer — agentic-readiness audit

**Verdict: Ready on mechanics; profitability unproven.** Warm/humid storage downgrades honey, cool storage crystallizes it, extraction capacity gates the harvest, residue holds block sale, and — contrary to older audit folders — daily weather now reaches stored honey through `bees-winter-storage.ts`. What is missing is a fixed-seed season proving careful storage pays, plus a caller-default seam that can overwrite accumulated storage truth.

**Lens/persona.** Extract within labor capacity, choose cool/dry storage to protect grade, wait out residue holds, sell graded lots. Honey-only apiary, seed 1, public tools, no live provider.

## What works (source-verified)

- `apiary-quality.ts#honeyGrade:123` grades A/B/C/processing from moisture, purity, crystallization, residue and smoke taint; multipliers 1/0.9/0.72/0.4. `#dryStorageSuitability:206` prices warm (>30 °C), humid (>65 %) and wet (>18.6 %) storage over `days^0.5`; cool storage (<10 °C, >90 d) sets `crystallized`. Runtime probe: 19 %/32 °C/80 %/180 d → `processing`, 60 % loss; 17.5 %/12 °C/55 %/180 d → `A`, 0 % loss.
- **Weather→storage gap is closed:** `weather.ts#relativeHumidityForDay:413` → `weatherForRunDay:1586` → `bees.ts:865-870` passes `wx` into `bees-winter-storage.ts#settleApiaryWinterAndStorage:14`, which calls `advanceHoneyStorage:270` with `ambientHumidity = wx.relativeHumidityPct` and `ambientTempC = wx.tMaxC` (`:107-115`) and scores `apiaryStorageQuality:299` (`:123-130`). Bees persists `storageTempC/HumidityPct/Days/storedGrade` (`bees.ts:1329-1336`).
- `registry-livestock-bees-storage.ts#manageBeesStorage:17` is routed (`registry-livestock-bees.ts:144-145`), revalues honey lots by grade ratio (`:66-78`) and charges carryover (`:80-113`). `harvestCapacity:817` and `extractionLabour:178` gate extraction.
- Residue holds: `registry-apiary-harvest.ts#honeyTradeBlocked:36` checks `apiarySaleBlocked`, called by apiary, livestock-sales and generic livestock sale paths; harvest stamps `lotHoldUntilTick` (`:254-260, 345-347`). `buyerChannelGate:867` is used at `registry-livestock-sales.ts:877`; grade controls realized value at `registry-apiary-harvest.ts:249-253`.

## What is broken or missing

1. **High** — No published profitable fixed-seed storage season; only a static `honey_grade` NAV lens (`lifecycle-drivers-environmental.ts:13-19,88-103`).
2. **Medium** — `manageBeesStorage` defaults `tempC=20, humidityPct=55, days=180` (`:33-39`) write one caller scalar to **all** colonies, replacing weather-accumulated `storageTempC/HumidityPct` and jumping `storageDays`. Fix: default from state and ignore/bound caller-supplied `days`.
3. **Medium** — `observe.ts:533-546` reads stale `moisturePct`/`floralPurityPct` instead of `honeyMoisturePct`/`honeyFloralPurityPct`, so the food-safety grade view hides storage quality. Fix field names.
4. **Low** — `get_apiary_quality` (`foundation.ts#apiaryQuality:563`) omits `storedGrade`, `storageLossPct`, `storageTempC/HumidityPct`, though `ApiaryObservation:948` has them. Fix: add to the quality row.

## Stage documents

[1 Orientation](stage-1-orientation.md) · [2 Harvest capacity](stage-2-harvest-capacity.md) · [3 Storage conditions](stage-3-storage-conditions.md) · [4 Weather linkage](stage-4-weather-linkage.md) · [5 Residue holds](stage-5-residue-holds.md) · [6 Sale and grade](stage-6-sale-and-grade.md) · [7 Profit](stage-7-profit.md) · [Findings and fixes](findings-and-fixes.md)

## Key docs / symbols

`lat.md/livestock.md#Apiary#Winter ration and honey storage`, `lat.md/enterprise-economics.md#Apiary quality`, `lat.md/weather.md#Daily weather`; `apiary-quality.ts#honeyGrade/#dryStorageSuitability/#harvestCapacity`, `bees-winter-storage.ts#settleApiaryWinterAndStorage`, `registry-livestock-bees-storage.ts#manageBeesStorage`, `registry-apiary-harvest.ts#honeyTradeBlocked`.

## Method / constraints

Docs read first; every mechanic re-verified source-first. Pure-function probes used Node v26 type-stripping; no full season run (Bun runtime unavailable), no live provider. No source/docs/artifacts modified.
