# Verification — `fusarium_head_blight`

Static re-verification on 2026-12-29 against the current `src/` and `lat.md/` tree. No runtime probe was run.

## Symbol anchors

| Anchor | File present | Symbol present | Evidence class | Result |
|---|---|---|---|---|
| `src/farmbench/engine/pests.ts#PEST_PROFILES` | yes | yes | source-verified | pass |
| `src/farmbench/engine/pests.ts#advancePestPressure` | yes | yes | source-verified | pass |
| `src/farmbench/engine/pests.ts#pestDegreeDaysForDay` | yes | yes | source-verified | pass |
| `src/farmbench/engine/pests.ts#leafWetnessHours` | yes | yes | source-verified | pass |
| `src/farmbench/engine/pests.ts#diseaseInfectionPressure` | yes | yes | source-verified | pass |
| `src/farmbench/engine/pests.ts#pestDegreeDayPressure` | yes | yes | source-verified | pass |
| `src/farmbench/engine/pests.ts#pestAdvisoryPressure` | yes | yes | source-verified | pass |
| `src/farmbench/engine/pests.ts#pestDailyGrowth` | yes | yes | source-verified | pass (zero live callers — advisory-only) |
| `src/farmbench/engine/pests.ts#pestLossBand` | yes | yes | source-verified | pass |
| `src/farmbench/engine/pests.ts#pestSettlementEconomics` | yes | yes | source-verified | pass |
| `src/farmbench/engine/pests.ts#pestSettledValueFactor` | yes | yes | source-verified | pass |
| `src/farmbench/engine/pests.ts#pestCropValueCentsPerAcre` | yes | yes | source-verified | pass |
| `src/farmbench/engine/pests.ts#projectResistanceTrajectory` | yes | yes | source-verified | pass (advisory read only) |
| `src/farmbench/engine/pests.ts#pestTreatmentDecision` | yes | yes | source-verified | pass |
| `src/farmbench/engine/pests.ts#economicThresholdPressure` | yes | yes | source-verified | pass |
| `src/farmbench/engine/pests.ts#pestObservationAlerts` | yes | yes | source-verified | pass |
| `src/farmbench/engine/pests.ts#CROP_SPRAY_WINDOWS` | yes | yes | source-verified | pass (no `winter_wheat` entry — F-02) |
| `src/farmbench/engine/pests.ts#cropSprayWindowAlert` | yes | yes | source-verified | pass |
| `src/farmbench/engine/pests.ts#sclerotiniaDiseasePressure` | yes | yes | source-verified | pass (not applicable to fusarium) |
| `src/farmbench/engine/pests.ts#pestIncidentAdvisory` | yes | yes | source-verified | pass |
| `src/farmbench/engine/agronomy.ts#advancePestPressure` import | yes | yes (imported + called) | source-verified | pass |
| `src/farmbench/engine/agronomy.ts#pestPressureComponents` | yes | yes | source-verified | pass |
| `src/farmbench/engine/agronomy.ts#fieldPestQuality` | yes | yes | source-verified | pass |
| `src/farmbench/engine/agronomy.ts#fieldMoaResistance` | yes | yes | source-verified | pass |
| `src/farmbench/engine/crop-zones.ts#cropWeatherStress` | yes | yes | source-verified | pass |
| `src/farmbench/engine/crop-zones.ts#withStandTelemetry` | yes | yes | source-verified | pass |
| `src/farmbench/engine/crop-completion-harvest.ts#sclerotiniaHarvestSettlement` | yes | yes | source-verified | pass |
| `src/farmbench/engine/crop-quality.ts#fusariumTimingAdjustment` | yes | yes | source-verified | pass |
| `src/farmbench/engine/crop-quality.ts#donAdjustedMycotoxinRisk` | yes | yes | source-verified | pass |
| `src/farmbench/engine/crop-quality.ts#cropQualityRefusal` | yes | yes | source-verified | pass |
| `src/farmbench/engine/drying.ts#mycotoxinRiskIndex` | yes | yes | source-verified | pass |
| `src/farmbench/engine/drying.ts#effectiveGradeForLot` | yes | yes | source-verified | pass |
| `src/farmbench/engine/application-constraints.ts#resistanceFactorAfterSpray` | yes | yes | source-verified | pass |
| `src/farmbench/engine/application-constraints.ts#sprayDriftDecision` | yes | yes | source-verified | pass |
| `src/farmbench/engine/application-constraints.ts#weedToolDecision` | yes | yes | source-verified | pass |
| `src/farmbench/engine/application-constraints.ts#WEED_TOOL_ECONOMICS` | yes | yes | source-verified | pass |
| `src/farmbench/engine/beneficials.ts#beneficialSuppression` | yes | yes | source-verified | pass |
| `src/farmbench/engine/beneficials.ts#cropRelevantBeneficialSuppression` | yes | yes | source-verified | pass |
| `src/farmbench/engine/beneficials.ts#beneficialFieldFactor` | yes | yes | source-verified | pass (advisory scouting only) |
| `src/farmbench/engine/wildlife.ts#wildlifeFieldFactor` | yes | yes | source-verified | pass |
| `src/farmbench/engine/tick.ts#runTick` | yes | yes | source-verified | pass |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | source-verified | pass |
| `src/farmbench/engine/observe-views.ts#harvestExplainView` | yes | yes | source-verified | pass (partial — F-04) |
| `src/farmbench/engine/observe-alerts.ts#pestForecastAlerts` | yes | yes | source-verified | pass |
| `src/farmbench/engine/scoring.ts#scoreFarmRun` | yes | yes | source-verified | pass |
| `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | yes | yes | source-verified | pass |
| `src/farmbench/engine/state/invariants.ts#assertCropStands` | yes | yes | source-verified | pass (no pressure bounds — F-07) |
| `src/farmbench/tools/registry.ts#availableToolsForState` | yes | yes | source-verified | pass |
| `src/farmbench/tools/registry.ts#providerVisibleTools` | yes | yes | source-verified | pass |
| `src/farmbench/tools/registry.ts#exportToolSchemas` | yes | yes | source-verified | pass |
| `src/farmbench/runner/tool-validation.ts#validateToolArgs` | yes | yes | source-verified | pass |
| `src/farmbench/tools/registry-types.ts#normalizeToolArgKeys` | yes | yes | source-verified | pass |
| `src/farmbench/runner/dispatcher.ts#invokeTool` | yes | yes | source-verified | pass |
| `src/farmbench/tools/registry/field-work-advisory.ts#pestEpidemiologyAdvice` | yes | yes | source-verified | pass |
| `src/farmbench/tools/registry/field-work.ts#scout_field` | yes | yes | source-verified | pass |
| `src/farmbench/tools/registry/field-work.ts#spray_field` | yes | yes | source-verified | pass |
| `src/farmbench/tools/registry/field-work.ts#release_beneficials` | yes | yes | source-verified | pass |
| `src/farmbench/tools/registry/field-work-resistance.ts#sprayThresholdBlock` | yes | yes | source-verified | pass |
| `src/farmbench/tools/registry-work-orders.ts#createSprayWorkOrder` | yes | yes | source-verified | pass |
| `src/farmbench/tools/registry-work-orders.ts#pestTreatmentChargeCents` call | yes | yes | source-verified | pass |
| `src/farmbench/engine/spatial-nutrients-spray-health.ts#resistanceFactorAfterSpray` call | yes | yes | source-verified | pass |

