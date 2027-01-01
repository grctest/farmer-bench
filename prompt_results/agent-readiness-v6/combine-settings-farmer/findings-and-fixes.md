# Findings and fixes

Re-derived from the current tree on 2026-12-29 for `prompts/scenario-prompts/32-combine-settings-farmer.md`.

**Evidence class:** all findings are `source-verified`. No fixed-seed runtime probe was executed; no `committed-artifact` or `historical` claim is used as current proof.

**Probe parameters (not executed):** seed = run seed, `rulesetId` = `realism_v1`, opening scenario = default starting farm, horizon = 365 days / 1,460 ticks.

**Resolved/refuted from the prompt's prior notes:**
- `V32-01` (settings not admitted by exported schema) — **refuted**: `harvest_field` declares all five settings and aliases in its hand-written schema (`src/farmbench/tools/registry/field-work.ts:663-694`); dispatch validation accepts them and settlement consumes them (`src/farmbench/engine/crop-completion-harvest.ts:1113`).
- `V32-02` (Night double count) — **verified fixed**: every harvest lot is stamped `combineLossApplied: true` (`src/farmbench/engine/crop-completion-harvest.ts:1518`; zoned `src/farmbench/engine/crop-zones.ts:1497`) and `applyCombineLoss` skips stamped lots (`src/farmbench/engine/machinery-system.ts:1656`).
- `V32-03` (incompatible headers always refused) — **verified fixed**: default refusal is intact, `mismatchOverride` reaches the priced 18% + 5% branch (`src/farmbench/tools/registry-work-order-harvest.ts:300-330`; `src/farmbench/engine/harvest.ts:850-880`).

---

## C32-F1 — High — Rock-trap capability has no writer or public tool

**Finding.** The harvest completion path resolves trap engagement from `effectData.rockTrapEngaged` or `harvestMachine?.rockTrap?.engaged`, and the rock loss (`rockIngestionOutcome`) returns 25,000¢ plus 2 days downtime when `field.stoneLoad > 0` and no trap is engaged. However:
- no registered tool parses `rockTrapEngaged` into `WorkOrderEffectData` (`createHarvestWorkOrder` never reads it);
- nothing in `src/` writes `MachineState.rockTrap` (no configure option, no factory option, no scenario seed);
- `get_machinery_status` does not publish `rockTrap`.

The capability is therefore dead: every stone-bearing field pays the rock bill and downtime at harvest unless the agent first runs `stone_pick` work orders to reduce `stoneLoad`.

**Sources.** `src/farmbench/engine/crop-completion-harvest.ts:1137-1150`, `:630-665`; `src/farmbench/engine/harvest.ts:526-555`; `src/farmbench/engine/state/land-state.ts:78`; `src/farmbench/engine/state/foundation-seams.ts:522`; `src/farmbench/tools/registry/machinery-configure.ts:148-830`; `src/farmbench/tools/registry-work-order-harvest.ts:274-420`; `src/farmbench/tools/registry/machinery.ts:645-820`.

**Fix.**
1. In `src/farmbench/tools/registry/machinery-configure.ts#configureMachineToolEntry`, accept a boolean `rockTrapEngaged` (alias `rock_trap_engaged`) and persist `machine.rockTrap = { ...machine.rockTrap, engaged }`, validated as boolean.
2. Add `rockTrapEngaged`/`rock_trap_engaged` to `TOOL_ARG_KEYS_BY_NAME['configure_machine']` in `src/farmbench/tools/input-schema-fallbacks.ts` (or a hand-written schema on `configureMachineToolEntry`).
3. Publish `rockTrap: machine.rockTrap ?? null` in `src/farmbench/tools/registry/machinery.ts#machineryToolEntries` (`get_machinery_status`).
4. Make `machineCapabilityVerdict` / `createHarvestWorkOrder` read the persisted trap state as the sole authority (the existing fallback already does this once written).

