# Stage 13 — Profit, invariants and repeatability

**Stage question:** Does a fixed-seed 365-day run reconcile purchase/lease, diesel, attach/travel hours, maintenance, breakdowns, repair parts, lay-up and resale through receivables and NAV, and does a second season persist condition/hours/service memory with safe guard paths?

**Evidence base:** source-verified wiring; economic reconciliation **not performed**.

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
| Night tick runs machinery | `engine/tick.ts:87` | source-verified | true |
| Ledger single cash mutation | `engine/ledger.ts:147` | source-verified | true |
| Invariants on post-invoke state | `engine/state/invariants.ts:117` | source-verified | true |
| NAV includes machinery | `engine/scoring.ts:574` | source-verified | true |
| Condition/hours/service persist | `engine/state/types.ts` machine fields; `engine/machinery-system.ts` | source-verified | true |

## Trace

`runTick` -> machinery Night pass -> ledger -> `assertStateInvariants` -> `scoreFarmRun` -> snapshot -> next season.

## Specifics and gaps

- **Economic: not verified.** No run performed; no profitability inferred from the reference scenario or one seed.
- **Technical:** settlement and persistence seams are wired; no double-post found in source.
