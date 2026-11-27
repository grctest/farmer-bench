# Stage 4 — Settings and calibration

**Entity:** `barn / machine_shed` · **Verdict: Functional**

## Persona basis

Seed none executed (runtime not re-probed); ruleset `standard`; opening `standard`; horizon 365 days / 4 phases / 1460 ticks. Claims are **source-verified** unless labelled `committed-artifact`. No dispatcher path was executed.

## Full trace

| Trace element | Source symbol / location | Evidence class |
|---|---|---|
| Public tool + exact schema | `manage_storage`/`lay_up_machine` (`tools/registry/machinery-logistics.ts:1117`), `draw_machine_from_layup` (`:1474`), `sell_structure`/`repair_structure` (`structures.ts:135`, `machinery-repair.ts:297`); keys `structureId`, `machineId`, `capacity` in fallbacks | source-verified |
| Handler | `tools/registry/housing.ts#invoke` stocking gate (`:326-332`); `tools/registry/machinery-logistics.ts:1117-1180` lay-up; `structures.ts:135-260` sale; `machinery-repair.ts:297-395` repair | source-verified |
| Engine mutation | `engine/infrastructure-assets.ts#barnCapacityLossHead` (`:675`), `#FAILED_BARN_CAPACITY_LOSS_HEAD=20` (`:665`), `#applyStructureWeatherDamage` (`:751`), `#protectAssetsFromFlood` (`:1070`), `#applyMachineStormDamage` (`:870`); `engine/machinery.ts#applyMachineWear` (`:232`), `#breakdownHazard` (`:266`), `#machineGrounded`; `events.ts:611,638` | source-verified |
| Registration / availability | `tools/registry.ts#TOOL_REGISTRY` with `#providerVisibleTools` (`:736`), `#exportToolSchemas` (`:802`), `#availableToolsForState` (`:714`); one `name`/`action`/`domain`/`phase` per registered entry | source-verified |
| Availability predicate | phase `M/A/E`; active-domain gating via `engine/active-domains.ts`; opening state from `engine/scenario.ts#buildStartingState` | source-verified |
| Scheduler / Night caller | `engine/tick.ts#runTick` (`:80-103`); `engine/facade.ts`; Night systems under `engine/systems.ts` contract | source-verified |
| Persisted state + invariants | `engine/state/invariants.ts#assertStateInvariants` (`:104`), called from `tick.ts:103`, `facade.ts:185/245/307`, `scheduler/index.ts:1268` | source-verified |
| Observation / alert | `engine/observe.ts#buildObservation` (`:2280`) with `observe-views.ts#buildObservationContext`/`#buildObservationTail`; notices from `engine/observe-alerts.ts` | source-verified |
| Ledger / NAV settlement | `engine/ledger.ts#postLedgerEntry` (`:141`); `engine/scoring.ts#scoreFarmRun` (`:968`); NAV via `engine/state/nav.ts` | source-verified |

## Evidence matrix

| Claim | Symbol / line | Class | Gate | Result |
|---|---|---|---|---|
| 40% storm cap enforced | `MAX_STORM_STRUCTURE_DAMAGE_PCT=40` (`infrastructure-assets.ts:101`) | source-verified | Effective | PASS |
| 15% flood exposure enforced | `MAX_FLOOD_EXPOSURE_DAMAGE_PCT=15` (`:104`) | source-verified | Effective | PASS |
| Caller cannot exceed caps | severity clamped to [0,1] (`:770-777`) | source-verified | Executed | PASS |

## Gate summary
Exposed PASS · Reachable PASS · Executed PASS · Effective PASS · Observable PASS · Settled PASS · Repeatable PASS.

## Findings

No material defect found in this stage from current source.

## Scope
Only this entity and the systems it directly depends on were examined. No source, test, catalog, config or `lat.md/` file was modified; no sibling audit folder was touched.
