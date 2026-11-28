# Stage 3 — Weight-class advice

## Claim under audit

Does `weightClassAdvice` return a genuine sell/wait signal per weight class rather than a constant?

## Evidence matrix

| Artifact / symbol | Evidence class | Observation |
|---|---|---|
| `market-rhythm.ts#weightClassAdvice:155-167` | source-verified | light→wait, heavy→sell, target→sell, with `targetKg` |
| `market-rhythm.ts#WEIGHT_CLASSES:35-38` | source-verified | cattle 450/620/800 kg; hog 90/120/145 kg |
| Caller | source-verified | `tools/registry/market-rhythm.ts:72-96` accepts species aliases (feedlot→cattle, swine→hog) |
| Runtime probe | not re-probed | no dispatcher probe authorized |

## End-to-end trace

| Gate | Public tool / action + schema | Registration & availability | Handler → engine mutation | Night / scheduler caller | Persisted state / invariant | Observation / alert | Ledger / NAV / standing | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|
| Effective | `action=weight {species,weightKg}` | tool entry | read-only | n/a | unchanged | class/advice/target in `data` | no cash | `market-rhythm.ts#weightClassAdvice` | source-verified |

Advice varies with weight and species; invalid species returns `VALIDATION_ERROR`. It is a genuine per-class signal, not a constant. No new finding.

## Verdict

**Fully functional (source)** for advice generation. Runtime not re-probed.

## Regression scenarios

Positive: a light animal returns `wait`, a heavy one `sell`. Negative: advice is constant across weights; test must fail.

## Audit frame

Seed `1` (`--seed 1`), ruleset `standard`, default opening, horizon 365 days / 1460 ticks. No runtime probe.
