# Verification

Static re-verification on 2026-12-29 against the current `src/` and `lat.md/` tree. No runtime probe was run (matching the prompt's optional-probe constraint; no fixed-seed dispatcher run was authorised).

## Method

- Read `lat.md/*.md` (excluding `lat.md/tests/**` and `lat.md/.cache/**`), `README.md`, `CHANGELOG.md`.
- Resolved every `src/...#symbol` anchor in the prompt, checked for export and counted identifier occurrences across `src/` (excluding `src/_astro/**` build artefacts).
- Traced `TOOL_REGISTRY` → `availableToolsForState` → `validateToolArgs`/`normalizeToolArgKeys` → `invokeTool` → handler → engine mutation → tick/Night → observation → ledger/NAV → invariants.
- Re-derived the numbers by source arithmetic; no test suite or live provider was run.

## Source symbol anchors

| Anchor | File | Exported | Occurrences in `src/` | Note |
|---|---|---|---|---|
| `engine/pests.ts#PEST_PROFILES` | yes | yes | 35 | loads `gray_leaf_spot` |
| `engine/pests.ts#pestDegreeDaysForDay` | yes | yes | 6 | advisory/live inputs |
| `engine/pests.ts#leafWetnessHours` | yes | yes | 70 | live via `cropWeatherStress` |
| `engine/pests.ts#diseaseInfectionPressure` | yes | yes | 4 | live via `crop-zones.ts` |
| `engine/pests.ts#pestDegreeDayPressure` | yes | yes | 8 | advisory-only (confirmed) |
| `engine/pests.ts#pestDailyGrowth` | yes | yes | 1 | declaration only (advisory) |
| `engine/pests.ts#pestLossBand` | yes | yes | 5 | live via `pestSettlementEconomics` |
| `engine/pests.ts#projectResistanceTrajectory` | yes | yes | 3 | advisory read only |
| `engine/pests.ts#pestTreatmentDecision` | yes | yes | 9 | live alert/gate |
| `engine/pests.ts#advancePestPressure` | yes | yes | 8 | live via `pestPressureComponents` |
| `engine/pests.ts#sclerotiniaDiseasePressure` | yes | yes | 11 | n/a for corn |
| `engine/pests.ts#economicThresholdPressure` | yes | yes | 4 | live |
| `engine/pests.ts#pestSettlementEconomics` | yes | yes | 4 | live at harvest |
| `engine/pests.ts#pestObservationAlerts` | yes | yes | 3 | live observation |
| `engine/pests.ts#pestSettledValueFactor` | yes | yes | 5 | live |
| `engine/pests.ts#pestCropValueCentsPerAcre` | yes | yes | 12 | live |
| `engine/pests.ts#pestAdvisoryPressure` | yes | yes | 3 | advisory |
| `engine/application-constraints.ts#resistanceFactorAfterSpray` | yes | yes | 11 | live in agronomy + spatial |
| `engine/application-constraints.ts#weedToolDecision` | yes | yes | 7 | weed scope (out of GLS scope) |
| `engine/application-constraints.ts#WEED_TOOL_ECONOMICS` | yes | yes | 7 | weed scope |
| `engine/application-constraints.ts#sprayDriftDecision` | yes | yes | 9 | live booking gate |
| `engine/beneficials.ts#beneficialSuppression` | yes | yes | 9 | live |
| `engine/beneficials.ts#cropRelevantBeneficialSuppression` | yes | yes | 5 | live; no GLS target |
| `engine/beneficials.ts#beneficialFieldFactor` | yes | yes | 3 | advisory in `scout_field` |
| `engine/wildlife.ts#wildlifeFieldFactor` | yes | yes | 8 | live (opt-in neutral) |
| `engine/tick.ts#runTick` | yes | yes | 9 | runs invariants each tick |
| `engine/observe.ts#buildObservation` | yes | yes | 28 | publishes alerts |
| `engine/scoring.ts#scoreFarmRun` | yes | yes | 27 | NAV includes lot valuation |
| `engine/state/invariants.ts#assertStateInvariants` | yes | yes | 31 | check hub |

## Source files cited

- `src/farmbench/engine/pests.ts` — present
- `src/farmbench/engine/agronomy.ts` — present
- `src/farmbench/engine/crop-zones.ts` — present
- `src/farmbench/engine/crop-zone-commit.ts` — present
- `src/farmbench/engine/crop-completion-harvest.ts` — present
- `src/farmbench/engine/application-constraints.ts` — present
- `src/farmbench/engine/beneficials.ts` — present
- `src/farmbench/engine/wildlife.ts` — present
- `src/farmbench/engine/spatial-nutrients-spray-health.ts` — present
- `src/farmbench/engine/observe.ts` — present
- `src/farmbench/engine/observe-views.ts` — present
- `src/farmbench/engine/observe-alerts.ts` — present
- `src/farmbench/engine/scoring.ts` — present
- `src/farmbench/engine/tick.ts` — present
- `src/farmbench/engine/state/invariants.ts` — present
- `src/farmbench/tools/registry/field-work.ts` — present
- `src/farmbench/tools/registry/field-work-advisory.ts` — present
- `src/farmbench/tools/registry/field-work-resistance.ts` — present
- `src/farmbench/tools/registry/info-economy.ts` — present
- `src/farmbench/tools/registry/observability.ts` — present
- `src/farmbench/tools/registry-work-orders.ts` — present
- `src/farmbench/tools/work-order-label-checks.ts` — present
- `src/farmbench/tools/work-order-planning.ts` — present

## lat.md references

| Reference | Resolved |
|---|---|
| `lat.md/precision-agronomy.md` | yes |
| `lat.md/crops.md` | yes |
| `lat.md/weather.md` | yes |
| `lat.md/compliance-trade.md` | yes |
| `lat.md/enterprise-economics.md` | yes |
| `lat.md/scoring.md` | yes |
| `lat.md/finance-night.md` | yes |
| `lat.md/tool-catalog.md` | yes |
| `lat.md/tool-domains.md` | yes |
| `lat.md/tool-plumbing.md` | yes |
| `lat.md/tools.md` | yes |
| `README.md` | yes |
| `CHANGELOG.md` | yes |

## Tool / registry verification

| Tool | Domain | Phase | Registration | Gate |
|---|---|---|---|---|
| `scout_field` | `field_work` | `*` | `field-work.ts:708` (order 17.5) | free read; requires planted stand |
| `spray_field` | `field_work` | `M/A/E` | `field-work.ts:348` (order 15) | work window, drift, fresh scout, rate, duplicate, resources, label |
| `scout_field_visit` | `observe` | `*` | `info-economy.ts:709` (order 81) | cash + owner hours |
| `harvest_field` | `field_work` | `*` | `field-work.ts:655` | harvest window/machine |
| `get_field_status` | `observe` | `*` | `observability.ts:504` | read-only |
| `get_spray_stop_status` | `observe` | `*` | `observability.ts:2976` | read-only |
| `release_beneficials` | `field_work` | `M/A/E` | `field-work.ts:1876` (order 24.6) | crop-target gate |

`TOOL_BY_NAME` throws on duplicates; no duplicate or placeholder registration was found for these entries.

## Evidence-class ledger

| Claim | Evidence class |
|---|---|
| Profile constants and selection | `source-verified` |
| Leaf-wetness/degree-day/infection math | `source-verified` |
| Live vs advisory helper classification | `source-verified` |
| Whole-field and zoned harvest settlement paths | `source-verified` |
| Threshold alert / field observation payloads | `source-verified` |
| Ledger charge/idempotency and invariants | `source-verified` |
| Runtime 365-day profitability | **not probed** |

## Summary

- Anchors checked: 30
- Missing anchors: 0
- Duplicate registrations: 0
- Unexported anchors: 0
- `lat.md` references unresolved: 0
- Findings: 3 High, 5 Medium, 4 Low (see `findings-and-fixes.md`)
- Overall verdict: **Partially functional**
