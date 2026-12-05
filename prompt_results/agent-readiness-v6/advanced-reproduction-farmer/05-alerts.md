# 5 — Alerts (prompt 70)

**Verdict: Partially functional** (source-verified; runtime not re-probed).

`advancedReproductionAlerts` (`engine/advanced-reproduction.ts:451`) emits one
alert per incomplete protocol: id `repro:{protocol.id}`, message "Timed AI due
on {herdId} (overdue); call get_advanced_reproduction_status", severity
medium/high (overdue), `enablingTool: 'get_advanced_reproduction_status'`.
It is spread into observation alerts by
`engine/observe-views.ts#buildObservation`-adjacent alert assembly (l.3396),
so pending AI is visible without a status call — good.

Gaps: the enabling tool is the **read** tool, not the resolving action (Night
resolves automatically; the agent action after a failed AI is
`schedule_sync_protocol` again, which is never named). No alert fires on
failure, on `succeeded`-but-not-bred (AR-06), or when the 8-record lifetime
cap blocks rebooking (AR-05). Alert persistence is recomputed from state each
observation (no stored notice), so a completed protocol's outcome is only
visible via the status tool's raw records.