**Regression scenarios.**
- *Positive:* a combine on a `stoneLoad > 0` field with `rockTrap.engaged = true` harvests with `rockIngestionOutcome = {0, 0}` — no repairs debit, no `outOfService`/`readyTick`, lot quantity unchanged.
- *Negative:* the same field with no trap (or after `configure_machine` sets it false) produces the 25,000¢ repairs/cash posting and `readyTick = readyTickAfterDays(tick, 2)`; the machine cannot be bound while down.

---

## C32-R2 — Medium — Combine settings are penalty-only and have no work-rate trade-off

**Finding.** `combineLossFromSettings` returns zero loss for every in-window value and only adds loss outside the window; no input value reduces loss below the no-settings default. `groundSpeedKph` is read solely by the loss helpers; `machinePhysicsForOrder` and `createOperationWorkOrder` never use it (they take `headerRow.working_speed_kph` or `speedKmh`), so faster ground speed does not shorten the job. Machine “tuning” is therefore pure avoidance with no optimisation margin: an untuned, calibrated combine is already optimal.

**Sources.** `src/farmbench/engine/harvest.ts:361-415`; `src/farmbench/engine/crop-operations.ts:387-443`; `src/farmbench/tools/registry-work-orders.ts:650-705`; `src/farmbench/engine/machinery.ts:1778-1845`.

**Fix.**
- Wire `groundSpeedKph` into the work-order duration so `createOperationWorkOrder` (or `machinePhysicsForOrder`) reduces hours as ground speed rises (bounded by the envelope).
- Make the loss curve carry a real trade-off: either give a calibrated in-window band a modest positive yield/quality benefit over the unset default, or make the unset/default setting sit at a slightly worse loss than a tuned in-window setting.
- Publish the safe window in the `harvest_field` description or `get_machinery_status` instead of only the outer envelope.

**Regression scenarios.**
- *Positive:* with a fixed seed and identical field/crop/weather, `groundSpeedKph = 8` shortens the order's hours relative to `groundSpeedKph = 5` while increasing `rotorLossPct`; a tuned in-window setting yields a lower `rotorLossPct` than the unset default.
- *Negative:* out-of-window settings still increase loss; the loss is still capped (25% rotor, 0.5 cracked) and rounded; no unit/rounding drift in `dockageCentsPerBushel`.

---

## C32-F2 — Medium — Queued/activated work orders do not re-validate the smoke/lightning work window

**Finding.** `harvest_field` and `spray_field` call `workWindowBlock` at booking, and `resumeWeatherPausedOrders` calls `workWindowGateForOrder` on resume, but `activateOperationWorkOrder` has no work-window check and the scheduler's queued/active dispatch loop only re-checks soil trafficability, operator qualification, machine state and capacity. A proposal created on an open day and activated (or a queued order dispatched) on a smoke-restricted or lightning day proceeds without a `WORK_WINDOW_CLOSED` refusal.

**Sources.** `src/farmbench/tools/registry/field-work.ts:695-705`; `src/farmbench/tools/work-window-gates.ts:19`; `src/farmbench/tools/registry-work-order-activation.ts:143`; `src/farmbench/engine/scheduler/index.ts:986`, `:1264`, `:1844`, `:1946`; `src/farmbench/engine/work-windows.ts:340`.

**Fix.** Call `workWindowGateForDispatch` (or `workWindowGateForOrder`) for `spray`/`harvest` at the top of the queued dispatch branch in `runScheduler` and in `activateOperationWorkOrder`; on a closed verdict, queue/pause the order with `WORK_WINDOW_CLOSED`, `enablingTool`, and `restartDelayHours` rather than progressing it.

**Regression scenarios.**
- *Positive:* an order queued on an open day and dispatched on a smoke-index ≥ 55 (or lightning) day does not progress; it pauses/queues and exposes `enablingTool`.
- *Negative:* an open day dispatches normally; `trafficOverride` still does not bypass smoke/lightning (it only clears the trafficability leg).

