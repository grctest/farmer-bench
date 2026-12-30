# Stage 5 — Economic threshold and treatment

## Scope

Verify `economicThresholdPressure = clamp(cost / (cropValue × maxLoss × efficacy))` is live (it sets the vertebrate pressure floor), and that a treatment through a spray work order respects label, PHI/REI/buffer and calibration gates and charges 2,800¢/acre from state. A caller-supplied efficacy or cost is a finding.

## Evidence matrix

| Gate | Detail | Source | Evidence |
|---|---|---|---|
| Threshold formula | `economicThresholdPressure = clamp01(treatmentCostCentsPerAcre / (cropValue × maxYieldLossPct × treatmentEfficacy))`; returns 1 when preventable ≤ 0 | `pests.ts:1146-1184` | source-verified |
| Live threshold callers | `pestTreatmentDecision` (`pests.ts:1122`) and the vertebrate floor `economicThresholdForSpecies` (`wildlife.ts:419`) | `pests.ts:1097-1144`, `wildlife.ts:415-428` | source-verified |
| White-mould threshold | soybean crop value `70 × 1150 = 80,500¢/acre`; preventable `80,500 × 0.22 × 0.55 = 9,740.5¢/acre`; `economicThreshold = 2800 / 9740.5 ≈ 0.287` | `catalog/data/crops/soybean.json`, `pests.ts:715-725`, `pests.ts:1146-1184` | source-verified |
| State-derived crop value | alert/scout economics use `pestCropValueCentsPerAcre(crop)` and fall back to `PEST_ALERT_CROP_VALUE_CENTS_PER_ACRE` with an explicit `provisional_flat_proxy` disclosure | `pests.ts:715-725`, `pests.ts:804-813`, `observe-alerts.ts:4616` | source-verified |
| State-derived treatment cost | `pestTreatmentChargeCents(profile, acres) = round(profile.treatmentCostCentsPerAcre × acres)` = 2,800¢/ac for `white_mould` | `pests.ts:295-303`, `pests.ts:408` | source-verified |
| Cost booking | night settlement `weedCompletionCharges` resolves the crop's disease profile via `treatmentProfileForGuild` and posts `pestTreatmentChargeCents`; the cost is never caller-supplied | `agronomy.ts:804-866`, `agronomy.ts:2419-2438` | source-verified |
| Pre-booking funds gate | `createSprayWorkOrder` refuses with `INSUFFICIENT_FUNDS` (and `enablingTool: borrow_operating_line`) when cash + available credit < `pestTreatmentChargeCents` | `registry-work-orders.ts:2369-2390` | source-verified |
| Scouting gate | `spray_field` calls `sprayThresholdBlock`: requires a fresh (≤45 day) matching-guild scouting read and ≥ action threshold, plus resistance < 0.9 | `field-work.ts:395-400`, `field-work-resistance.ts:118-263` | source-verified (F-01) |
| Label / PHI / REI / buffer | `sprayLegalContextWithBuffer` + `checkStandardSprayBlocks` / `checkZoneSprayBlocks` refuse with `LABEL_VIOLATION`; `applySprayLabelChecks` records non-legal violations; `LABEL_RATE_EXCEEDED` for above-label rates; `driftSetbackDistanceM`/`sprayDriftDecision` hold high drift risk | `registry-work-orders.ts:2296-2350`, `application-constraints.ts:714-786`, `field-work.ts:370-388`, `application-constraints.ts:40-66` | source-verified |
| Duplicate treatment | `duplicateSprayForField` refuses a second completed same-product pass within 7 days with `DUPLICATE_SPRAY` (completed passes only) | `field-work.ts:414-433`, `application-constraints.ts:1181-1216` | source-verified (F-11) |
| Caller-forged efficacy/cost | `spray_field` schema admits no `efficacy` / `cost` keys; handler uses the profile and the catalog/state only | `input-schema-fallbacks.json` `tools.spray_field`, `pests.ts:1097-1144` | source-verified |
| Stage window | `white_mould.susceptibleStages` gates treatment; no `CROP_SPRAY_WINDOWS` entry for soybean | `pests.ts:409`, `pests.ts:1365-1410` | source-verified (F-03) |

