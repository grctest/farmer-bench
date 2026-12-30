# Findings and fixes

Re-derived on 2026-12-29 from the current tree and fixed-seed `--seed 1`
dispatcher probes. Evidence classes: `source-verified`, `runtime-probed`,
`docs-verified`, `test-verified`, `reference-artifact`.

Severity order is impact on an agent trying to run a 365-day farm through the
public tool surface. Each finding cites a file/symbol pair with its live-caller
chain or a seed-1 probe in `probes/`.

## F1 — High: the only rule kind that produces work without capital can never auto-activate in standard play, and its diagnostic is wrong

**Evidence:** `runtime-probed` (`probe-night-passes-rules.seed1.out`,
`probe-night-passes-dispatch-order.seed1.out`) and `source-verified`.

`irrigation_timer` is the one `AUTOMATION_RULE_KINDS` member that creates a
work order with no asset
(`src/farmbench/engine/automation.ts#runNightAutomations`, lines 587–756):
the seed-1 rule probe shows `WO-AUTO-R0-irrigation_timer-0-1` created with
status `proposed`. But the same run records `applied: true`,
`reason: needs_activation`, and never reaches dispatch.

The auto-activation branch is gated by
`autoActivateIrrigationEnabled(state.runConfig)` **and** an installed
`irrigation_controller` asset **and** `powerAvailable` **and**
`automationLoadWithinBackup`, and then separately needs a free
`irrigation_pivot` machine and a free qualified operator
(`src/farmbench/engine/automation.ts#irrigationPivotFor`,
`#freeQualifiedIrrigationOperator`, `canAutoActivate` lines 722–740).
`autoActivateIrrigationEnabled` defaults to absent
(`src/farmbench/engine/run-config.ts#resolveRunConfig`, line 265) and no
registered tool can set it; the only documented way for an agent to act is to
call `activate_work_order` the next morning.

Worse, when the gate fails for **any** reason (config off, no controller, no
power), the result still reports:

> "no free irrigation pivot machine is available for F-001; install or
> configure one, or call activate_work_order..."

The dispatch-order probe installs a pivot machine and sets
`autoActivateIrrigationEnabled: true` (no controller asset) and still receives
that "no free pivot" message. The agent is sent to install a machine that is
already there instead of the real blocker.

**Live-caller chain:** `runTick` (`src/farmbench/engine/tick.ts#runTick`) →
`createSchedulerSystem` (`src/farmbench/engine/scheduler/index.ts`, line 2324)
→ `runNightAutomations` → `activateWorkOrder` (only when every gate passes).

**Fix:**
- Replace the single `pivot === undefined ? 'no free pivot...' : 'no free
  operator...'` ternary at `src/farmbench/engine/automation.ts` lines 747–756
  with an explicit blocker enum (`auto_activate_disabled`,
  `no_controller_asset`, `no_pivot_machine`, `no_operator`,
  `power_unavailable`) computed from the individual conditions.
- Expose the operator flag through a run-config read (or a public
  `set_run_config` if agents are meant to use it), or default
  `autoActivateIrrigationEnabled` on for standard runs when a pivot and
  controller exist.
- Add a seed-1 test that reaches `auto_activated` with a stageable fixture.

## F2 — High: 5 of 6 rule kinds are advisory-only on a fresh farm

**Evidence:** `runtime-probed` (`probe-night-passes-rules.seed1.out`),
`source-verified`.

With no installed assets, the seed-1 rule probe executes six registered rules
in order and records:

- `irrigation_timer`: `applied: true`, creates a `proposed` `irrigate_run`
  work order.
- `frost_heater`, `auto_feeder`, `security`,
  `overnight_work_continuation`, `set_milking`: `applied: false`,
  `reason: no_execution_seam`.

`src/farmbench/engine/automation.ts#runNightAutomations` (lines 757–795)
returns `no_execution_seam` whenever `assetForRule` resolves no serviced,
powered, unambiguously bound asset. The advisory text tells the agent to call
`buy_automation`, but `buy_automation` is scale-gated
(`src/farmbench/engine/automation-assets.ts#buyAutomationAsset`): the seed-1
farm can buy only a subset (see F5 and the capital probe), and the
`robotic_milker` purchase returns `SCALE_NOT_MET` because the default herd is
layers.

This is documented as the capital side of the design
(`lat.md/scheduler.md#Capital automation`), but it means a farmer who follows
the Evening prompt and registers a rule gets **no work for 5 of 6 kinds** and
only learns why from an unattended Night notice. Counts: **1/6 rule kinds
propose work; 5/6 emit advisory notices** in the no-asset path.

