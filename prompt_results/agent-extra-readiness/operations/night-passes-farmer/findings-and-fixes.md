# Findings and fixes

Severity-ranked, source-verified on this tree. No runtime probes were executed (source-only batch), so every finding cites a file/symbol pair and its live-caller chain instead of an observed dispatcher result.

Counts: Critical 0 · High 0 · Medium 0 · Low 4.

- [FB-08-01 - The security rule kind is advisory-only, and the doc claims real effects for every asset kind (Low)](#fb-08-01)
- [FB-08-02 - Shared rule kinds bind nothing when unbound, contrary to the doc (Low)](#fb-08-02)
- [FB-08-03 - The execution log's applied flag conflates notice-only execution with state change (Low)](#fb-08-03)
- [FB-08-04 - Registered standing rules are not in the Observation (Low)](#fb-08-04)

## FB-08-01

**The security rule kind is advisory-only, and the doc claims real effects for every asset kind.** Low.

- Where: `src/farmbench/engine/automation-profiles.ts:148-171` (`security` ruleKind serves `generator_auto_transfer` and `security_camera`); `src/farmbench/engine/automation-assets.ts:734-746` (both `notice_only`); `src/farmbench/engine/automation-effects.ts:822-845` (unchanged state + notice); doc `lat.md/scheduler.md#Capital automation`.
- Live-caller chain: Night scheduler pass -> `runNightAutomations` -> rule loop -> `assetForRule('security')` -> `executeAutomationAsset` -> `applyAutomationEffect` -> notice-only.
- Why it is a defect: one of six published rule kinds can never change farm state, yet it is offered as a rule and its executions are reported as applied; the doc sentence "applies real Night effects for every asset kind ... camera monitoring and generator standby" is false for two of nine asset kinds.
- Fix: give `security` a real persisted effect (theft factor read by the theft pass) or remove it from `AUTOMATION_RULE_KINDS`; correct the doc to 7 state-effect + 2 notice-only asset kinds.
- Evidence status: source-verified; not re-probed.

## FB-08-02

**Shared rule kinds bind nothing when unbound, contrary to the doc.** Low.

- Where: `src/farmbench/engine/automation-assets.ts#assetForRule` (`:372-396`), `#boundAssetIdsForRules` (`:405-420`); profiles `automation-profiles.ts:91-171`; doc `lat.md/scheduler.md#Capital automation` ("an enabled explicit or legacy-kind rule binds exactly one asset").
- Live-caller chain: `runNightAutomations` -> `assetForRule(kind, targetId, assetId)` -> undefined when >1 candidate -> `no_execution_seam` advisory.
- Why it is a defect: `overnight_work_continuation` has three asset kinds and `security` two; without an explicit `assetId` (or a unique linked/field match) the rule silently executes nothing even though the assets exist and are serviced. The advisory does explain it, but the documented binding guarantee is wrong.
- Fix: correct the doc, split the advisory code (no asset vs ambiguous), and require/derive `assetId` for multi-asset kinds.
- Evidence status: source-verified; not re-probed.

## FB-08-03

**The execution log's applied flag conflates notice-only execution with state change.** Low.

- Where: `src/farmbench/engine/automation.ts#executeAutomationAsset` (`:188-215`), `#runNightAutomations` execution entries (`:739-750,783-790`).
- Live-caller chain: Night pass -> `executeAutomationAsset` -> `didWork` from notes -> `AutomationExecution.applied` -> persisted `lastAutomationNight`.
- Why it is a defect: for `security_camera` (powered) and `generator_auto_transfer` (during an outage) the state is unchanged but `applied` is true and the asset wears; an agent or audit reading the log cannot tell a real effect from a notice.
- Fix: record `stateChanged: effect.state !== state` and a separate `notices` array; base wear on `stateChanged`.
- Evidence status: source-verified; not re-probed.

## FB-08-04

**Registered standing rules are not in the Observation.** Low.

- Where: `src/farmbench/engine/observe.ts:1681-1685` (only automation load/backup in the work-order gate view); rules read via `get_automation_status` (`src/farmbench/tools/registry/operations.ts:779+`); Evening prompt `src/farmbench/providers/prompt.ts:632-637`.
- Live-caller chain: `get_observation` -> `buildObservation` (no rule list) -> agent; separate `get_automation_status` call needed.
- Why it is a defect: an agent acting from the observation cannot see the registered rules or their kinds before Night, and the prompt does not name the status tool in its Night list.
- Fix: add an `automation` block (enabled rules + asset status) to `Observation` and name `get_automation_status` in the Evening prompt.
- Evidence status: source-verified; not re-probed.