## Trace

1. `scout_field` / `scout_field_visit` produces `epidemiology.treatment` from `pestTreatmentDecision` (threshold 0.287 for white_mould at catalog crop value).
2. `spray_field` handler (phase `M/A/E`) first checks the work window, then `sprayDriftDecision` (refuses high wind with `PRECONDITION_FAILED` / `DRIFT_RISK_EXCEEDED`), then `sprayThresholdBlock`, then `LABEL_RATE_EXCEEDED`, then `DUPLICATE_SPRAY`, then `createSprayWorkOrder` (label/PHI/REI/zone blocks, cash check), then binds/queues a work order.
3. On completion, `weedCompletionCharges` resolves the disease profile for soybean, charges `2,800¢ × acres` from the profile, and posts a single balanced ledger entry at Night; `ledgerRecordsWeedOrder` prevents a second charge.
4. Applied price is calculated in the ledger by `settleAgronomyCharges`; over-rate, drift and contamination feed efficacy at completion.

## Verdict

**Partially functional (source-verified).** The economic threshold, state-derived crop value, 2,800¢/acre cost, label/PHI/REI/buffer/calibration gates and resistance gate are all live and accept no caller economics. Two defects block or mis-price the path: the free `scout_field` walk records a weed profile so `sprayThresholdBlock` refuses the fungicide (F-01), and the realised treated loss uses 0.3 (F-04) rather than the 0.55 the threshold math assumes.

## Findings

- F-01 (High): free `scout_field` cannot satisfy the fungicide gate on soybean.
- F-04 (Medium): treatment efficacy mismatch between threshold math and live settlement.
- F-11 (Low): duplicate check only sees completed sprays.

## Loop trace (required fields)

| Element | Value | Source | Evidence |
|---|---|---|---|
| Public tool/action | `scout_field`, `scout_field_visit` (`observe`/`scout_visit`, `*`), `spray_field` | `field-work.ts:708`; `info-economy.ts:709`; `field-work.ts:348` | source-verified |
| Exact schema | `spray_field` fallback keys + `ZONE_SCOPE_PROPERTIES`; `scout_field_visit` admits `focus` | `input-schema-fallbacks.json`; `schema-extras.ts` | source-verified |
| Registration / availability predicate | order 15 / 17.5 / 81; phase gating (`spray_field` `M/A/E`); `availableToolsForState` | `registry.ts:1092` | source-verified |
| Handler | `spray_field` → `createSprayWorkOrder`; `scout_field_visit` → `createScoutingRecord` | `field-work.ts:348`; `info-economy.ts:709-860` | source-verified |
| Engine mutation | Night `weedCompletionCharges` posts `pestTreatmentChargeCents` (2,800¢/ac); no caller efficacy/cost accepted | `agronomy.ts:804-866`, `2419`; `pests.ts:295-303` | source-verified |
| Scheduler / Night caller | agronomy Night settlement via `runTick`; work-order completion path | `tick.ts:88`; `agronomy.ts:2419` | source-verified |
| Persisted state & invariants | work order + ledger posting tagged `weed-pass-order:<id>`; cash debit once per order | `agronomy.ts:780-801`, `2419-2438` | source-verified |
| Observation / alert | `epidemiology.treatment` (threshold, treat), `pest:threshold` alert | `field-work-advisory.ts:184-199`; `pests.ts:749-828` | source-verified |
| Ledger / NAV settlement | single balanced ledger entry `2,800 × acres` per completed spray | `agronomy.ts:804-866` | source-verified |
| Exact source symbol | `economicThresholdPressure`, `pestTreatmentDecision`, `pestTreatmentChargeCents`, `sprayThresholdBlock` | `pests.ts:1146`, `1097`, `295`; `field-work-resistance.ts:118` | source-verified |
| Evidence class | source-verified | — | — |