**Fix:**
- Make the prerequisite visible *before* registration: add a read-only
  `advisoryOnly`/`prerequisite` field to `set_automation`'s result and include
  `ruleAssets`/`catalog` in the rule-creation response (both helpers already
  exist in `src/farmbench/tools/registry/operations.ts#get_automation_status`
  and `src/farmbench/engine/observe-views.ts#projectAutomationView`).
- Consider allowing non-asset rules to emit a single deduplicated
  `AUTOMATION_RULE_ADVISORY` (keyed by rule id and year) instead of one notice
  every Night; see F7.

## F3 — Medium: `set_automation` silently overwrites same-kind rules

**Evidence:** `runtime-probed` (`probe-night-passes-rule-overwrite.seed1.out`).

Two `set_automation` calls with `ruleType: irrigation_timer` and no explicit
`ruleId` both return `OK`; the state contains one rule
(`AUTO-irrigation_timer`) with the second call's parameters. The default id
logic is `const id = explicitId || (kind.length > 0 ? \`AUTO-${kind}\` : '')`
in `src/farmbench/tools/registry/operations.ts` (set_automation handler, around
line 479) and the existing rule is replaced in place at lines 588–590.

A farm with two fields or two herds cannot register a second rule of the same
kind unless it knows to pass `ruleId`. The agent receives `OK` and believes
both fields are covered.

**Fix:** either (a) require `ruleId` when an existing default-id rule is of the
same kind and scope, returning a distinct `RULE_ID_COLLISION` code, or (b)
derive the default id from `kind` + scope (`AUTO-${kind}-${fieldId ??
herdId ?? assetId}`) so distinct scopes coexist; keep explicit `ruleId` as the
override.

## F4 — Medium: `security` reports `applied: true` and wears the asset while changing no state

**Evidence:** `runtime-probed` (`probe-night-passes-capital.seed1.out`),
`source-verified`.

`AUTOMATION_ASSET_EFFECTS` marks `security_camera` and
`generator_auto_transfer` as `notice_only`
(`src/farmbench/engine/automation-assets.ts`, around line 786), and
`applyAutomationEffect` returns the input state unchanged with only a notice
for both (`src/farmbench/engine/automation-effects.ts#applyAutomationEffect`,
lines 1021–1033). Yet `executeAutomationAsset`
(`src/farmbench/engine/automation.ts`, lines 238–262) counts a non-no-op note as
`didWork` for a powered camera, so the seed-1 capital probe records:

```
R-security kind=security applied=true reason=asset_executed:security_camera:0h_hands_required
```

and the camera's condition drops 100% → 99% even though the Night mutated no
farm state beyond notes. `get_automation_status` separately labels the effect
`notice_only`, so the two facts disagree.

**Fix:** in `executeAutomationAsset`, set `didWork` from
`effect.state !== state` for `notice_only` kinds (or add an explicit
`didStateChange` flag to `AutomationEffectResult`), and keep
`AUTOMATION_SECURITY_MONITORED` out of the `applied` count. If the design wants
the camera to wear, expose a `monitored` flag instead of `applied: true`.

## F5 — Medium: docs contradict the actual Night execution order

**Evidence:** `docs-verified` against `lat.md/scheduler.md` and
`source-verified` (`src/farmbench/engine/scheduler/index.ts`, lines 2324–2545).

`lat.md/scheduler.md#Standing night automations` says:

> "`runNightAutomations` applies enabled rules **after the scheduler pass**"

while the same file's `#Scheduling loop` says the scheduler "at Night it first
runs `runNightAutomations`, then ... and only then dispatches queued work".
The code agrees with the second: in `createSchedulerSystem`, the night runner
is invoked at line 2324 before the paused-order carry-over block (line 2359)
and before `runScheduler` dispatch (line 2545).

**Fix:** correct the sentence in `lat.md/scheduler.md#Standing night
automations` to "at the start of the Night scheduler tick, before carry-over
cleanup and dispatch", and document the internal pass order
(infrastructure → drainage → waste inspection → annual maintenance → labour
upkeep → rules → asset loop → power advance).

## F6 — Medium: `set_automation` publishes a noisy fallback schema that hides its real argument names

**Evidence:** `runtime-probed` (`probe-night-passes-schema.seed1.out`) and
`source-verified` (`src/farmbench/tools/input-schema-fallbacks.ts#AUTOMATION_HANDLER_ARG_KEYS`,
line 293; `src/farmbench/tools/registry/operations.ts` set_automation).

