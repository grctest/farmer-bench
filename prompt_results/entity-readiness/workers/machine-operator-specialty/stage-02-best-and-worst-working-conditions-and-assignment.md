# Stage 2: Best and worst working conditions and assignment — Machine operator specialty

**Stage verdict: Functional.**

All material claims are **source-verified** against current `src/` unless the row is explicitly marked `committed-artifact`, `runtime-probed`, `source-only` or `historical`. This is a source-only re-run: no fixed-seed public-dispatcher probe was authorized, so seed/ruleset/opening-scenario/horizon are **not applicable** and dispatcher success is **not runtime-probed**. Source arithmetic can establish a defect but cannot claim a runtime success.

## Evidence matrix

| Gate / claim | Current source evidence (file:symbol) | Class | Status |
|---|---|---|---|
| Pre-bind machine gate | `scheduler/machine-capability.ts:100-282` `machineCapabilityVerdict` returns `MACHINE_OUT_OF_SERVICE` (condition<40 grounded), `MACHINE_LAID_UP`, `DUE_SERVICE`, `COLD_START_REFUSED`, `FUEL_EMPTY`, `FUEL_REQUIRED`; header crop scope at `:741`. | source-verified | pass |
| Trafficability | `scheduler/index.ts:832,1085,1445` blocks untrafficable fields unless `trafficOverrideFor(order)`; `tools/registry-work-order-planting.ts:664,1371` checks at creation. | source-verified | pass |
| Operator state | `scheduler/index.ts:271-377` reads skill, specialty, fatigue, injury and duty commitment; `machineCapabilityVerdict` is the shared activation/auto-dispatch gate (`:92-95`). | source-verified | pass |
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

Bad-condition assignment is rejected with a specific code before engine hours/fuel are consumed — a previously reported gap now fixed.

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **fully functional at source level** in current source; current symbol(s) verified: `COLD_START_REFUSED`, `FUEL_EMPTY`, `MACHINE_LAID_UP`. No open finding is carried by this stage in current source. No runtime provider or full suite was run.
