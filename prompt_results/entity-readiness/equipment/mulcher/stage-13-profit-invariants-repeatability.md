# Stage 13 — Profit, invariants and repeatability

**Question:** Can a fixed-seed 365-day run reconcile purchase/lease, diesel, attach/travel, service, breakdowns, parts, lay-up and resale against biomass N/residue and prove a second season persists state?

## Gate verdicts

| Gate | Verdict | Evidence class |
|------|---------|----------------|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Pass | source-verified |
| Effective | Pass | source-verified |
| Observable & recoverable | Pass | source-verified |
| Settled & durable | Pass | source-verified |
| Repeatable & economical | **Not verifiable** | not re-probed |

## Evidence matrix

| Claim | Location | Class | Verdict |
|-------|----------|-------|---------|
| Tick drives orders and Night passes | `src/farmbench/engine/tick.ts:87` | source-verified | Pass |
| Ledger posts once | `src/farmbench/engine/ledger.ts:147` | source-verified | Pass |
| Invariants on post-invoke state | `src/farmbench/engine/state/invariants.ts:117` | source-verified | Pass |
| Score includes assets | `src/farmbench/engine/scoring.ts:1028` | source-verified | Pass |
| Mulcher profitability | — | **not re-probed** | Unproven |

## Reconciliation sketch (source-derived)

- Capital 1,200,000¢ new / 630,000¢ used / 27,000¢ per lease month.
- Operating: tractor diesel, 100 h service (2% + 12,000¢), repairs, 8,500¢ lay-up.
- Benefit: N credit `profile.nitrogenCreditKgHa` and residue from `terminateIntercrop`; +2.5% establishment from mulch-before-till.
- No P&L is asserted: catalog economics are `estimate`/`low`, and no seed was run.

## Specifics and gaps

- Technical path source-verified; economic result not established.
