# Stage 12: Profit, invariants and repeatability

**Stage verdict: Not verifiable** (no fixed-seed run was executed or authorized).

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | all acquisition/operation/ledger/scoring tools registered once |
| Reachable | PARTIAL | T2 qualification prerequisite (RT1-TIER-QUAL) |
| Executed | PASS (static) | handlers → engine → Night systems → ledger/scoring traced in source |
| Effective | PARTIAL | used NAV basis understated (RT1-USED-NAV) |
| Observable and recoverable | PASS | status/alerts/codes traced in stages 3-11 |
| Settled and durable | PASS | `postLedgerEntry` balanced postings; `assertStateInvariants` post-invoke and night close |
| Repeatable and economical | NOT VERIFIED | no fixed-seed 365-day tractor-year; guard paths source-verified only |

## Trace

A full source-level year is reconstructible: buy or lease (`machinery.ts:831/1681`) → configure T2 implement (`machinery-configure.ts:145`) → work orders bind and run with 14 L/h burn and weather wear (`machinery-system.ts:258`) → refuel from the 2,000 L yard tank (`machinery-logistics.ts:796`) → 100 h/500 km service and breakdown/repair clocks (`machinery-system.ts:2680`, `machinery-repair.ts:57`) → lay-up/cold exposure and sale/auction → receivables and NAV (`scoring.ts#scoreFarmRun`, machinery bucket at `:780`). `runTick` (`src/farmbench/engine/tick.ts`) advances the clock then runs `CANONICAL_SYSTEM_ORDER` systems and checks invariants; `endPhase` resolves nightly validation (`lat.md/simulation.md#Tick ordering`). `assertStateInvariants` (`src/farmbench/engine/state/invariants.ts`) is called post-invoke (`dispatcher.ts:1620`) and on night close/snapshot reads, checking unique ids, non-negative money, ledger cash vs `finance.cashCents`, work-order/effect coupling and per-domain seams; `assertNavBreakdownReconciles` (`scoring.ts`) keeps NAV parts summing to the whole. `buildObservation` (`src/farmbench/engine/observe.ts`) publishes status, alerts, deadlines and opportunities.

Persistence across a tick/year is structural: `dayOrdinal`/`clockAtTick` convert ticks to dates, and `layUpThroughYearIndex`/`leaseExpiry` survive rollover. Guard paths (mud, frost, empty tank, breakdown, cold start) fail safely in source (stage 11) but were not dispatched. Technical support and economic viability are reported separately: technical support is largely present and source-wired; economic viability is **not established** because no seeded season was executed and the used purchase path carries a 2.15M¢ NAV shortfall (RT1-USED-NAV). Neither a generic reference seed nor a single seed was used to claim this entity profitable.

## Entity-specific checks

- A second season would retain hours/condition/service/resale stamps through `withRecomputedResale` and persisted seams; this is a source-level expectation, not a demonstrated replay.
- Invariants include the machine's asset in NAV and its costs in the ledger; scoring uses forced/holding bases with a machinery haircut (`scoring.ts:1056/1088`).
- Fixed-seed dispatcher probe: **skipped**; runtime behavior was not re-probed.

## Findings

- No new source finding. RT1-USED-NAV (Medium) and RT1-TIER-QUAL (Medium) bound economic/reachability confidence; no profitability verdict is issued. See `findings-and-fixes.md`.

Back to the [pack index](README.md).
