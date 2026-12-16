# Stage 2 - Scoring run

## Are NAV and outcomes produced by the authoritative scoring function?

**Yes (source-verified).** `src/farmbench/engine/scoring.ts#scoreFarmRun` is
the single scoring entry used by the phase reporting pass, the performance
suite (`measureBudget('scoring', () => scoreFarmRun(...))`,
performance.ts:178-180), the reference checks and the season attempt. It
returns `opening` and `terminal` `NavBreakdown`s, `profitCents`, `profitable`,
`outcome`, both bases (`openingBases`, `terminalBases`) and optional
`stewardshipSignals` (scoring.ts:1132-1153).

- `computeNav` is the holding mark; `forcedLiquidationBreakdown` applies
  `FORCED_LIQUIDATION_HAIRCUTS` (1239, 1373).
- `bankruptcyReason` is the terminal-failure authority and forces the
  liquidation basis.
- `profitCents = terminal.total - opening.total`, and persistence re-checks
  that identity on read (`parsePersistedScore`).

## Fixed-seed determinism

Every draw is seed-addressed (rng streams) and NAV is a pure fold over state,
so `scoreFarmRun(state, state)` on the same state is deterministic; the
performance suite relies on that for budgets.
