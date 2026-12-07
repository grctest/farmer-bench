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
- **File/symbol:** `src/farmbench/tools/registry/operations.ts#get_automation_status` (`:736-777`); `src/farmbench/engine/observe.ts` (`:1401-1405`)
- **Why:** `get_automation_status` reports assets, load, power, labour and service but not `state.automation.rules`; `buildObservation` exposes only `{ loadKw, withinBackup }`. After `set_automation`, the agent cannot list its rules, kinds, bindings or trigger values, so it cannot confirm what will run at Night.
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

## FB-08-03 — Only one of six rule kinds can propose a work order
- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/automation.ts#runNightAutomations` (`:511-739`); `AUTOMATION_RULE_KINDS`
- **Why:** `irrigation_timer` proposes/activates an irrigate work order; the other five drive purchased automation assets and are advisory (`no_execution_seam`) when no serviced asset is bound. In a standard opening with no automation assets, five of six kinds do nothing but notice.
- **Exact fix:** Keep the design, but make the agent-facing contract explicit (status text and docs) that only `irrigation_timer` yields work orders and the rest are capital-asset intents; the advisory notice already names `buy_automation`.
- **Regression scenario (positive):** setting a `frost_heater` rule with a serviced greenhouse heater asset executes the effect.
- **Regression scenario (negative):** setting it without the asset emits exactly one advisory notice and no work order.

## FB-08-04 — Night rules run on the tick that completes Night, not on entry
- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/tick.ts#runTick` (`:98-105`); `src/farmbench/engine/scheduler/index.ts:2100-2107`
- **Why:** `completedClock` is the pre-advance clock, so the scheduler sees `phase === 'night'` only when advancing Night→Morning. An agent that advances into Night sees no automation until the next tick.
- **Exact fix:** If "each Night" means on entry, gate on the phase being entered (`current.clock.phase`) or document that Night rules settle as Night closes. Either way, record the chosen boundary in `scheduler.md`.
- **Regression scenario (positive):** after the Evening→Night tick, the Night executions are already present (if entry semantics are chosen).
- **Regression scenario (negative):** they are not applied twice on the following tick.

## FB-08-05 — An empty Night leaves no automation record
- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/automation.ts:798-810`
- **Why:** `lastAutomationNight` is written only when `executions.length > 0`, so "no executions" is indistinguishable from "runner did not run".
- **Exact fix:** Always persist `lastAutomationNight` with the clock stamp (even with an empty `executions` array), or add an explicit `ran` flag.
- **Regression scenario (positive):** a Night with no rules records an empty execution list.
- **Regression scenario (negative):** a Night with one executed rule records it once.
