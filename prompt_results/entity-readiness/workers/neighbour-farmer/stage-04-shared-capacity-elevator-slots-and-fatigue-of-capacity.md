# Stage 4: Shared capacity, elevator slots and fatigue of capacity — Neighbour farmer

**Stage verdict: Partially functional.**

All material claims are **source-verified** against current `src/` unless the row is explicitly marked `committed-artifact`, `runtime-probed`, `source-only` or `historical`. This is a source-only re-run: no fixed-seed public-dispatcher probe was authorized, so seed/ruleset/opening-scenario/horizon are **not applicable** and dispatcher success is **not runtime-probed**. Source arithmetic can establish a defect but cannot claim a runtime success.

## Evidence matrix

| Gate / claim | Current source evidence (file:symbol) | Class | Status |
|---|---|---|---|
| Unified queue | `elevator.ts:1211-1240` `unifiedElevatorQueueBu`/`unifiedQueueIdleCostCents` combine farm bookings with NPC arena slots; `tools/registry/logistics.ts:548-574` exposes the queue tool. | source-verified | pass |
| NPC capacity | `competitor-arena.ts:104-137` publishes shared slots with capacity and booked units; `npc-hansen` 35% contractor capacity and 6 machines are catalog capacity limits. | source-verified | pass |
| Slot integrity | Bookings are persisted and first-come; a slot cannot be forged by caller (`logistics.ts#bookElevatorSlot`). Standing does not grant priority. | source-verified | pass / doc drift |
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

Capacity exhaustion queues rather than personal fatigue; standing-based slot priority is not implemented — document actual first-come policy.

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **fully functional at source level** in current source; current symbol(s) verified: `community.ts`, `community.ts`, `credit.ts`, `delegation.ts`, `elevator.ts`, `labor-system.ts`. No open finding is carried by this stage in current source. No runtime provider or full suite was run.
