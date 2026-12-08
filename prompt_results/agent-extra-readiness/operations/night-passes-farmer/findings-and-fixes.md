# Findings and fixes

Ranked by severity. All findings are source-verified; no runtime probe was run.

## Summary
- Critical: 0
- High: 0
- Medium: 1
- Low: 4

---

## FB-08-01 — Registered standing rules are not observable
- **Severity:** Medium
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/tools/registry/operations.ts#get_automation_status` (`:736-777`); `src/farmbench/engine/observe-views.ts` (`:1586-1588`; the observation view moved out of `observe.ts`)
- **Why:** `get_automation_status` reports assets, load, power, labour and service but not `state.automation.rules`; the observation exposes automation only as `{ loadKw, withinBackup }`. After `set_automation`, the agent cannot list its rules, kinds, bindings or trigger values, so it cannot confirm what will run at Night.
- **Re-verified:** `operations.ts:736-777` still omits rules; `observe-views.ts:1586-1588` is the current observation view. `set_automation` echoes the rule it just wrote (`operations.ts:491`) and `get_power_status` now publishes `lastAutomationNight` (`operations.ts:877-878`), but neither lists standing rules. (source-verified)
- **Exact fix:** Add `rules: state.automation.rules` (id, kind, enabled, assetId, fieldId/herdId, triggerPct, amount) to the `get_automation_status` payload and an automation-rule summary to `buildObservation`.
- **Regression scenario (positive):** after setting two rules, `get_automation_status` lists both with their kinds and bindings.
- **Regression scenario (negative):** cancelling a rule removes it from the list and no notice claims it ran.

## FB-08-02 — Design docs contradict on standing-rule vs scheduler ordering
- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `lat.md/scheduler.md:61` vs `lat.md/scheduler.md:80`; code `src/farmbench/engine/scheduler/index.ts:2100-2133`
- **Why:** Line 80 says rules apply "after the scheduler pass"; line 61 and the code run `runNightAutomations` first, then carryover, then dispatch.
- **Exact fix:** Correct line 80 to say the Night rules run at the start of the scheduler's Night pass, before carry-over and dispatch.
- **Regression scenario (positive):** doc matches the observed order (automation → carryover → dispatch).
- **Regression scenario (negative):** no doc claims the reverse order.
- **Re-verified:** `lat.md/scheduler.md:61` vs `:80`; code order `src/farmbench/engine/scheduler/index.ts:2100-2133` (source-verified).

## FB-08-03 — Only one of six rule kinds can propose a work order
- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/automation.ts#runNightAutomations` (`:511-739`); `AUTOMATION_RULE_KINDS`
- **Why:** `irrigation_timer` proposes/activates an irrigate work order; the other five drive purchased automation assets and are advisory (`no_execution_seam`) when no serviced asset is bound. In a standard opening with no automation assets, five of six kinds do nothing but notice.
- **Exact fix:** Keep the design, but make the agent-facing contract explicit (status text and docs) that only `irrigation_timer` yields work orders and the rest are capital-asset intents; the advisory notice already names `buy_automation`.
- **Regression scenario (positive):** setting a `frost_heater` rule with a serviced greenhouse heater asset executes the effect.
- **Regression scenario (negative):** setting it without the asset emits exactly one advisory notice and no work order.
- **Re-verified:** `src/farmbench/engine/automation.ts:682-739` (source-verified).

## FB-08-04 — Night rules run on the tick that completes Night, not on entry
- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/tick.ts#runTick` (`:98-105`); `src/farmbench/engine/scheduler/index.ts:2100-2107`
- **Why:** `completedClock` is the pre-advance clock, so the scheduler sees `phase === 'night'` only when advancing Night→Morning. An agent that advances into Night sees no automation until the next tick.
- **Exact fix:** If "each Night" means on entry, gate on the phase being entered (`current.clock.phase`) or document that Night rules settle as Night closes. Either way, record the chosen boundary in `scheduler.md`.
- **Regression scenario (positive):** after the Evening→Night tick, the Night executions are already present (if entry semantics are chosen).
- **Regression scenario (negative):** they are not applied twice on the following tick.
- **Re-verified:** `src/farmbench/engine/tick.ts:98-105`; `src/farmbench/engine/scheduler/index.ts:2100-2107` (source-verified).

## FB-08-05 (Low, corrected) — An empty Night leaves no automation record
- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/automation.ts:798-810`
- **Why:** `lastAutomationNight` is written only when `executions.length > 0` **and** `next.extendedSystems?.power !== undefined`, so "no executions" is indistinguishable from "runner did not run" (and a farm with no power state records nothing even when rules ran). `get_power_status` now republishes the stored record as `lastNightExecutions` (`operations.ts:877-878`), so a previous night's record can be read as the current one.
- **Exact fix:** Always persist `lastAutomationNight` with the clock stamp (even with an empty `executions` array), or add an explicit `ran` flag.
- **Regression scenario (positive):** a Night with no rules records an empty execution list.
- **Regression scenario (negative):** a Night with one executed rule records it once.

## New findings (enhancement pass)

## NEW-01 - `set_automation` description omits `set_milking` from the published rule kinds
- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/tools/registry/operations.ts:366` vs `src/farmbench/engine/state/advanced-systems-state.ts#AUTOMATION_RULE_KINDS` (`:371-378`)
- **Why:** The tool description lists five kinds (`irrigation_timer`, `frost_heater`, `auto_feeder`, `security`, `overnight_work_continuation`) but the validator and Night loop accept six. `set_milking` is the robotic-milker binding: `buy_automation` sells the milker (`automation-profiles.ts:79-90`) and the Night path executes it. An agent reading only the tool contract would not know the milking rule exists.
- **Exact fix:** Generate the description list from `AUTOMATION_RULE_KINDS` (or add `set_milking`) so the published contract matches the accepted set.
- **Regression scenario (positive):** the description names all six kinds, and a `set_milking` rule with a serviced robotic milker executes at Night.
- **Regression scenario (negative):** no kind is listed that the validator rejects.

## Enhancement pass summary
- **Verdict:** Partially functional -> Partially functional (unchanged).
- **Confirmed:** FB-08-01, FB-08-02, FB-08-03, FB-08-04.
- **Corrected:** FB-08-05 (Low, scope completed: power-state guard and stale `lastNightExecutions` display).
- **Invalidated:** none.
- **New:** NEW-01 (Low).
- **Runtime:** not re-probed (fixed setup seed 42, current ruleset, standard diversified farm, 365 days).
