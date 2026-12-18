# Stage 4 — Best and worst field conditions (trafficability, mud, frost, wear)

**Stage verdict: Fully functional.** Evidence: source-verified. No runtime probe.

Best practice (fresh lime, acidic trafficable field inside the sufficiency band, time to react) and worst practice (mud, frost, forced order, stale/sufficient field) are both represented: wear multipliers ×2.5 mud / ×1.6 frozen / ×1.5 forced; cold-season `wearFactor 4` vs 0.5 in season; grounding and work-rate read from persisted condition; trafficability, soil pH and the lime recommendation disclosed by `buildObservation` before booking. Sufficiency/staleness are only warnings (LIME-02, tracked in Stage 10).

## Evidence matrix

| Gate | Verdict | Primary source symbol | Evidence class | Note |
|---|---|---|---|---|
| Exposed | Pass | `CreateOperationWorkOrder` `trafficOverride`; `tools/registry/field-work.ts#apply_lime` schema | source-verified | Forced-work flag admitted; refusal codes registered. |
| Reachable | Pass | `registry-work-orders.ts#createOperationWorkOrder` workWindowGate (1058–1074) | source-verified | `isTrafficable(field.soil) || trafficOverride`; lightning/smoke/trafficability codes with enabling tools. |
| Executed | Pass | `engine/machinery-system.ts#createMachinerySystem` wear pass (438–440, 360–373) | source-verified | `weatherWearMultiplier`, `COLD_WEAR_MULTIPLIER`, cold risk on live tick. |
| Effective | Pass | `engine/machinery.ts#applyMachineWear`/`#machineWorkRateFactor`/`#machineGrounded` | source-verified | Condition/hours persisted; work rate 1.0 ≥70, 0.8–0.9 at 40–69, 0 grounded <40. |
| Observable/recoverable | Pass | `engine/observe.ts#FieldObservation` (ph, limeStale, limeAdvice); `observe-alerts.ts#fieldDecisionProjection` (3506–3539) | source-verified | pH, band status, tons/ac, expected pH step and `enablingTool: 'apply_lime'` before booking. |
| Settled/durable | Pass | `applyMachineWear` → `withRecomputedResale`; `applyLimeWorkOrder` soil write (Stage 10) | source-verified | Wear and pH survive ticks; resale recomputed from stable basis. |
| Repeatable/economical | Pass (technical) | `isFreezingSeason`, `soilTrafficabilityReason` | source-verified | Weather-driven, not caller-driven; economic result not claimed. |

## Complete trace

- **Public tool/action + exact schema.** `apply_lime` (field_work, `lime`, `M/A/E`) with `fieldId`, `tonsPerAcre`/aliases, `spreaderId`, `acres`, `incorporationPlanned`, zone keys; `trafficOverride` flows through `createOperationWorkOrder` into the order. `manage_work_windows` and `get_field_status` provide the enabling reads.
- **Registration and availability.** As Stages 1–3; `apply_lime` is a provider-visible field_work entry at order 16.5 with a closed hand-written schema via `schemaWithExtraArgs`.
- **Handler.** `createLimeWorkOrder` validates rate/acres, inventory, spreader kit and pH ceiling (Stage 3); `createOperationWorkOrder` checks field work windows with `isTrafficable(field.soil) || trafficOverride` and returns `WORK_WINDOW_*`/`TRAFFICABILITY` codes with `enablingTool`.
- **Engine mutation.** `engine/machinery.ts#weatherWearMultiplier` (179–202): mud 2.5, frozen 1.6, forced ×1.5, rounded to 4 dp; `#terrainFuelUplift` (205–224): 0.15 mud / 0.05 frozen / 0.10 forced; `engine/machinery-system.ts` wear factor `(freezing ? COLD_WEAR_MULTIPLIER : 0.5) × (1 + fuelQualityUpliftPct)` at 438–440; `#machineWorkRateFactor` 375–382; `#machineGrounded` 722–724; `soil.ts#isTrafficable` 684–686; `soil.ts#phQualityFactor` 754–763 (band 6.0–7.0).
- **Scheduler/Night caller.** `machinery-system.ts` freezes-aware pause of frozen orders (275–304), weather context via `workWeatherContext`, breakdown roll with `coldRisk`, wear on the worked pass; `scheduler/index.ts` re-validates trafficability and capability each tick (1044, 1249).
- **Persisted state and invariants.** `machine.condition`, `engineHours`, `mudWorkHours`, `weatherWearDeltaPct`, `appliedWearMultiplier`, `coldStartRiskPct`; `field.soil` pH; `assertStateInvariants` post-invoke.
- **Observation/alert.** `get_machinery_status` reports `grounded`, `freezing`, `weatherWearDeltaPct`, `mudWorkHours`, `coldStartRiskPct`, `setupHint`; `get_observation` field cards carry `ph`, `limeStale`, `limeAdvice`, `trafficableAsOf`, work-window alerts (`LIGHTNING_WINDOW`, `SMOKE_RESTRICTED`, `TRAFFICABILITY`).
- **Ledger/NAV settlement.** Forced work prices extra mud wear/fuel into the order; `applyMachineWear` → `withRecomputedResale`; lime inventory/expense at completion (Stage 6/10).
- **Exact source symbols.** `src/farmbench/engine/machinery.ts#weatherWearMultiplier`, `#terrainFuelUplift`, `#machineWorkRateFactor`, `#machineGrounded`; `src/farmbench/engine/machinery-system.ts#createMachinerySystem` (275–440); `src/farmbench/engine/soil.ts#isTrafficable`, `#soilTrafficabilityReason`, `#phQualityFactor`; `src/farmbench/tools/registry-work-orders.ts#createOperationWorkOrder` (1058–1074); `src/farmbench/engine/observe-alerts.ts#fieldDecisionProjection` (3506–3539).
- **Evidence class.** source-verified.

## Findings / resolved

- No open finding unique to this stage; LIME-02 (sufficiency/staleness advisory) is tracked in Stage 10 / `findings-and-fixes.md`.
- Resolved: pre-consumption pH/width disclosure — see `findings-and-fixes.md` "Resolved since prior audit".

Back to the [pack index](README.md).
