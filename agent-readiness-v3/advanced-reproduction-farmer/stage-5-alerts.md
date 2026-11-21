# Stage 5 — Alerts

## Intended behavior

`lat.md/livestock-systems.md#Advanced reproduction`: `advancedReproductionAlerts` surfaces pending AI. `lat.md/tool-domains.md` and `lat.md/tool-catalog.md#Observation and memory` describe observation as the agent's grounding surface; `lat.md/finance.md#Obligations, tax, and bankruptcy` shows alerts paired with `enablingTool` follow-ups for actionable deadlines.

## What works now

- `advancedReproductionAlerts` emits one `event` alert per unresolved protocol with id `repro:${protocol.id}`, message `Timed AI due on ${herd.id}${now > due ? ' (overdue)' : ''}`, and severity `medium` (due) or `high` (overdue) (`src/farmbench/engine/advanced-reproduction.ts:343-370`).
- The alerts are merged into observation in `buildObservation` (`src/farmbench/engine/observe.ts:922`). Seed-1 probe after a booking: `alerts: [{"id":"repro:SYNC-H-002-0-1","kind":"event","message":"Timed AI due on H-002","severity":"medium"}]`.
- `get_advanced_reproduction_status` independently reports `pending: advancedReproductionAlerts(state).length` alongside each herd's protocol/transfer arrays (`src/farmbench/tools/registry/advanced-reproduction.ts:82-106`). Probe: `pending:1` with one outstanding protocol.
- The alert survives the full pre-window period: the same protocol appeared as pending from day 1 through day 11 and disappeared after Night resolution (probes 2 and 6).

## What is broken / missing now

1. **No enabling/manual follow-up (AR-09, Low).** The repro alert has only `id`, `kind`, `message`, `severity` — no `enablingTool`, no `action`, no `dueDay`/`daysUntil`. The agent cannot do anything with a "Timed AI due" alert: resolution is automatic at Night (`src/farmbench/engine/labor-system.ts:544`), and there is no `resolve_timed_ai` tool or "perform AI now" action. Compare `finance` deadlines, which carry `enablingTool` (`observe.ts` deadlines array; probe excerpt showed `get_upcoming_obligations`). The alert is pure information, not a decision enabler.
2. **Overdue alerts are monotonically high but never expire or resolve.** `advancedReproductionAlerts` keeps emitting `high` severity for an overdue protocol forever if Night resolution is skipped (e.g. run terminated), with no `completed`/`expired` terminal state or suppression.
3. **No alert for transfer outcomes or donor readiness.** Since ET resolves immediately (`advanced-reproduction.ts:296-339`), there is no pending-transfer state to alert; success/failure appears only in the transfer array of `get_advanced_reproduction_status`, which the agent must poll manually. No alert tells the agent that a recipient is `bred`, that a donor is depleted (there is no donor supply), or that a herd is approaching a breeding window.
4. **Alert does not publish the due date or the herd's sire/protocol choice.** The message omits `aiDay`, `protocolId`, and any semen/sire selection (unavailable anyway, AR-06), so an agent cannot triage "which protocol is due when" from alerts alone.

## Exact fixes

- Add `enablingTool` and structured fields (`dueYearIndex`, `dueDay`, `daysUntil`, `protocolId`, `herdId`) to the repro alert shape in `advancedReproductionAlerts` (`advanced-reproduction.ts:343-370`); point `enablingTool` at `get_advanced_reproduction_status` or a new manual-resolve action if one is added.
- Add terminal `expired`/`skipped` protocol states and stop alerting on them; suppress duplicate alerts across repeated observation calls if needed.
- Emit a one-shot `event` alert on ET settlement (success/failure) and on calving of an assisted conception, so the agent can confirm the loop closed without polling raw state.
- Include the resolved `aiDay` and any `sireId`/`semenSku` in the alert message once those fields exist (AR-06).

## Findings

AR-09, AR-06.
