# Verification

## Fixed evidence setup

- Seed 42; current ruleset; opening scenario "standard diversified farm"; 365 days.
- Runtime: **not re-probed** (no dispatcher probe, no model provider, no `bun test`).

## What was verified

- `dryStorageSuitability` and `apiaryStorageQuality` are live and price warm/humid/crystallized storage (`src/farmbench/engine/apiary-quality.ts:246-391`).
- `advanceHoneyStorage` rolls storage from actual weather each Night (`src/farmbench/engine/bees-winter-storage.ts:107-115`; `src/farmbench/engine/weather.ts:467-498`).
- `manageBeesStorage` is routed and mutates state (`src/farmbench/tools/livestock/registry-livestock-bees-storage.ts:17-130`; `registry-livestock-bees.ts:261`).
- `harvestCapacity` gates honey into storage (`src/farmbench/engine/apiary-quality.ts:913-945`).
- Residue/withdrawal holds block harvest and sale (`registry-apiary-harvest.ts:43-116`, `:288`; `registry-livestock-sales.ts:676-706`, `:1004`).
- `buyerChannelGate` prices graded lots (`apiary-quality.ts:963-985`).

## What was not verified

- Realized 365-day storage profitability at seed 42.
- The magnitude of the storage grade penalty on actual cash in a full run.
- Whether an agent's caller-set climate dominates the nightly roll in practice.

## rg / grep queries used

- `advanceHoneyStorage|storageHumidityPct|storageTempC|relativeHumidityForDay\(`.
- `manageBeesStorage|relativeHumidityForDay`.
- `residue|withdrawal|buyerChannelGate|honeyWithdrawalUntilTick|chemicalResidueViolation`.

## Evidence summary

| Class | Used |
|---|---|
| source-verified | Yes (all findings) |
| committed-artifact | apiary catalog |
| runtime-probed | None |
| historical | None |

## Enhancement pass

Re-verified against current source (no runtime probe, no bash):

- `manageBeesStorage` caller climate, farm-wide write and ledger charges - `registry-livestock-bees-storage.ts:17-130`.
- Alert defaults and field reads - `observe-alerts.ts:2353-2386` versus `ApiaryState` in `bees.ts:256-315`.
- `honeyGrade`, `dryStorageSuitability`, `apiaryStorageQuality`, `advanceHoneyStorage` - `apiary-quality.ts:128-180`, `:246-336`, `:339-391`.
- Night weather roll - `bees-winter-storage.ts:107-143`.
- Harvest grade/value assembly - `registry-apiary-harvest.ts:235-325`.

Could not be verified: realized 365-day storage profitability at seed 42 (runtime not re-probed); whether the boundary schema accepts caller `moisturePct` (the generated schema JSON exceeds the search record limit).

Queries used (grep tool): `moisturePct\b`; `honeyGrade\(`; `storedGrade`.

Evidence-class summary: 4 source-verified findings (3 confirmed + 1 new) and 1 corrected scope claim; 0 runtime-probed; 0 historical.
