# Stage 12 - Profit, invariants and repeatability

**Verdict: Partially functional** (source-verified; economic result not established).

| Gate | Evidence | Class |
|---|---|---|
| Tick/observation | `src/farmbench/engine/tick.ts#runTick`, `src/farmbench/engine/observe.ts#buildObservation` | source-verified |
| Ledger/NAV | `src/farmbench/engine/ledger.ts#postLedgerEntry`; `src/farmbench/engine/scoring.ts#scoreFarmRun` | source-verified |
| Invariants | `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | source-verified |
| Repeatability | 305+60 day cycle fits 365; second-lactation durability not run | not verifiable |

## Findings

- Economic viability: not established (no fixed-seed run; provisional milk/component prices).
- Technical support: strong; DC-01 (dry-off alert mismatch), DC-F02 (age clock) and the unverified tank-temp helper path are the gaps.
- Suggested probe (authorisation required): seed 1, `realism_v1`, 6-cow dairy opening with parlor and tank; milk 2x daily for 305 days; compare milk revenue and NAV against a run that skips dry-off.
