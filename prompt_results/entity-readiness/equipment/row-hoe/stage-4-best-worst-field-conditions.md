# Stage 4 — Best and worst field conditions

**Stage verdict:** Partially functional. All evidence `source-verified`; runtime **not re-probed**. Persona: seed 3 / `standard` / canonical opening / 365-day horizon.

## Evidence matrix

| Claim | Source symbol / location | Evidence class | Gate | Result |
|---|---|---|---|---|
| Mud ×2.5, frozen ×1.6, forced ×1.5 | `engine/machinery.ts#MUD_WEAR_MULTIPLIER:79`, `#FROZEN_WEAR_MULTIPLIER:81`, `#FORCED_WORK_WEAR_MULTIPLIER:89`, `#weatherWearMultiplier:95-118` (mud priority, forced multiply at `:115-116`) | `source-verified` | Effective | Pass — forced mud is 2.5×1.5 = 3.75; live caller `engine/machinery-system.ts:193-203,249` and `engine/scheduler/index.ts:1578` |
| Cold-season wearFactor 2 vs in-season 0.5 | `engine/machinery.ts#COLD_WEAR_MULTIPLIER:83`; `engine/machinery-system.ts:181,218,232,249` | `source-verified` | Effective | Pass — `isFreezingSeason` uses temperature when available, calendar band otherwise (`engine/machinery.ts:939-944`) |
| Persisted-condition rate and grounding | `engine/machinery.ts#machineWorkRateFactor:214-221` (1 ≥70, 0.8–0.9 at 40–69, 0.8 below 40), `#machineGrounded:401-403` (`GROUNDED_CONDITION:332`); callers `engine/scheduler/index.ts:600`, `engine/scheduler/capacity.ts:65,91` | `source-verified` | Effective | Pass for tractor; for the hoe as a bare machine the same math applies but the hoe is not an independent power unit (`RH-005`) |
| `isTrafficable` / `soilTrafficabilityReason` reach the field gate | `engine/soil.ts#soilTrafficabilityReason:462-470`, `#isTrafficable:630-632`; `engine/scheduler/index.ts:552,725`; `engine/machinery-system.ts#workWeatherContext:97-140` | `source-verified` | Reachable / Executed | Pass — frozen (<2 °C) or saturated ground pauses an order unless `trafficOverride`, which prices extra mud wear/fuel |
| Trafficability and weed stage reach observation before commit | `engine/observe-views.ts:1275-1340` (`trafficabilityReason:1324`); `tools/registry/field-work.ts:420-470,590-630` (`verify_field` noisy weeds + advice); `engine/application-constraints.ts#weedStageFromSeedbank:685-693` | `source-verified` | Observable | **Fail** — `buildObservation` publishes no weed stage/seedbank, row spacing or hoe-injury risk; only a noisy `weeds` estimate from `verify_field` (`RH-011`) |
| Condition, row spacing and weed stage at completion | `engine/crop-operations.ts:1051-1090`; `engine/application-constraints.ts#weedToolDecision:714-769` | `source-verified` | Effective | Partial — seedbank stage and crop-id membership are live; conditions during work are not fed back into injury (`RH-012`) |

## Full end-to-end trace

- **Public tool / exact schema:** `start_work_order` with `trafficOverride` (handler `tools/registry-work-orders.ts:189`), `verify_field` (`tools/registry/scheduler.ts:514+`, generated schema includes `rowSpacingM`, `tool`, `fieldId`); `get_field_status` / `get_observation` (read-only). Dispatch validation at `runner/tool-validation.ts#validateToolArgs:39-71`.
- **Registration / availability:** scheduler and field-work entries single-registered (`tools/registry.ts:432-441`), no machinery predicate; provider-visible.
- **Handler:** `createOperationWorkOrder` field lookup and traffic gate `tools/registry-work-orders.ts:192-211`; `verify_field` pest/weed readout `tools/registry/field-work.ts:420-630`.
- **Engine mutation:** condition/hours changed by `engine/machinery-system.ts#createMachinerySystem:159-260` through `applyMachineWear` (`:249`) and by `engine/scheduler/index.ts:1594-1609` for completed orders; no mid-pass condition read at completion.
- **Scheduler / Night caller:** traffic gate at `runScheduler` (`:552,725,1048,1105`); forced-work context `forcedWorkWeatherContext` (`:1195`); Night wear/cold pass at `engine/machinery-system.ts:301-309`.
- **Persisted state + invariants:** `field.trafficable`, `field.soil.waterMm/temperatureC`, `machine.condition`, `machine.mudWorkHours`, `machine.weatherWearDeltaPct`; invariants check condition 0..100 and non-negative money (`engine/state/invariants.ts:896-902`).
- **Observation / alert:** `trafficabilityReason` in field view (`engine/observe-views.ts:1324`); `FUEL_GELLING_RISK` notice (`engine/machinery-system.ts:867-917`) but no `enablingTool` mapping (`engine/observe-alerts.ts:1495-1550`).
- **Ledger / NAV settlement:** forced work prices extra wear into `repairs` and fuel into `fuel` via `postWorkOrderCosts` (`engine/scheduler/index.ts:1212-1246`); NAV reads persisted resale (`engine/scoring.ts:461-462`).
- **Callers / rollback / duplicates / units:** wear is `min(5, hours × wearFactor × 0.1 × multiplier)` (`engine/machinery.ts:175-198`); all multipliers rounded to 4 dp; rejection paths leave state unchanged.
- **Evidence class:** all `source-verified`.

## Finding references

- `RH-011` — observation omits weed/stage/row-spacing/injury (Medium).
- `RH-012` — no canopy timing or skill-sensitive injury (Medium).
- `RH-005` — invented fuel regime blurs implement vs tractor condition effects (High).
