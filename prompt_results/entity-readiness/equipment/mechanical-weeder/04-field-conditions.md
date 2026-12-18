# Stage 4 — Best and worst field conditions (trafficability, mud, frost, wear, rate)

**Stage verdict: Fully functional.** **Evidence class: source-verified.** No runtime probe was performed.

**Run frame:** seed `'MW-AUDIT-7'`, `standard`, default opening, 365-day horizon. Runtime not re-probed.

## Evidence matrix

| Gate | Status | Evidence (file / symbol / literal) | Class |
|---|---|---|---|
| Mud ×2.5 / frozen ×1.6 / forced ×1.5 | Pass | `weatherWearMultiplier` (`engine/machinery.ts#weatherWearMultiplier` lines 179–202): `MUD_WEAR_MULTIPLIER = 2.5`, `FROZEN_WEAR_MULTIPLIER = 1.6`, `FORCED_WORK_WEAR_MULTIPLIER = 1.5`, combined multiplicatively | source-verified |
| Cold-season wearFactor 4 vs 0.5 in season | Pass | `COLD_WEAR_MULTIPLIER = 4` (line 167) used live as `(freezing ? 4 : 0.5)` in `machinery-system.ts` lines 438–439 | source-verified |
| `machineWorkRateFactor`: 1 ≥70, 0.8–0.9 at 40–69, 0 <40 | Pass | `engine/machinery.ts#machineWorkRateFactor` lines 375–382; `GROUNDED_CONDITION = 40` (line 651); `machineGrounded` line 722 | source-verified |
| Persisted condition drives rate/grounding | Pass | `applyMachineWear` writes condition through `withRecomputedResale`; rate/ground helpers read `machine.condition` | source-verified |
| Trafficability + weed pressure reach observation before commit | Pass | `engine/observe.ts#FieldObservation` carries `trafficabilityReason`, `weedStage`, `weedPressure`, `rowCrop`, `rowSpacingM`, `hoeInjuryRisk`, `weedControl` (lines 1169–1179); `engine/soil.ts#isTrafficable`, `#soilTrafficabilityReason`; `observe-alerts.ts#fieldDecisionProjection` | source-verified |
| Non-trafficable ground refused | Pass | `workWindowGateForOrder(..., isTrafficable(field.soil) || trafficOverride)` returns coded refusal with enabling tool (`tools/registry-work-orders.ts` lines 1058–1074); trafficOverride continues with priced mud wear/fuel (`machinery-system.ts#workWeatherContext`) | source-verified |
| Best ground is weed-emerging + dry enough to kill | Pass | `weedToolDecision` small/medium stage efficacy (`application-constraints.ts#weedToolDecision` lines 912–960); `mechanicalSeedbankAfter` reduces seedbank on success and raises it on failed passes (lines 1072–1084) — cultivation kills rather than transplants only when allowed | source-verified |

## Complete trace

- **Public tool/action + exact schema.** `get_observation` / `get_field_status` (phase `*`, read-only) publish the condition block; `create_work_order` accepts `trafficOverride` echo; `manage_work_windows` (`enable`/`read`) exposes the cached window.
- **Registration/availability predicate.** Read tools available in all phases (`isToolAvailableInPhase`); `create_work_order` gated by phase `M/A/E`.
- **Handler.** `workWeatherContext` (`machinery-system.ts` line 159) derives `waterFraction`, `temperatureC`, `trafficabilityReason`, `freezing`, `trafficOverride` from persisted soil + weather; `weatherWearMultiplier` and `terrainFuelUplift` consume it.
- **Engine mutation.** `applyMachineWear` stamps condition, `mudWorkHours`, `weatherWearDeltaPct` via `withRecomputedResale` (`machinery.ts` lines 265–295); frozen-after-order orders are paused rather than worn harder (`machinery-system.ts` lines 275–304, 335–343).
- **Scheduler/Night caller.** `createMachinerySystem` wear pass runs every tick; Night freeze/lay-up/cold passes at lines 672–683.
- **Persisted state & invariants.** Field `soil` (waterMm, temperatureC, compaction), `field.weedSeedbank`; machine `condition`, `mudWorkHours`, `layUp*`. `assertFieldChemicalState` bounds weedSeedbank 0..1 (`state/invariants.ts`); `assertStateInvariants` on every tick.
- **Observation/alert.** `TRAFFICABILITY` / `WORK_WINDOW_CLOSED` with enabling tool (`work-windows.ts#workWindowGate`); `WEED_PRESSURE_BELOW_THRESHOLD` on clean fields; cold-exposure and low-reserve notices.
- **Ledger/NAV settlement.** Mud/frozen/forced wear changes condition → `withRecomputedResale` recomputes resale → NAV bucket; no separate cash line for weather itself; extra fuel posts through work-order fuel (`scheduler/index.ts#postWorkOrderCosts`).
- **Exact source symbols.** `machinery.ts#weatherWearMultiplier`, `#terrainFuelUplift`, `#applyMachineWear`, `#machineWorkRateFactor`, `#machineGrounded`, `#GROUNDED_CONDITION`, `#COLD_WEAR_MULTIPLIER`; `machinery-system.ts#workWeatherContext`, `#createMachinerySystem`; `soil.ts#isTrafficable`, `#soilTrafficabilityReason`; `observe.ts#FieldObservation`; `application-constraints.ts#weedToolDecision`, `#mechanicalSeedbankAfter`.

## Findings for this stage

None. All weather/condition gates are live callers over persisted state.

Back to [index](README.md).
