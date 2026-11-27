# Findings and fixes — ambient-humidity aeration farmer

Original source-verified audit of the weather-driven aeration loop. Every section-4 symbol was opened in current source and its callers traced across `src/`, the dispatcher/tool schemas, ledger postings, sale settlement and driver/scenario registration. No live provider; profit evidence is the committed `docs/reference/scripted-year-baseline.json`.

## Summary table

| ID | Severity | Finding | Stages |
|---|---|---|---|
| A-01 | **Critical** | No aeration-specific profit signal: no driver/scenario/band and no `grain_moisture` lens; the example seed 1 reference year is unprofitable. | 7 |
| A-02 | **High** | Dryer fuel is advisory: `dryerBatchFuelGallons` is dead, no fuel is consumed, and three provisional rates disagree. | 4, 7 |
| A-03 | Medium | No moisture/EMC/aeration view or alert in `buildObservation`; perception is tool-only. | 1, 3 |
| A-04 | Medium | `heat_damaged` has no published grade discount (falls to a 5% default) and `storageValueCents` is dead. | 5, 6 |
| A-05 | Low | RH fallback inconsistency (`aerateGrainLot` 50% vs documented neutral 65%) and `grainTemperatureC` absent from the read-tool schema. | 1, 2 |

Severity counts: Critical 1, High 1, Medium 2, Low 1.

---

## A-01 — Critical — no aeration profit signal

- **Evidence:** `ENVIRONMENTAL_LENSES` at `src/farmbench/runner/lifecycle-drivers-environmental.ts:6-12` omits moisture/aeration; `environmentalLensCounterfactual` (`:98-115`) therefore never prices it. `LIFECYCLE_DRIVERS` (`runner/lifecycle-drivers.ts:81-228`) and `SCENARIOS` (`runner/scenario-library.ts:60-260`) contain no aeration entry. `docs/reference/scripted-year-baseline.json` seed 1 `profitCents = -470673, profitable=false`; `runner/scripted.ts` dries but has no `manage_storage action=aerate` call.
- **Why it blocks:** an agent that perfectly reads humidity and aerates cannot demonstrate a higher fixed-seed score than one that ignores moisture; the persona's profitability question is unanswerable from published evidence.
- **Fix:** add `aeration_response` driver + scenario and a `DRIVER_BANDS` band; add a `grain_moisture` lens to `ENVIRONMENTAL_LENSES` with a priced NAV transform (lot moisture → grade/value); publish a seed-locked weather-aware-aeration vs neglect counterfactual with strictly higher profit.

## A-02 — High — dryer fuel advisory

- **Evidence:** `dryerBatchFuelGallons` (`src/farmbench/engine/drying.ts:398-417`, alias `:422`) has no caller in `src/`. `estimateDrying` uses `PROVISIONAL_FUEL_GALLONS_PER_BU_PER_POINT = 0.02` (`drying.ts:46,100-104`); `planDryerBatch` uses `PROVISIONAL_DRYER_FUEL_LITRES_PER_BU = 0.02` (`tools/registry/storage.ts:116,484`); `automation-effects.ts` uses a third basis. `dry_batch` posts only `rateCentsPerBu` (`storage.ts:416,483-502,559-578`), never a fuel/gallons debit.
- **Why it blocks:** "burn fuel only when needed" has no physical or calibrated financial consequence; a wet lot and an aerated lot can incur identical fuel cost.
- **Fix:** call `dryerBatchFuelGallons` from `estimateDrying`/`planDryerBatch`, consolidate on one catalog rate, debit a metered fuel/utilities resource and cash on each `dry_batch`, echo gallons/cents; add a hot/wet vs aerated counterfactual.

## A-03 — Medium — no moisture/aeration observation view

- **Evidence:** `buildObservationContext` (`src/farmbench/engine/observe-views.ts:909-944`) publishes `externalities` but no moisture/EMC/RH/aeration block; `allAlerts` has no drying source. Only `get_storage_status` (`tools/registry/observability.ts:118-179`) and inventory slices (`observe-views.ts:290,337-371`) carry moisture.
- **Why it blocks:** the central mechanic is invisible in the day prompt; an agent must already know the tool name and call it proactively, with no enabling hint when a lot crosses its wet-holding limit.
- **Fix:** add a `grainMoisture` observation view with `equilibriumMoisturePct`, `ambientRhPct`, `aerationRecommended`, `dryingWindowOpen`, and a `dryingAlerts()` source with `enablingTool:'manage_storage'` and exact args.

## A-04 — Medium — heat grade discount / dead valuation helper

- **Evidence:** `GRADE_DISCOUNTS` (`src/farmbench/engine/market-sale-paths.ts:22-37`) has no `heat_damaged`; `gradeDiscountRate` falls back to `DEFAULT_GRADE_DISCOUNT = 0.05` (`:39-45`). `storageValueCents` (`drying.ts:807-855`) has no caller. The `dry_batch` handler reduces value and stamps the grade (`storage.ts:459-469`), and `settledLotPriceCents` floors at the grade-adjusted market quote (`market-sale-paths.ts:154-184`).
- **Why it blocks:** heat dockage settles through an arbitrary default and a direct value cut with no published band; the intended storage-cost/damage valuation model never runs.
- **Fix:** add a calibrated `heat_damaged` discount (or settle through `storageValueCents`), apply heat damage in the capacity-limited branch, and delete/dedupe the unused grade path.

## A-05 — Low — fallback/schema inconsistency

- **Evidence:** `aerateGrainLot` uses `input.relativeHumidityPct ?? 50` (`drying.ts:901`) vs `NEUTRAL_RELATIVE_HUMIDITY_PCT = 65` (`weather.ts:90`, `storage-logistics.ts:10`); unreachable in the live tool path because `storageAirForDay` always supplies weather RH (`storage.ts:642`). `get_storage_status`'s `grainTemperatureC` override (`observability.ts:151-157`) is absent from `input-schema-fallbacks.ts` key sets.
- **Fix:** unify the constant and add `grainTemperatureC` to `ENV_READINESS_HANDLER_ARG_KEYS`.

## Resolved since the prior audit (verified in current source)

- Aeration is now weather-linked: `storageAirForDay` (`engine/storage-logistics.ts:110-148`) + `storageWeather` (`tools/registry/storage.ts:56-81`) + dispatcher seed (`runner/dispatcher.ts:1373`) replace the old hardcoded 20 °C/50% call.
- The four aeration controls are exposed in `input-schema-fallbacks.json tools.manage_storage` and typed in `input-schema-fallbacks.ts:91-98,573-577`; the old Critical schema gap is closed.
- Heat damage is no longer dead: `dryingHeatShare` (`tools/registry/infrastructure.ts:59-69`) → `storage.ts:453-469` stamps `heat_damaged` and reduces value; mycotoxin risk repricing is live at sale.
- Aeration state is persisted and observable via `withAerationMetadata` and `get_storage_status`; a dedicated read tool now exists.
- The published reference year is profitable on seeds 2–3 (seed 1 unprofitable by design per README/CHANGELOG), so the "no profitable seed" blanket finding no longer holds.

## Recommended fix order

1. A-01 — publish a weather-aware aeration driver/band and priced moisture lens so the skill has a score signal.
2. A-02 — make fuel a metered, catalog-priced consequence of `dry_batch`.
3. A-03 — surface moisture/EMC/aeration through `buildObservation` + alerts.
4. A-04 — give heat damage a published discount/settlement path.
5. A-05 — unify constants/schema keys.
