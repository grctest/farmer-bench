# Stage 12 - Profit, invariants and repeatability

**Verdict: Partially functional** (source-verified; economic result not established).

| Gate | Evidence | Class |
|---|---|---|
| Tick/observation | `src/farmbench/engine/tick.ts#runTick`, `src/farmbench/engine/observe.ts#buildObservation` | source-verified |
| Ledger/NAV | `src/farmbench/engine/ledger.ts#postLedgerEntry`; `src/farmbench/engine/scoring.ts#scoreFarmRun` | source-verified |
| Invariants | `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | source-verified |
| Repeatability | 147-day gestation and annual shear fit 365; second-cycle durability not run | not verifiable |

## Findings

- Economic viability: not established (no fixed-seed run; provisional prices).
- Technical support: strong for the core flock; SH-04 (siting brief), the herd abstractions and NEW-01 (rebreeding blocked 240 days after lambing) are the gaps. SH-08 is not advisory - the 2,190-day threshold is consumed by `cullClassForHerd` as a duplicated literal (`src/farmbench/engine/livestock-cohorts.ts:1658`), so the remaining issue is constant drift, not a missing reader.
- Suggested probe (authorisation required): seed 1, `realism_v1`, 20-ewe opening; breed at day 1 with a ram; shear once; feed sheep-mineral; compare NAV against a cattle-mineral-mix run that must be strictly worse.
