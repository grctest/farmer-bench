# Honey storage grade — bloom-spray pollination farmer

## Verdict

**Guarded.** Humid storage downgrades honey and cuts the price multiplier; grade A cannot be claimed from a humid store.

## Design intent (lat.md)

- `lat.md/livestock.md#Winter ration and honey storage` (`:49-55`) says storage conditions come from `[[src/farmbench/engine/apiary-quality.ts#advanceHoneyStorage]]` using stored/ambient temperature and humidity, with moisture derived from ambient humidity, and `[[...#apiaryStorageQuality]]` scores moisture, purity, taint, temperature, humidity and days.
- `lat.md/enterprise-economics.md#Apiary quality` (`:21-25`) says grade A needs ≤18.6% moisture and ≥90% purity, with multipliers A 1 / B 0.9 / C 0.72 / processing 0.4.
- The prompt §3.4 expects a storage downgrade for humid honey.

## Source verification (source-verified)

- `src/farmbench/engine/apiary-quality.ts:270-296` — `advanceHoneyStorage` rolls `days`, a running-average `humidityPct` from `ambientHumidityPct`, and a running-average `tempC` from `honeyStorageTempC(ambientTempC)`.
- `src/farmbench/engine/apiary-quality.ts:299-350` — `apiaryStorageQuality` computes `dryStorageSuitability({moisturePct, tempC, humidityPct, days})`, grades the lot with `honeyGrade`, takes the **worse** of `suitability.gradeAfterDays` and `graded.grade` by rank A→processing (`:329-338`), and sets `priceMultiplier` to 1 / 0.9 / 0.72 / 0.4 with `lossPct` and `issues`.
- `src/farmbench/engine/bees-winter-storage.ts:108` calls `advanceHoneyStorage`; `src/farmbench/engine/apiary-quality.ts:123` defines `honeyGrade` with the A ≤18.6% moisture / ≥90% purity thresholds.
- `src/farmbench/engine/market-sale-paths.ts:205` prices graded lots through the authoritative settled-price path, so the downgraded multiplier reaches cash.

## Observed state changes / rejection codes / score effects

- **Source-verified, not runtime-probed:** high ambient humidity raises stored `humidityPct` and the honey moisture estimate (`lat.md/livestock.md:55` gives `15 + (ambientHumidity − 50) × 0.08` clamped to `[14,24]%`); the suitability grade therefore degrades and `apiaryStorageQuality` returns the lower grade and lower `priceMultiplier`. A grade-A claim from a humid store is overwritten by the engine grade at settlement.
- **Rejection codes:** none at the grading helper; `apiarySaleBlocked` (`food-safety.ts:516`) separately re-checks withdrawal at sale time, so bottling early cannot escape a later treatment.
- **Score effect:** lower grade → lower payable cash and lower lot value in NAV; `lossPct` can shrink recorded quantity.

## Gap

No functional gap. The grade uses the worse of storage-suitability and intrinsic grade, so a clean initial grade cannot mask humid storage.

## Fix direction (prose only)

None required. Optional: include the storage-grade reason in the sale receipt `data` so an agent can see why a premium was lost.
