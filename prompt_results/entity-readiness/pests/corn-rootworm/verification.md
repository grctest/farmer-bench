# Verification

Re-verification on 2026-12-29 against the current `src/` and `lat.md/` tree. Source-only: no runtime probe was run.

## Evidence-class register

| Class | Used | Note |
|---|---|---|
| `source-verified` | Yes | All claims in this report |
| `committed-artifact` | No | Not used for current status |
| `runtime-probed` | No | No fixed-seed dispatcher run authorized/executed |
| `historical` | No | Prior report notes only |

## Source symbol anchors

| Anchor | File present | Symbol present | Exported | Production callers |
|---|---|---|---|---|
| `src/farmbench/engine/pests.ts#PEST_PROFILES` | yes | yes | yes | many |
| `src/farmbench/engine/pests.ts#pestDegreeDaysForDay` | yes | yes | yes | `field-work-advisory.ts`, `pestWeatherGrowthFactor`, `pestDailyGrowth` |
| `src/farmbench/engine/pests.ts#leafWetnessHours` | yes | yes | yes | `crop-zones.ts`, `field-work-advisory.ts`, `crop-completion-harvest.ts`, `observe-alerts.ts` |
| `src/farmbench/engine/pests.ts#diseaseInfectionPressure` | yes | yes | yes | `crop-zones.ts`, `pestDegreeDayPressure` |
| `src/farmbench/engine/pests.ts#pestDegreeDayPressure` | yes | yes | yes | advisory/observation paths (no settlement) |
| `src/farmbench/engine/pests.ts#pestAdvisoryPressure` | yes | yes | yes | `field-work-advisory.ts` |
| `src/farmbench/engine/pests.ts#pestDailyGrowth` | yes | yes | yes | none (unused-exports baseline) |
| `src/farmbench/engine/pests.ts#pestLossBand` | yes | yes | yes | `pestSettlementEconomics`, `pestTreatmentDecision`, `observe-views.ts` |
| `src/farmbench/engine/pests.ts#projectResistanceTrajectory` | yes | yes | yes | `observability.ts` (`get_spray_stop_status`) |
| `src/farmbench/engine/pests.ts#pestTreatmentDecision` | yes | yes | yes | `pestObservationAlerts`, `field-work-advisory.ts`, `info-economy.ts`, `observe-alerts.ts` |
| `src/farmbench/engine/pests.ts#advancePestPressure` | yes | yes | yes | `agronomy.ts#pestPressureComponents` |
| `src/farmbench/engine/pests.ts#pestSettlementEconomics` | yes | yes | yes | `crop-completion-harvest.ts` |
| `src/farmbench/engine/pests.ts#pestSettledValueFactor` | yes | yes | yes | `crop-completion-harvest.ts`, `crop-zone-commit.ts` |
| `src/farmbench/engine/pests.ts#pestCropValueCentsPerAcre` | yes | yes | yes | `pests`, `field-work-advisory`, `info-economy`, `crop-completion-harvest`, `observe-alerts`, `observation.ts` |
| `src/farmbench/engine/pests.ts#sclerotiniaDiseasePressure` | yes | yes | yes | `crop-completion-harvest.ts`, `observability.ts`, `observe-*` (not rootworm) |
| `src/farmbench/engine/application-constraints.ts#resistanceFactorAfterSpray` | yes | yes | yes | `agronomy.ts`, `spatial-nutrients-spray-health.ts`, `pest.ts`, `observe-alerts.ts` |
| `src/farmbench/engine/beneficials.ts#beneficialSuppression` | yes | yes | yes | `cropRelevantBeneficialSuppression`, `beneficialFieldFactor` |
| `src/farmbench/engine/beneficials.ts#cropRelevantBeneficialSuppression` | yes | yes | yes | `agronomy.ts#fieldPestSuppression` |
| `src/farmbench/engine/beneficials.ts#beneficialFieldFactor` | yes | yes | yes | `scout_field` only (advisory) |
| `src/farmbench/engine/wildlife.ts#wildlifeFieldFactor` | yes | yes | yes | `agronomy.ts` (field + zone quality) |
| `src/farmbench/engine/tick.ts#runTick` | yes | yes | yes | session runners |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | yes | projection/runner |
| `src/farmbench/engine/scoring.ts#scoreFarmRun` | yes | yes | yes | run scoring |
| `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | yes | yes | yes | `runTick` |
| `src/farmbench/engine/application-constraints.ts#sprayDriftDecision` | yes | yes | yes | `spray_field` |

## Source files cited (all present)

- `src/farmbench/engine/pests.ts`
- `src/farmbench/engine/agronomy.ts`
- `src/farmbench/engine/phenology.ts`
- `src/farmbench/engine/crop-zones.ts`
- `src/farmbench/engine/crop-completion-harvest.ts`
- `src/farmbench/engine/crop-zone-commit.ts`
- `src/farmbench/engine/crop-quality.ts`
- `src/farmbench/engine/yield.ts`
- `src/farmbench/engine/beneficials.ts`
- `src/farmbench/engine/wildlife.ts`
- `src/farmbench/engine/application-constraints.ts`
- `src/farmbench/engine/spatial-nutrients-spray-health.ts`
- `src/farmbench/engine/market-sale-paths.ts`
- `src/farmbench/engine/observe.ts`
- `src/farmbench/engine/observe-alerts.ts`
- `src/farmbench/engine/observe-views.ts`
- `src/farmbench/engine/scoring.ts`
- `src/farmbench/engine/state/invariants.ts`
- `src/farmbench/engine/tick.ts`
- `src/farmbench/engine/scouting.ts`
- `src/farmbench/engine/crop-operations.ts`
- `src/farmbench/engine/crop-interventions.ts`
- `src/farmbench/tools/registry/field-work.ts`
- `src/farmbench/tools/registry/field-work-advisory.ts`
- `src/farmbench/tools/registry-work-orders.ts`
- `src/farmbench/tools/registry/observability.ts`
- `src/farmbench/tools/registry/info-economy.ts`
- `src/farmbench/tools/registry/field-work-resistance.ts`

