# Stage 8 — Profit and repeatability

**Verdict: partially functional (technical); economic viability not established.**

## Evidence matrix

| Gate | Result | Evidence | Class |
|---|---|---|---|
| Cost reconciliation | pass | hiring, wages, premium, training, PPE and penalties post once; bunch revenue settles once | source-verified |
| Fatigue losses | pass | fatigue lowers availability and raises injury odds | source-verified |
| Second hiring/cut cycle | pass | workers persist, cut cycles are year-keyed, market is weekly-seeded | source-verified |
| Year boundary | pass | hire stamps, payroll state and cut counters are year-indexed | source-verified |
| NAV | partial | no flower NAV line; worker/PPE assets mostly expensed | source-verified |
| 365-day terminal state | not probed | no authorized run | not re-probed |
| Economic viability | not established | per-cut cost basis is acre-based and peak pricing is caller-dodgeable | not verifiable |

## Trace

- Cash/NAV: `postLedgerEntry`, `scoreFarmRun`, `assertStandingDutiesState` (`invariants-extra.ts`).

## Notes

The crew mechanics are live and interlocked (skill, morale, fatigue, PPE, pay), but the per-cut cost basis and the delivery-duty gap mean "people as the edge" is only half-instrumented. No seed establishes profitability.
