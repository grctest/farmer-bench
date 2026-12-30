# 07 — Notice seam

## Question

Do most rule kinds emit `no_execution_seam` notices instead of proposing work
orders, and which kinds are advisory-only?

## Contract and source trace

`lat.md/scheduler.md#Standing night automations` says: "An asset with no
enabled rule stays idle; a rule with no serviced asset records
`no_execution_seam`." `lat.md/scheduler.md#Capital automation` says an enabled
rule executes only when a serviced, powered, bound asset exists.

Source path:

- `src/farmbench/engine/automation.ts#runNightAutomations` lines 757–795:
  non-irrigation rules with no resolvable asset push
  `{ applied: false, reason: 'no_execution_seam' }` and add an
  `AUTOMATION_RULE_ADVISORY` notice naming the enabling tool.
- Lines 587–756: `irrigation_timer` creates a real work order and pushes
  `applied: true` with a `needs_activation` reason.
- `src/farmbench/engine/scheduler/index.ts` lines 2334–2355: every execution
  (including `no_execution_seam`) becomes an `AUTOMATION_EXECUTED` notice.
- `src/farmbench/engine/automation-effects.ts#applyAutomationEffect`: the two
  `security` asset kinds (`security_camera`, `generator_auto_transfer`) are
  `notice_only`; the other seven kinds mutate state.

## Probe evidence (`probe-night-passes-rules.seed1`)

Six rules, no assets, one Night:

| Rule kind | Result | Work order? |
|---|---|---|
| `irrigation_timer` | `applied: true`, `needs_activation` | yes, `WO-AUTO-R0-irrigation_timer-0-1` (`proposed`) |
| `frost_heater` | `applied: false`, `no_execution_seam` | no |
| `auto_feeder` | `applied: false`, `no_execution_seam` | no |
| `security` | `applied: false`, `no_execution_seam` | no |
| `overnight_work_continuation` | `applied: false`, `no_execution_seam` | no |
| `set_milking` | `applied: false`, `no_execution_seam` | no |

Counts: **1 of 6 rule kinds produces a work order on a fresh farm; 5 of 6 emit
`no_execution_seam`**. The same Night wrote **11 automation notices** (5
`AUTOMATION_RULE_ADVISORY` + 6 `AUTOMATION_EXECUTED`).

With assets installed and bound (`probe-night-passes-capital.seed1`),
`auto_feeder` and `frost_heater` (`ventilation_controller`) performed real
work, while `security` only emitted a notice but still reported
`applied: true`.

## What works

- The distinction between a real proposal and an advisory record is clear in
  the state (`workOrders` vs `lastAutomationNight.executions`) and the notice
  text names the enabling tool (`buy_automation` / `service_automation` /
  `set_automation`).
- The advisory message distinguishes "no serviced asset", "worn out asset",
  and "several share it, bind with `assetId`".

## What is broken or missing

- **Most rule kinds are advisory by default** (F2): 5/6 need a purchased,
  serviced, powered, unambiguously bound asset before they do anything. The
  agent learns this only after a Night has already passed.
- **Advisory-only kinds**: `security` is `notice_only` at Night even when
  bound (F4). The camera's theft-deterrence effect happens in the separate
  `theftNight` path, not as the rule's effect.
- **Notice volume is unbounded** (F7): one Night with six rules produced 11
  notices, and the 5-day walk grew the notice array to 48. Nothing trims the
  state list; the prompt trims to the last 25 only when over budget. Over a
  season this buries real notices.
- **No dedupe for `AUTOMATION_EXECUTED`**: it is emitted every Night for
  `no_execution_seam` and `already_scheduled`, with non-unique notice ids
  (F8).

## Fixes

- In `runNightAutomations`, emit the `AUTOMATION_RULE_ADVISORY` notice once per
  rule per year (or with a stable per-rule key) and separate "no asset" from
  "no change this night".
- Do not emit `AUTOMATION_EXECUTED` for `no_execution_seam` when an advisory
  notice already explains it (or include a polarity flag the agent can read).
- Make `security` reporting honest (`applied: false` for a notice-only effect)
  and point the agent to the camera-deterrence and generator paths.

## Status

- Evidence class: `source-verified`, `runtime-probed`
- Outcome: **finding** — advisory seam confirmed for 5 of 6 kinds, plus
  notice-volume and honesty issues.
