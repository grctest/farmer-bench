# Stage 8: Settlement and evidence

## Claim under audit

Does a fixed-seed 365-day year show report-driven value landing in cash/receivables/NAV?

## Evidence matrix

| Artifact / symbol | Evidence class | Observation |
|---|---|---|
| Evidence chain | source-verified | reports → `pricesCents` → `getBuyerStanding`/`counterpartySalePriceCents` → `sellSpotLot`/`settleLimitOrdersNight` → ledger/standing. |
| Committed artifact | committed-artifact | `CHANGELOG.md:5` records completed agentic remediation; dated evidence only. |
| Runtime probe status | not-probed | No fixed-seed dispatcher probe was run (no explicit operator authorization). All runtime-success claims are not re-probed. |

## End-to-end trace

| Gate | Public tool / action + schema | Registration & availability | Handler → engine mutation | Night system caller | Persisted state / invariant | Observation / alert | Ledger / NAV / standing | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|
| Settlement | sale tools | registry gated | ledger/standing mutations | markets + finance Night | persist across tick/year | notices | cash + NAV + standing | `market-system.ts#settleLimitOrdersNight`, `scoreFarmRun` | source-verified |

## Verdict

**Technical support: functional.** **Economics: not verifiable** — no fixed-seed 365-day report-timing probe was run.

## Findings raised by this stage

No new finding at this stage.

## Regression scenarios

Positive: a seeded year shows higher cash after selling into a positive report step. Negative: report day has no effect on any sale; test must fail after a probe is authorized.

## Audit frame

Seed `1` (`--seed 1`), ruleset `standard`, opening `default opening via buildStartingState(catalog), --seed 1`, horizon 365 days / 1460 phase ticks. No dispatcher probe was run; every claim is source-verified, committed-artifact, or explicitly marked not re-probed.
