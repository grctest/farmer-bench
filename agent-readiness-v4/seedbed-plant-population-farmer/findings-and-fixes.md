# Findings and fixes — seedbed and plant-population farmer (v4)

All findings re-derived from current source; v1/v2 had no folder, v3 was the baseline. **v3 fixed-seed probes were not re-run in v4 (source-verified, runtime not re-probed).** Status: `FIXED`, `still-open`, with residual noted.

## Ranked summary

| ID | Severity | Status | Finding |
|---|---|---|---|
| SB-01 | High | FIXED (residual) | Cold-seedbed risk now predicted at order; settlement still recomputes from completion-day temp. |
| SB-02 | High | FIXED | Crusting emergence loss is live in nightly stress + advice. |
| SB-03 | High | FIXED | Replant trigger is live in nightly stress + advice. |
| SB-04 | High | still-open | Establishment factors/outcomes and population guidance not readable. |
| SB-09 | Critical | PARTIAL | Published flags verified bidirectionally; 2/3 profitable (seed 1 unprofitable), no establishment band. |
| SB-05 | Medium-High | still-open | Frost flag/risk written but never rolled. |
| SB-06 | Medium | still-open | Downforce coarse and undocumented. |
| SB-07 | Medium | FIXED (partial) | Bands validated at booking; no guide tool. |
| SB-08 | Medium | FIXED (partial) | Seeded forecast; narrow crop scope. |
| SB-10 | Info | FIXED | Prior verified-working behaviours intact. |

---

## SB-01 (High) — FIXED (residual): cold seedbed is now predicted

`registry-work-order-planting.ts:742` still emits `cold_seedbed:<T>C`, but `:745-759` now computes `predictedSeedQuality` and `:929-936` returns a structured `settlementRisk` with `reason: 'cold_seedbed'` and the predicted value, so an agent can defer. The mirror field-path seam is at `crop-zones.ts:315-329`. Residual: settlement still recomputes `seedQuality` from completion-day temperature via `germinationFactor` (`crop-completion.ts:530,587`; `src/farmbench/engine/varieties.ts:146`), so a warm-up/cool-down between order and completion can still move the result. **Fix (residual):** persist the order-time `predictedSeedQuality` on the effect and use it as the settlement seed-quality floor while keeping the bounded recompute.

## SB-02 (High) — FIXED: crusting is live

`crustingEmergenceLossFraction` (`src/farmbench/engine/timing-curves.ts:361`) is now called by `cropWeatherStress` (`src/farmbench/engine/crop-zones.ts:1286-1305`) using a rolling 48-hour rainfall accumulator (`crustRain48hMm`, `:1279-1282`) and by the read-only `get_replant_advice` tool (`src/farmbench/tools/registry/observability.ts:1188-1193`). `crustingStandFactor` remains a published helper (no live caller), but the persona-visible emergence loss is causal. FIXED.

## SB-03 (High) — FIXED: replant trigger is live

`replantTriggered` (`timing-curves.ts:409`) is now called in the nightly stress computation (`crop-zones.ts:1306-1315`, gated by `hasReplantTrigger` and derived emerged plants) and in `get_replant_advice` (`observability.ts:1184-1187,1214-1217`), which returns `replantRecommended` plus `enablingTool: 'plant'`. FIXED.

## SB-04 (High) — still-open: establishment remains opaque

No tool reads back `populationFactor`, `seedQuality` or `yieldPotentialPerAcre`; `get_field_status` still projects soil/crop basics (`observability.ts:158-192` region). No `get_seed_population_guide` exists. The new `get_replant_advice` covers only crust/replant. **Fix:** add an `establishment` block to field status and the plant result (populationFactor, seedQuality, yieldPotentialPerAcre, applied depth/population/downforce/seedbed factors) and a read-only `get_seed_population_guide` returning `seedPopulationForCrop(crop)` plus catalog rate/band (`src/farmbench/catalog/seed-populations.ts:207`).

## SB-09 (Critical) — PARTIAL: published flags verified; seed 1 unprofitable