## lat.md references

| Reference | Resolved |
|---|---|
| `lat.md/precision-agronomy.md` (Pest pressure, Beneficial insects, Vertebrate pests, Seeded pressure) | yes |
| `lat.md/crops.md` | yes |
| `lat.md/weather.md` | yes |
| `lat.md/compliance-trade.md` | yes |
| `lat.md/enterprise-economics.md` | yes |
| `lat.md/scoring.md` | yes |
| `lat.md/finance-night.md` | yes |
| `lat.md/tool-catalog.md` | yes |
| `lat.md/tool-domains.md` | yes |
| `lat.md/tool-plumbing.md` | yes |
| root `README.md`, `CHANGELOG.md` | yes |

## Runtime status

- No `bun test`, full check chain, or live model provider was run.
- No fixed-seed dispatcher probe was run (not authorized for this run).
- All runtime claims are therefore marked `source-verified`; economic viability is explicitly **not** established.

## Summary

- Anchors checked: 25; missing: 0; unexported: 0.
- Open findings: 1 Medium parity (F-01), 1 Medium settlement coupling (F-02), 1 Medium calibration (F-03), 1 Medium dead alert (F-04), 2 Low (F-05, F-06).
- Overall verdict: **Partially functional**.

---

## Implementation verification (2027-01-02)

Verification of the implementation pass described in [findings-and-fixes.md](findings-and-fixes.md#implementation-status). All commands were run from the repo root `/workspace/farmer-bench` against the current tree.

### Regression suite (new)

| Command | Result |
|---|---|
| `bun test tests/unit/entity-readiness/pests-corn-rootworm.test.ts` | **13 pass, 0 fail** (`F-01`, `F-02`, `F-02b`, `F-03`, `F-04`, `F-05`, `F-06`) |

### Touched-function tests

| Command | Result |
|---|---|
| `bun test tests/unit/final-pest-pressure.test.ts tests/unit/final-pest-economy.test.ts tests/unit/engine/finaleng-pest-economics.test.ts` | **18 pass, 0 fail** |
| `bun test tests/unit/entity-readiness/pests-corn-rootworm.test.ts tests/unit/engine/p1-wildlife-pressure.test.ts` | **14 pass, 0 fail** |
| `bun test tests/unit/engine/agronomy-environment-depth.test.ts -t "treatment economics"` | **1 pass, 0 fail** |
| `bun test tests/unit/entity-readiness/pests-gray-leaf-spot.test.ts -t "GLS-12"` | **1 pass, 0 fail** |
| `bun test tests/unit/entity-readiness/pests-fusarium-head-blight.test.ts tests/unit/entity-readiness/pests-dry-bean-sclerotinia-impl.test.ts` | **33 pass, 0 fail** |
| `bun test tests/unit/agent-readiness-v6-ipm-scout-farmer.test.ts tests/unit/engine/pest-advisory-pressure.test.ts` | pass |
| `bun test tests/unit/entity-readiness/pests-corn-rootworm.test.ts tests/unit/engine/p1-wildlife-pressure.test.ts tests/unit/agent-readiness-v6-ipm-scout-farmer.test.ts tests/unit/engine/pest-advisory-pressure.test.ts tests/unit/final-pest-pressure.test.ts tests/unit/final-pest-economy.test.ts tests/unit/engine/finaleng-pest-economics.test.ts` | **50 pass, 0 fail** |

### Type and lint checks (scoped)

| Command | Result |
|---|---|
| `bunx tsc --noEmit -p tsconfig.tmp-crw.json` (touched `src/` + test files, temp config removed after) | **no diagnostics** |
| `bunx biome check --write tests/unit/entity-readiness/pests-corn-rootworm.test.ts` | clean |
| `bunx biome check <touched src files>` | only pre-existing shared-tree diagnostics (unused imports / noShadow in files also edited by other workers); no diagnostics in the lines this pass changed |

### Documentation

| Command | Result |
|---|---|
| `lat check` | pass (no output) |

### Shared-tree failures observed (not caused by this entity, left untouched)

- `tests/unit/engine/pests.test.ts` → `the shared Sclerotinia profile reaches every host crop` expects `['dry_bean','sunflower']` but the current tree returns `canola` as well (another worker's change).
- `tests/unit/backlog-r8-agent1.test.ts` (3 observation tests), `tests/unit/engine/agronomy-environment-depth.test.ts` (drift geometry, flowering heat) crash in `src/farmbench/engine/observe-views.ts#floweringProjectionFor` (`gddForDay`: `GDD temperatures must be finite and ordered`) — an in-progress shared-tree edit unrelated to this report.

### Runtime probe status

- No fixed-seed 365-day dispatcher run was executed (same limitation as the audit; long sweeps were out of scope).
- Behavioural evidence is the targeted regression suite above plus the inline `bun -e`-style probes described in the implementation-status section (threshold arithmetic, harvest economics, Night stamp).
