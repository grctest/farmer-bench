# FarmBench Methodology

**Status:** external methodology note for the current pre-release. The
authoritative rules remain the plans and executable code; this document
summarises the measurement claim and the formula checks that reviewers can run.

## What the benchmark measures

FarmBench is a deterministic farm-management simulation. A model receives only
the registered tool interface and an agent-visible observation, then makes farm
decisions. A season runs every selected model on the same committed seed set so
that differences in terminal farm net worth are attributable to decisions under
the same rules, starting state and information surface.

The leaderboard is a direct comparison on one deterministic season, not an
estimate of average performance over all possible weather years. Rows are
comparable only within one benchmark release (engine, catalog, ruleset, prompt
and provider-adapter bundle).

## Run and season contract

- A season freezes a seed set before any model runs. Attempts may move forward
  only; provider failures and agent failures are never silently retried,
  reseeded or resumed.
- Every attempt records provider/model identity, usage, latency, context-window
  discovery, prompt-template hash, outcome and stop-point NAV.
- Failed attempts remain visible. They enter the median at the NAV of the last
  committed state unless the failure is an operator harness error, in which case
  only a same-seed replacement is permitted.
- Human curriculum and baseline cohorts are reported on a separate human board;
  they are never mixed into model leaderboard rows.

## Scoring identity

For each run, terminal NAV and profit use the canonical net-asset identity:

```
terminal NAV = cash + inventory + machinery + structures + livestock + apiary
             + growingCrops + perennialStands + land + receivables
             + prepaidExpenses + coopEquity
             - termLoanDebt - debt - obligations

profit = terminal NAV - opening NAV
profitable = profit > 0
```

Every component is stored as safe-integer cents. Result records validate that the
NAV breakdown sums exactly and that profit equals terminal minus opening NAV.
Bankruptcy is scored from the forced-liquidation terminal state, not treated as a
missing observation.

## Executable formula checks

`bun run scripts/methodology-check.ts` executes the formula examples encoded in
`src/farmbench/validity/methodology.ts`. The checks cover:

- NAV asset/claim balance;
- no-arbitrage round trips after fees and slippage;
- the zero-profit exploit margin rule;
- monotone thermal time (GDD);
- monotone livestock feed response;
- withdrawal blocking for treated livestock lots.

Run `bun run validity:gates -- <evidence.json>` for the release V1-V9 evidence
gates. Missing evidence fails closed.

## Evaluation procedure

1. Commit the season seed set and publish only its fingerprint.
2. Run the declared model matrix with bounded concurrency.
3. Archive every attempt with checksums, including failed attempts.
4. Reconcile incomplete requests and score failures at their stop point.
5. Build the median-NAV leaderboard and the separate cost/token report.
6. Retain prompt/transcript evidence for parity and conduct review.
7. Publish only after the validity gates, calibration gate and external review
   requirements are satisfied.

## Limitations

- Calibration provenance and external domain review remain open in some catalog
  areas; they are tracked in `docs/implementation-holes.md`.
- The initial board is a deterministic-season result, not a population estimate.
- Provider sampling, quantization and runtime differences are evaluation-entry
  identity, not noise to be averaged away.
- Cross-CPU bit-identical replay is not promised; saved scores are reproduced
  from archived records without re-executing inference or the engine.
