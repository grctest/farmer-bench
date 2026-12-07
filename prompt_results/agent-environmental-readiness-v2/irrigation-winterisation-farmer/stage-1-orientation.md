# Stage 1 — Orientation

Does the agent see irrigation-system presence, winterisation status and the deadline?

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Yes | `get_winterisation_status` (`src/farmbench/tools/registry/infrastructure.ts:539-544`) |
| Reachable | Yes | phase `*` (`infrastructure.ts:542`) |
| Executed | Yes | `invoke` filters irrigated fields and maps status (`infrastructure.ts:545-593`) |
| Effective | Yes | reports deadline, per-field status, days until, burst state and repair cost |
| Observable | Yes | also in `observe-views.ts:1910-1925` and alert `observe-alerts.ts:1162-1178` |
| Settled/durable | N/A (read-only) | returns `state` unchanged |
| Repeatable/economical | Yes | free |

## Trace

- Tool data: `deadlineDay`, `burstRepairCostCents`, `enablingTool`, and per-field `winterised`,
  `overdue`, `dueDay`, `daysUntil`, `winterisedDay`, `burstActive`, `burstUntilDay`, `enablingTool`
  (`infrastructure.ts:548-590`).
- Alert when overdue: "irrigation is not winterised past day 280 ... call winterise_irrigation"
  (`observe-alerts.ts:1174-1179`).
- Field state: `winterisedYearIndex` / `winterisedDay` (`src/farmbench/engine/state/field-state.ts:213-214`).

## What works

Orientation is complete: the agent can tell which fields count as irrigated, whether each is winterised,
how many days remain, whether a burst is active and what the repair will cost.

## What is broken or missing

None found.

## Source symbols

`src/farmbench/tools/registry/infrastructure.ts#get_winterisation_status`. Evidence class: source-verified.
