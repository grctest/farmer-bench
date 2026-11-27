# Stage 4 — Best and worst field conditions

The persona should read trafficability and residue before committing, get a
dry-stand mulching return, and pay extra wear in mud, frost or forced work.
Wear/fuel multipliers are live; the mulching effect itself is condition-blind.

## Evidence matrix

| Claim | Source symbol / location | Class | Gate |
|---|---|---|---|
| Mud ×2.5, frozen ×1.6, forced ×1.5 (forced multiplies base) | `engine/machinery.ts#MUD_WEAR_MULTIPLIER/#FROZEN_WEAR_MULTIPLIER/#FORCED_WORK_WEAR_MULTIPLIER` (79,81,89), `#weatherWearMultiplier` (95-118) | source-verified | Effective |
| Cold-season wearFactor 2 vs 0.5 in season | `machinery-system.ts:218`; breakdown path 232 | source-verified | Effective |
| Work-order wear also applies `weatherWearMultiplier` | `scheduler/index.ts:1577-1578` | source-verified | Effective |
| Condition bands read from persisted state (1 ≥70; 0.8–0.9 at 40–69; grounded <40) | `machineWorkRateFactor` (machinery.ts:214-221), `machineGrounded` (401-403) | source-verified | Effective |
| `soilTrafficabilityReason` reaches field observation and `get_field_status` | `observe-views.ts:1324`; `tools/registry/observability.ts:269,1153` | source-verified | Observable |
| Non-trafficable ground pauses active orders; `trafficOverride` forces with priced mud fuel/wear | `scheduler/index.ts:552-558,725`; `work-orders.ts#WorkOrderEffectData trafficOverride`; `machinery-system.ts:168-180` | source-verified | Executed / Recoverable |
| `mulch` field effect is a fixed residue ×0.6 regardless of conditions | `crop-operations.ts:1207-1215` | source-verified | Effective — **MUL-008** |
| Immature cover yields no N but is not explicitly refused | `soil.ts#coverCropNitrogenCredit` (892-896); `crop-operations.ts:979-982` | source-verified | Observable (partial) |

## Full trace

- **Public tool/action + exact schema.** `get_field_status` /
  `get_observation` (read-only, phase `*`) expose `trafficabilityReason`,
  `residueKgHa`, `soilNitrateKgHa`, `stoneLoad`, `waterFilledPoreSpace`;
  `start_work_order operation=mulch|terminate_cover` admits `trafficOverride`.
- **Registration / availability predicate.** Read tools are `phase:'*'`;
  work-order tools are `M/A/E`; both are registered once in `TOOL_REGISTRY`.
- **Handler.** `workWeatherContext` (`machinery-system.ts:97-140`) resolves soil
  water fraction, temperature and `soilTrafficabilityReason` from persisted
  field state; the scheduler's `trafficOverrideFor(order)` builds the forced
  context (`scheduler/index.ts:361-...`).
- **Engine mutation.** `applyMachineWear` (`machinery.ts:175-198`) computes
  `min(5, hours × wearFactor × 0.1 × weatherMultiplier)` and persists
  `engineHours`, `condition`, `resaleValueCents`, `mudWorkHours`,
  `weatherWearDeltaPct`. `applyFieldOperationCompletion` is the only mulch
  mutation and it ignores weather except through the already-posted wear/fuel.
- **Scheduler / Night caller.** Wear is posted per progressed order
  (`scheduler/index.ts:1566-1585`) and again for completed machines (1597-1600);
  the Night pass handles cold exposure (stage 9).
- **Persisted state + invariants.** `FieldState.soil`, `residueKgHa`,
  `trafficable`, `stoneLoad` survive ticks; `assertStateInvariants` checks soil
  nutrient mass balance and non-negative bounds (`invariants.ts` soil pass).
- **Observation / alert.** `applyFuelReserveNotices` and `weatherWearDeltaPct`
  are read in `get_machinery_status` (`machinery.ts:285-286`); mud exposure alert
  in `observe-alerts.ts:940-945`.
- **Ledger / NAV settlement.** Mud/frozen fuel uplift enters
  `fuelConsumptionPosting` (`machinery.ts:770-794`) through
  `terrainFuelUplift` (121-140) and posts to `fuel`/`inventory`.
- **Exact symbols:** `weatherWearMultiplier`, `terrainFuelUplift`,
  `applyMachineWear`, `machineWorkRateFactor`, `machineGrounded`,
  `workWeatherContext`, `soilTrafficabilityReason`, `isTrafficable`,
  `applyFieldOperationCompletion`.
- **Evidence class:** source-verified.

## Gate results

Exposed PASS · Reachable PASS · Executed PASS (wear/rate) · Effective PARTIAL
(residue outcome is condition-blind — MUL-008) · Observable PASS · Settled PASS ·
Repeatable PASS.

**Stage verdict: partially functional.** Finding MUL-008. (The best-ground path
itself works: a dry, trafficable cover stand returns N and residue via stage 10.)