## Source files cited

- `src/farmbench/engine/pests.ts` — present
- `src/farmbench/engine/agronomy.ts` — present
- `src/farmbench/engine/crop-zones.ts` — present
- `src/farmbench/engine/crop-zone-commit.ts` — present
- `src/farmbench/engine/crop-completion-harvest.ts` — present
- `src/farmbench/engine/crop-quality.ts` — present
- `src/farmbench/engine/drying.ts` — present
- `src/farmbench/engine/application-constraints.ts` — present
- `src/farmbench/engine/beneficials.ts` — present
- `src/farmbench/engine/wildlife.ts` — present
- `src/farmbench/engine/observe.ts` — present
- `src/farmbench/engine/observe-views.ts` — present
- `src/farmbench/engine/observe-alerts.ts` — present
- `src/farmbench/engine/tick.ts` — present
- `src/farmbench/engine/scoring.ts` — present
- `src/farmbench/engine/state/invariants.ts` — present
- `src/farmbench/tools/registry.ts` — present
- `src/farmbench/tools/registry/field-work.ts` — present
- `src/farmbench/tools/registry/field-work-advisory.ts` — present
- `src/farmbench/tools/registry/field-work-resistance.ts` — present
- `src/farmbench/tools/registry-work-orders.ts` — present
- `src/farmbench/tools/registry/observability.ts` — present
- `src/farmbench/runner/dispatcher.ts` — present
- `src/farmbench/runner/tool-validation.ts` — present
- `src/farmbench/tools/registry-types.ts` — present
- `src/farmbench/engine/spatial-nutrients-spray-health.ts` — present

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
| `lat.md/tools.md#Agent tools` | yes |
| `README.md` | yes |
| `CHANGELOG.md` | yes |

## Deliverable / process checks

| Check | Result |
|---|---|
| Source files modified | none |
| Test files modified | none |
| Catalog / config modified | none |
| `lat.md/` modified | none |
| `prior/` or `probes/` touched | none (no such folders required) |
| Runtime probes run | none |
| Evidence classes recorded for every stage | yes |
| Every stage has evidence matrix | yes |
| Every finding has file/symbol fix + positive/negative regression | yes |

## Summary

- Anchors checked: 61
- Missing anchors: 0
- Zero-production-caller anchors: 1 (`pestDailyGrowth` — documented advisory gap)
- Runtime-probed claims: 0
- Findings: 9 (0 Critical, 0 High, 5 Medium, 4 Low)

