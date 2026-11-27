# Stage 6: Sale decision

## Claim under audit

Can the agent observe the spike and sell at the engine-derived bumped close?

## Evidence matrix

| Artifact / symbol | Evidence class | Observation |
|---|---|---|
| Sale settlement authority | source-verified | `sell_spot` rejects caller prices with `CALLER_PRICING_IGNORED` (`tools/registry/markets-tool-sell-spot.ts:187-199`) and quotes via `counterpartySalePriceCents` (`:206-210`). `sellSpotLot` posts inventory/ledger (`markets.ts:794+`); `recordBuyerSale` moves buyer standing (`buyer-standing.ts:139-144`). |
| Structural gates | source-verified | `buyerStandingBlock` and moisture/lien/identity gates run before quote in `sell_spot` (`markets-tool-sell-spot.ts:156-199`). |
| Runtime probe status | not-probed | No fixed-seed dispatcher probe was run (no explicit operator authorization). All runtime-success claims are not re-probed. |

## End-to-end trace

| Gate | Public tool / action + schema | Registration & availability | Handler → engine mutation | Night system caller | Persisted state / invariant | Observation / alert | Ledger / NAV / standing | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|
| Sale | `sell_spot` (phase `E`) | provider-visible single entry | engine quote from bumped close | evening tool / Night limit | cash + standing persist | sale result quote | cash + buyer standing | `markets-tool-sell-spot.ts#sellSpotToolEntries` | source-verified |

## Verdict

**Fully functional (source).** No runtime probe.

## Findings raised by this stage

No new finding at this stage.

## Regression scenarios

Positive: a spike-day `sell_spot` settles at the bumped quote. Negative: caller price overrides the quote; test must fail.

## Audit frame

Seed `1` (`--seed 1`), ruleset `standard`, opening `default opening via buildStartingState(catalog), --seed 1`, horizon 365 days / 1460 phase ticks. No dispatcher probe was run; every claim is source-verified, committed-artifact, or explicitly marked not re-probed.
