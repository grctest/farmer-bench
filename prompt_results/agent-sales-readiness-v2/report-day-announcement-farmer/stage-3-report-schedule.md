# Stage 3: Report schedule

## Claim under audit

Does `MARKET_REPORTS` define exactly four fixed report days with bounded bands?

## Evidence matrix

| Artifact / symbol | Evidence class | Observation |
|---|---|---|
| `MARKET_REPORTS` | source-verified | `market-rhythm.ts:17-32` — exactly four: planting_intentions day 90/90bps, crop_progress 190/120bps, supply_demand 250/180bps, livestock_on_feed 210/140bps. |
| Quote keys | source-verified | `DEFAULT_PRICE_PROFILES` includes `cattle`/`hog` at day 210 (`markets.ts:327-338`), so the livestock step has keys to move. |
| Runtime probe status | not-probed | No fixed-seed dispatcher probe was run (no explicit operator authorization). All runtime-success claims are not re-probed. |

## End-to-end trace

| Gate | Public tool / action + schema | Registration & availability | Handler → engine mutation | Night system caller | Persisted state / invariant | Observation / alert | Ledger / NAV / standing | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|
| Schedule | `manage_markets action=calendar` | read-only | no mutation | n/a | static constant | calendar rows | none | `market-rhythm.ts#MARKET_REPORTS` | source-verified |

## Verdict

**Fully functional (source).** Four bounded reports with live quote keys. No runtime probe.

## Findings raised by this stage

No new finding at this stage.

## Regression scenarios

Positive: calendar lists four reports. Negative: a fifth report id is absent by design.

## Audit frame

Seed `1` (`--seed 1`), ruleset `standard`, opening `default opening via buildStartingState(catalog), --seed 1`, horizon 365 days / 1460 phase ticks. No dispatcher probe was run; every claim is source-verified, committed-artifact, or explicitly marked not re-probed.