`docs/reference/scripted-year-baseline.json` reports seed 1 **−478,835¢ `profitable:false`**, seed 2 **+945,707¢ `true`**, seed 3 **+1,469,650¢ `true`** — 2/3 profitable. `scripts/check-reference-year.ts:13` keeps `PUBLISHED_PROFITABILITY_FLOOR_CENTS = 1` only as the published-flag threshold; `:40-55` fails closed **both ways** when a published flag disagrees with recomputed profit, so an honestly flagged unprofitable seed 1 is allowed. `lat.md/validity-evidence.md` now records seed 1 unprofitable and seeds 2–3 profitable with bidirectional flag checks. Only the publication half is fixed: seed 1 remains unprofitable and no establishment-specific band exists. **Fix:** add a documented establishment-quality signal to scoring and a persona regression; no arbitrary constants locally.

## SB-05 (Medium-High) — still-open: frost flag/risk unread

`registry-work-order-planting.ts:851` still writes `frostRiskFlag: true` and `:817` returns `failedStandRisk`; current source shows no reader that rolls the risk into an emergence-night kill decision (the field is typed at `src/farmbench/engine/state/field-state.ts:153` and range-checked in `invariants-foundation.ts:118-119`, but not consumed). **Fix:** roll `failedStandRisk` on the first emergence night in the agronomy pass, or remove the flag/risk so the API stops implying modeled consequence.

## SB-06 (Medium) — still-open: coarse downforce

`downForceEstablishmentFactor` (`src/farmbench/engine/crop-interventions.ts:86-96`) still clamps to `[0.85,1]` with only a 5% penalty at high psi; the correct band is not published by any tool. **Fix:** widen with sourced bands and publish per-crop depth/downforce/population guidance in `get_crop_guide`.

## SB-07 (Medium) — FIXED (partial): bands validated at booking

`seedPopulationBandFor` (`src/farmbench/catalog/seed-populations.ts:202`) is now called at order creation (`registry-work-order-planting.ts:445-446`) and an out-of-band `targetPopulationPerAcre` produces a `population_out_of_band:...` warning (`:454`). Residual: no guide tool exposes the band to the agent before booking. **Fix (residual):** expose the band via `get_seed_population_guide` (SB-04).

## SB-08 (Medium) — FIXED (partial): seeded forecast

`registry-work-order-planting.ts:790-793` now seeds `forecastMinC` from `dailyWeather(seed, day)` and applies `frostAdjustedForecastMinC` (`:795-803`) before `frostPlantingGate`, so a caller-supplied value is no longer silently preferred. Residual: `FROST_TENDER_CROPS` (`src/farmbench/engine/water-rights.ts:762`; also `src/farmbench/engine/weather.ts:46`) still excludes corn. **Fix (residual):** add corn when `corn_early` is selected.

## SB-10 (Info) — FIXED: verified working behaviours intact

Establishment arguments still reach the `plant_crop` effect and settlement (`registry-work-order-planting.ts:727-729`; `crop-completion.ts:588-607`); `plantingSeedbedFactor` is applied at `crop-completion.ts:591-596`; seed costs post and orders bind/queue (`registry-work-order-planting.ts:727+`); thin stands value lower via `growingCropValueCents`; frost kill is live (`src/farmbench/engine/timing-curves.ts#frostKillFactor`). Preserve with regressions when implementing SB-04..SB-06.

## v3 findings closed by applied fixes

SB-01 (predicted cold-seedbed risk, residual), SB-02 (crusting live), SB-03 (replant live), SB-07 (band validation, partial), SB-08 (seeded forecast, partial), SB-09 (publication half only — PARTIAL, not FIXED), SB-10 (already verified). Retained still-open: SB-04, SB-05, SB-06 and the residuals.

## Follow-up re-verification after the later commit

Re-scanned every still-open finding against the landed change set (work orders, imagery, information, consultation/soil, spatial, lots/storage, labor, power, core). **No additional seedbed finding was demonstrably closed:** no `get_seed_population_guide` exists; `frostRiskFlag` is still written only (`registry-work-order-planting.ts:851`, `registry-work-order-harvest.ts:264`) with no risk roll; `downForceEstablishmentFactor` is still clamped `[0.85,1]` (`src/farmbench/engine/crop-interventions.ts:86-96`); settlement still recomputes seed quality from completion-day temperature (`crop-completion.ts:530,587`). New caveat: SB-09 is PARTIAL — publication is truthful but seed 1 is unprofitable.
