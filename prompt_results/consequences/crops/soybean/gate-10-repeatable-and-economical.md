# Gate 10 — Repeatable and economical

**Verdict: Partially functional.** A second season runs through year rollover with persisted state and clean termination; guard paths fail safely. Repeatability is reduced by F2 (unharvested soybean leaves no rollover memory) and F1 (frost gates unreachable).

Evidence class: `source-verified`. Economics are source-derived only.

## Required trace tuple

| Element | Evidence | Symbol | Evidence |
|---|---|---|---|
| Public tool/action | all 365-day tools plus `end_day`; next season repeats the same tools | `TOOL_REGISTRY` | source-verified |
| Handler | same handlers across year index; `yearIndex` scoping on history, contracts, work orders | `registry.ts:882` | source-verified |
| Engine mutation | year rollover increments `clock.yearIndex`; history capped at 4 years; lots/ledger persist | `invariants-extra.ts:2629` | source-verified |
| Scheduler / Night | `runTick` advances through day 365 then day 1 year+1 | `tick.ts:83` | source-verified |
| Persisted state | all field/soil/lot/ledger state persists; only crop-year scoped clocks reset via documented seams | `pausedDays`, `absoluteRunDay` | source-verified |
| Observation / alert | observation rebuilds each round from persisted state | `buildObservation` | source-verified |
| Recovery | bounded per Gate 7 | — | source-verified |
| Buyer / disposal gate | unchanged across years | — | source-verified |
| Ledger / NAV | `computeNav`, `scoreFarmRun` at horizon end | `scoring.ts:1141`, `scoring.ts:1408` | source-verified |

## Repeatability checks

- **Year-boundary integrity:** `yearIndex` is authoritative on `fieldHistory` (`withFieldHistory` replaces same-year rows, slices to 4), `field.zoneHistories`, contracts, loans and lease dates; `absoluteRunDay` lets paused/dated orders cross boundaries.
- **Guard paths fail safely:** `FIELD_OCCUPIED` / `REPLANT_REQUIRED` return structured codes with `enablingTool`, not throws; `TOOL_BY_NAME` throws only at module load on duplicate registration; unknown crop ids return `VALIDATION_ERROR`.
- **Termination:** the 365/730-day horizon ends on `scoreFarmRun`; `clampSleepToHorizon` prevents sleeping past the attempt horizon.
- **Support cost vs viability:** no hidden subsidy; seed/fuel/drying/replant all post to `ledger`; NAV is the single score. Source-derived illustrative unit economics: 70 bu/ac ceiling × 1,150¢/bu = $805/ac gross at ceiling; minus seed at ~140,000 seeds/ac ⇄ 0.875 final stand, plus drying (3% shrink/pt, propane 0.015–0.018 gal/bu/pct) and fuel; a 40 lb/ac N credit (≈44.8 kg/ha) is a real but bounded next-season input saving.

## Gaps affecting repeatability

- **F2:** an unharvested soybean stand leaves no `fieldHistory` marker, so next season's planting-fitness, rotation/pathogen memory and carry-over notice are missing for the skipped year.
- **F1:** the planting/harvest frost gates never fire for soybean, so a frost-driven N1 chain cannot repeat from the public planting tool.

## Positive / negative checks

- **Positive:** a harvested soybean season leaves a 4-year history; next season's corn receives the N credit and rotation bonus; year 2 starts with the same ledger and inventory.
- **Negative:** an unharvested soybean stand at day 365 (F2) produces no carry-over marker, so next-year rotation fitness is unchanged; `plant_field` past the attempt horizon is refused.
