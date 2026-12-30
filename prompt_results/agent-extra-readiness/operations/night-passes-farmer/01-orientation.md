# 01 — Orientation

## Question

Does the agent see the registered standing rules and their kinds before Night,
and can it discover the tools that configure them?

## Contract and source trace

`lat.md/scheduler.md#Standing night automations` says `set_automation` adds or
cancels bounded rules, validates exact asset bindings, and that
`AUTOMATION_RULE_KINDS` lists the rule kinds. `lat.md/scheduler.md#Capital
automation` says `get_automation_status` projects the rule layer read-only with
`ruleAssets`, `assetEffects` and `exchange`. `lat.md/simulation.md#Phase clock`
says Night has zero agent rounds.

Source path:

- `src/farmbench/engine/state/advanced-systems-state.ts#AUTOMATION_RULE_KINDS`
  defines the six kinds.
- `src/farmbench/tools/registry/operations.ts#set_automation` stores rules;
  `#get_automation_status` projects them.
- `src/farmbench/engine/observe-views.ts#projectAutomationView` builds the
  `infrastructure.automation` slice used by `buildObservation`
  (`src/farmbench/engine/observe.ts#buildObservation`).
- `src/farmbench/providers/prompt.ts` line 653 adds the evening-only reminder
  naming `set_automation` and `manage_water_ops`.

## Probe evidence (`probe-night-passes-surface.seed1`, `probe-night-passes-observation.seed1`)

- `availableTools(session)` contains `set_automation`, `buy_automation`,
  `sell_automation`, `service_automation`, `get_automation_status` and
  `manage_water_ops`.
- After two `set_automation` calls, `get_automation_status` and
  `buildObservation(...).infrastructure.automation` both list the rules.
- `infrastructure.automation.ruleKinds` is the full six-kind list, and
  `.catalog` lists each asset kind's `ruleKind`, `minScale` and `scaleBasis`
  (e.g. `robotic_milker -> set_milking: 40head`).
- `runtime-probed` output for `set_automation` succeeds with both camelCase and
  snake_case arguments (`ruleType`/`rule_type`, `fieldId`/`field_id`).

## What works

- Orientation before Night is real: rules, kinds, asset profiles, scale gates
  and the last Night's executions (`infrastructure.automation.lastNight`) are
  all present in the observation.
- The Evening prompt tells the agent that Night is passive and that
  `set_automation` resolves at Night, so the agent can commit before
  `end_phase`.

## What is broken or missing

- The provider-visible `set_automation` schema is the generated fallback union
  (48 properties, most unrelated) with only snake-case spellings of the real
  arguments (`rule_type`, `rule_id`, `field_id`, `herd_id`) and
  `additionalProperties: false`. The description does not name any of them
  (finding F6; `probe-night-passes-schema.seed1.out`).
- `get_automation_status` does not include `lastNight`; only the observation
  path does.
- `set_automation`'s default `AUTO-<kind>` id hides overwrites (F3), which
  affects what the agent thinks it registered.

## Fixes

- Add an explicit `inputSchema` and parameter documentation to the
  `set_automation` entry in `src/farmbench/tools/registry/operations.ts`.
- Add `lastNight` to `get_automation_status` by reusing
  `projectAutomationView`.
- Make rule-id collision explicit (F3).

## Status

- Evidence class: `source-verified`, `runtime-probed`, `docs-verified`
- Outcome: **works**, with the schema/id usability findings above.