The tool declares no explicit `inputSchema`, so the provider receives the
generated fallback object (48 properties for `set_automation`, 150+ in the
earlier schema dump) with unrelated keys (`nightMove`, `advisoryOnly`,
`stop_rule`, `triggerCents`, ...) and only snake-case spellings of the actual
rule arguments: `rule_type`, `rule_id`, `field_id`, `herd_id`, `assetId`,
`triggerPct`, `amount`, `cancel`, `enabled`. The schema probe confirms none of
`ruleType`, `ruleId`, `fieldId`, `herdId` is present and
`additionalProperties: false`. The description does not name any of the
snake-case keys. The handler accepts both via `stringArgAny`, so a call
succeeds, but an agent reading the schema has to guess which of the unrelated
keys are the real contract.

**Fix:** add an explicit `inputSchema` to the `set_automation` entry in
`src/farmbench/tools/registry/operations.ts` (and list `ruleId`, `ruleType`,
`fieldId`, `herdId`, `assetId`, `triggerPct`, `amount`, `enabled`, `cancel`
with types and bounds), and add the same keys to
`AUTOMATION_HANDLER_ARG_KEYS` for the fallback path.

## F7 — Low: Night automation evidence is shallow and notice-heavy

**Evidence:** `runtime-probed` (`probe-night-passes-rules.seed1.out`,
`probe-night-passes-multiday.seed1.out`,
`probe-night-passes-observation.seed1.out`).

- One seed-1 Night with six rules emits **11 automation notices** (5 advisory
  + 6 `AUTOMATION_EXECUTED`) for a state that did one real work-order proposal.
  The 5-day walk grew the notice array from 20 to 48 (15 automation notices)
  and has no global notice cap.
- `extendedSystems.lastAutomationNight` keeps only the most recent Night;
  `projectAutomationView` exposes it as `infrastructure.automation.lastNight`,
  but `get_automation_status` has no `lastNight` field (`probe … observation`
  confirms `status contains lastNight field: false`).
- When the prompt is over budget, `providers/prompt.ts` (line 729) slices
  notices to the last 25, so multi-day automation history is not recoverable
  from the prompt.

**Fix:** deduplicate the `AUTOMATION_EXECUTED` notice for `no_execution_seam`
(one per rule per day), drop the raw-index notice id in
`src/farmbench/engine/scheduler/index.ts` (lines 2337–2355) in favour of
`uniqueNoticeId`, and add `lastNight` to `get_automation_status` from the same
`projectAutomationView` helper. Optionally keep a bounded ring of the last N
Night execution summaries in `automation` state.

## F8 — Low: `runNightAutomations` has no internal phase guard and the scheduler notice ids are not deduped

**Evidence:** `source-verified`.

`advanceDrainageNight` and `advanceWasteInspectionNight` return early unless
`clock.phase === 'night'`, but `runNightAutomations` itself does not; its first
call `advanceInfrastructureNight` and its maintenance/labour/rule/asset passes
run for any clock passed by a direct caller. The only live caller,
`createSchedulerSystem`, passes `completedClock` only at night
(`src/farmbench/engine/scheduler/index.ts`, lines 2324–2332), so standard play
is safe, but a future caller or replay harness can execute a Night without
entering Night.

Separately, the scheduler converts each execution into
`NOTICE-AUTO-${year}-${day}-${index}` without `uniqueNoticeId`. If a Night
tick is replayed against the same state, the IDs collide and the notice-dedup
invariant can fail.

**Fix:** add `if (clock.phase !== 'night') return { state, executions: [] }` at
the top of `runNightAutomations`, and generate the `AUTOMATION_EXECUTED`
notice ids with `uniqueNoticeId('NOTICE-AUTO-…', next.notices)`.

## F9 — Info: committed seed-1 year evidence does not exercise automation

**Evidence:** `reference-artifact` (`docs/reference/scripted-year-baseline.json`),
`source-verified`.

The committed scripted-year baseline has no automation rule/manifest fields,
and the scripted driver (`src/farmbench/runner/scripted-day-loop.ts`,
`src/farmbench/runner/lifecycle-drivers.ts`) never calls `set_automation` or
`buy_automation`. Its `lensCounterfactuals` list does include
`storm-outage-automation-farmer`, but that lens is a power-availability NAV
counterfactual (`src/farmbench/runner/lifecycle-drivers-environmental.ts#powerLens`)
that injects one unbound `auto_feeder` asset and no standing rule, so it does
not exercise the Night rule runner either. The only year-scale evidence is
therefore the 5-day fixed-seed walk and the day-365 Night boundary probe
described in `verification.md`; those show the runner firing at the boundary,
but no full 365-day Night-automation season exists in the repository. This is
a coverage gap, not a runtime defect.
