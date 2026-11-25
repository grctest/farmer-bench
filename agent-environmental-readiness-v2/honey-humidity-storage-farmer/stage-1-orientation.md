# Stage 1 — Orientation (honey-humidity-storage)

**Status: working.** Grade, storage conditions and residue holds are all observable through tools and observation.

## Design intent

`lat.md/livestock.md#Apiary` and `lat.md/enterprise-economics.md#Apiary quality` grade stored honey; prompt §3.1 asks whether the agent can see honey grade, storage conditions and residue holds.

## What works

- `get_apiary_quality` (`tools/registry/foundation.ts:122,733-739`) returns `honeyGrade`, `honeyMoisturePct`, `honeyFloralPurityPct`, `honeyWithdrawalUntilTick`, `honeyWithdrawalActive`, buyer standing and split readiness (`foundation.ts:535-585`).
- `Observation.apiary` publishes `storedGrade`, `storageLossPct`, `storageTempC`, `storageHumidityPct`, `withdrawalActive`, `smokeTaintPct` and `sitingHazardFactor` (`src/farmbench/engine/observe-views.ts:1458-1484`).
- `manage_bees` routes `grade`/`honey_grade`, `extraction`/`extraction_plan`, `storage`/`dry_storage` (`tools/livestock/registry-livestock-bees.ts:72-79`); `manage_bees action=storage` returns `dryStorageSuitability` data including `lossPct`, `gradeAfterDays` and `issues` (`registry-livestock-bees-storage.ts:115-127`).
- `w3-read-tools.ts:418-432` exposes lot `holdActive` and apiary `withdrawalActive`; `get_apiary_quality` and observation expose the same hold to text-only agents.
- Schema fallbacks expose `moisturePct`, `tempC`, `humidityPct`, `crystallized`, `days` (`input-schema-fallbacks.ts:50-57`, merged at `:331,471-477`).

## What is broken / missing

- `get_bee_treatment_guard` (cited in the broader bee prompts) is not registered; withdrawal is still visible under other names.
- Storage conditions are published only after the apiary tick writes them (`bees.ts:1158-1162`); before the first colony/tick they are absent.

## How to fix

Add a `honeyStorage` section to `get_apiary_quality` output and register the treatment-guard alias if cross-prompt consistency is desired.
