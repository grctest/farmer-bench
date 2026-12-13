# Stage 7 - Action

## Contract

The agent must be able to act on a critical alert through a real tool and
settle it.

## What works (source-verified)

- Alerts carry `enablingTool` or `requires` when a feed supplies one
  (`engine/observe.ts:1702-1707`), and work-order alerts name concrete tools
  such as `activate_work_order`, `repair_machine`, `refuel`,
  `delegate_work_order`, `get_zone_status`, `get_action_capacity` and
  `resume_work_order` (`observe-views.ts:4278-4335`).
- Zone alerts derive `requires`/`enablingTool` from `ZONE_ALERT_GUIDANCE`
  (`zone-observability.ts:493-544`).
- The prompt's visible tool list pulls enabling tools from alerts first
  (`providers/prompt.ts:341-346,356-367`), so an alerted tool stays advertised
  within the 200-name cap.
- Actions settle through the dispatcher's transactional path
  (`lat.md/tools.md#Dispatcher sessions`).

## What is broken or missing

- **A-03 (Medium):** the fallback `enablingTool` inference
  (`observe-views.ts:4440-4451`) parses `requires` and the message regex
  `/call ([a-z][a-z0-9_]*)/` without validating the name against the registry,
  and the three appended feeds bypass even that
  (`observe.ts:3964-3972`). A text-only agent can follow an unregistered tool
  name into `UNKNOWN_TOOL`, contrary to the phantom-tool guarantee in
  `tools.md#Tool contracts and perception`.
- Alerts with only `requires` prose and no tool have no guaranteed next step
  (e.g. cash-flow alert is only emitted when critical,
  `observe-views.ts:4653-4663`).

## Evidence

| Claim | Source |
| --- | --- |
| Alert tool fields | `observe.ts:1702-1707` |
| Work-order tools | `observe-views.ts:4278-4335` |
| Zone guidance | `zone-observability.ts:493-544` |
| Tool-name curation | `prompt.ts:341-367` |
| Unvalidated inference | `observe-views.ts:4440-4451`; `observe.ts:3964-3972` |

Whether a critical alert resolves in a live run: **not re-probed**.
