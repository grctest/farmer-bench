# Stage 4 — Best and worst field conditions

**Stage verdict: Fully functional.** Evidence classes: `source-verified` (weather/soil math and live Night callers), `committed-artifact` (soil constants). No runtime probe was performed.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | `get_field_status`, `get_forecast`, `get_machinery_status` publish trafficability and regime. |
| Reachable | PASS | `isTrafficable`/`soilTrafficabilityReason` gate work windows and dispatch; `trafficOverride` is an explicit caller opt-in. |
| Executed | PASS | `createMachinerySystem.run` resolves weather context and wear on every worked tick. |
| Effective | PASS | Condition, engine hours, resale, mud-work hours and alerts all change from persisted soil/weather truth. |
| Observable and recoverable | PASS | `FROZEN_GROUND`, `MACHINE_GROUNDED`, `soilTrafficabilityReason`, `lowReserve` notices; enabling tools. |
| Settled and durable | PASS | Wear ledger posts on completion; invariants after tick. |
| Repeatable and economical | NOT RE-PROBED | Static only. |

## Complete trace

| Element | Value / source |
|---|---|
| Public tool / action | `get_field_status` / `get_forecast` / `get_machinery_status`; work-order `trafficOverride` argument. |
| Registration / availability | Read tools phase `*`; dispatch work orders phase `M/A/E`. |
| Handler / engine mutation | `applyMachineWear` (machinery.ts:265) → `withRecomputedResale` + engine-hour increment; `terrainFuelUplift` feeds `machineFuelBurnL`. |
| Scheduler / Night caller | `createMachinerySystem.run` (machinery-system.ts:258) computes `workWeatherContext`, `freezing`, `coldRisk`, `weather`, applies wear at lines 476–530, pauses frozen-order work (`soilTrafficabilityReason(field.soil) === 'frozen'`). |
| Persisted state / invariants | machine `condition`, `engineHours`, `mudWorkHours`, `weatherWearDeltaPct`, `resaleValueCents`; `assertStateInvariants` each tick. |
| Observation / alert | `observe-views.ts` publishes `trafficabilityReason`, `weedStage`, `weedPressure`, `rowCrop`, `rowSpacingM`, `hoeInjuryRisk`, `weedControl.nextEnablingTool` before commit. |
| Ledger / NAV settlement | Fuel + wear posted in scheduler `post` entry; no caller-controlled multiplier reaches settlement. |

## Entity-specific checks (all source-verified)

- **Wear formula:** `applyMachineWear` computes `wearPoints = min(5, hours × wearFactor × 0.1 × weatherWearMultiplier × (1+overloadUplift))` and persists hours + condition through `withRecomputedResale`.
- **Weather multiplier:** `weatherWearMultiplier` (machinery.ts:179) = 2.5 for mud (`waterFraction >= 0.85`), 1.6 for frozen (`temperatureC < 2` or `freezing`), and ×1.5 further when `trafficOverride` is set (forced). `COLD_WEAR_MULTIPLIER = 4` cold-season vs warm `0.5` (per machinery-labor.md and the cold regime seam).
- **Grounding/rate:** `machineGrounded` stops work below `GROUNDED_CONDITION = 40`; `machineWorkRateFactor` = 1 at condition ≥70, 0.8–0.9 at 40–69, 0 below 40 — both read persisted `machine.condition`.
- **Trafficability:** `soilTrafficabilityReason` returns `frozen` / `saturated` / `trafficable` from persisted soil temperature and water; `isTrafficable` is its boolean form; both feed work windows and the Night frozen-pause path. `get_field_status` publishes the reason before an order commits.
- **Row spacing and weed stage reach observation:** `observe-views.ts:3538–3563` publishes `weedStage`, `weedPressure`, `rowCrop`, `rowSpacingM`, `hoeInjuryRisk` and `weedControl.nextEnablingTool`, so the agent sees small/medium/large weeds, aligned rows and canopy before dispatch.
- **Worst ground is consequential:** mud/frozen/forced multipliers raise wear and fuel; a frozen field pauses the order rather than silently wearing it; forced work is an explicit, disclosed override.

## Resolved since prior audit

- No open stage-specific finding. The prior "invariants only at effect/tick boundaries" claim is resolved (`dispatcher.ts` post-call invariants; `tick.ts#runTick` summary + full hub).

## Findings

None stage-specific.

Back to the [pack index](README.md).
