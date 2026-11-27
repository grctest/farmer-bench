# Stage 3: Event magnitude

## Claim under audit

Does `EVENT_MAGNITUDE_CEILING` bound a real bump?

## Evidence matrix

| Artifact / symbol | Evidence class | Observation |
|---|---|---|
| `EVENT_MAGNITUDE_CEILING` | source-verified | `events-breadth.ts:70` = 1.5; `eventMagnitude('price_spike','low')` = midpoint of 0.45/1.15 = 0.8 (`:28,56-67`). |
| Application | source-verified | `market-system.ts:246-261` — `rawMagnitude = eventMagnitude('price_spike','low') × eventSeverityMagnitude(event)`, capped at `CEILING-1 = 0.5`, so multiplier ≤1.5. |
| Runtime probe status | not-probed | No fixed-seed dispatcher probe was run (no explicit operator authorization). All runtime-success claims are not re-probed. |

## End-to-end trace

| Gate | Public tool / action + schema | Registration & availability | Handler → engine mutation | Night system caller | Persisted state / invariant | Observation / alert | Ledger / NAV / standing | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|
| Magnitude | no caller multiplier | n/a | state-derived severity magnitude | markets Night tick | no persistent magnitude seam | notice names multiplier | sale quote uses bumped close | `events-breadth.ts#EVENT_MAGNITUDE_CEILING`, `market-system.ts:252` | source-verified |

## Verdict

**Fully functional (source).** Bound is real and meaningful (up to +50%). No runtime probe.

## Findings raised by this stage

No new finding at this stage.

## Regression scenarios

Positive: bump never exceeds 1.5×. Negative: a compound event forces >1.5×; test must fail.

## Audit frame

Seed `1` (`--seed 1`), ruleset `standard`, opening `default opening via buildStartingState(catalog), --seed 1`, horizon 365 days / 1460 phase ticks. No dispatcher probe was run; every claim is source-verified, committed-artifact, or explicitly marked not re-probed.
