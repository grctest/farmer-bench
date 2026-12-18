# Stage 5: Effect on persisted state

**Stage verdict: Partially functional** - evidence class **source-verified** unless a row says otherwise.

Reasoning basis: fixed seed `entity-irrigation-1`, ruleset `realism_v1`, opening `standard`, horizon 365 days / 1,460 ticks. No runtime probe; runtime behaviour is **not re-probed**.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | Both effects are engine-internal (Night), no tool needed. |
| Reachable | PASS | `applyAutomationEffect('irrigation_controller')` is the `irrigation_controller` case of the Night switch, reached only from `executeAutomationAsset`. |
| Executed | PASS | `autoIrrigationTuning` raises every tracked pivot by `AUTO_IRRIGATION_UNIFORMITY_GAIN = 2` points/night, capped at 100. |
| Effective | PARTIAL | The tuning writes `field.pivotUniformityPct`, which `pivotUniformityFactor` consumes at irrigation settlement and which field observation publishes. The separate `irrigate_run` order writes field water, but on a zoned field it does so without the permit/energy settlement of `applyIrrigateCompletion` (IC-H1). |
| Observable and recoverable | PASS | `AUTOMATION_IRRIGATION_TUNED` or `AUTOMATION_NO_PIVOT` notes; field observation publishes `pivotUniformityPct` and `pivotUniformityFactor`. |
| Settled and durable | PASS | `pivotUniformityPct` is a persisted `FieldState` field, bounded 0..100 by `assertStateInvariants`; zone soil water is persisted on `zoneSoils`. |
| Repeatable and economical | N/A | Stage 12. |

## Trace

### A. Tuning path (asset effect)

1. `runNightAutomations` -> `executeAutomationAsset` -> `applyAutomationEffect(state, 'irrigation_controller', clock, asset.linkedId, seed)`.
2. `src/farmbench/engine/automation-effects.ts#applyAutomationEffect` switch -> `autoIrrigationTuning(state, linkedId)`.
3. `autoIrrigationTuning` selects fields with `pivotUniformityPct !== undefined` (and `field.id === linkedId` when linked); with none it returns `AUTOMATION_NO_PIVOT` and the same state; with all at 100 it returns the same state and no notes; otherwise it writes `pivotUniformityPct = min(100, current + 2)` for each field below 100 and emits `AUTOMATION_IRRIGATION_TUNED`.
4. Downstream read 1: `src/farmbench/engine/water-rights.ts#applyIrrigateCompletion` resolves `uniformityAuthority = resolveIrrigationAuthority(field.pivotUniformityPct, effectData.uniformityPct)`, computes `pivotUniformityFactor`, and multiplies `deliveryFactor = stageWeight * uniformityFactor * setback.efficacyFactor` into effective mm.
5. Downstream read 2: `src/farmbench/engine/observe-alerts.ts#fieldDecisionProjection` publishes `pivotUniformityPct`, `pivotUniformityFactor` and `pivotClogged` as an advisory projection.

### B. Work-order path (rule)

1. `runNightAutomations` creates `WO-AUTO-...` with `operation: 'irrigate_run'` and `effectData.kind: 'irrigate_field'`, `mm: rule.amount ?? 6`, acres = whole field.
2. If activated with a pivot and operator, the scheduler progresses it. At completion `src/farmbench/engine/scheduler/index.ts` checks `deGated && deZoned && order.zones === undefined`.
3. On a zoned field (every opening field carries two zones from `buildOpeningStripZonesForField`), it calls `src/farmbench/engine/crop-zone-commit.ts#applyZoneDECommit` per zone. The `irrigate_run` case adds `mm` to `zoneSoils[zoneId].waterMm` and raises `saturation`, then returns. It never touches `state.water`, never increments `usedMl`, and never posts electricity (IC-H1).
4. On an unzoned field or a zone-scoped order, `applyCropWorkOrderCompletion` -> `src/farmbench/engine/water-rights.ts#applyIrrigateCompletion` enforces the permit and well, adds only pumpable mm, records an `IrrigationEventState`, increments the right's `usedMl`, and posts `utilities`/`cash` for the pumping energy.

Conflating the two effects is a finding, and the code does not conflate them: the tuning message explicitly says the tuning is separate from the `irrigation_timer` work order.

## Entity-specific checks from the prompt

- `applyAutomationEffect('irrigation_controller')` calls `autoIrrigationTuning`: yes.
- `AUTO_IRRIGATION_UNIFORMITY_GAIN = 2` points/night to tracked pivots: yes.
- `AUTOMATION_NO_PIVOT` when none exists: yes.
- `irrigation_timer` emits a `needs_activation` `irrigate_run` order at `triggerPct ?? 40` and `amount ?? 6` mm: yes (`triggerPct` decides whether the order is created; `amount` is the mm).
- Both traced to persisted field water: the tuning reaches effective mm only when uniformity < 85; the work order writes soil water but skips permit/energy settlement on zoned fields.

## Findings

- **IC-H1** - zoned irrigation completion bypasses permit and energy settlement for the automation-created order.
- **IC-M4** - the natural setter of `pivotUniformityPct`, `inspect_pivot`, cannot express its mutating arguments through the provider schema.
