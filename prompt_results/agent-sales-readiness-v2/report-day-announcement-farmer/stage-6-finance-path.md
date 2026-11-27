# Stage 6: Finance path

## Claim under audit

Does `createFinanceSystem` settle the announcement-driven price change into cash/receivables?

## Evidence matrix

| Artifact / symbol | Evidence class | Observation |
|---|---|---|
| Rhythm vs settlement | source-verified | `advanceMarketRhythmNight` changes `pricesCents` and posts a notice only (`market-rhythm.ts:110-133`); cash changes when a sale tool or Night limit fill consumes that close (`markets-tool-sell-spot.ts:206-214`, `market-system.ts:1347-1376`). |
| Sale settlement authority | source-verified | `sell_spot` rejects caller prices with `CALLER_PRICING_IGNORED` (`tools/registry/markets-tool-sell-spot.ts:187-199`) and quotes via `counterpartySalePriceCents` (`:206-210`). `sellSpotLot` posts inventory/ledger (`markets.ts:794+`); `recordBuyerSale` moves buyer standing (`buyer-standing.ts:139-144`). |
| Runtime probe status | not-probed | No fixed-seed dispatcher probe was run (no explicit operator authorization). All runtime-success claims are not re-probed. |

## End-to-end trace

| Gate | Public tool / action + schema | Registration & availability | Handler → engine mutation | Night system caller | Persisted state / invariant | Observation / alert | Ledger / NAV / standing | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|
| Finance | `sell_spot` / `place_limit_order` | registry gated | price change is consumed at sale time | finance Night applies step; markets Night fills orders | cash/standing persist | notice + sale result | cash + buyer standing | `market-rhythm.ts#advanceMarketRhythmNight`, `markets-tool-sell-spot.ts` | source-verified |

## Verdict

**Partially functional.** The rhythm system itself does not post cash; the downstream sale path does. No runtime probe.

## Findings raised by this stage

No new finding at this stage.

## Regression scenarios

Positive: a post-report sale realizes the stepped close. Negative: the report night alone does not move cash (by design).

## Audit frame

Seed `1` (`--seed 1`), ruleset `standard`, opening `default opening via buildStartingState(catalog), --seed 1`, horizon 365 days / 1460 phase ticks. No dispatcher probe was run; every claim is source-verified, committed-artifact, or explicitly marked not re-probed.
