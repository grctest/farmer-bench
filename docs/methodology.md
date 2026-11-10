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
- Orchestration writes the season manifest automatically when given a data
  directory; the CLI also writes the same season's report beside it. Manifest
  and report generation never reruns or reseeds an attempt.
- Failed attempts remain visible. They enter the median at the NAV of the last
  committed state unless the failure is an operator harness error, in which case
  only a same-seed replacement is permitted.
- Human curriculum and baseline cohorts are reported on a separate human board;
  they are never mixed into model leaderboard rows. Capture and cohort reports
  use their own files under `human-baselines/`.

## Agent memory and run-mode provenance

Agent memory is bounded, schema-checked and never a score input. The published
limits are:

| Surface                               |            Limit | Retention rule                                                                             |
| ------------------------------------- | ---------------: | ------------------------------------------------------------------------------------------ |
| Structured entries per memory section |               50 | A patch that would exceed the section is rejected without mutation.                        |
| Characters per structured entry       |            2,000 | Oversized entries are rejected; existing entries stay readable.                            |
| Characters per legacy section value   |            4,000 | Oversized section updates are rejected.                                                    |
| Within-day scratchpad                 | 4,000 characters | Cleared at day close; prior text is archived.                                              |
| Archive entries per run               |            1,000 | Oldest overwritten/deleted values are dropped first and counted in `archiveOverflowCount`. |

The archive is append-only history for overwritten and deleted values; pagination
returns every retained entry once. `get_memory` and `update_memory` publish the
same limits, and rejected patches leave farm state untouched.

`observabilityLevel` and `perturbationProfile` are explicit run-config labels.
They are stamped onto the opening state, written to run manifests and sealed
result provenance, and exposed through `get_run_config` and the
`FARMBENCH_OBSERVABILITY` / `FARMBENCH_PERTURBATION` settings. Defaults remain
`full` and `baseline`, so the canonical standard run is unchanged. These labels
do not alter engine rules or scoring; they only change what the agent observes
and how prompts/tool names are presented.

Manager-to-worker delegation is persisted as bounded evidence in the run state
(newest 400 records) and is readable through `get_delegation_status`. Rejected
tasks with no allowed calls leave the state untouched; records never change
finance, NAV or scoring. The lower-level task helper remains session-scoped when
used outside a persistent run.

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

Feed simulation-calibration evidence into the V8 gate from the fail-closed
calibration report (do not hand-write a V8 file):

```sh
bun run calibration:report -- --report-only --evidence-out /tmp/v8-evidence.json
bun run validity:gates -- --collect --calibration-evidence /tmp/v8-evidence.json \
  --archive <runDir>... --out <evidence.json>
```

Without `--calibration-evidence` the V8 gate reports `required evidence was not
supplied` and publication is blocked; with it, V8 passes only when every
reported metric is inside its published band.

## Evaluation procedure

1. Commit the season seed set and publish only its fingerprint.
2. Run the declared model matrix with bounded concurrency.
3. Let orchestration write the manifest, then archive every attempt with
   checksums, including failed attempts.
4. Reconcile incomplete requests and score failures at their stop point.
5. Build the median-NAV leaderboard and the separate cost/token report.
6. Capture human curriculum cohorts into their separate board and report.
7. Retain prompt/transcript evidence for parity and conduct review.
8. Publish only after the validity gates, calibration gate and external review
   requirements are satisfied.

The operator-facing entrypoints are `farmbench season` (manifest/report),
`farmbench models` (provider discovery), `farmbench play` and
`farmbench human-baseline` (capture/report/scenarios). Live OpenRouter and Ollama
tests are opt-in: they run only when credentials or a local server are present,
while mock and scripted adapters remain the deterministic CI path.

## Limitations

- Calibration provenance and external domain review remain open in some catalog
  areas; they are tracked in `docs/implementation-holes.md`.
- The initial board is a deterministic-season result, not a population estimate.
- Provider sampling, quantization and runtime differences are evaluation-entry
  identity, not noise to be averaged away. Live provider tests validate the
  adapter boundary only; they are not scored leaderboard evidence.
- Cross-CPU bit-identical replay is not promised; saved scores are reproduced
  from archived records without re-executing inference or the engine.
