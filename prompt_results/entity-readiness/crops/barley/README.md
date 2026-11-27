# FarmBench individual-entity audit — `barley` ("Barley (spring type)")

Standalone source-first audit of the spring-barley crop end to end. Scope: catalog identity/seed, soil and site, nutrition and protein, weather, practices, planting calendar, growth, harvest timing/execution/grading, sale economics by grade, storage and spoilage, unsellable/failed output, and profit/invariants/repeatability. Everything outside barley is considered only where barley depends on it (combine, dryer, bin, buyer, preceding cereal).

## Verdicts

| Dimension | Result |
|---|---|
| Overall | **Partially functional** |
| Technical support | Core loop is source-wired from `loadCropCatalog` → work-order plant/fertilize/spray/harvest → grade/protein lot → Night storage shrink → `settledLotPriceCents` → ledger → NAV → `assertStateInvariants`. Several barley-essential mechanics are absent, advisory-only, or outlet-inconsistent (see High findings B-01…B-03). |
| Economic viability | **Not verifiable from source-only**. No runtime dispatcher probe was authorized or run. The committed reference (`docs/reference/scripted-year-baseline.json:14-44`) shows seed 3 profitable (+431,722 cents) with `harvestedCropLots: 0`, and seeds 1–2 unprofitable (−2,103,118 / −2,968,792 cents); that profit is not attributable to barley. No barley-specific fixed-seed 365-day profit figure exists. |

## Audit posture

- Persona/seed record: fixed seed `barley-audit-fixed-2026` (recorded, **not executed**), ruleset `standard`, opening `buildStartingState` default scenario with one barley field, horizon 365 days / 1460 ticks (4 phases/day).
- Runtime dispatcher probes: **not authorized, not run**. All runtime claims are explicitly marked `runtime-probed: none`; no source-only statement is promoted to runtime success.
- Evidence classes used: `source-verified`, `committed-artifact`, `historical` (prior audits / plans used only to preserve IDs and intent), `runtime-probed` (none in this audit).
- No source, test, catalog, config, or `lat.md/` file was modified. No sibling audit folder was modified.

## Stage documents

| Stage | File | Bottom line |
|---|---|---|
| 1 | [stage-1-identity-catalog-discovery.md](stage-1-identity-catalog-discovery.md) | Fully discoverable; three catalog flags and the fs25 rate are stored but not read as barley branches. |
| 2 | [stage-2-site-and-soil.md](stage-2-site-and-soil.md) | Soil/trafficability/rotation factors are live; mulch bonus is keyed on a constant, not the flag. |
| 3 | [stage-3-nutrition.md](stage-3-nutrition.md) | N→protein is live but split-N overwrites the protein input; `nitrogenStressFactor` is unwired. |
| 4 | [stage-4-weather-climate.md](stage-4-weather-climate.md) | GDD, crusting, flowering heat and wet-heading disease are live; calibrated gate is 3 °C vs canonical 4 °C. |
| 5 | [stage-5-management-practices.md](stage-5-management-practices.md) | Seedbed/header/sprayer gates are real; straw flag is catalog-only; generic residue is live. |
| 6 | [stage-6-planting-calendar.md](stage-6-planting-calendar.md) | Window/4 °C/final-planting/void factor are live; barley has no replant trigger. |
| 7 | [stage-7-growth-monitoring.md](stage-7-growth-monitoring.md) | Stand advances and flowering date is published; stage names and protein projection drift. |
| 8 | [stage-8-harvest-timing.md](stage-8-harvest-timing.md) | Moisture forecast/loss/drydown are live; `moistureDiscountCents` is advisory-only. |
| 9 | [stage-9-harvest-execution-grading.md](stage-9-harvest-execution-grading.md) | Combine/header/lot and malting grade are live; no DON field or DON rejection gate. |
| 10 | [stage-10-sale-economics-by-grade.md](stage-10-sale-economics-by-grade.md) | Settled-truth pricing is multi-outlet; outlets disagree on severe-moisture/mycotoxin gates; 0.8 fallback never applies to barley. |
| 11 | [stage-11-storage-rot-price.md](stage-11-storage-rot-price.md) | Night shrink, wet clocks, bin prep, mycotoxin price are live; stored-grade regrade misses `malting`/`feed`. |
| 12 | [stage-12-unsellable-failed-output.md](stage-12-unsellable-failed-output.md) | Severe-moisture rejection and spec→feed fallback exist; no hard DON hold and no cash-mint guard specific to barley grade. |
| 13 | [stage-13-profit-invariants-repeatability.md](stage-13-profit-invariants-repeatability.md) | Ledger/NAV/invariants are durable; barley-specific profitability and second-season evidence are absent. |

## Findings index

See [findings-and-fixes.md](findings-and-fixes.md) for 13 ranked findings (High 3 / Medium 6 / Low 4), each with an exact file/symbol fix and positive + negative regression scenarios.

## Verification

See [verification.md](verification.md) for the source-first method, document set read, gate-by-gate coverage, label discipline, and what was explicitly not executed.
