# Stage 4 — Settings and calibration

**Entity:** `grain_dryer / DryerState` · **Verdict: Functional**

## Persona basis

Seed none executed (runtime not re-probed); ruleset `standard`; opening `standard`; horizon 365 days / 4 phases / 1460 ticks. Claims are **source-verified** unless labelled `committed-artifact`. No dispatcher path was executed.

## Full trace

| Trace element | Source symbol / location | Evidence class |
|---|---|---|
| Public tool + exact schema | `manage_storage action=dry_batch/dry/aerate` (`tools/registry/storage.ts:1506-1529`); `grain_dryer_controller` automation (`automation-profiles.ts:125`); keys `airTemperatureC`, `capacityBuPerHour`, `fuelLitresPerBu`, `availableHours`, `structureId` in `input-schema-fallbacks.json#manage_storage` | source-verified |
| Handler | `tools/registry/storage.ts#dryBatch` (`:606-1000`) via `resolveDryer` (`:262-275`), `planDryerBatch` (`:655`), `dryingHeatShare` (`:667`), `dryerFuelLedgerLines` (`:295`); `automation-effects.ts:378-417,526` | source-verified |
| Engine mutation | `engine/drying.ts#estimateDrying` (`:132`), `#planDryerBatch` (`:590`), `#dryerBatchHours` (`:498`), `#dryerBatchFuelGallons` (`:538`), `#heatDamageShare` (`:1053`), `#commercialDryingFeeCents` (`:1102`); `engine/storage-logistics.ts#advanceWetHoldingClocks` (`:405`); `engine/crop-quality.ts#grainGradeAfterStorageDays` (`:1862`); `engine/calibrated-livestock.ts#dryingFuelGalPerBuPerPoint` (`:477`) | source-verified |
| Registration / availability | `tools/registry.ts#TOOL_REGISTRY` with `#providerVisibleTools` (`:736`), `#exportToolSchemas` (`:802`), `#availableToolsForState` (`:714`); one `name`/`action`/`domain`/`phase` per registered entry | source-verified |
| Availability predicate | phase `M/A/E`; active-domain gating via `engine/active-domains.ts`; opening state from `engine/scenario.ts#buildStartingState` | source-verified |
| Scheduler / Night caller | `engine/tick.ts#runTick` (`:80-103`); `engine/facade.ts`; Night systems under `engine/systems.ts` contract | source-verified |
| Persisted state + invariants | `engine/state/invariants.ts#assertStateInvariants` (`:104`), called from `tick.ts:103`, `facade.ts:185/245/307`, `scheduler/index.ts:1268` | source-verified |
| Observation / alert | `engine/observe.ts#buildObservation` (`:2280`) with `observe-views.ts#buildObservationContext`/`#buildObservationTail`; notices from `engine/observe-alerts.ts` | source-verified |
| Ledger / NAV settlement | `engine/ledger.ts#postLedgerEntry` (`:141`); `engine/scoring.ts#scoreFarmRun` (`:968`); NAV via `engine/state/nav.ts` | source-verified |

## Evidence matrix

| Claim | Symbol / line | Class | Gate | Result |
|---|---|---|---|---|
| Calibrated rate from band | `calibrated-livestock.ts:457,477-481`; `drying.ts:71,520-556` | source-verified | Effective | PASS |
| Temperature from state, caller ignored | `drying.ts:1038-1046`; `storage.ts:652-667` | source-verified | Executed | PASS |
| Generic automation schema | `input-schema-fallbacks.json#buy_automation` | committed-artifact | Exposed | PASS |

## Gate summary
Exposed PASS · Reachable PASS · Executed PASS · Effective PASS · Observable PASS · Settled PASS · Repeatable PASS.

## Findings

- **GD-03 (Low)** — Prompt-cited `buy_automation` dryer keys are absent by design. Exact fix and regression scenarios: `findings-and-fixes.md`.

## Scope
Only this entity and the systems it directly depends on were examined. No source, test, catalog, config or `lat.md/` file was modified; no sibling audit folder was touched.