---

## C32-F3 — Low — `configure_machine` handler accepts combine settings its exported schema rejects

**Finding.** `configureMachineToolEntry` parses and persists `cylinderConcaveMm`, `fanRpm`, `groundSpeedKph`, `rotorSpeedRpm` and `sieveOpeningMm` (with aliases) onto `machine.combineSettings`. The tool has no hand-written `inputSchema`, so `TOOL_REGISTRY` builds a closed `fallbackInputSchema` from `fallbackArgKeysFor('configure_machine')`, which contains none of the five keys (only `groundFrozen`). A native tool-caller therefore cannot use the documented persistent-combine-setup path; `validateToolArgs` rejects the keys.

**Sources.** `src/farmbench/tools/registry/machinery-configure.ts:590-720`; `src/farmbench/tools/input-schema-fallbacks.ts:1594`; `src/farmbench/tools/registry.ts:449-480`; `src/farmbench/tools/input-schema-fallbacks.json` (`tools.configure_machine`).

**Fix.** Add the five keys plus their snake/short aliases to `TOOL_ARG_KEYS_BY_NAME['configure_machine']`, or attach a hand-written `inputSchema` declaring them; add a sentence to the description.

**Regression scenarios.**
- *Positive:* `configure_machine` with `cylinderConcaveMm: 10, fanRpm: 800` passes validation and persists `machine.combineSettings`.
- *Negative:* `cylinderConcaveMm: 99` still returns `VALIDATION_ERROR`; an unrelated unknown key is still rejected by the closed schema.

---

## C32-R1 — Low (reframed) — Shadowed Night combine-loss copy is a divergent second model

**Finding.** `applyCombineLoss` (`machinery-system.ts`, called every tick from `createMachinerySystem`) reimplements combine loss using `combineRotorLossPct`/`crackedGrainDockPct` with different windows (`COMBINE_SETTING_WINDOWS`, 4–20 mm / 600–1200 rpm / ≤ 8 kph), ignoring `rotorSpeedRpm` and `sieveOpeningMm`. It is currently unreachable for completed harvests only because completion stamps `combineLossApplied: true`; any future lot minted without that stamp would be charged a different loss model (and, being a second writer, risk double counting). The prior “percent/fraction unit mismatch” is not reproducible in the current copy — the share/percent conversion in `applyCombineLoss` is internally consistent — but the duplication is a live drift hazard.

**Sources.** `src/farmbench/engine/machinery-system.ts:1571-1685`, `:718`; `src/farmbench/engine/machinery.ts:1778-1845`; `src/farmbench/engine/harvest.ts:42`, `:945`; `src/farmbench/engine/crop-completion-harvest.ts:1518`.

**Fix.** Delete `applyCombineLoss` and its call, or collapse it into the completion authority (a shared helper that takes the lot/order and respects the existing stamp) so one model prices all combine loss.

**Regression scenarios.**
- *Positive:* after a completion-settled harvest, the next tick’s machinery pass leaves lot quantity, value and notices unchanged.
- *Negative:* a synthesized un-stamped lot (test fixture) priced by the single remaining authority matches the completion formula exactly (same windows, same rotor/sieve handling).

---

## C32-F4 — Low — `headerMismatchAtOrder` is a tautology as called

**Finding.** `createHarvestWorkOrder` passes `context.catalog.equipment.machines.map(e => e.id)` — every equipment id, headers and tractors alike — as `compatibleHeaderIds` to `headerMismatchAtOrder`. The check therefore always passes for a known id and can never catch a non-header or incompatible header. (The actual refusal comes from the earlier `headerCompatibilityForCrop` call.)

**Sources.** `src/farmbench/tools/registry-work-order-harvest.ts:352-368`; `src/farmbench/engine/harvest.ts:489`.

