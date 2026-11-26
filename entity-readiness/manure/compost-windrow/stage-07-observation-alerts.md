# Stage 07 — Observation and alerts — compost windrow

Gate classification: **Partial (F-09)**.

## Evidence matrix

| Claim (label) | Source |
|---|---|
| source-verified: cured alert wired to observation | `manure-storage.ts#manureAlerts:743-752`, `observe-views.ts:2807` |
| source-verified: status turn/temperature/cured | `tools/registry/manure-storage.ts:84-92` |
| source-verified/absent: no turn-due or cure-due alert | grep of `manureAlerts` shows only `manure:full` and `manure:cured` |
| source-verified/absent: no enabling tool for cured alert | `observe-alerts.ts#NOTICE_TOOL_BY_CODE:1989-2080` has no `manure:` entry; `salesAlertEnablingTool` has no `manure:` prefix |

## Full implementation trace

Public tool/action: `manage_manure action:status`; no windrow-specific status tool.

Schema/registration: read-only within `manage_manure`.

Availability: always.

Handler → engine mutation: none.

Scheduler/Night: cure flips at Night; next observation reflects it.

Observation/alert: `manure:cured:<id>` with `severity:'low'` and no `enablingTool`; agent must infer `manage_manure action:apply`.

Ledger/NAV/settlement: none.

Invariants: notice ids deduped.

Evidence class: source-verified; no runtime probe.

## Conclusion

Cure readiness is observable but the "next enabling tool" requirement is only partly met: no alert tells the agent when another turn is due, and the cured alert carries no explicit enabling tool.
