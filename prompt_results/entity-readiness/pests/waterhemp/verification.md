# Verification

Static re-verification on 2026-12-29 against the current `src/` and `lat.md/` tree. **No runtime probe was run.** Every claim in the stage documents is `source-verified` (current source read) or `source-arithmetic` (derived from current source constants) unless marked otherwise.

## Evidence classes

- `source-verified` — the symbol/behaviour was read directly in the current tree.
- `source-arithmetic` — arithmetic derived from current source constants (does not prove dispatcher success).
- `historical` — prior report only; not relied on for current status.
- `runtime-probed` — not used in this pass.

## Key source anchors re-verified

| Anchor | Present | Notes |
|---|---|---|
| `src/farmbench/engine/pests.ts#PEST_PROFILES` | yes | `waterhemp` entry at line 476 |
| `src/farmbench/engine/pests.ts#profileForCropState` | yes | single selection authority, insertion-order tie-break |
| `src/farmbench/engine/pests.ts#pestDegreeDaysForDay` | yes | band-clamped daily GDD |
| `src/farmbench/engine/pests.ts#leafWetnessHours` | yes | rain `min(24, precip*2.5)`, dew `min(10, max(0,12-tMin)/100*humidityPct*1.5)` |
| `src/farmbench/engine/pests.ts#diseaseInfectionPressure` | yes | throws for non-disease; waterhemp never enters |
| `src/farmbench/engine/pests.ts#advancePestPressure` | yes (exported) | bounded additive accrual |
| `src/farmbench/engine/pests.ts#pestDegreeDayPressure` | yes | advisory/observation callers only |
| `src/farmbench/engine/pests.ts#pestDailyGrowth` | yes | **zero callers** (dead; unused-exports baseline) |
| `src/farmbench/engine/pests.ts#pestLossBand` | yes | settlement via `pestSettlementEconomics` + advisory observer |
| `src/farmbench/engine/pests.ts#projectResistanceTrajectory` | yes | read-only advisory in `observability.ts` |
| `src/farmbench/engine/pests.ts#pestTreatmentDecision` | yes | scouting/alert/advisory callers |
| `src/farmbench/engine/pests.ts#pestSettlementEconomics` | yes | called from `crop-completion-harvest.ts` |
| `src/farmbench/engine/pests.ts#pestObservationAlerts` | yes | called from `observe-views.ts` alert fan-in |
| `src/farmbench/engine/pests.ts#economicThresholdPressure` | yes | live via `wildlife.ts` floor and `pestTreatmentDecision` |
| `src/farmbench/engine/pests.ts#pestTreatmentChargeCents` | yes | `round(treatmentCostCentsPerAcre * acres)` |
| `src/farmbench/engine/agronomy.ts#pestPressureComponents` | yes | seeded live pressure, degree-day share |
| `src/farmbench/engine/agronomy.ts#fieldPestQuality` | yes | live quality → `pestQuality` → yield/quality |
| `src/farmbench/engine/agronomy.ts#fieldMoaResistance` / `#fieldMoaResistanceDetail` | yes | work-order-derived resistance |
| `src/farmbench/engine/agronomy.ts#weedCompletionCharges` | yes | Night charge, order-tag dedupe |
| `src/farmbench/engine/application-constraints.ts#weedPassChargeCents` | yes | 800 / 1400 ladder cost |
| `src/farmbench/engine/application-constraints.ts#WEED_TOOL_ECONOMICS` | yes | weeder 800, hoe 1400, herbicide 2800 |
| `src/farmbench/engine/application-constraints.ts#weedToolDecision` | yes | completion-time gate only |
| `src/farmbench/engine/application-constraints.ts#resistanceFactorAfterSpray` | yes | +0.15 underdose, streak ≥2, +0.05 tank mix |
| `src/farmbench/engine/beneficials.ts#beneficialSuppression` | yes | live; no weed targets exist |
| `src/farmbench/engine/beneficials.ts#cropRelevantBeneficialSuppression` | yes | live |
| `src/farmbench/engine/beneficials.ts#beneficialFieldFactor` | yes | advisory in `scout_field` only |
| `src/farmbench/engine/wildlife.ts#wildlifeFieldFactor` | yes | live in `fieldPestQuality` |
| `src/farmbench/engine/crop-zones.ts#cropWeatherStress` | yes | `diseaseInfectionPressure` for disease profiles only |
| `src/farmbench/engine/crop-completion-harvest.ts#applyHarvestCompletion` | yes | harvest settlement |
| `src/farmbench/engine/tick.ts#runTick` | yes | summary invariants every tick |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | `pestIncidentAdvisory` |
| `src/farmbench/engine/scoring.ts#scoreFarmRun` | yes | crop/inventory NAV inputs |
| `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | yes | includes `assertFieldChemicalState` |
| `src/farmbench/tools/registry/field-work-advisory.ts#pestEpidemiologyAdvice` | yes | advisory scouting block |
| `src/farmbench/tools/registry/field-work-resistance.ts#sprayThresholdBlock` | yes | live spray booking gate |

