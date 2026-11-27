# Findings and fixes — night-asset-effects farmer

Severity: Critical → High → Medium → Low. Every finding cites a file/symbol with live caller chain or a `--seed 1` probe actually run in this audit.

---

## F1 — High: "continuous automation" is rule-gated in code

**Source:** `lat.md/scheduler.md#Capital automation` claims "a serviced, powered asset also acts every Night without any rule (continuous automation)". `src/farmbench/engine/automation.ts:586-598` instead computes `boundAssetIdsForRules(next)` and skips every asset whose id is not in that set with reason `no_enabled_rule`. `src/farmbench/engine/automation-assets.ts#boundAssetIdsForRules:318-332` derives the set solely from `state.automation.rules` with `enabled === true`.

**Live caller chain:** `boundAssetIdsForRules ← runNightAutomations ← createSchedulerSystem.run:1856-1863 ← runTick` (Night).

**Impact:** a purchased, serviced, powered asset with no standing rule never executes; capital can be cosmetic, the exact seam the lens targets.

**Fix:** update `lat.md/scheduler.md#Capital automation` to state the rule requirement and add `needsRule` to `get_automation_status` (`tools/registry/operations.ts:938-949`); or, if continuous execution is intended, replace the `boundAssetIdsForRules` guard with an explicit opt-out and keep the `wornAssets` dedup. The documentation-only fix preserves hashes.

---

## F2 — High: notice-only assets are worn

**Source:** `src/farmbench/engine/automation.ts#NO_OP_EFFECT_CODES:54-58` contains only `AUTOMATION_NO_FEED`, `AUTOMATION_NO_PIVOT`, `AUTOMATION_NO_CASH`. `#executeAutomationAsset:132-138` charges wear when `effect.state !== state || effect.notes.some(note => !NO_OP_EFFECT_CODES.has(note.code))`. `src/farmbench/engine/automation-effects.ts:528-549` returns same-state notices `AUTOMATION_SECURITY_MONITORED` and `AUTOMATION_GENERATOR_READY`.

**Runtime probe:** `state.ts` — `cameraStateUnchanged: true`, effect note `AUTOMATION_SECURITY_MONITORED`; `state2.ts` — one Night with a powered camera left condition 99. So wear is charged for a notice that explicitly says "changes no state".

**Impact:** the camera/generator loses condition and eventually stops being eligible despite doing no priced work; wear is punitive rather than usage-based.

**Fix:** add both notice codes to `NO_OP_EFFECT_CODES` (or invert to an explicit `REAL_WORK_EFFECT_CODES` allow-list), and test that camera/generator condition is unchanged after a Night tick.

---

## F3 — Medium: scheduler over-reports refused executions as executed

**Source:** `src/farmbench/engine/scheduler/index.ts:1864-1880` maps **every** entry in `automation.executions` to a notice with code `AUTOMATION_EXECUTED` and message `Night rule …`, without checking `execution.applied`. `automation.ts:400-613` emits records with `applied: false` for `field_missing`, `above_threshold`, `no_execution_seam`, `power_unavailable`, `already_scheduled` and `asset_already_executed_tonight`.

**Runtime probe:** `state.ts` observed two `power_unavailable` records for the same Night.

**Impact:** an agent cannot trust the notice stream to know whether an asset actually applied its effect; the negative probe's causal reason is hidden.

**Fix:** emit `AUTOMATION_EXECUTED` only for `applied === true`; map refusals to their reason codes (most already exist as notices in `automation.ts`). Add a notice-level assertion to the integration test in stage 8.

---

## F4 — Low: profile symbol location drift in docs

**Source:** `AUTOMATION_ASSET_PROFILES` is defined at `src/farmbench/engine/automation-profiles.ts:65` and re-exported at `automation-assets.ts:18-24`; `lat.md/scheduler.md#Capital automation` and the audit prompt cite `automation-assets.ts#...`. The symbol resolves, so this is documentation drift, not a missing symbol.

**Fix:** point the wiki link at the definition file and add a re-export note.

---

## F5 — Low: no full-season automation settlement probe

**Source:** `README.md#Development` — the `--seed 1` driver is `noop_loop`, which advances phases without farm mechanics. The run probe had zero assets and zero rules; all once-per-Night evidence came from focused state probes.

**Fix:** add a scripted driver segment (stage 8) that buys, powers, services and runs an asset across Nights, and publish per-Night effect/wear counts in the result.

## Severity summary

| ID | Severity | One-line |
|---|---|---|
| F1 | High | Unbound serviced/powered asset idles despite doc promising continuous execution |
| F2 | High | Notice-only camera/generator charged one condition point per Night |
| F3 | Medium | All automation refusals announced as `AUTOMATION_EXECUTED` |
| F4 | Low | Profile definition file differs from doc citation |
| F5 | Low | Full-season asset-effect evidence not produced by no-op driver |

**Blockers to the lens:** once-per-Night dedup and power gating are live and probed; the blocking defects are the rule requirement/doc mismatch (F1), phantom wear (F2) and misleading execution telemetry (F3).
