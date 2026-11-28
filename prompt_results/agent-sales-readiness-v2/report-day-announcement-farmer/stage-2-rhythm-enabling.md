# Stage 2 — Rhythm enabling

## Claim under audit

Does `enableMarketRhythm` exist as a tool action, and is rhythm state on in a default `--seed 1` run?

## Evidence matrix

| Artifact / symbol | Evidence class | Observation |
|---|---|---|
| `market-rhythm.ts#enableMarketRhythm:71-80` | source-verified | idempotent opt-in seeding `{appliedReports:[]}` |
| `tools/registry/market-rhythm.ts:38-46` | source-verified | `manage_markets action=enable` calls `enableMarketRhythm` |
| `runner/dispatcher.ts#createSession:378-385` | source-verified | seeds `marketRhythm` whenever absent → default ON for dispatcher runs (RPT-01) |
| `lat.md/events-markets#Market report rhythm` | committed-artifact | documents opt-in seam with unchanged default hash |
| Runtime probe | not re-probed | no dispatcher probe authorized |

## End-to-end trace

| Gate | Public tool / action + schema | Registration & availability | Handler → engine mutation | Night / scheduler caller | Persisted state / invariant | Observation / alert | Ledger / NAV / standing | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|
| Exposed | `manage_markets action=enable` | one tool entry | sets `extendedSystems.marketRhythm` | n/a | `appliedReports` persisted | `marketReport.enabled` | n/a | `market-rhythm.ts#enableMarketRhythm` | source-verified |
| Reachable | dispatcher default | `createSession` | auto-seeds rhythm | n/a | rhythm state present | n/a | n/a | `dispatcher.ts:378-385` | source-verified |

**RPT-01 (Medium)**: the runner silently enables rhythm on every tool-driven run, contradicting the documented opt-in; raw `buildStartingState` runs remain off.

## Verdict

**Partially functional (source)** — tool action real; default behavior contradicts docs. Runtime not re-probed.

## Regression scenarios

Positive: a default dispatcher run explicitly reports rhythm enabled with a config flag (after fix). Negative: steps apply with no opt-in and no flag; test must fail.

## Audit frame

Seed `1` (`--seed 1`), ruleset `standard`, default opening, horizon 365 days / 1460 ticks. No runtime probe.
