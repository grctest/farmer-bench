# Stage 10: Cold start, winter lay-up, fuel reserve and trafficability — Machine operator specialty

**Stage verdict: Functional.**

All material claims are **source-verified** against current `src/` unless the row is explicitly marked `committed-artifact`, `runtime-probed`, `source-only` or `historical`. This is a source-only re-run: no fixed-seed public-dispatcher probe was authorized, so seed/ruleset/opening-scenario/horizon are **not applicable** and dispatcher success is **not runtime-probed**. Source arithmetic can establish a defect but cannot claim a runtime success.

## Evidence matrix

| Gate / claim | Current source evidence (file:symbol) | Class | Status |
|---|---|---|---|
| Cold start & lay-up | `machine-capability.ts:233-250` `COLD_START_REFUSED`; `:140-151` `MACHINE_LAID_UP` with `unlay_machine`; `machinery.ts:1307-1345` `coldStartFailureRisk`. | source-verified | pass |
| Fuel reserve | `machine-capability.ts:252-281` `FUEL_EMPTY` at 5 L reserve (`FUEL_TANK_RESERVE_L`) and `FUEL_REQUIRED`, both with `refuel` enabling tool. | source-verified | pass |
| Trafficability | `scheduler/index.ts:832,1085,1445` and `registry-work-order-planting.ts:664,1371` gate wet/frozen fields with an explicit override. | source-verified | pass |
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

All four conditions change execution or cost and have public recovery tools — the prior 'execution-only' finding is resolved.

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **fully functional at source level** in current source; current symbol(s) verified: `COLD_START_REFUSED`, `FUEL_EMPTY`, `MACHINE_LAID_UP`. No open finding is carried by this stage in current source. No runtime provider or full suite was run.
