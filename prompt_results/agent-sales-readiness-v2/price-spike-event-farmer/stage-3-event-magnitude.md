# Stage 3 — Event magnitude

## Claim under audit

Does `EVENT_MAGNITUDE_CEILING` bound a real bump, or cap it to a cosmetic value?

## Evidence matrix

| Artifact / symbol | Evidence class | Observation |
|---|---|---|
| `events-breadth.ts#EVENT_MAGNITUDE_CEILING:70` | source-verified | `1.5` — meaningful upper bound |
| `events-breadth.ts#eventMagnitude:66` | source-verified | `round(min(1.5, magnitude)×100)/100` |
| `market-system.ts:250-261` | source-verified | `rawMagnitude = eventMagnitude('price_spike','low') × severityMagnitude`; `spikeMultiplier = 1 + min(ceiling−1, rawMagnitude)` |
| `lat.md/events-markets#Event magnitude and breadth` | committed-artifact | documents the 1.5 ceiling |
| Runtime probe | not re-probed | no dispatcher probe authorized |

## End-to-end trace

| Gate | Public tool / action + schema | Registration & availability | Handler → engine mutation | Night / scheduler caller | Persisted state / invariant | Observation / alert | Ledger / NAV / standing | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|
| Effective | no caller magnitude | n/a | multiplier up to 1.5× | `createMarketSystem` | close bumped | notice states multiplier | bumped quote at sale | `events-breadth.ts#EVENT_MAGNITUDE_CEILING`, `market-system.ts:250-261` | source-verified |

The ceiling is not cosmetic: it permits up to a 50% bump. No finding.

## Verdict

**Fully functional (source)** for meaningful bounded magnitude. Runtime not re-probed.

## Regression scenarios

Positive: a rolled spike produces a bump ≤1.5×. Negative: a bump exceeds the ceiling; test must fail.

## Audit frame

Seed `1` (`--seed 1`), ruleset `standard`, default opening, horizon 365 days / 1460 ticks. No runtime probe.