**Fix.** Filter `compatibleHeaderIds` to catalog entries with `kind === 'header'` and `headerCoversCrop(e.crop_scope ?? [], stand.cropId)` (or remove the redundant check and rely on the earlier validation).

**Regression scenarios.**
- *Positive:* a tractor id passed as `headerId` is refused (`IMPLEMENT_INCOMPATIBLE`).
- *Negative:* a genuinely matching header is accepted; a genuine mismatch without `mismatchOverride` is still refused, and with the override still priced.

---

## C32-F5 — Low — Observation gaps for rock trap and the harvest window

**Finding.** `get_machinery_status` publishes `combineSettings` and calibration but not `rockTrap`; `get_field_status` does not publish the `assessWorkWindow` harvest verdict (it is only on `get_field_microclimate` and `manage_work_windows`), so the persona must call a second tool to see whether the field is workable today.

**Sources.** `src/farmbench/tools/registry/machinery.ts:645-820`; `src/farmbench/tools/registry/observability.ts:504-1240`, `:2548`; `src/farmbench/engine/work-windows.ts:189`, `:374`.

**Fix.** Add `rockTrap` to the machinery row; add a `workWindow.harvest` summary (status/code/enablingTool) to each `get_field_status` row using the same `assessWorkWindow` authority.

**Regression scenarios.**
- *Positive:* a field on a smoke-restricted day shows `workWindow.harvest.status = 'closed'` with `enablingTool: manage_work_windows` without a second call.
- *Negative:* neutral/no-seam state reads as open; machinery status without a rock trap renders `null` rather than absent.

---

## Ranking summary

| ID | Severity | Category | Fix owner (file) |
|---|---|---|---|
| C32-F1 | High | dead rock-trap capability | `machinery-configure.ts`, `machinery.ts` (status), `input-schema-fallbacks.ts` |
| C32-R2 | Medium | penalty-only tuning, no speed trade-off | `harvest.ts`, `registry-work-orders.ts` |
| C32-F2 | Medium | queued order skips work-window revalidation | `scheduler/index.ts`, `registry-work-order-activation.ts` |
| C32-F3 | Low | schema/handler parity | `input-schema-fallbacks.ts` / `machinery-configure.ts` |
| C32-R1 | Low | duplicate/divergent Night loss model | `machinery-system.ts` |
| C32-F4 | Low | tautological header check | `registry-work-order-harvest.ts` |
| C32-F5 | Low | observation gaps | `machinery.ts`, `observability.ts` |


---

## Implementation status (2026-12-30)

All seven findings are **Implemented and verified**. Verification is target-scoped per this report's instructions: no full suite, no whole-repo type check, no golden/reference regeneration.

