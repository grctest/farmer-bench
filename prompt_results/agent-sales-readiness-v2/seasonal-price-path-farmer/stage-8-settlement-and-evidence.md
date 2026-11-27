# Stage 8: Settlement and evidence

## Claim under audit

Does a fixed-seed 365-day year show the value landing in cash, receivables, NAV or buyer standing?

## Evidence matrix

| Artifact / symbol | Evidence class | Observation |
|---|---|---|
| Ledger/standing | source-verified | `sell_spot` calls `sellSpotLot` then `recordBuyerSale(state,'elevator',revenueCents)` (`tools/registry/markets.ts:181-196`); Night limit fills call `sellSpotLot` at engine close and `recordBuyerSale` (`market-system.ts:1347-1376`). |
| NAV | source-verified | `scoreFarmRun` reads ledger-derived cash/assets; no standalone seasonal-price NAV bucket. |
| Runtime probe status | not-probed | No fixed-seed dispatcher probe was run (no explicit operator authorization). All runtime-success claims are not re-probed. |

## End-to-end trace

| Gate | Public tool / action + schema | Registration & availability | Handler → engine mutation | Night system caller | Persisted state / invariant | Observation / alert | Ledger / NAV / standing | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|
| Settlement | `sell_spot` / `place_limit_order` | registry single entries | ledger posting + standing mutation | Night limit executor | cash/standing/inventory survive tick | `LIMIT_ORDER_FILLED` notice | cash + buyer standing + NAV | `market-system.ts#settleLimitOrdersNight`, `buyer-standing.ts#recordBuyerSale` | source-verified |

## Verdict

**Technical support: functional** — settlement and standing chains are source-verified. **Economics: not verifiable** — a fixed-seed 365-day pulse-timing probe was not run; generic reference profitability does not establish this lens's profitability.

## Findings raised by this stage

No new finding at this stage.

## Regression scenarios

Positive: a seeded year shows cash/standing changes after a pulsed close sale. Negative: no cash effect; test must fail after a probe is authorized.

## Audit frame

Seed `1` (`--seed 1`), ruleset `standard`, opening `default opening via buildStartingState(catalog), --seed 1`, horizon 365 days / 1460 phase ticks. No dispatcher probe was run; every claim is source-verified, committed-artifact, or explicitly marked not re-probed.
