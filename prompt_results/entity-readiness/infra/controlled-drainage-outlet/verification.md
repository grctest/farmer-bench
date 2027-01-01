# Verification

Source-first re-verification on 2026-12-29 against the current `src/` and `lat.md/` tree. No runtime probe was run; `bun test`, the full check chain and a live model provider were not invoked. Audit configuration for any future probe: seed `scenario-farm-year`, ruleset `realism_v1`, scenario `farm-year-1y`, horizon 365 days.

## Evidence classes actually used

| Class | Used | Notes |
|---|---|---|
| `source-verified` | yes | All gates, traces and arithmetic in this report |
| `runtime-probed` | no | No dispatcher probe authorized |
| `committed-artifact` | yes (context only) | Prior report and `lat.md` anchors resolved, not treated as proof of today's behaviour |
| `historical` | yes (cross-checked) | F-D1 confirmed resolved in current source; F-D2 still open |

## Source symbol anchors

| Anchor | File present | Symbol present | Exported | Identifier occurrences in `src/` | Class |
|---|---|---|---|---|---|
| `src/farmbench/engine/water-operations.ts#setDrainageOutlet` | yes | yes | yes | 3 | source-verified |
| `src/farmbench/engine/water-operations.ts#setDrainageBlocked` | yes | yes | yes | 3 | source-verified |
| `src/farmbench/engine/water-operations.ts#controlledDrainageRetention` | yes | yes | yes | 10 | source-verified |
| `src/farmbench/engine/tile-drainage.ts#effectiveDrainageCoefficientMmPerDay` | yes | yes | yes | 24 | source-verified |
| `src/farmbench/engine/tile-drainage.ts#outletControlFactor` | yes | yes | no (module-private, one caller) | 2 | source-verified |
| `src/farmbench/engine/tile-drainage.ts#drainageTrafficabilityGain` | yes | yes | yes | 4 | source-verified |
| `src/farmbench/engine/tile-drainage.ts#tileReopensField` | yes | yes | yes | 3 | source-verified |
| `src/farmbench/engine/tile-drainage.ts#drainageNightEffects` | yes | yes | yes | 4 | source-verified |
| `src/farmbench/engine/soil.ts#updateSoilWithFlux` | yes | yes | yes | 5 | source-verified |
| `src/farmbench/engine/soil.ts#soilTrafficabilityReason` | yes | yes | yes | 20 | source-verified |
| `src/farmbench/engine/work-windows.ts#workWindowGate` | yes | yes | yes | 12 | source-verified |
| `src/farmbench/engine/scoring.ts#computeNav` | yes | yes | yes | 45 | source-verified |
| `src/farmbench/engine/infrastructure-service.ts#fieldInfrastructureServiceFactor` | yes | yes | yes | 2 | source-verified |
| `src/farmbench/engine/infrastructure-service.ts#drainageAssetServiceFactor` | yes | yes | yes | 4 | source-verified |
| `src/farmbench/engine/calibrated-weather.ts#majorFloodTrafficabilityDays` | yes | yes | yes | 2 | source-verified |

`outletControlFactor` is module-private; its one call site is `effectiveDrainageCoefficientMmPerDay` at `tile-drainage.ts:274`, which never passes a `currentDay` (F-O1). That is a live defect, not an orphan.

## Source files cited

- `src/farmbench/engine/water-operations.ts` — present
- `src/farmbench/engine/tile-drainage.ts` — present
- `src/farmbench/engine/agronomy-field-weather.ts` — present
- `src/farmbench/engine/agronomy.ts` — present
- `src/farmbench/engine/soil.ts` — present
- `src/farmbench/engine/work-windows.ts` — present
- `src/farmbench/engine/scheduler/index.ts` — present
- `src/farmbench/engine/automation.ts` — present
- `src/farmbench/engine/scoring.ts` — present
- `src/farmbench/engine/infrastructure-service.ts` — present
- `src/farmbench/engine/observe.ts` — present
- `src/farmbench/engine/observe-views.ts` — present
- `src/farmbench/engine/calibrated-weather.ts` — present
- `src/farmbench/tools/registry/water-operations.ts` — present
- `src/farmbench/tools/registry/infrastructure.ts` — present
- `src/farmbench/tools/registry/field-work.ts` — present
- `src/farmbench/tools/registry/observability.ts` — present
- `src/farmbench/tools/registry/water.ts` — present

## lat.md references

| Reference | Resolved |
|---|---|
| `lat.md/tool-catalog.md` | yes |
| `lat.md/tool-plumbing.md` | yes |
| `lat.md/tools.md` | yes |
| `lat.md/land-water.md#Drainage` | yes (heading at line 41) |
| `lat.md/land-water.md#Water operations` | yes (heading at line 126) |
| `lat.md/crops.md#Soil` | yes (heading at line 11) |
| `lat.md/spatial-internals.md` | yes |

