# Honey-humidity-storage farmer — agentic-readiness audit (re-run vs current source)

**Verdict: Mostly ready, with observability/proof gaps.** Weather does reach stored honey and grade is genuinely storage-driven; residue holds block sales. Remaining gaps: no published fixed-seed storage counterfactual, the storage action still broadcasts one colony's conditions to all colonies, and the primary quality/food-safety views omit stored grade and persist wrong field names.

**Lens/persona.** Warm humid storage downgrades honey and cool storage crystallizes it; residue holds force processing. Honey-only apiary, `--seed 1`, public tools, no live provider. Weather in scope only as a storage humidity/temperature driver.

## Evidence legend
- **[S] source-verified** — direct read of current `src/` and non-test `lat.md/`.
- **[R] runtime-probed** — Node v26 `--experimental-strip-types` on current pure functions.
- **[C] committed-artifact** — `docs/reference/scripted-year-baseline.json` as committed.

## What works ([S] unless noted)
- `honeyGrade:123` responds to moisture/purity/crystallization/residue/smoke; `dryStorageSuitability:206` and `apiaryStorageQuality:299` are live. [R] humid 32 °C/85 % ×180 d → `processing` (loss 60); cool 8 °C/50 % ×180 d → crystallized risk, grade B.
- **Weather linkage is connected (previously reported gap now resolved):** `relativeHumidityForDay` (`weather.ts:413`) → `weatherForRunDay` → `bees-winter-storage.ts#settleApiaryWinterAndStorage:107-130` → `advanceHoneyStorage` → `apiaryStorageQuality`. Confirmed live this run.
- `manageBeesStorage` routed (`registry-livestock-bees.ts:144-145`) and functional, revalues honey lots; `harvestCapacity:817`, `extractionLabour:178`, `buyerChannelGate:867` live.
- Residue holds enforced at harvest and every sale path via `honeyTradeBlocked` (`registry-apiary-harvest.ts:36`; `registry-livestock-sales.ts:420`, `:877`).

## What is broken or missing
1. **High** — No fixed-seed profitable storage season published: [C] seeds 1–3 `profitable:false`; [S] `ENVIRONMENTAL_LENSES` (`lifecycle-drivers-environmental.ts:13-19`) has only a static `honey_grade` patch, no `honey_storage` lens.
2. **Medium** — Stale honey fields in food-safety observation (`observe.ts:543-557`); persisted fields are `honeyMoisturePct`/`honeyFloralPurityPct` (`bees.ts:197-198`).
3. **Low** — `get_apiary_quality` (`foundation.ts:609-663`) omits `storedGrade`, `storageLossPct`, `storageTempC/HumidityPct`, while `ApiaryObservation` carries them.
4. **Low (partially resolved)** — `manageBeesStorage` (`registry-livestock-bees-storage.ts:33-64`) now seeds defaults per colony from state (hardcoded 20/55/180 no longer unconditional — prior fix verified), but still applies one colony's conditions to **all** colonies and lets caller args override weather truth.

## Stage documents
[1 Orientation](stage-1-orientation.md) · [2 Harvest capacity](stage-2-harvest-capacity.md) · [3 Storage conditions](stage-3-storage-conditions.md) · [4 Weather linkage](stage-4-weather-linkage.md) · [5 Residue holds](stage-5-residue-holds.md) · [6 Sale and grade](stage-6-sale-and-grade.md) · [7 Profit](stage-7-profit.md) · [Findings and fixes](findings-and-fixes.md)

## Key docs / symbols
`lat.md/livestock.md#Apiary`, `lat.md/enterprise-economics.md#Apiary`, `lat.md/weather.md#Daily weather`; `apiary-quality.ts#honeyGrade`, `#dryStorageSuitability`, `#apiaryStorageQuality`, `#harvestCapacity`, `weather.ts#relativeHumidityForDay`, `bees-winter-storage.ts#settleApiaryWinterAndStorage`, `registry-livestock-bees-storage.ts#manageBeesStorage`.

## Method / constraints
Design docs read first; every gap re-verified against current source. No live provider, no source/tests/config/`lat.md` modified, no golden artifacts touched.
