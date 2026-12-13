# Stage 6 — Interaction with the enterprise it serves

**Result: Functional.** The bridge from the physical generator asset to the power seam exists and is live; the automation interaction is real.

## Evidence matrix

| Gate | Detail | Source | Evidence |
| --- | --- | --- | --- |
| Asset → power bridge | `generatorInfrastructureFactor(state)` reads infrastructure `generator` assets (failed or ≤20 → 0) | `src/farmbench/engine/power-system.ts:124-135` | source-verified |
| Bridge consumers | `generatorUsable` (`:143`), `derivePowerAvailabilityFactor` (`:200`), `powerAvailable` (`:242`) | `src/farmbench/engine/power-system.ts` | source-verified |
| Registration installs supply | +20 kW, +100 L, `autoTransfer: true` | `src/farmbench/engine/power-system.ts:101-103`, `:476-521`; `tools/registry/infrastructure.ts:202-209` | source-verified |
| Night fuel burn | `advancePowerNight` runs at Night and burns `max(1, round(kW × 0.05))` L (1 L at 20 kW = 0.05 L/kW), posts `utilities`/`cash`, decrements fuel, ends the outage, emits `OUTAGE_FUEL_EXHAUSTED` | `src/farmbench/engine/power-system.ts:329-356`, `:363-436`; caller `automation.ts:802-806` | source-verified |
| Low-reserve alert | below 2 outage nights at the current burn → `GENERATOR_LOW_RESERVE` with `refuel_generator` | `src/farmbench/engine/power-system.ts:98-99`, `:798-839` | source-verified |
| Alert consumers | observation tail and `get_power_status` | `src/farmbench/engine/observe-views.ts:4385`; `tools/registry/operations.ts:912-918` | source-verified |
| Refuel tool | `refuel_generator` adds fuel from the yard diesel supply, priced, with the power bucket republished | `src/farmbench/tools/registry/infrastructure.ts:727-814` | source-verified |
| Automation pause | powered automation skips when `powerAvailable` is false, and `pausedAutomationAssetsForState` publishes which assets pause | `src/farmbench/engine/automation.ts:525`, `:586`, `:713`, `:767`; `automation-assets.ts:296-340` | source-verified |
| Stewardship signal | `uptimeConditionAdjustment = powerAvailable × mean serviced automation condition` (0 when backup fails during an outage) | `src/farmbench/engine/scoring.ts:1215-1235` | source-verified |
| NAV availability bucket | `applyPowerAvailabilityBucket` is the producer, gated by `powerAvailabilityBucketEnabled`; default runs omit it and the bucket is neutral 1 | `src/farmbench/engine/power-system.ts:191-232`; `run-config.ts` getter; `lat.md/spatial-realism.md#Grid truth` | source-verified |
| Separate automation asset | `generator_auto_transfer` purchase also calls `installGenerator` with its profile and `generatorUsable` checks its condition when present | `src/farmbench/engine/automation-assets.ts:229-240`; `power-system.ts:147-155` | source-verified |
| Theft / housing / storage | `THEFT_UPLIFT_BY_ASSET` covers fence/gate only; `structureProvidesService` barn/shed; spoilage bin/silo/cooler | `farm-security.ts:76-78`; `housing.ts:323`; `infrastructure-assets.ts:1205-1233` | source-verified |

## Assessment

The prompt's suspicion that a bridge is missing is **not** confirmed by current source: `generatorInfrastructureFactor` is the bridge and it feeds every power read. The generator's condition changes persisted power state: a failed unit during an outage stops automation, zeroes the power-continuity factor when the opt-in bucket is enabled, and zeroes the stewardship uptime signal; repair restores it. The power-availability NAV bucket is genuinely opt-in, so in a default run the generator reaches NAV only through the infrastructure asset bucket (stage 9). Two modeling gaps are recorded but not ranked: fuel use does not wear the generator (condition moves only through inspection/storm/flood), and fuel burns even when capacity cannot cover the installed load.

## Finding L-04 (Low) — the `generator_refuel` deadline names the wrong tool

`namedDeadlines` pushes a `generator_refuel` deadline with `enablingTool: 'refuel'` (`src/farmbench/engine/observe-alerts.ts:878-886`) while the low-reserve alert and the refuel action for backup power are `refuel_generator` (`observe-alerts.ts:3862`; `tools/registry/infrastructure.ts:727-814`). `refuel` is the machine/yard tank tool (`tools/registry/machinery-logistics.ts:831`), so a text-only agent following the deadline can refuel a machine and leave the generator empty. Fix: name `refuel_generator` in the deadline. Regression: a zero-fuel outage deadline resolves to `refuel_generator`, and refuelling a machine does not clear it.