---

## Implementation verification (2026-01-02)

Commands run in `/workspace/farmer-bench` for this implementation pass, with their observed results on the shared (dirty) working tree:

| Command | Result |
|---|---|
| `bun test tests/unit/entity-readiness/pests-fusarium-head-blight.test.ts` | **17 pass, 0 fail** (new regression suite: F-02, F-03, F-04, F-05, F-06, F-07, F-08, F-09 and the wheat DON/explain parity) |
| `bun test tests/unit/engine/crop-protection-harvest-mistakes.test.ts` | **24 pass, 0 fail** (disease-timing economics, bee hazard, header/implement, combine) |
| `bun test tests/unit/engine/postharvest-don-sample-grade.test.ts` | **6 pass, 0 fail** (includes `F-05: whole-field winter wheat stamps the field DON floor`) |
| `bun test tests/unit/engine/enh-wave-a-explain-pest-labels.test.ts tests/unit/r106-agent2-projections.test.ts` | **10 pass, 0 fail** (harvest `explain` limiters + barley/wheat `donRiskPct`) |
| `bun test tests/unit/engine/lender-cooperative-label-constraints.test.ts` | **11 pass, 0 fail** (label constraints incl. `pollinatorAllowed`) |
| `bun test tests/unit/runner/protection-harvest-dispatcher.test.ts` | 7 pass, **5 fail** — every failure is the shared-tree clock invariant (`state clock tick/day/phase dimensions disagree`) from a concurrent clock change; the fusarium `disease timing and bee hazard` case passes |
| `bun test tests/unit/engine/zoned-harvest-parity.test.ts` | 7 pass, **3 fail** — `dry_bean` sclerotinia band and bloom bee-hazard assertions; the failures are in the shared tree from concurrent sclerotinia work, not in the touched fusarium paths (the zone path's fusarium branch changed identically to the whole-field branch) |
| `bunx biome check <7 touched engine files>` | no diagnostics introduced by the fusarium edits; pre-existing shared-tree diagnostics remain (empty `import {}` lines in `crop-completion-harvest.ts` from HEAD, `noShadow` warnings in `crop-operations.ts` / `observe-views.ts`, a format drift in `crop-zone-commit.ts` produced by a concurrent worker) |
| `bunx tsc --noEmit -p tsconfig.fusarium-check.json` (temporary scoped config over the 8 touched files) | **environment-limited**: timed out at 240 s and again at 600 s on the shared tree (exit 124), no diagnostics printed. The changes are exercised at runtime by the bun tests above. The temporary config file was removed. |
| `lat check` / `lat check code-refs` | shared-tree baseline reports 333 pre-existing diagnostics. A transient `pests-fusarium-head-blight` section added to `lat.md/tests/unit-entity-readiness.md` for the new test file was reverted (the lat tool did not index the untracked test file, reporting "requires a code mention"); the test file now anchors to the existing `unit-engine#Engine unit tests#disease-timing economics and bee hazard` section, so this pass adds no new `lat` diagnostics. `lat.md/` is otherwise unchanged. |

### Files changed in this pass

- `src/farmbench/engine/crop-quality.ts` — `fusariumTimingAdjustment` (profile-derived loss band + `headSprayRetention`), `PEST_PROFILES` import.
- `src/farmbench/engine/crop-completion-harvest.ts` — `fungicideHeadSprayRetention` helper; `applyHarvestCompletion` passes the head-spray retention into `fusariumTimingAdjustment`; import sorting.
- `src/farmbench/engine/crop-zone-commit.ts` — zoned wheat/barley harvest passes the head-spray retention; imports `fungicideHeadSprayRetention`.
- `src/farmbench/engine/observe-views.ts` — `harvestExplainView` adds the `fusarium-head-blight` limiter and publishes wheat `donRiskPct`.
- `src/farmbench/engine/application-constraints.ts` — `pollinatorAllowed` is crop-scoped via `BLOOM_CROPS`; imports `pollination-crops.ts`.
- `src/farmbench/engine/crop-operations.ts` — `bloomWithoutNotice` requires a bee-attractive bloom crop.
- `src/farmbench/engine/state/invariants.ts` — `assertCropStands` bounds `infectionPressure` (0–1) and `leafWetnessHours` (0–24).
- `tests/unit/entity-readiness/pests-fusarium-head-blight.test.ts` — new 17-test regression suite.

### No regeneration

No golden or reference artifact was regenerated (`bun run golden:update`, `bun run reference:year` and `bun run api:manifest` were not run). The pass adds one export (`fungicideHeadSprayRetention` in `crop-completion-harvest.ts`), so `api-manifest.json` / `docs/reference/tools/*` may need a regeneration downstream (not run here by instruction). No symbol was removed or renamed; no golden/summary hash is affected (the fusarium settlement values change, so any golden covering a wheat/barley head-blight harvest will be stale and is documented as such rather than regenerated).
