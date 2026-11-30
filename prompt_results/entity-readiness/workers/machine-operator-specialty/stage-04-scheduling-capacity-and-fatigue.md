# Stage 4: Scheduling, capacity and fatigue — Machine operator specialty

**Stage verdict: Partially functional.**

All material claims are **source-verified** against current `src/` unless the row is explicitly marked `committed-artifact`, `runtime-probed`, `source-only` or `historical`. This is a source-only re-run: no fixed-seed public-dispatcher probe was authorized, so seed/ruleset/opening-scenario/horizon are **not applicable** and dispatcher success is **not runtime-probed**. Source arithmetic can establish a defect but cannot claim a runtime success.

## Evidence matrix

| Gate / claim | Current source evidence (file:symbol) | Class | Status |
|---|---|---|---|
| Standing duty & rest | `workforce.ts:296` `setStandingDuty`; `labor-system.ts:719,1261` Night domain pass advances rest/availability. | source-verified | pass |
| One operator, one machine | `scheduler/index.ts:1100-1138` `usedOperatorIds`/`usedMachineIds` prevent double-booking; truck slots for haul (`:1093-1097`). | source-verified | pass |
| Availability, fatigue & Night recovery | `src/farmbench/engine/labor.ts:144-164,289,418` `updateWorkerDay` / `workerAvailable`; `src/farmbench/engine/labor-system.ts:876-893,1020-1044` Night forces `orderHours=0` and applies −12 recovery to ordinary hands; skipped for overtime, injury and outstanding `nightWorkExposure` (+5/chore instead). | source-verified | partially fixed |
| Contractor overflow | `scheduler/index.ts:1211-1214` surfaces `hire_contractor` as enabling tool; `contractor-capacity.ts#bookContractor` enforces capacity/ceiling. | source-verified | pass |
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

Over-capacity requests queue or route to a contractor rather than being paid and dropped.

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **fully functional at source level** in current source; current symbol(s) verified: `COLD_START_REFUSED`, `FUEL_EMPTY`, `MACHINE_LAID_UP`. No open finding is carried by this stage in current source. No runtime provider or full suite was run.
