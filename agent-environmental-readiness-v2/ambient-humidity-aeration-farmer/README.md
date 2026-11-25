# Audit — ambient-humidity aeration farmer (`agent-environmental-readiness-v2`)

## Verdict

**Partially ready.** Core gap: aeration, drying and heat damage are genuinely wired, weather-linked and settled, but grain moisture has no aeration-specific profit signal (no driver/scenario/band) and dryer fuel is still an advisory flat fee rather than a consumed resource.

**Lens:** whether ambient temperature/humidity actually move grain toward equilibrium moisture, burn dryer fuel only when needed, and settle heat-damage dockage into a fixed-seed year's cash/NAV — or are advisory only. Fixed seed reference: `--seed 1` (no live model provider invoked).

## Stage documents

- [stage-1-orientation.md](stage-1-orientation.md) — grain moisture, ambient temperature, RH, aeration state
- [stage-2-weather-humidity.md](stage-2-weather-humidity.md) — `relativeHumidityForDay`
- [stage-3-equilibrium.md](stage-3-equilibrium.md) — `aerationEquilibriumMoisturePct`, `aeratedMoisturePct`
- [stage-4-drying.md](stage-4-drying.md) — `estimateDrying`, `dryerBatchFuelGallons`
- [stage-5-heat-damage.md](stage-5-heat-damage.md) — `heatDamageShare`
- [stage-6-settlement.md](stage-6-settlement.md) — moisture/heat → bushels, revenue, NAV
- [stage-7-profit.md](stage-7-profit.md) — fixed-seed year reward
- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings and fix order

## Key design docs (design intent)

- `lat.md/crops.md#Yield and harvest`, `lat.md/weather.md#Daily weather`, `lat.md/season-workflows.md`
- `lat.md/tool-domains.md#Schema fallbacks`, `lat.md/tool-catalog.md#Markets and logistics`
- `lat.md/marketing-channels.md#Elevator and freight`, `lat.md/scoring.md#NAV and outcomes`
- `lat.md/validity.md#Calibration and performance`, `lat.md/architecture.md`

## Key source symbols (current implementations)

- `src/farmbench/engine/drying.ts#aerationEquilibriumMoisturePct:489`, `#aeratedMoisturePct:507`, `#aerateGrainLot:866`, `#estimateDrying:77`, `#dryerBatchFuelGallons:398`, `#heatDamageShare:741`, `#storageValueCents:807`
- `src/farmbench/engine/weather.ts#relativeHumidityForDay:413`, `#weatherForRunDay:1465`, `#applyClimateRegime:983`
- `src/farmbench/engine/storage-logistics.ts#storageAirForDay:110`, `#withAerationMetadata:33`
- `src/farmbench/tools/registry/storage.ts#manage_storage:227` (`aerate` at `:629`, `dry_batch` at `:395`)
- `src/farmbench/tools/registry/observability.ts#get_storage_status:118`
- `src/farmbench/tools/input-schema-fallbacks.ts#ENV_READINESS_HANDLER_ARG_KEYS:22`, `input-schema-fallbacks.json tools.manage_storage`
- `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents:109`, `#GRADE_DISCOUNTS:22`
- `src/farmbench/runner/lifecycle-drivers-environmental.ts#ENVIRONMENTAL_LENSES:6`

## What works

- Daily RH is genuinely seeded/weather-derived (30–98%) and flows through `weatherForRunDay` → `storageWeather` → `storageAirForDay`; the dispatcher supplies the real run seed.
- `manage_storage action=aerate` mutates lot moisture/grade/value and posts a real fan-cost ledger entry; EMC target and air used are persisted on the lot.
- `manage_storage action=dry_batch` mutates moisture, shrink, grade and value, is capacity-limited, and posts a real storage/cash ledger entry; over-drying at `dryingTempC > 60` marks `heat_damaged` and cuts lot value.
- Generated fallback schemas expose `action`, `lotId`, `relativeHumidityPct`, `airTemperatureC`, `airflowHours`, `exchangeRatePerHour`, `dryingTempC`, `exposureHours`; `get_storage_status` reports EMC from today's weather.

## What is broken or missing

- No fixed-seed aeration profit evidence: no aeration driver/scenario/band and no grain-moisture lens in `ENVIRONMENTAL_LENSES`; seed 1 of the reference year is unprofitable (`-470,673` cents).
- `dryerBatchFuelGallons` has no live caller; no fuel inventory or gallons are debited, and three provisional fuel rates coexist ("burn fuel only when needed" has no physical consequence).
- `buildObservation` has no grain-moisture/EMC/aeration view or alert; perception relies on explicit `get_storage_status`/`get_inventory` calls.
- `heat_damaged` has no entry in `GRADE_DISCOUNTS` (falls back to a flat 5%), and the dedicated `storageValueCents` valuation helper is dead code.

## Method / limitations

Original source trace (docs → cited symbols → callers → dispatcher/schema → settlement → scoring/Drivers). Read-only analysis; no source, lat.md or live-provider changes. Profit evidence is the committed `docs/reference/scripted-year-baseline.json` plus driver/scenario registration; no fixed-seed dispatcher probe was executed.
