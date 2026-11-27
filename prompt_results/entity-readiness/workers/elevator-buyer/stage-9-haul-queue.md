# Stage 9 — Haul booking queues and contested slots

**Verdict: Partially functional.** Runtime not re-probed.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| `schedule_delivery` OUT_OF_HOURS/SLOT_FULL | `src/farmbench/tools/registry/logistics.ts:1189-1206` | source-verified |
| `elevatorQueueCost` callers | `src/farmbench/tools/registry/logistics.ts:991,1493` | source-verified |
| Shared slots from competitor arena | `src/farmbench/engine/competitor-arena.ts:104-137` | source-verified |

## Complete trace

- Queued bushels determine wait hours/idle cost at the published unloading rate and 10-hour day; `activate_work_order` activates queued hauls.
- `ELEVATOR_DAILY_BU_CAP=5000` and per-receiver caps bound bookings; `SLOT_FULL` reports the next day.
- NPC contention is aggregate via the first competitor only (EL-02).

## §3 specific checks

- A queued haul has an actionable activation path and observable queue position.
- Slot allocation reaches the ledger through `settle_elevator` and its persisted ticket.

## Findings raised here

- EL-02 (Medium)
