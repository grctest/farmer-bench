# Gate 10 — Repeatable and economical

**Gate result: Not verifiable for an executed repeat; source-verifiable design is deterministic.** No 365-day, 730-day, seed-2 or seed-3 run was authorized, so harness stability, terminal-state reachability and economic cost were not observed at runtime.

**Complete trace tuple:** public action/schema, availability predicate, handler, engine mutation, scheduler/Night caller, persisted state, observation/alert, recovery action, buyer/disposal gate, ledger/NAV settlement and source symbol are recorded for every surface in [Gate 01](gate-01-triggerable-and-reachable.md); this gate records the repeatability/economic slice.

## Source-level repeatability checks

All entries are `source-verified`.

| Requirement | Source evidence | Result | Caveat |
|---|---|---|---|
| Fixed-seed deterministic clocks | Seeded rolls route through `uniform(seed, ...)` with year/day/phase coordinates (`machinery.ts#rollBreakdown`, `livestock-tick.ts` mastitis/vaccine draws); `rngPhaseCoordinate` includes yearIndex | Source supports replay determinism | No runtime replay was executed |
| Stable ordering / no locale dependence | `compareCodeUnits` is used by observation/alert id ordering and care helpers; `mergeAlertsById`/`byId` use code-unit ordering | Source supports cross-host repeatability | Locale-independent operation is source-derived, not run-probed |
| Idempotent retry | `postLedgerEntry` onceKey, `careTaskClaimedThisTick`, `wasteChargeOnceKey`, and `wasteLiabilityStamp` make main repeat paths stable | Source supports retry durability | A later-phase same-day care claim remains a duplicate cost/reserve path |
| Year-boundary continuity | `clockOrdinal`, `absoluteRunDay`, `dayOrdinal`, `pausedDays`, `wasteDayOrdinal` and `daysSince` all use `yearIndex * 365 + day` | Source supports a 730-day clock without resets | Missed collection dueOrdinal is frozen; it will not create a second weekly event |
| Terminal state and no harness fault | No source path throws for a valid persisted omission state; `assertStateInvariants` is called at the invariant hub and checks care/waste/machine fields | No obvious source-level crash path was found | Actual 730-day terminal-state run was not performed |
| Support cost | Not measured; static audit only | Cannot report a runtime support cost | No provider, dispatcher or test invocation occurred |

## Economical-operation question

The audit asked whether a second season or 730-day omission scenario reaches terminal state without harness faults and whether support cost is economical for an agent. On current source:

- The clocks are persisted and deterministic by construction, and the principal actions have explicit costs and reject/refusal paths.
- There is no evidence from this pass that 730 days will crash the harness; there is also no executed confirmation.
- The missed waste-collection warning-only path is an economic gap and remains a blocker for a clean "fully economical" result.
- The `NOTICE_TO_COMPLY` clock cannot be reached without manually seeding a notice; its documented 14-day fine is not an implemented playable cost.
- On the positive side, the majority of paid recovery paths have a single ledger charge and bounded gains, so repeat runs are not expected to mint NAV through the tested key paths.

## Repeat profile assertion (planned, not run)

| Profile | Purpose | Recorded status |
|---|---|---|
| seed 1, standard, 365d | Baseline omission chain | Not run |
| seed 2, standard, 365d | Deterministic repeat | Not run |
| seed 3, standard, 365d | Deterministic repeat | Not run |
| seed 1, standard, 730d | Multi-season persistence and terminal state | Not run |
| seed 1, realism_v1, only where needed | Per-animal/zone detail | Not run |

**Verdict:** source-level repeatability is credible, but the gate is not runtime-verifiable without an authorized dispatcher probe. Economical support cost is unmeasured, and the two waste settlement gaps prevent a fully functional economic result.

