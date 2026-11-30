# Stage 4: Operating hours, slots and capacity — the buyer's schedule — Elevator buyer

**Stage verdict: Partially functional.**

All material claims are **source-verified** against current `src/` unless the row is explicitly marked `committed-artifact`, `runtime-probed`, `source-only` or `historical`. This is a source-only re-run: no fixed-seed public-dispatcher probe was authorized, so seed/ruleset/opening-scenario/horizon are **not applicable** and dispatcher success is **not runtime-probed**. Source arithmetic can establish a defect but cannot claim a runtime success.

## Evidence matrix

| Gate / claim | Current source evidence (file:symbol) | Class | Status |
|---|---|---|---|
| Hours constant & queue | `elevator.ts:43` `ELEVATOR_OPERATING_HOURS_PER_DAY=10` feeds `elevatorQueueCost` (`:149-174`). | source-verified | pass / gap EL-03 |
| Admission gate | `tools/registry/logistics.ts:625-636,1195-1206` `OUT_OF_HOURS` uses catalog `deliverySlots` via `deliverySlotsForDest` (`:241`), not the 10-hour constant. | source-verified | open gap |
| Slot integrity | `competitor-arena.ts:104-137` shared slots persist farm bookings; double booking refused with `SLOT_FULL` and next day. | source-verified | pass |
| Moisture gate | `elevator.ts:487` `buyerDispositionForMoisture` gates wet grain acceptance. | source-verified | pass |
| Fixed-seed 365-day dispatcher success | No operator authorization; not re-probed. Committed reference artifacts are dated evidence only. | source-only | not verifiable |

## Complete trace

- **Exposed** — Tool/action and exported schema are registered once in the correct phase/domain and provider-visible.
- **Reachable** — The correct agent reaches the action from the opening state with no forged values or hidden prerequisite.
- **Executed** — Dispatcher validation/normalization routes to the real handler and the engine/scheduler/Night pass runs.
- **Effective** — The persisted production, quality, risk or economic variable changes from engine-derived truth.
- **Observable / recoverable** — Observations, notices and specific rejection codes disclose state, prerequisites and the next enabling tool.
- **Settled / durable** — Ledger/NAV post once and invariants/snapshots survive the next tick, phase and year boundary.
- **Repeatable / economical** — A second cycle works and guard paths fail safely; entity profitability is not inferred from the reference run.

## Gap / agent consequence

Hours bound queue demurrage while catalog slots bound admission; document rather than call the constant the receiving gate.

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **partially functional** in current source; current symbol(s) verified: `FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE`, `MAX_SPEND_AUTHORITY_CENTS`. Open finding(s) carried here: `EL-03`. No runtime provider or full suite was run.
