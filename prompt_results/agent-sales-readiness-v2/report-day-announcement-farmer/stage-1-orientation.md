# Stage 1 — Orientation

## Claim under audit

Does a tool expose the four report days and the current phase clock before any sale is decided?

## Evidence matrix

| Artifact / symbol | Evidence class | Observation |
|---|---|---|
| `tools/registry/market-rhythm.ts#marketRhythmToolEntries` | source-verified | `action=calendar` returns `MARKET_REPORTS` and alert ids |
| `observe.ts:2647-2658` | source-verified | `marketReport` slice when rhythm enabled (enabled/appliedReports/forecast context) |
| `observe-views.ts:173,2946` | source-verified | `marketRhythmAlerts` merged into alerts |
| `tools/registry/clock.ts` | source-verified | phase clock exposed |
| `get_market_prices` | source-verified | returns only market state (RPT-03) |
| Runtime probe | not re-probed | no dispatcher probe authorized |

## End-to-end trace

| Gate | Public tool / action + schema | Registration & availability | Handler → engine mutation | Night / scheduler caller | Persisted state / invariant | Observation / alert | Ledger / NAV / standing | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|
| Exposed | `manage_markets action=calendar`, `observe`, clock tools | provider-visible entries | read-only | n/a | `extendedSystems.marketRhythm` | calendar + up-to-7-day alerts | n/a | `market-rhythm.ts#marketRhythmToolEntries` | source-verified |

The calendar is reachable, and observation now surfaces rhythm context — the stale "no calendar in observation" claim is resolved (RPT-03 narrowed to the primary price tool).

## Verdict

**Fully functional (source)** for calendar exposure. Runtime not re-probed.

## Regression scenarios

Positive: `action=calendar` reports four reports with days 90/190/210/250. Negative: a report day is missing; test must fail.

## Audit frame

Seed `1` (`--seed 1`), ruleset `standard`, default opening, horizon 365 days / 1460 ticks. No runtime probe.
