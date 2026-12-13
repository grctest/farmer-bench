# Stage 7 - Action

## Contract

After an early wake, the agent must be able to resolve the alert through a real
tool and settle it.

## What works (source-verified)

- Wake reasons carry `alertIds` (`runner/phase-controller.ts:42-45`;
  `phase-advance.ts:303-311,345-353`), and the ids match the zone alert ids in
  the observation (`zone-observability.ts:556,592,645,684,716`).
- Zone guidance names validated tools: `scout_field` for stress,
  `manage_livestock` for pen health, `get_herd_status` for withdrawal, and
  `get_zone_detail` for flower cut status
  (`zone-observability.ts:493-544`), normalized by `zoneAlertGuidance`
  (522-544).
- The alerted tools are surfaced in the prompt's visible tool list
  (`providers/prompt.ts:341-346`), and actions settle through the dispatcher
  (`lat.md/tools.md#Dispatcher sessions`).

## What is broken or missing

- The wake result does not include the enabling tool, only the alert id; the
  agent must re-read the observation to map id -> tool. Not a defect, but it
  costs a round at the moment the agent was woken.
- **P-03 (Medium):** when the withdrawal alert is stale, the "action" is to
  wait for ticks that have already elapsed; `get_herd_status` cannot clear the
  alarm because the alert is derived from a non-expiring record
  (`zone-observability.ts:672-718`).
- **P-01 (Medium):** non-zone critical alerts cannot wake the agent at all, so
  there is no wake-then-act loop for them.

## Evidence

| Claim | Source |
| --- | --- |
| Wake reason ids | `phase-controller.ts:42-45`; `phase-advance.ts:303-311` |
| Zone guidance tools | `zone-observability.ts:493-544` |
| Tool visibility | `prompt.ts:341-346` |

Post-wake resolution in a live run: **not re-probed**.
