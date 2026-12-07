# Stage 13 — Profit, invariants and repeatability

**Stage question:** Can a fixed-seed 365-day alfalfa year be reconciled through seed, inputs, four graded cuts, receivables, inventory and NAV, with stand-age decay durable across seasons and guard paths failing safely?

## Gate verdicts

| Gate | Verdict | Evidence class |
|------|---------|----------------|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Not verifiable | — |
| Effective | Not verifiable | — |
| Observable & recoverable | Pass | source-verified |
| Settled & durable | Pass (invariants exist) | source-verified |
| Repeatable & economical | Not verifiable | — |

## Evidence matrix

| Claim | Exact file:line / symbol | Evidence class | Verdict |
|-------|-------------------------|----------------|---------|
| Tick pipeline | `src/farmbench/engine/tick.ts#runTick` | source-verified | confirmed |
| Observation build | `src/farmbench/engine/observe.ts#buildObservation` | source-verified | confirmed |
| Ledger posting | `src/farmbench/engine/ledger.ts#postLedgerEntry` | source-verified | confirmed |
| Scoring | `src/farmbench/engine/scoring.ts#scoreFarmRun` | source-verified | confirmed |
| Invariants | `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | source-verified | confirmed |
| NAV helpers | `src/farmbench/engine/scoring-nav-helpers.ts` | source-verified | confirmed |
| Paper gross 6 t/ac × 15,000¢/t = 90,000¢/ac | `alfalfa.json` | source-verified | paper only (not realised) |
| Stand-age decay durable across years | `crop-quality.ts:592` | source-verified | logic confirmed, not run |

## Full trace

`runTick` → agronomy Night → stand advance + storage decay → ledger charges → scoring/NAV → invariants. A full year would additionally route planting, cutting and sales through the dispatcher.

## Source-verified specifics

- The scoring/NAV and invariant machinery exists and includes inventory and liabilities.
- Source arithmetic shows grade/rain/moisture/stand-age all move the realised figure away from the 6 t/ac × price paper gross.

## Gaps

- **No fixed-seed run was performed** (explicitly forbidden by the task), so technical repeatability and economic viability are **not verifiable**. This is the honest verdict, not a failure of the entity.
- The 15,000¢/t catalog reference vs 20,000¢/t prompt reference changes the paper gross; see AF-ALF-L1.
