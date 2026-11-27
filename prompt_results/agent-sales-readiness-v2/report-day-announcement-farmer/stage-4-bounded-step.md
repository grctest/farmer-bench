# Stage 4: Bounded step

## Claim under audit

Does `reportStepBps` produce a seeded step within the published band?

## Evidence matrix

| Artifact / symbol | Evidence class | Observation |
|---|---|---|
| `reportStepBps` | source-verified | `market-rhythm.ts:60-68` — `uniform(seed,'markets.report',day,'report:<id>')` mapped to ±`bandBps` and rounded. |
| Application | source-verified | `advanceMarketRhythmNight:96-109` applies the step to each affected crop price with a floor of 1 cent. |
| Runtime probe status | not-probed | No fixed-seed dispatcher probe was run (no explicit operator authorization). All runtime-success claims are not re-probed. |

## End-to-end trace

| Gate | Public tool / action + schema | Registration & availability | Handler → engine mutation | Night system caller | Persisted state / invariant | Observation / alert | Ledger / NAV / standing | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|
| Step | no caller bps | n/a | derived from seed and report band | finance Night | pricesCents changes once per `id@year` | `MARKET_REPORT` notice | sale quote changes with the close | `market-rhythm.ts#reportStepBps`, `#advanceMarketRhythmNight` | source-verified |

## Verdict

**Fully functional (source).** Bounds and determinism are source-verified; actual seed-1 magnitudes were not probed.

## Findings raised by this stage

No new finding at this stage.

## Regression scenarios

Positive: every step is within ±band. Negative: an already-applied report is skipped on a replay.

## Audit frame

Seed `1` (`--seed 1`), ruleset `standard`, opening `default opening via buildStartingState(catalog), --seed 1`, horizon 365 days / 1460 phase ticks. No dispatcher probe was run; every claim is source-verified, committed-artifact, or explicitly marked not re-probed.