## Source arithmetic recorded from current constants

All arithmetic is `source-arithmetic`; it proves possibility/impossibility only, not runtime success.

| Quantity | Derivation | Value |
|---|---|---|
| Corn crop value | 220 bu/ac × 460 ¢/bu (`catalog/data/crops/corn.json`) | 101,200 ¢/ac |
| Corn waterhemp preventable loss at full pressure | 101,200 × 0.30 × 0.85 | 25,806 ¢/ac |
| Corn waterhemp economic threshold | 1,800 / 25,806 | ≈ 0.0698 (6.98%) |
| Corn net benefit at full pressure | 25,806 − 1,800 | 24,006 ¢/ac |
| Soybean crop value | 70 bu/ac × 1,150 ¢/bu | 80,500 ¢/ac |
| Soybean preventable loss at full pressure | 80,500 × 0.30 × 0.85 | 20,527.5 ¢/ac |
| Soybean waterhemp economic threshold | 1,800 / 20,527.5 | ≈ 0.0877 (8.77%) |
| Waterhemp quality floor (no outbreak) | 1 − 0.30 | 0.70 |
| Waterhemp quality floor (outbreak event) | 1 − min(1, 0.30 + 0.25) | 0.45 |
| Seedbank escape rate | `advanceWeedSeedbank` 0.06/day while escaped | 0.15 → ≥0.5 in ~5.8 days |
| Seedbank stage bands | small < 0.25, medium < 0.50, large ≥ 0.50 | — |

## lat.md references read

`README.md`, `CHANGELOG.md`, and `lat.md/`: `precision-agronomy.md`, `crops.md`, `weather.md`, `compliance-trade.md`, `enterprise-economics.md`, `scoring.md`, `finance-night.md`, `tool-catalog.md`, `tool-domains.md`, `tool-plumbing.md`, `tools.md`.

## Runtime probe

Not performed. Committed artifacts and tests are dated evidence and do not prove today's dispatcher behaviour. The recorded lane (seed `waterhemp-audit-2026`, ruleset `standard`, catalog starting state, 730-day horizon) is a planned probe configuration only.

## Post-implementation verification (2026-01-02)

Commands actually run and their results:

| Command | Result |
|---|---|
| `bun test tests/unit/entity-readiness/pests-waterhemp.test.ts` | **13 pass, 0 fail** (new waterhemp regressions F-01..F-07) |
| `bunx biome check src/farmbench/engine/pests.ts src/farmbench/tools/registry-work-orders.ts src/farmbench/tools/registry/field-work.ts src/farmbench/engine/beneficials.ts tests/unit/entity-readiness/pests-waterhemp.test.ts` | pass (warnings only) |
| `bun test tests/unit/agent-readiness-v6-ipm-scout-farmer.test.ts` | 14 pass, 0 fail |
| `bun test tests/unit/final-pest-pressure.test.ts` | 5 pass, 0 fail |
| `bun test tests/unit/entity-readiness/equipment-row-hoe.test.ts` | 18 pass, 4 fail (pre-existing shared-tree failures in RH-002/RH-011/RH-014, unrelated to this report's edits) |
| `bun test tests/pest-weed-gates.test.ts` | environment/shared-tree blocker: `Cannot access 'observeToolEntries' before initialization` (module cycle in shared registry.ts) |

Src delta for this report:
- `src/farmbench/engine/pests.ts` — threshold alert `data` + message disclose threshold/stage window.
- `src/farmbench/tools/registry-work-orders.ts` — booking-time `weedToolDecision` gate.
- `src/farmbench/tools/registry/field-work.ts` — `weedLadder` eligibility + `weedLadderStage`.
- `src/farmbench/engine/beneficials.ts` — doc: targets are insect/disease only.
- `tests/unit/entity-readiness/pests-waterhemp.test.ts` — new regression suite.
