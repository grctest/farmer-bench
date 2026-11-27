# Stage 4 — Best and worst field conditions

**Stage verdict:** Functional. All evidence `source-verified`; runtime `not re-probed`.

## Evidence matrix

| Claim | Source symbol / location | Evidence class | Gate | Result |
|---|---|---|---|---|
| Mud ×2.5, frost ×1.6, forced ×1.5 wear multipliers | `engine/machinery.ts#weatherWearMultiplier:95-118` (`MUD_WEAR_MULTIPLIER 2.5` `:79`, `FROZEN_WEAR_MULTIPLIER 1.6` `:81`, `FORCED_WORK_WEAR_MULTIPLIER 1.5` `:89`) | `source-verified` | Effective | Pass — composite multiplier `(muddy?2.5:frozen?1.6:1) × (trafficOverride?1.5:1)`, rounded 1e-4 |
| Cold-season wear factor 2 vs in-season 0.5 | `engine/machinery-system.ts:181,218` (`freezing = isFreezingSeason(day, weather.temperatureC)`; `wearFactor = freezing ? COLD_WEAR_MULTIPLIER : 0.5`); `COLD_WEAR_MULTIPLIER = 2` (`machinery.ts:83`) | `source-verified` | Effective | Pass — live in the per-tick fleet pass |
| Grounding and work-rate read from persisted condition | `engine/machinery.ts#machineGrounded:401-403` (`condition < 40`), `#machineWorkRateFactor:214-221` (≥70→1; 40–69→0.8..0.9); scheduler applies at `engine/scheduler/index.ts:598-602`; gate at `machine-capability.ts:76-85` | `source-verified` | Reachable / Effective | Pass — used 58→0.86 and grounded false; new 100→1 |
| Trafficability, pH and lime recommendation disclosed before booking | `engine/observe.ts#buildObservation` (field `ph` `:563`, `limeStatus`/`limeStale` `:534,564`); `tools/registry/observe.ts#get_field_status:296`; `tools/registry/observability.ts#get_soil_report:978`; `tools/registry/w3-read-tools.ts#recommendLimeTool:219-260`; `engine/soil.ts#isTrafficable` | `source-verified` | Observable | Pass — no hidden state required to decide the pass |
| Untrafficable field pauses unless forced, with priced mud/fuel | `engine/scheduler/index.ts:552-558,725,1048,1105` (`field.trafficable` gate); `trafficOverrideFor:361-365`; `forcedWorkWeatherContext` at `:1563-1565`; `weatherWearMultiplier` at `:1577-1578`; `terrainFuelUplift` `machinery.ts:121-140` | `source-verified` | Executed / Effective | Pass — forced work accrues wear/fuel rather than silently succeeding |
| Stale/high-pH refusal | no refusal exists: `applyLime` (`engine/soil.ts:672-681`) always moves pH toward 6.8, including high-pH fields; staleness is a separate grading factor (`soil-grading.ts#limeStaleStatus:237-299`), not a booking gate | `source-verified` | Effective | Partial — spreading on sufficient/high-pH ground is consequential (pH capped at 8.5) but never explicitly refused; see `LCS-012`, `LCS-015` |

## Full end-to-end trace

- **Public tool / action + exact schema:** `apply_lime` (`M/A/E`, schema admits `fieldId`/`field_id`, `tonsPerAcre`/`rateTonsPerAcre`/`rate_t_ac`, `productId`, `spreaderId`, `zoneId`/`zones`, `trafficOverride`, `incorporationPlanned`); reads `get_field_status`, `get_soil_report`, `recommend_lime` (all `phase:'*'`, read-only).
- **Registration / availability predicate:** `apply_lime` single entry at `field-work.ts:360-370`; reads at `observe.ts:296` / `observability.ts:978` / `w3-read-tools.ts:219`; all provider-visible, no state predicate.
- **Handler:** `createLimeWorkOrder` (`registry-work-order-lime.ts:20-188`) builds a `fertilize` order with `effectData.kind='lime_soil'`; scheduler advance `engine/scheduler/index.ts:540-620`.
- **Engine mutation:** paused order on untrafficable ground (`scheduler/index.ts:552-558`); wear via `applyMachineWear` (`machinery-system.ts:249`) and `postWorkOrderCosts` (`scheduler/index.ts:1579-1585`); pH via `applyLime` (`soil.ts:672-681`) at completion (`crop-completion.ts:1416-1417`).
- **Scheduler / Night caller:** `createSchedulerSystem`/`runScheduler` (`scheduler/index.ts:144-`) runs each phase; `createMachinerySystem` (`machinery-system.ts:144-376`) runs after scheduler in `tick.ts#CANONICAL_SYSTEM_ORDER:26-43`.
- **Persisted state + invariants:** `field.trafficable`, `field.soil.temperatureC`/`waterMm`/`fieldCapacityMm`, `machine.condition`, `order.trafficOverride`, `machine.mudWorkHours`/`weatherWearDeltaPct`; invariants `state/invariants.ts:475-535`, `state/invariants-foundation.ts:743-749`.
- **Observation / alert:** work-order pause reason `field not trafficable` (`scheduler/index.ts:558`), `paused_operator` machine-breakdown/recovery alerts (`observe.ts` per tools.md), `get_field_status` trafficability, `recommend_lime` t/ac.
- **Ledger / NAV settlement:** forced work fuel/wear posted by `postWorkOrderCosts` (`scheduler/index.ts:1212-1253`); lime inventory expensed at completion (`crop-operations.ts:370-389`); pH effect reaches NAV through crop quality, not a direct asset line.
- **Exact source symbols / evidence class:** all `source-verified`; runtime `not re-probed`.
- **Callers / rollback / duplicates / economics:** `weatherWearMultiplier` has live callers in both `applyMachineWear` and scheduler cost posting; `machineWorkRateFactor` live at `scheduler/index.ts:600`; `machineGrounded` live in capacity and activation; no caller-controlled weather flags beyond the explicit `trafficOverride` opt-in.

## Finding references

- `LCS-012` — staleness threshold exceeds one horizon (Medium, historical `H-58-1`).
- `LCS-015` — `incorporationPlanned` defaults to full credit (Medium).
