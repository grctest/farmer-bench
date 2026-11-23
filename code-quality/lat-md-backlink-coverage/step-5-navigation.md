# Step 5 — Navigation reachability

This step checks that `lat.md/navigation.md` lets a future agent reach each documented subsystem from a task description.

## Current state

`lat.md/navigation.md` has 7 task sections and exactly 10 source links:

```text
[[src/farmbench/engine/facade.ts#endPhase]]
[[src/farmbench/engine/tick.ts#runTick]]
[[src/farmbench/tools/registry.ts#TOOL_REGISTRY]]
[[src/farmbench/runner/dispatcher.ts#invokeTool]]
[[src/farmbench/engine/scoring.ts#scoreFarmRun]]
[[src/farmbench/season/orchestration.ts#orchestrateSeason]]
[[src/farmbench/persistence/run-store.ts#openRunStore]]
[[src/farmbench/providers/session.ts#runProviderDay]]
[[src/farmbench/catalog/loader.ts#loadCatalogBundle]]
[[src/farmbench/engine/run-config.ts#resolveRunConfig]]
```

All 10 symbols exist. Three of them — `orchestrateSeason`, `runProviderDay`, and `loadCatalogBundle` — plus `snapshot` from `architecture.md`, lack an own `@lat:` backlink; see finding F-03.

None of the 24 zero-backlink modules documented in `lat.md/` prose appears in `navigation.md`:

```text
calibrated-finance            NO
calibrated-livestock          NO
calibrated-weather            NO
infrastructure-assets         NO
owner-lifecycle               NO
parcel-transfers              NO
animal-enterprises            NO
power-system                  NO
observe-alerts                NO
lifecycle-drivers-environmental NO
automation-effects            NO
weather-compound-disasters    NO
```

## Proposed additions (text only, not applied)

All target symbols below were opened in source and exist. No new `navigation.md` section is required; add sentences to the existing sections.

1. `navigation.md` → `## Simulation and state` (after line 11):
   > Infrastructure failures, grid power and owner health interact with ticks via [[src/farmbench/engine/infrastructure-assets.ts#advanceInfrastructureNight]], [[src/farmbench/engine/power-system.ts#advancePowerNight]] and [[src/farmbench/engine/owner-lifecycle.ts#advanceOwnerIllnessNight]].

2. `navigation.md` → `## Tools and agent behavior` (after line 17):
   > Reproducing an agent run starts with [[src/farmbench/runner/lifecycle-drivers.ts#runLifecycleDriver]]; environmental-lens probes are in [[src/farmbench/runner/lifecycle-drivers-environmental.ts#evaluateEnvironmentalLenses]].

3. `navigation.md` → `## Scoring, seasons, and validity` (after line 23):
   > Published driver bands and lenses are described in [[runner-scripts#Scripted runs and runners#Lifecycle drivers]] and [[runner-scripts#Scripted runs and runners#Stress packs and scenario families]].

4. `navigation.md` → `## Domain systems` (after line 29):
   > Calibration anchors are [[src/farmbench/engine/calibrated-finance.ts#STORY_COUNTY_LAND]], [[src/farmbench/engine/calibrated-livestock.ts#SPECIES_LIFECYCLE_BASELINES]] and [[src/farmbench/engine/calibrated-weather.ts#AMES_ANCHOR]]. Land transfer and infrastructure rules live in [[src/farmbench/engine/parcel-transfers.ts#parcelClosingCostsCents]] and [[src/farmbench/engine/infrastructure-assets.ts#INFRASTRUCTURE_ASSET_KINDS]].

5. `navigation.md` → `## Persistence and providers` (after line 35):
   > Automation side effects are applied in [[src/farmbench/engine/automation-effects.ts#applyAutomationEffect]]; environmental readiness alerts are assembled in [[src/farmbench/engine/observe-alerts.ts#environmentalReadinessAlerts]].

## Effect

With these additions, a task about calibration, infrastructure, power, owner health, drivers, lenses or automation reaches a concrete symbol in one hop instead of requiring a full-doc grep. Combined with the backlink fixes in finding F-02, each link becomes bidirectional.