## Stage gate summary

| Stage | Gate | Evidence class | Result |
|---|---|---|---|
| 1 Identity and prerequisite | prerequisite + id validation | source-verified | Pass |
| 2 Set outlet | one tool family, mode validation, unique binding | source-verified | Pass |
| 3 Block | clean refusal, one persisted state | source-verified | Pass with F-O2 (Low) |
| 4 Physics | retention + coefficient move soil water | source-verified | Partial — F-O1 (Medium) |
| 5 Consequence | work window, yield factor, NAV | source-verified | Pass with F-O3 (Low), F-O4 (Low) |

## Negative checks performed

- `manage_water_ops` has no second writer of `outletControl` (`rg outletControl src/farmbench` → only `water-operations.ts:776` writes it).
- `setOutletBlocked` has no shadow tool caller outside `manage_water_ops` and the blowout/repair seams.
- `effectiveDrainageCoefficientMmPerDay` is called from 24 sites and none passes a current day (F-O1).
- No fixed-seed controlled-vs-free test or artifact exists (F-O4 / F-D2).

## Not verified

- Runtime execution of the dispatcher for the fixed configuration.
- The magnitude and sign of the controlled-vs-free yield, work-window and leaching deltas.
- Behaviour of the `spatial` grid path for a controlled outlet (only the scalar path was traced; `spatial/grid-tick.ts:963` reads the same coefficient).

## Reproduce

```sh
cd /workspace/farmer-bench
rg -n "outletControl|outletBlocked|outletSetDay" src/farmbench/engine src/farmbench/tools/registry
rg -n "controlledDrainageRetention|effectiveDrainageCoefficientMmPerDay" src/farmbench
```

## Verification after implementation (2026-01-01)

Exact commands run and results:

| Command | Result |
|---|---|
| `bun test tests/unit/engine/controlled-drainage-outlet-readiness.test.ts` | 6 pass, 0 fail (new F-O1/F-O2/F-O4 regressions) |
| `bun test tests/unit/engine/controlled-drainage-remediation.test.ts` | 12 pass, 1 fail — pre-existing base failure ("shipped-seed storm wetness reaches the waterlogging band and retention costs yield"), unchanged by this pass |
| `bun test tests/unit/engine/controlled-drainage-retention.test.ts` | 1 pass, 0 fail |
| `bun test tests/unit/engine/water-operations.test.ts` | 13 pass, 0 fail |
| `bun test tests/unit/engine/v3-owner-wave-fixes.test.ts` | 7 pass, 2 fail — unrelated pre-existing failures (information-domain opportunities, herd diagnostics) |
| `bunx biome check src/farmbench/engine/tile-drainage.ts src/farmbench/engine/water-operations.ts src/farmbench/tools/registry/infrastructure.ts tests/unit/engine/controlled-drainage-outlet-readiness.test.ts` | 0 errors; 1 pre-existing warning (`noShadow` in `infrastructure.ts`) |
| `bunx biome check --write tests/unit/engine/controlled-drainage-outlet-readiness.test.ts` | formatted new test file |

Engine probes (temporary scripts under `/tmp`, not committed):

- `/tmp/probe-fo4j.ts` — fixed-seed `scenario-farm-year` day-107 settlement, free vs controlled: free drain 3.00 mm / controlled 1.76 mm; free trafficable true / controlled false; free gain 0.25 / controlled 0.10; free effective 12.0 / controlled 4.8.
- `/tmp/probe-fo1b.ts` — wetness release probe; confirmed `controlledDrainageRetention` behaviour with `waterMm 250, fieldCapacity 200` → retention 0.

`lat check` was not run because this pass never modified `lat.md/` (F-O3 was already resolved by the earlier doc alignment in `lat.md/crops.md`).

## Post-implementation source anchors

| Anchor | Status |
|---|---|
| `src/farmbench/engine/tile-drainage.ts#effectiveDrainageCoefficientMmPerDay` | takes `(field, currentDay?, wetness?)`; blocked outlet skips controlled retention |
| `src/farmbench/engine/tile-drainage.ts#outletControlFactor` | forwards `currentDay` + `wetness` to `controlledDrainageRetention` |
| `src/farmbench/engine/tile-drainage.ts#tileReopensField` | passes wetness pair into the effective coefficient |
| `src/farmbench/engine/water-operations.ts#waterOpsAlerts` | emits `waterops:outlet_blocked:<fieldId>` (`enablingTool: manage_water_ops action:unblock`) |
| `src/farmbench/tools/registry/infrastructure.ts#get_drainage_status` | `enablingTool: manage_water_ops action:unblock` for a blocked outlet |
| `src/farmbench/tools/registry/water-operations.ts` status `outlets` | filters blocked-only rows and projects `outletBlocked` (already in tree) |
