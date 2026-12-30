# Stage 4 — Night execution and the advisory trap

**Stage result: Partially functional (source-verified).** The Night loop is wired (`runNightAutomations` is called by the scheduler only at Night), runs the controller only when a serviced, powered controller is bound, wears it on real work, and logs execution. The `irrigation_timer` branch deliberately executes without requiring a controller and never emits `no_execution_seam`; that is documented in `lat.md/scheduler.md` (see IC-04).

## Evidence matrix

| Check | Evidence class | Source | Result |
|---|---|---|---|
| `runNightAutomations` called at Night by the scheduler system | source-verified | `src/farmbench/engine/scheduler/index.ts:2324-2331` | Pass |
| Default seed `'farmbench'` | source-verified | `src/farmbench/engine/automation.ts:565-570`; scheduler passes `context.seed` when present | Pass |
| Enabled rule loop only; disabled rules skipped | source-verified | `automation.ts:583` | Pass |
| `irrigation_timer` controller resolved through `assetForRule` (serviced assets only, `conditionPct > 0`) | source-verified | `automation.ts:587-593`; `automation-assets.ts:356-379` | Pass |
| Controller effect executes only when `powerAvailable && automationLoadWithinBackup` | source-verified | `automation.ts:594-605` | Pass |
| Each asset executes at most once per Night (`wornAssets` set) | source-verified | `automation.ts:583-584,598,816` | Pass |
| Non-irrigation rule with no serviced asset records `no_execution_seam` and `AUTOMATION_RULE_ADVISORY` naming `buy_automation`/`service_automation` | source-verified | `automation.ts:770-808` | Pass |
| `irrigation_timer` with no controller: no `no_execution_seam`, still creates a proposed water order | source-verified | `automation.ts:565-759` | **Documented divergence — IC-04** |
| Threshold default 40, amount default 6 mm | source-verified | `automation.ts:619,720` | Pass |
| Moisture threshold computed from persisted soil (`waterStress`) | source-verified | `automation.ts:620`; `soil.ts:673-680` | Pass |
| Pending-order dedupe and stale-proposal cancel (21-day threshold) | source-verified | `automation.ts:630-699` | Pass |
| Work order created (`WO-AUTO-<rule>-<year>-<day>`) with `effectData: { kind:'irrigate_field', mm }` | source-verified | `automation.ts:712-721` | Pass |
| Auto-activation only when opt-in `autoActivateIrrigationEnabled` is true and a pivot + operator are free | source-verified | `automation.ts:722-738`; `run-config.ts:336-340` | Pass (default false → needs_activation) |
| Execution log persisted to `extendedSystems.lastAutomationNight` | source-verified | `automation.ts:899-909` | Pass |
| Power-unavailable execution and notice | source-verified | `automation.ts:656-682` | Pass; notice lacks structured tool (IC-07) |
| Control Night with no rules/assets leaves automation state unchanged | source-verified | `automation.ts:570-583`; `advancePowerNight` no power seam returns state | Pass (source-only; other Night systems may mutate unrelated seams) |

## Trace

1. `runTick` advances the clock (`tick.ts:83-104`); when the phase becomes `night`, `createSchedulerSystem` runs `runNightAutomations(state, completedClock, seed)` (`scheduler/index.ts:2324-2331`).
2. `runNightAutomations` (`automation.ts:565-914`) runs infrastructure/drainage/waste/maintenance/labour passes, then iterates enabled rules.
3. For `rule.kind === 'irrigation_timer'`:
   - `controller = assetForRule(next, rule.kind, rule.fieldId, rule.assetId)` → an `irrigation_controller` with `conditionPct > 0`;
   - if present, serviced and powered (`powerAvailable(next) && automationLoadWithinBackup(next)`), `executeAutomationAsset(next, controller, clock, seed)` runs `autoIrrigationTuning` (+2 uniformity on tracked pivots), emits `AUTOMATION_IRRIGATION_TUNED`, and wears the asset by 1 via `useAutomationAsset`;
   - then, regardless of controller presence, the branch resolves `field`, computes `moisturePct = (1 - waterStress(field.soil)) * 100`, skips if `moisturePct >= (rule.triggerPct ?? 40)`, cancels stale proposed orders (>21 days), refuses when `!powerAvailable(next)` with an `IRRIGATION_POWER_UNAVAILABLE` notice, skips when a proposed/queued/active order exists, otherwise creates a proposed `irrigate_run` order at `mm = rule.amount ?? 6` and records an execution with `reason: 'needs_activation: …'`, `enablingTool: 'activate_work_order'`, `activationTargetId`, `fieldId`;
   - if the durable opt-in `autoActivateIrrigationEnabled` is true, a free `irrigation_pivot` machine and qualified operator are bound and the order is activated in the same Night.
4. `lastAutomationNight` records the execution rows; the scheduler also appends one `AUTOMATION_EXECUTED` notice per row (`scheduler/index.ts:2333-2346`).
5. `advancePowerNight` runs after rules so the reported night sees the outage and fuel burn.

## Findings

- **IC-04 (Low):** `irrigation_timer` is not governed by the generic `no_execution_seam` advisory; it is a live rule-only water seam (consistent with the design doc).
- **IC-07 (Low):** the power-unavailable notice/execution for the irrigation branch carries no structured `enablingTool`.
- **IC-05 (Medium):** the status tool does not expose `lastAutomationNight`; the agent must use `get_power_status` or the observation to see last run.

## Regression scenarios

- **Positive:** with a bound, serviced controller and a 40-acre field at moisture below 40%, a Night with the grid up runs the tuning effect (+2) and appends a proposed `irrigate_run` work order at 6 mm with an `activate_work_order` enabling hint.
- **Negative:** (a) the same rule with `report_grid_outage` active and no usable generator records `power_unavailable`, emits `IRRIGATION_POWER_UNAVAILABLE`, and adds no work order; (b) moisture above the threshold records `above_threshold` and adds no order; (c) with the rule disabled, no executions and no asset wear.
