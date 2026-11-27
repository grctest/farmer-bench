# Findings and fixes — Night-passes farmer

Severity order: Critical → High → Medium → Low. Every finding cites a file/symbol pair with its live-caller chain or a fixed-seed `--seed 1` dispatcher/CLI probe that produced the observed result. Probe commands and full result summary are in [README.md](README.md#probe-setup).

---

## F1 — Critical: two same-kind automation assets crash the Night tick

**File/symbol:** `src/farmbench/engine/automation.ts#applyAssetEffect:43` builds effect-notice ids as `NOTICE-AUTO-EFFECT-${clock.yearIndex}-${clock.day}-${kind}-${note.code}` — no asset identity. The continuous-automation loop calls it once per installed asset (`automation.ts:271`, rule path at `:243`).

**Live-caller chain:** `automation.ts#runNightAutomations:58` ← `src/farmbench/engine/scheduler/index.ts#createSchedulerSystem.run:989-996` (night-only) ← `src/farmbench/engine/tick.ts#runTick:91-96` (invariant gate) ← `src/farmbench/engine/facade.ts#endPhase:281` / `src/farmbench/runner/dispatcher.ts#advanceSessionPhase`; `assertStateInvariants` rejects duplicate notice ids at `src/farmbench/engine/state/invariants.ts:826-829`.

**`--seed 1` probe:** P2 `duplicateAssets` — two `buy_automation {assetKind:"security_camera"}` calls both returned `OK` (`costCents:400000` each), `assetCount:2`; the third `end_phase` **threw** `TypeError: state contains duplicate notice IDs`. Both assets are legitimate (`installedSecurityCameras` is explicitly counted at `automation-assets.ts:307`), so this is a reachable agent action, not a synthetic state.

**Impact:** any agent that buys two cameras, two feeders, or two of any asset kind permanently breaks Night settlement for the run — the exact opposite of "ordered nightly execution is live".

**Fix:** pass `asset.id` into `applyAssetEffect(next, asset.kind, clock, asset.linkedId, asset.id)` and include it in the notice id, or route the id through `src/farmbench/core/ids.ts#uniqueNoticeId` against the accumulating `next.notices` (the irrigation branch already does this at `automation.ts:136-139`). Add a regression test that two `security_camera` assets survive a night tick.

---

## F2 — High: `robotic_milker`'s published `ruleKind` is not a registerable rule kind

**File/symbol:** `src/farmbench/engine/automation-assets.ts#AUTOMATION_ASSET_PROFILES.robotic_milker:67-77` sets `ruleKind:'set_milking'`; `src/farmbench/engine/state/advanced-systems-state.ts#AUTOMATION_RULE_KINDS:355-361` contains only `irrigation_timer, frost_heater, auto_feeder, security, overnight_work_continuation`.

**Live-caller chain:** `src/farmbench/tools/registry/operations.ts#set_automation:293-300` validates `ruleType` against `AUTOMATION_RULE_KINDS` and returns `VALIDATION_ERROR`; the profile is published to agents by `operations.ts#get_automation_status:675-682`. The engine does recognize the string elsewhere — `src/farmbench/tools/livestock/registry-livestock.ts:617` calls `assetForRule(state,'set_milking',herd.id)` — and the asset executes via continuous automation (`automation.ts:255-278`).

**`--seed 1` probe:** P1 `setMilkingRuleResult`: `ok:false`, `code:"VALIDATION_ERROR"`, `data.allowed = [the five real kinds]`, after `get_automation_status` advertised `robotic_milker → set_milking`.

**Impact:** an agent that follows the tool-visible contract to register a milking Night rule is rejected; milking automation is reachable only as an un-ruled always-on asset, contradicting `lat.md/scheduler.md#Capital automation:61`'s "milking goes through the gated collect path" intent as a controllable rule.

**Fix:** either add `'set_milking'` to `AUTOMATION_RULE_KINDS` plus an explicit executor branch in `runNightAutomations` (the `assetForRule` lookup at `automation.ts:202` already matches by string), or change the profile's `ruleKind` to a valid kind and state in `set_automation`'s description (`operations.ts:290`) that robotic milking is continuous-only. Update `lat.md/scheduler.md#Capital automation` to match.

---

## F3 — High: four of five rule kinds are advisory-only with no recovery hint

**File/symbol:** `src/farmbench/engine/automation.ts#runNightAutomations:202-210` returns `reason:'no_execution_seam'` when no serviced asset exists, and `:212-220` returns a bare `'power_unavailable'` reason for non-irrigation kinds; only `irrigation_timer` (`:75-197`) proposes work.

**Live-caller chain:** `runNightAutomations:58` ← `scheduler/index.ts#createSchedulerSystem.run:989-996` → `AUTOMATION_EXECUTED` notices at `:998-1013` → `src/farmbench/engine/observe.ts#buildObservation:1762-1777`. The asset mapping an agent would need is only in `AUTOMATION_ASSET_PROFILES[kind].ruleKind` (`automation-assets.ts:53-157`), surfaced by `get_automation_status` (`operations.ts:669-684`).

**`--seed 1` probe:** P1 registered all five kinds with no assets; night notices were `frost_heater:no_execution_seam`, `auto_feeder:no_execution_seam`, `security:no_execution_seam`, `overnight_work_continuation:no_execution_seam` (4 of 5), and `autoWorkOrders:[]`. The notice text is only `Night rule <id> (<kind>): no_execution_seam` — no asset name, no `buy_automation`, no `enablingTool`.

**Impact:** for the narrow lens, nightly execution is *not live* for most kinds unless the agent independently discovers the capital layer; the published guarantee "rules execute at Night" is true only for `irrigation_timer` plus continuous assets.

**Fix:** add structured fields to `AutomationExecution` (`code`, `enablingAssetKind`, `enablingTool`) derived from `AUTOMATION_ASSET_PROFILES`, emit them in the `AUTOMATION_EXECUTED` message (e.g. `no_execution_seam: install ventilation_controller via buy_automation`), and emit a `POWER_UNAVAILABLE` notice with a `refuel_generator`/`buy_automation` hint in the non-irrigation branch (mirroring `automation.ts:131-148`).

---

## F4 — High: `frost_heater` rules execute a ventilation health nudge, not frost heat

**File/symbol:** `src/farmbench/engine/automation-assets.ts#AUTOMATION_ASSET_PROFILES.ventilation_controller:89-99` declares `ruleKind:'frost_heater'`; `src/farmbench/engine/automation-effects.ts#autoVentilation:269-299` is the effect it selects, which only adds `+0.5` health to non-range herds. The frost mechanics `src/farmbench/engine/water-operations.ts#armFrostProtection` / `#frostProtectionOutcome` are never keyed on the rule kind.

**Live-caller chain:** `set_automation` (`operations.ts:285`) registers `frost_heater` → `runNightAutomations` (`automation.ts:202`) → `assetForRule` matches `ventilation_controller` → `applyAssetEffect(next,'ventilation_controller',…)` (`automation.ts:243`) → `applyAutomationEffect:460-461` → `autoVentilation`. A full search finds `frost_heater` only in the enum, this profile, and the tool description.

**`--seed 1` probe:** P3 year probe registered `frost_heater`; all 365 nights produced `Night rule AUTO-FROST (frost_heater): no_execution_seam` with no asset (P2 with `ventilation_controller` would produce `asset_executed:ventilation_controller` and `AUTOMATION_VENTILATION_DONE`, never a frost-protection effect).

**Impact:** an agent buying capital to run a frost-heater rule gets health support that does not touch the frost gate or frost damage math; the rule name promises a mechanic that does not exist behind it.

**Fix:** map `frost_heater` to a real frost effect (call `armFrostProtection`/`frostProtectionOutcome` with the rule's `amount` in a new `applyAutomationEffect` case, or add a dedicated heater asset), or rename the kind to `ventilation` in the enum, profile `ruleKind`, and `set_automation` description.

---

## F5 — Medium: published residual-labour bands are never consumed

**File/symbol:** `src/farmbench/engine/automation-assets.ts#AutomationAssetProfile:30-49` publishes `hoursSavedPerDay` and `labourHoursStillRequiredPerDay` for all nine assets. A full `src/` search finds `labourHoursStillRequiredPerDay` used only at `src/farmbench/engine/automation.ts:248`, interpolating it into a notice string; `hoursSavedPerDay` has no runtime consumer at all.

**Live-caller chain:** `runNightAutomations:243-249` → `AUTOMATION_EXECUTED` notice → `buildObservation`; the labor Night pass is `src/farmbench/engine/labor-system.ts#runNightDomainPasses:537` (called at `:598` and `:943`) and never reads either field.

**`--seed 1` probe:** P2 `capital.executionNotices` contains `asset_executed:auto_feeder:0.5h_hands_required` and `asset_executed:security_camera:0h_hands_required` — numbers appear only in text; no crew-hour state field changes and no labor cost posts in the probe output.

**Impact:** `lat.md/scheduler.md#Capital automation:61`'s "every profile records `labourHoursStillRequiredPerDay` so automated milking still needs hands" is only an advisory string; no capacity or payroll decision can use it.

**Fix:** consume the field in `runNightDomainPasses` (reserve or charge the stated crew hours for each serviced, powered asset) or mark both fields explicitly advisory in `AUTOMATION_ASSET_PROFILES` and in `lat.md/scheduler.md#Capital automation`.

---

## F6 — Medium: `triggerPct`/`amount` are ignored for four of five rule kinds

**File/symbol:** `src/farmbench/tools/registry/operations.ts#set_automation:318-339` validates and stores `triggerPct`/`amount` for every kind; `src/farmbench/engine/automation.ts#runNightAutomations:88` and `:188` read them only inside the `irrigation_timer` branch. The non-irrigation branch (`:202-249`) evaluates neither.

**Live-caller chain:** `set_automation` → `state.automation.rules` (`advanced-systems-state.ts#AutomationRuleState:366-378`) → `runNightAutomations` ← `scheduler/index.ts:991`.

**`--seed 1` probe:** P1 registered all five kinds with `triggerPct:25, amount:6`; the four non-irrigation rules still executed (as `no_execution_seam`) unconditionally — the stored trigger never gated them. P2 needed `triggerPct:100` to force the *irrigation* branch, confirming only that branch interprets the field.

**Impact:** an agent cannot express "run the feeder only when reserves are low" — the rule fires every Night once an asset exists, spending asset condition (and therefore service cost) regardless of intent.

**Fix:** implement per-kind predicates in `runNightAutomations` (e.g. feed when herd `feedReserveKg` below `triggerPct`-derived threshold, dry when lot moisture above `amount`), or make `set_automation` reject `triggerPct`/`amount` for kinds that ignore them and document the limitation.

---

## F7 — Medium: registered standing rules are invisible to the agent

**File/symbol:** `src/farmbench/engine/observe.ts#buildObservation:667` has no automation/rules field (grep for `automation` in that file returns no matches); `src/farmbench/tools/registry/operations.ts#get_automation_status:675-682` returns only `{assets, profiles}`.

**Live-caller chain:** `buildObservation` ← dispatcher `get_observation` / provider prompt loop (`src/farmbench/providers/session.ts#runProviderDay`); `get_automation_status` is registered in `TOOL_REGISTRY` and callable in phase `*`. `state.automation.rules` is written only by `set_automation` (`operations.ts:302-371`) and validated by `invariants-advanced-systems.ts:180`.

**`--seed 1` probe:** P1 `observationMentionsStandingRules:false`, `observationMentionsRuleKinds:[]`, 36 observation keys with no rule view; `automationStatusDataKeys:["assets","profiles"]` even after five rules were registered (`registeredRuleCount:5`).

**Impact:** the agent cannot confirm, enumerate, or cancel standing rules it did not personally create in the current context; Night rule state is write-only from the tool surface.

**Fix:** add `automation:{rules: state.automation?.rules ?? []}` to `buildObservation` and `rules: state.automation?.rules ?? []` to `get_automation_status` data, keeping `id`, `kind`, `enabled`, `fieldId`/`herdId`, `triggerPct`, `amount` for cancellation.

---

## F8 — Low: the `AUTOMATION_EXECUTED` notice advertises the wrong enabling tool

**File/symbol:** `src/farmbench/engine/observe.ts#noticeEnablingTool:3167-3181` maps `case 'AUTOMATION_EXECUTED': return 'get_action_capacity'`, while the execution message itself usually names `activate_work_order` (needs_activation) or implies `buy_automation` (seam).

**Live-caller chain:** `scheduler/index.ts:998-1013` creates the notice → `buildObservation:1762-1777` calls `noticeEnablingTool` → provider prompt / `get_observation`.

**`--seed 1` probe:** P3b `visibleAutomationNotices[0]` = `{message:"… needs_activation: WO-AUTO-… call activate_work_order …", enablingTool:"get_action_capacity"}`. P3 confirmed the *separate* work-order alert does carry `enablingTool:"activate_work_order"`, so this is a misleading duplicate.

**Impact:** a text-only agent that trusts the notice's enabling tool opens a capacity reader instead of activating the proposed order.

**Fix:** carry the enabling tool on `AutomationExecution`/notice at creation time and have `noticeEnablingTool` prefer it; otherwise split the switch on the execution code (`needs_activation → activate_work_order`, `no_execution_seam → buy_automation`, `power_unavailable → refuel_generator`).

---

## F9 — Low: docs say rules run "after the scheduler pass"; code runs them before the Night dispatch

**File/symbol:** `lat.md/scheduler.md#Standing night automations:49` says `runNightAutomations` "applies enabled rules after the scheduler pass"; `src/farmbench/engine/scheduler/index.ts#createSchedulerSystem.run` calls it at `:991` and only calls `runScheduler` at `:1140`.

**Live-caller chain:** `runTick:91-93` → scheduler system run → `runNightAutomations:58` (early) → carry-over `:1014` → `runScheduler:1140` → settlement `:1192-1271`; finance settlement follows at `CANONICAL_SYSTEM_ORDER` index 13.

**`--seed 1` probe:** P3 `tickTrace` showed the rule notices on the night tick and `schedulerIndex:3 < financeIndex:13`; source line order (991 before 1140) is deterministic and unambiguous.

**Impact:** an agent reasoning from the docs will mis-predict whether a rule-proposed order is visible to the Night dispatch (it is — the order exists before `runScheduler`), and may mis-order recovery steps.

**Fix:** rewrite `lat.md/scheduler.md#Standing night automations:49` to say rules run at the start of the Night scheduler tick, before `runScheduler`, with finance settlement later in the tick; keep the code order (which is correct for proposals).

---

## F10 — Low: full-year execution evidence is persisted but not queryable

**File/symbol:** `src/farmbench/engine/observe.ts#MAX_OBSERVED_NOTICES:42` caps `notices` at 100; `src/farmbench/engine/automation.ts#AutomationExecution:20-26` is converted to notices at `scheduler/index.ts:998-1013` and never stored as a structured log. No `get_automation_log` tool exists in `TOOL_REGISTRY`.

**Live-caller chain:** `runNightAutomations` → scheduler notices → `buildObservation:1762-1777` (last 100) → agent view; `scoreFarmRun` (`src/farmbench/engine/scoring.ts`) collects no automation NAV bucket or execution evidence.

**`--seed 1` probe:** P3 365-day run: `stateAutomationExecutionNotices:365`, `noticeCount:828`, but `observedAutomationNotices:37` with day range `[329,365]`; P3b shows those notices carry only a message string.

**Impact:** a full season produces evidence that nightly execution held, but the agent can only see the last ~10% of it and no published artifact can assert it.

**Fix:** add a bounded `automationExecutions` seam and paginated `get_automation_log` tool, include its tail in `buildObservation`, and feed the log into `src/farmbench/validity/evidence.ts#buildValidityEvidence` plus a scoring NAV bucket for automation capital.

---

## F11 — Medium: the phase boundary is enforced only by the caller

**File/symbol:** `src/farmbench/engine/automation.ts#runNightAutomations:58-283` has no `clock.phase` check; the only night predicate is `src/farmbench/engine/scheduler/index.ts#990` (`completedClock.phase === 'night'`). `src/farmbench/engine/tick.ts#runTick:72-98` runs systems in order but does not pass or assert a phase-specific contract for this helper.

**Live-caller chain:** `runNightAutomations` ← `scheduler/index.ts#991` ← `runTick:91` ← `facade#endPhase` / `dispatcher#advanceSessionPhase`. No other production caller exists today, so current behavior is correct.

**`--seed 1` probe:** P3 `tickTrace.phases[].directExecutionsAtFromPhase` — calling `runNightAutomations` directly at `morning`, `afternoon`, `evening`, and `night` returned the same rule executions in every case; the tick-level notices appeared only on the night tick.

**Impact:** the "Night rules only at Night" guarantee is a property of one call site, not of the function. A future caller at a daytime phase would fire night rules and mutate state outside the intended boundary, bypassing the docs' non-interactive-Night contract.

**Fix:** add `if (clock.phase !== 'night') return { state, executions: [] };` (or throw) at the top of `runNightAutomations`, and have `runTick`/`createSchedulerSystem` assert the same predicate so the invariant is enforced in both places.

---

## Severity summary

| ID | Severity | One-line |
|---|---|---|
| F1 | Critical | Two same-kind automation assets collide on effect-notice ids; Night tick throws `state contains duplicate notice IDs` |
| F2 | High | `robotic_milker.ruleKind='set_milking'` is outside `AUTOMATION_RULE_KINDS`; profile-following agent gets `VALIDATION_ERROR` |
| F3 | High | 4 of 5 rule kinds are `no_execution_seam`-only without assets, with no enabling asset/tool in the notice |
| F4 | High | `frost_heater` rules execute `autoVentilation` (+0.5 health), not a frost effect |
| F5 | Medium | `labourHoursStillRequiredPerDay`/`hoursSavedPerDay` are notice-only strings, never consumed by labor |
| F6 | Medium | `triggerPct`/`amount` read only for `irrigation_timer`; other rules fire unconditionally |
| F7 | Medium | No observation or read tool exposes registered standing rules |
| F8 | Low | `AUTOMATION_EXECUTED` notices point to `get_action_capacity` instead of `activate_work_order`/`buy_automation` |
| F9 | Low | Docs claim rules run "after the scheduler pass"; code runs them before the Night dispatch |
| F10 | Low | 365 execution notices exist in state but only 37 are observable; no structured/queryable execution log |
| F11 | Medium | Night-only behavior is enforced solely by the scheduler caller; `runNightAutomations` has no phase guard |
