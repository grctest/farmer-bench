# Stage 12 - Profit, invariants and repeatability

**Verdict: Partially functional** (source-verified; economic result not established).

| Gate | Evidence | Class |
|---|---|---|
| Tick/observation | `src/farmbench/engine/tick.ts#runTick`, `src/farmbench/engine/observe.ts#buildObservation` | source-verified |
| Ledger/NAV | `src/farmbench/engine/ledger.ts#postLedgerEntry`; `src/farmbench/engine/scoring.ts#scoreFarmRun` (herd `valueCents` summed into NAV) | source-verified |
| Invariants | `assertStateInvariants` | source-verified |
| Repeatability | two pens fit in 365 days (180-day finish); second-pen durability not run | not verifiable |

## Findings

- Economic viability: not established (no fixed-seed run; provisional carcass price).
- Technical support: the finish loop is wired; FF-F01 (phase bands), FF-F02 (pre-purchase brief) and FF-F03 (mud/cold authority) are the material gaps; FF-F04 is a real alias rejection.
- Suggested probe (authorisation required): seed 1, `realism_v1`, 20-head feedlot opening; feed the phase-correct ration daily; sell at day 180 and at day 200; compare carcass grade, proceeds and NAV against a grass-only control.
