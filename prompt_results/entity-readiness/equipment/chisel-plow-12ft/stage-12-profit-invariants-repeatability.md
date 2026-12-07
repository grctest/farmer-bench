# Stage 12 — Profit, invariants and repeatability

**Stage question:** Does a fixed-seed 365-day year reconcile, do condition/residue/compaction persist into a second year, and do `assertStateInvariants`, `postLedgerEntry` and `runTick` hold on guard paths?

**Evidence base:** source-verified for wiring; economic reconciliation **not performed** (no runtime probe authorised).

## Gate verdicts

| Gate | Verdict | Evidence class |
|---|---|---|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Pass | source-verified |
| Effective | Pass | source-verified |
| Observable & recoverable | Pass | source-verified |
| Settled & durable | Pass | source-verified |
| Repeatable & economical | **Not verifiable** | not re-probed |

## Evidence matrix

| Claim | Location | Evidence class | Verdict |
|---|---|---|---|
| Night tick runs the machinery system | `engine/tick.ts:87` (`runTick`) | source-verified | true |
| Ledger post is the single cash mutation | `engine/ledger.ts:147` (`postLedgerEntry`) | source-verified | true |
| Invariants run on post-invoke state | `engine/state/invariants.ts:117`; `runner/dispatcher.ts` | source-verified | true |
| NAV includes machinery | `engine/scoring.ts:574` | source-verified | true |
| Field soil/residue persist in state | `engine/state/field-state.ts` | source-verified | true |

## Trace

`runTick` -> machinery Night pass (wear, service, breakdown, repair completion, lay-up, cold exposure, odometer) -> ledger posts -> `assertStateInvariants` -> `scoreFarmRun` -> persisted snapshot -> next year reads the same machines and fields.

## Specifics and gaps

- **Economic result: not verified.** No fixed-seed run was executed, so neither profit nor loss is claimed. A source-only audit cannot prove a dispatcher path succeeds.
- **Technical result:** the settlement and persistence seams are wired and no double-post was found in source.
- Repeatability across a year boundary relies on `layUpThroughYearIndex` and persisted condition; not runtime-probed.
