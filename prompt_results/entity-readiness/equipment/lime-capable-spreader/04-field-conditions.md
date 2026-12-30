# Stage 4 — Best and worst field conditions

**Status: Partially functional (source-verified).** Weather, trafficability, pH
and the lime recommendation are all derived from persisted state and disclosed
before booking. The "wasted lime" cases are only partly consequential: pH above
the ceiling is refused, but in-band pH and stale lime only warn, and the spreader
itself does not slow or under-apply on a worn machine (F01/F05).

## What is real

- `weatherWearMultiplier` (`src/farmbench/engine/machinery.ts#weatherWearMultiplier`):
  mud (`waterFraction >= 0.85`) → **×2.5**, frozen (`freezing` or temp < 2 °C) →
  **×1.6**, and `trafficOverride` → **×1.5** on top. Cold-season wear factor is
  `COLD_WEAR_MULTIPLIER = 4` against `0.5` in season
  (`src/farmbench/engine/machinery-system.ts`, `wearFactor`).
- The scheduled dispatch passes the worked field's soil/weather into the machine
  pass (`machineWeatherContext`), and `applyMachineWear` persists the resulting
  condition and `engineHours`, plus `mudWorkHours` / `weatherWearDeltaPct` when
  the multiplier > 1.
- `machineGrounded` (`condition < GROUNDED_CONDITION = 40`) pauses active orders
  at Night (`MACHINE_GROUNDED` notice; `enablingTool: repair_machine`).
  `machineWorkRateFactor` returns 1 at ≥70, 0.8–0.9 in 40–69 and 0 at <40; it is
  read from persisted condition in the scheduler
  (`src/farmbench/engine/scheduler/index.ts`, `productiveHours`).
- `isTrafficable` (`src/farmbench/engine/soil.ts#isTrafficable`) gates frozen
  ground (<2 °C) and ~95% field-capacity wet conditions; the work-window gate
  refuses default untrafficable work and prices `trafficOverride`.
- Disclosure before booking: `buildObservation`
  (`src/farmbench/engine/observe.ts#buildObservation`) merges
  `fieldDecisionProjection` (`observe-alerts.ts`), which publishes field `ph`,
  `limeStale`, `limeAdvice` (ph, targetPh, optimalBand, status
  `acidic|in-band|at-ceiling`, `tonsPerAcre`, `totalTons`, `expectedPhDelta`,
  `enablingTool: 'apply_lime'`) and the P/K/N sufficiency block with `phQuality`.
  `fieldWorkToolEntries`' `apply_lime` response also returns `workingWidthM`,
  `hopperLoads`, `incorporationPlanned` and `expectedPhDelta` before tonnage is
  spent.

## What is only partly consequential

- `createLimeWorkOrder` refuses only `field.soil.ph >= LIME_PH_CEILING` (7.0)
  with `LIME_AGRONOMIC_WINDOW_CLOSED`. An in-band field (6.0–7.0) and a stale
  lime record only append `warnings` (`agronomicWarnings`) — the order still
  books and consumes lime. So the "already sufficient" and "stale lime" worst
  cases are disclosed but not blocked (F03).
- `applyLime` moves pH toward `LIME_NEUTRAL_PH = 6.8` with
  `shift = min(1, tonsPerAcre / 2)`. Applying lime on a field at pH 6.5 or 6.9
  therefore nudges pH toward 6.8 (still in band); on an acidic field it raises pH
  as intended. No in-band guard prevents the low-value application (F06).
- The spreader's own condition is not in the scheduler's `productiveHours`:
  `conditionScalingAttachment` is only computed for `till` and `weed`
  (`src/farmbench/engine/scheduler/index.ts`). A worn spreader does not slow a
  lime pass and, for `fertilize`, `spreaderUniformityOutcome` never reads the
  machine (F05, F01).
- The 12.2 m width only enters the order area rate when the spreader is resolved
  as the capacity row (its catalog row's `working_width_m`); if no spreader is
  bound/configured the width falls back to the requested/default 6 m.

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Exposed | `apply_lime`; `get_field_status`, `get_observation`, `get_soil_status`; `trafficOverride` in work-order tools | source-verified |
| Reachable | `weatherWearMultiplier` live in `machinery-system`; `isTrafficable` + work-window gate | source-verified |
| Executed | `applyMachineWear` persists condition/hours; grounding pauses orders | source-verified |
| Effective | mud/frozen/forced multipliers; pH ceiling refusal; pH `applyLime`; `phQualityFactor` via `nutrient-demand` | source-verified |
| Observable | `limeAdvice`, `limeStale`, `expectedPhDelta`, `MACHINE_GROUNDED`, `FROZEN_GROUND` notices | source-verified |
| Settled | condition persists; pH persists in `field.soil` | source-verified |
| Repeatable | weather driven by seeded `weather` stream per day | source-verified |

## Trace

- `apply_lime` → `createLimeWorkOrder` → `createOperationWorkOrder` → order
  `areaRateAcH` from the spreader's 12.2 m width × 6 kph × 0.8 efficiency.
- Scheduler tick → machine weather context (`waterFraction`, `temperatureC`,
  `trafficOverride`) → fuel uplift (`terrainFuelUplift`), wear
  (`applyMachineWear`), grounding (`machineGrounded`).
- Completion → `applyLimeWorkOrder` (`src/farmbench/engine/crop-operations.ts`)
  → `applyLime` → persisted `field.soil.ph` and `field.lime`.