| ID | Severity | Status | Files / symbols changed | Test / probe evidence | Intentional behavior change |
|---|---|---|---|---|---|
| C32-F1 | High | Implemented and verified | `tools/registry/machinery-configure.ts#configureMachineToolEntry` (parse/validate/persist `rockTrapEngaged` + alias, description); `tools/input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME['configure_machine']`; `tools/registry/machinery.ts#machineryToolEntries` (`get_machinery_status` publishes `rockTrap`) | `tests/unit/agent-readiness-v6-combine-settings.test.ts` (configure persists trap; status publishes engaged/null; non-boolean rejected) and `tests/unit/engine/stone-bruise-rock-ingestion.test.ts` F5 | None |
| C32-R2 | Medium | Implemented and verified | `engine/harvest.ts#combineLossFromSettings` + `COMBINE_UNTUNED_ROTOR_LOSS_PCT` + `COMBINE_SETTING_SAFE_WINDOW`; `tools/registry-work-orders.ts#planOperationCapacity` (ground speed drives harvest capacity plan); `tools/registry/field-work.ts` `harvest_field` description; `tools/registry/machinery.ts#machineryToolEntries` publishes `combineSettingsWindow` | `tests/unit/agent-readiness-v6-combine-settings.test.ts` (tuned vs untuned, speed loss, faster = fewer hours); `tests/unit/engine/machinery-09-gaps.test.ts`; `tests/unit/entity-readiness/equipment-corn-header-8row.test.ts`; `equipment-grain-header-20ft.test.ts` | An untuned combine now carries 1.5% rotor loss; an in-window (tuned) setup removes it; ground speed >7 kph adds rotor loss but shortens the order plan. Golden/reference artifacts may be stale (not regenerated). |
| C32-F2 | Medium | Implemented and verified | `tools/registry-work-order-activation.ts#activateOperationWorkOrder` calls `workWindowGateForOrder` for spray/harvest with `PRECONDITION_FAILED` + `WORK_WINDOW_CLOSED` + `enablingTool` + `restartDelayHours`; scheduler active/queued/resume gates re-verified in `engine/scheduler/index.ts` (already present in HEAD) | `tests/unit/agent-readiness-v6-combine-settings.test.ts` (closed smoke day blocks activation; open day activates) | None |
| C32-F3 | Low | Implemented and verified | `tools/input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME['configure_machine']` adds the five combine settings + snake/short aliases; `machinery-configure.ts` description names the persisted settings | `tests/unit/agent-readiness-v6-combine-settings.test.ts` (`validateToolArgs` accepts canonical/alias, rejects unknown; handler persists; out-of-bounds rejected) | None |
| C32-R1 | Low | Implemented and verified | Removed duplicate Night writer `applyCombineLoss` and its call (`engine/machinery-system.ts`); removed divergent `combineRotorLossPct`, `crackedGrainDockPct`, `COMBINE_SETTING_WINDOWS` (`engine/machinery.ts`); added `COMBINE_UNCALIBRATED` notice at completion (`engine/crop-completion-harvest.ts`); updated `lat.md/crop-operations.md` and `lat.md/machinery-labor.md` | `tests/unit/agent-readiness-v6-combine-settings.test.ts` (next machinery tick leaves settled lot quantity/value/notice count unchanged); `tests/unit/engine/machinery-09-gaps.test.ts` rewritten to the single-writer contract; `tests/unit/entity-readiness/equipment-combine-class9.test.ts` updated | One combine-loss model only; `COMBINE_SETTINGS_LOSS`/`COMBINE_UNCALIBRATED` notices now come from completion, never from the machinery tick |
| C32-F4 | Low | Implemented and verified | `tools/registry-work-order-harvest.ts#createHarvestWorkOrder` filters `compatibleHeaderIds` to `kind === 'header' && headerCoversCrop(...)`; both whole-field and zoned header paths reject non-header ids | `tests/unit/agent-readiness-v6-combine-settings.test.ts` (tractor id as headerId → `IMPLEMENT_INCOMPATIBLE`; matching header accepted) | None |
| C32-F5 | Low | Implemented and verified | `tools/registry/machinery.ts#machineryToolEntries` publishes `rockTrap`; `get_field_status` already publishes `workWindow` (`tools/registry/observability.ts:1518`) — audit gap re-verified as stale | `tests/unit/agent-readiness-v6-combine-settings.test.ts` (`rockTrap` present/null); existing `get_field_status` workWindow path re-read in source | None |

**Stale test updates to the corrected contract:** `tests/unit/engine/machinery-09-gaps.test.ts` and `tests/unit/entity-readiness/equipment-combine-class9.test.ts` (removed the deleted shadow helpers and rewrote the Night-pass double-count assertion), `tests/unit/entity-readiness/equipment-corn-header-8row.test.ts` and `equipment-grain-header-20ft.test.ts` (untuned default baseline instead of zero). No test was deleted to make the suite green.

**Verification commands and results** are in `verification.md` (Implementation verification section). Unrelated pre-existing failures observed in shared files during narrow runs are listed there and were not introduced by this change.
