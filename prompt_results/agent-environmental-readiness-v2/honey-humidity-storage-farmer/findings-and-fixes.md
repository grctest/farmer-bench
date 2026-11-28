# Findings and fixes — honey-humidity-storage farmer (re-run vs current source)

Severity order High → Medium → Low. Evidence labels: [S] source-verified, [R] runtime-probed, [C] committed-artifact.

## F35-01 — High — No profitable fixed-seed storage season
**[C]** `docs/reference/scripted-year-baseline.json` seeds 1–3 all `profitable:false`. **[S]** `lifecycle-drivers-environmental.ts#ENVIRONMENTAL_LENSES:13-19` has `honey_grade` (a static A-vs-processing grade patch at `:88-103`) but no `honey_storage` careful/control lens driven through `apiaryStorageQuality`.
**Fix:** add a `honey_storage` lens to `ENVIRONMENTAL_LENSES` and publish NAV/profit deltas.

## F35-02 — Low (PARTIALLY RESOLVED — prior claim no longer fully reproduces)
**[S]** Stale claim "defaults tempC=20, humidityPct=55, days=180 written to all colonies" is **fixed at source**: `registry-livestock-bees-storage.ts:33-39` now seeds each argument from `honeyEntry?.storageTempC ?? 20`, `?.storageHumidityPct ?? 55`, `?.storageDays ?? 180`, so weather-derived values accumulated in state are used when no argument is passed. Residual gap: the handler maps the chosen values over **every** colony (`:57-64`), and caller-supplied args still override weather truth.
**Fix:** keep per-colony storage conditions; ignore or bound caller `days` and treat `advanceHoneyStorage` output as authoritative.

## F35-03 — Medium — Stale honey-grade fields in food-safety observation
**[S]** `observe.ts:543-557` reads `view.moisturePct`/`view.floralPurityPct`/`view.smokeTaintPct` via an unsafe cast; `ApiaryState` stores `honeyMoisturePct`/`honeyFloralPurityPct` (`bees.ts:197-198`) and `smokeTaintPct` (`bees.ts:214`). Reported grade falls back to 18 %/90 %/0.
**Fix:** read the persisted `honey*` field names directly.

## F35-04 — Low — `get_apiary_quality` omits storage state
**[S]** `foundation.ts#apiaryQuality:609-663` has no `storedGrade`, `storageLossPct`, `storageTempC`/`storageHumidityPct`; `ApiaryObservation:948+` has them.
**Fix:** add those fields to the quality row.

## Previously reported, now resolved / no longer reproducing (verified this run)
- **Weather reaches stored honey:** `relativeHumidityForDay` (`weather.ts:413`) → `weatherForRunDay` → `bees-winter-storage.ts#settleApiaryWinterAndStorage:107-130` → `advanceHoneyStorage` → `apiaryStorageQuality` → `dryStorageSuitability`/`honeyGrade`. The explicit gap check in the prompt no longer reproduces; weather is not caller-only. **[S]**
- `manageBeesStorage` routed and functional (`registry-livestock-bees.ts:144-145`); hardcoded-default overwrite partially resolved (see F35-02). **[S]**
- `harvestCapacity`, `extractionLabour` and `buyerChannelGate` live; residue holds enforced at harvest and all sale paths (`registry-apiary-harvest.ts:36`, `registry-livestock-sales.ts:420`, `:877`). **[S]**
- `dryStorageSuitability`/`honeyGrade` respond to storage conditions (not fixed): [R] humid 32 °C/85 % ×180 d → `processing`/loss 60; cool 8 °C/50 % ×180 d → crystallized risk/grade B.
