# Stage 3 — Report schedule

## Claim under audit

Does `MARKET_REPORTS` define exactly four fixed report days with bounded bands?

## Evidence matrix

| Artifact / symbol | Evidence class | Observation |
|---|---|---|
| `market-rhythm.ts#MARKET_REPORTS:17-32` | source-verified | 4 entries: planting_intentions 90/90bps, crop_progress 190/120bps, supply_demand 250/180bps, livestock_on_feed 210/140bps |
| `market-rhythm.ts#WEIGHT_CLASSES:35-38` | source-verified | cattle/hog thresholds published |
| `lat.md/events-markets#Market report rhythm` | committed-artifact | documents the same four reports and bands |
| Runtime probe | not re-probed | no dispatcher probe authorized |

## End-to-end trace

| Gate | Public tool / action + schema | Registration & availability | Handler → engine mutation | Night / scheduler caller | Persisted state / invariant | Observation / alert | Ledger / NAV / standing | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|
| Exposed | `manage_markets action=calendar` | provider-visible | read-only | n/a | n/a | reports + alerts | n/a | `market-rhythm.ts#MARKET_REPORTS` | source-verified |

The schedule matches the documented four reports exactly; `appliedReports` is keyed `id@yearIndex` so each pays at most once per year (`:93,118`). No finding.

## Verdict

**Fully functional (source)**. Runtime not re-probed.

## Regression scenarios

Positive: the calendar lists exactly four reports with the published days/bands. Negative: a fifth or duplicate report appears; test must fail.

## Audit frame

Seed `1` (`--seed 1`), ruleset `standard`, default opening, horizon 365 days / 1460 ticks. No runtime probe.
