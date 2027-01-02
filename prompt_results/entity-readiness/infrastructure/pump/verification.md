# Verification — pump

Static re-verification on 2026-12-29 against the current `src/` and `lat.md/`
tree. Evidence class: `source-verified` only. No `bun test`, full check chain,
live model provider or fixed-seed dispatcher probe was run.

## Source symbol anchors

| Anchor | File present | Symbol present | Exported | Identifier occurrences in `src/` |
|---|---|---|---|---|
| `src/farmbench/engine/infrastructure-assets.ts#INFRASTRUCTURE_ASSET_KINDS` | yes | yes | yes | 8 |
| `src/farmbench/engine/infrastructure-assets.ts#inspectInfrastructureAsset` | yes | yes | yes | 3 |
| `src/farmbench/engine/infrastructure-assets.ts#advanceInfrastructureNight` | yes | yes | yes | 3 |
| `src/farmbench/engine/infrastructure-assets.ts#repairInfrastructureAsset` | yes | yes | yes | 4 |
| `src/farmbench/engine/infrastructure-assets.ts#applyInfrastructureConstruction` | yes | yes | yes | 2 |
| `src/farmbench/engine/infrastructure-assets.ts#infrastructureBlocksField` | yes | yes | yes | 7 |
| `src/farmbench/engine/infrastructure-assets.ts#failedInfrastructureKinds` | yes | yes | yes | 4 |
| `src/farmbench/engine/infrastructure-assets.ts#failedInfrastructureCount` | yes | yes | yes | 4 |
| `src/farmbench/engine/infrastructure-assets.ts#structureProvidesService` | yes | yes | yes | 3 |
| `src/farmbench/engine/infrastructure-assets.ts#failedStorageSpoilageFactor` | yes | yes | yes | 5 |
| `src/farmbench/engine/infrastructure-assets.ts#barnCapacityLossHead` | yes | yes | yes | 2 |
| `src/farmbench/engine/infrastructure-assets.ts#applyStructureWeatherDamage` | yes | yes | yes | 4 |
| `src/farmbench/engine/infrastructure-assets.ts#STRUCTURE_DAMAGE_EVENT_IDS` | yes | yes | yes | 3 |
| `src/farmbench/engine/infrastructure-assets.ts#pumpDependentOrdersGate` | yes | yes | yes | 2 |
| `src/farmbench/engine/infrastructure-assets.ts#applyPumpDependentOrderExposure` | yes | yes | yes | 3 |
| `src/farmbench/engine/infrastructure-assets.ts#MAX_INFRASTRUCTURE_ASSETS` | yes | yes | yes | 5 |
| `src/farmbench/engine/infrastructure-service.ts#infrastructureDueDay` | yes | yes | yes | 7 |
| `src/farmbench/engine/infrastructure-service.ts#infrastructureOverdueDays` | yes | yes | yes | 6 |
| `src/farmbench/engine/infrastructure-service.ts#infrastructureDaysUntilDue` | yes | yes | yes | 5 |
| `src/farmbench/engine/infrastructure-service.ts#infrastructureServiceFactor` | yes | yes | yes | 6 |
| `src/farmbench/engine/infrastructure-service.ts#infrastructureKindFactor` | yes | yes | yes | 7 |
| `src/farmbench/engine/infrastructure-service.ts#fieldInfrastructureServiceFactor` | yes | yes | yes | 2 |
| `src/farmbench/engine/infrastructure-service.ts#infrastructureAssetNavCents` | yes | yes | yes | 15 |
| `src/farmbench/engine/power-system.ts#powerAvailable` | yes | yes | yes | 45 |
| `src/farmbench/engine/power-system.ts#generatorUsable` | yes | yes | yes | 12 |
| `src/farmbench/engine/power-system.ts#advancePowerNight` | yes | yes | yes | 2 |
| `src/farmbench/engine/power-system.ts#derivePowerAvailabilityFactor` | yes | yes | yes | 4 |
| `src/farmbench/engine/farm-security.ts#theftDeterrenceFactor` | yes | yes | yes | 26 |
| `src/farmbench/engine/water-operations.ts#waterSystemStatus` | yes | yes | yes | 5 |
| `src/farmbench/engine/scoring.ts#computeNav` | yes | yes | yes | 43 |
| `src/farmbench/engine/scoring.ts#computeDetailedNav` | yes | yes | yes | 6 |
| `src/farmbench/engine/tick.ts#runTick` | yes | yes | yes | 8 |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | yes | 34 |
| `src/farmbench/engine/observe-views.ts#projectAssetWatch` | yes | yes | yes | 2 |
| `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | yes | yes | yes | 30 |

## Source files cited

- `src/farmbench/engine/infrastructure-assets.ts` — present (3601 lines)
- `src/farmbench/engine/infrastructure-service.ts` — present (362 lines)
- `src/farmbench/engine/power-system.ts` — present
- `src/farmbench/engine/farm-security.ts` — present
- `src/farmbench/engine/water-operations.ts` — present
- `src/farmbench/engine/water-rights.ts` — present
- `src/farmbench/engine/events.ts` — present
- `src/farmbench/engine/automation.ts` — present
- `src/farmbench/engine/scheduler/index.ts` — present
- `src/farmbench/engine/scheduler/machine-capability.ts` — present
- `src/farmbench/engine/crop-operations.ts` — present
- `src/farmbench/engine/crop-completion.ts` — present
- `src/farmbench/engine/scoring.ts` — present
- `src/farmbench/engine/scoring-nav-helpers.ts` — present
- `src/farmbench/engine/state/invariants.ts` — present
- `src/farmbench/engine/tick.ts` — present
- `src/farmbench/engine/observe.ts` — present
- `src/farmbench/engine/observe-views.ts` — present
- `src/farmbench/engine/observe-alerts.ts` — present
- `src/farmbench/engine/finance/structure-wear-night.ts` — present
- `src/farmbench/engine/housing.ts` — present
- `src/farmbench/tools/registry/infrastructure.ts` — present
- `src/farmbench/tools/registry/water.ts` — present
- `src/farmbench/tools/registry/field-work-irrigation-gates.ts` — present
- `src/farmbench/tools/registry-work-orders.ts` — present
- `src/farmbench/tools/registry.ts` — present
- `src/farmbench/tools/input-schema-fallbacks.ts` — present
- `src/farmbench/tools/registry-types.ts` — present
- `src/farmbench/runner/dispatcher.ts` — present
- `src/farmbench/runner/tool-validation.ts` — present

## lat.md references

| Reference | Resolved |
|---|---|
| `lat.md/tool-catalog.md` | yes |
| `lat.md/tool-plumbing.md` | yes |
| `lat.md/tools.md` | yes |
| `lat.md/land-water.md` | yes |
| `lat.md/scoring.md` | yes |
| `lat.md/finance-night.md` | yes |
| `lat.md/environmental-systems.md` | yes |
| `lat.md/machinery-labor.md` | yes |
| `lat.md/state-model.md` | yes |
| `lat.md/invariants.md` | yes |
| `lat.md/simulation.md` | yes |
| `lat.md/events-markets.md` | yes |
| `lat.md/scheduler.md` | yes |

## Committed-artifact cross-checks (not re-executed)

| Test / artifact | What it pins | Status |
|---|---|---|
| `tests/unit/asset-fixes-infrastructure.test.ts` (F-01/F-02/F-05/F-06/F-07, lines 60–205) | pump construct gain 10, repair restoration, storm once per event, flood protection consumed, overdue arithmetic, status fields | present |
| `tests/unit/final-assets-infrastructure.test.ts` (165–190) | failed pump removes stock water, `waterServiceAvailable:false`, `serviceFactor:0` | present |
| `tests/unit/r45-agent3-due-date.test.ts` | year-aware `infrastructureDaysUntilDue` / `infrastructureOverdueDays` on asset watch (pins the cumulative arithmetic behind PUMP-01) | present |
| `tests/unit/final-assets-water.test.ts` / `water-fixes-tariff-observation.test.ts` | water-rights / well behavior (not pump) | present |

## Summary

- Anchors checked: 35
- Missing anchors: 0
- Unexported anchors: 0
- lat.md references unresolved: 0
- Runtime probes: none (not authorized); all stage outcomes are source-verified
- Zero-caller checks: `pumpDependentOrdersGate` has one caller (notice-only
  `applyPumpDependentOrderExposure`) — see PUMP-02; `fieldInfrastructureServiceFactor`
  output persists but is never read — see PUMP-05.


---

## Re-verification (2027-01-02, post-remediation)

No full test suite, whole-repo type check, golden regeneration or reference-year
regeneration was run. Every change was verified with the narrowest targeted
checks.

### Commands and results

| Command | Result |
|---|---|
| `bun test tests/unit/pump-entity-readiness.test.ts` | 19 pass, 0 fail (50 expect() calls) |
| `bun test tests/unit/pump-entity-readiness.test.ts tests/unit/r45-agent3-due-date.test.ts` | 21 pass, 0 fail |
| `bun test tests/unit/asset-fixes-infrastructure.test.ts` | 7 pass, 0 fail |
| `bun test tests/unit/final-assets-infrastructure.test.ts tests/unit/water-fixes-tariff-observation.test.ts` | 17 pass, 0 fail |
| `bun test tests/unit/culvert-entity-readiness.test.ts` | 14 pass, 0 fail |
| `bun test tests/unit/engine/enh-slice-14.test.ts` | 8 pass, 0 fail (after updating the stale pasture test to use a failed gate) |
| `bun test tests/unit/agent-readiness-v6-ration-fcr-farmer.test.ts` | 13 pass, 1 fail — RF-08 water_system structure `enablingTool` is `repair_structure` (not `manage_livestock`); unrelated to pump, shared water_structure seam owned elsewhere |
| `bunx biome check src/farmbench/engine/scheduler/index.ts src/farmbench/engine/infrastructure-service.ts src/farmbench/tools/registry/water.ts tests/unit/pump-entity-readiness.test.ts` | clean (no fixes applied) |
| `bunx biome check tests/unit/pump-entity-readiness.test.ts` | clean |
| `lat check` | 335 pre-existing repo-wide errors; my new `pump-entity-readiness` section was shortened to the 250-character leading-paragraph limit |

### New regression test file

`tests/unit/pump-entity-readiness.test.ts` (19 tests) covers PUMP-01..PUMP-12
(positive and negative cases; see findings-and-fixes.md implementation status).

### Notes

- `tests/unit/engine/enh-slice-14.test.ts` previously asserted that a failed
  `pump` blocked pasture assignment. Pasture access is gated by fence/gate, so
  the test was updated to use a failed `gate` (the pump no longer blocks
  pasture access).
- No golden/reference artifacts were regenerated (per instructions); the
  healthy-pump uplift, scheduler pump pause and `get_water_status`
  `infrastructure` block can move fixtures that own a pump — opening-fixture
  (no-pump) states stay bit-identical.
| `bunx tsc --noEmit -p tsconfig.pump-check.json` (scoped to the 5 changed source files + the new test) | pass, no type errors (~4 min) |
