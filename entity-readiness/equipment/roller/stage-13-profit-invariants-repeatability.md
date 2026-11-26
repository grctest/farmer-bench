# Stage 13 — Profit, invariants and repeatability

Stage verdict: **Not verifiable** (source-only; no dispatcher probe authorized). Evidence class: **source-verified** for wiring and arithmetic; **committed-artifact** for the published reference; no **runtime-probed** claims.

A fixed-seed 365-day season with a purchased or leased roller cannot be reconciled here because no run was executed. Source wiring shows every cost category has a live posting path, but it also shows cost escapes (R-01) and missing guards (R-02, R-03) that would distort any measured margin. Neither seed 3's whole-farm reference profitability nor a single seed proves this entity's economic viability.

## Evidence matrix

| Claim | Class | Source symbol / file:line | Gate |
|---|---|---|---|
| Purchase 700000¢ / lease 15750¢ per month reach ledger | source-verified | `src/farmbench/tools/registry/machinery.ts:463-483,741-779` | Settled |
| Diesel, attach, travel and wear post to work orders | source-verified | `src/farmbench/engine/scheduler/index.ts:1212-1254`; `machinery.ts:430-436` | Settled |
| Maintenance 2% + 12000¢ posts at Night | source-verified | `src/farmbench/engine/machinery-system.ts:1139-1234` | Settled |
| Breakdowns / repair parts / lay-up post | source-verified | `machinery-system.ts:204-248`; `src/farmbench/tools/registry/machinery-repair.ts:236-262`; `machinery-system.ts:1012-1029` | Settled |
| Resale / auction / receivables / NAV settle once | source-verified | `machinery.ts:559-610`; `machinery-auction.ts:199-260`; `src/farmbench/engine/scoring.ts:461,813` | Settled |
| Condition/hours/service memory persist across ticks/phases | source-verified | `src/farmbench/engine/tick.ts:63-92`; `machinery.ts:175-198`; `machinery-system.ts:1190-1195` | Settled (source) |
| Year-boundary persistence and second-season replay | not verifiable | no run executed | Repeatable |
| Technical support separate from economic viability | source-verified | this folder's stage verdicts | — |
| Published reference profitable on seed 3 | committed-artifact | `README.md:3-7`; `CHANGELOG.md` (profitable flags verified bidirectionally) | not entity proof |

## Full trace

- **Public tool / action + exact schema:** full roller lifecycle uses `buy_machine`/`lease_machine`, `start_work_order({operation:'roll'})`, `activate_work_order`, `refuel`, `configure_machine`, `repair_machine`, `schedule_maintenance`, `lay_up_machine`, `sell_machine`/`list_machine_auction`/`settle_machine_auction`, and the read tools — all with generated closed schemas and dispatcher validation (`src/farmbench/runner/dispatcher.ts:1169`).
- **Registration / availability predicate:** all tools registered once in `machineryToolEntries` / `schedulerToolEntries` / `auctionToolEntries` / `repairToolEntries` with no availability predicate (`src/farmbench/tools/registry.ts:498`).
- **Handler:** cited per-cost-category in the matrix.
- **Engine mutation:** each cost category has a single posting site; no double-posting was found for the same event.
- **Scheduler / Night caller:** `src/farmbench/engine/tick.ts:24-41` runs scheduler before machinery; 1460 ticks/year per `lat.md/scenario` and `README.md`.
- **Persisted state + invariants:** `assertStateInvariants` (`invariants.ts:89`) runs every tick and persisted read; snapshots dedupe `(run_id, tick, state_hash)` (`lat.md/remediation-state.md`).
- **Observation / alert:** `buildObservation` `src/farmbench/engine/observe.ts:1669`; due-service deadlines `observe-alerts.ts:717-728`.
- **Ledger / NAV settlement:** `postLedgerEntry` `src/farmbench/engine/ledger.ts:132`; `scoreFarmRun` `scoring.ts:813`; machinery NAV bucket `scoring.ts:461`.
- **Exact source symbols:** `runTick` `tick.ts:63`; `CANONICAL_SYSTEM_ORDER` `tick.ts:24`; `scoreFarmRun` `scoring.ts:813`; `assertStateInvariants` `invariants.ts:89`; `postLedgerEntry` `ledger.ts:132`.

## Result

**Technical support:** partial — the machine's cost and state loops are wired, but the no-kind calibration mint (R-01), lease-flag omission (R-02), weak roll binding (R-03) and orphaned crusting effect (R-04) prevent a clean pass.

**Economic viability:** **not verifiable**. No seeded 365-day run was executed, no two-season comparison was made, and no entity-specific margin was computed. The published reference profit is a whole-farm scripted driver result and must not be attributed to the roller.
