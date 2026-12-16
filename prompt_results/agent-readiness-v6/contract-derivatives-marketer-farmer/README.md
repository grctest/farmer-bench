# Contract and derivatives marketer - readiness audit (v6)

Prompt: `prompts/scenario-prompts/35-contract-derivatives-marketer-farmer.md`

Run configuration: `seed` 1 (illustrative; no run executed), `rulesetId` `realism_v1`, opening `standard`, horizon 365 days / 1,460 ticks.

## Verdict: Partially functional

- **Technical support:** forward/HTA/basis/min-price signing, roll/cancel, collections, options, futures margin and Night marks are wired with engine-priced economics. The advertised physical-hedge constraint is not enforced (`V35-02`), and buyer-default settlement is unreachable because no workflow writes the default marker (`F35-02`).
- **Economic viability:** **not established**. No 365-day contracting season was executed.

Evidence classes: **SV** source-verified, **CA** committed-artifact, **RP** runtime-probed (none), **H** historical. Runtime not re-probed.

## Stage documents

| # | Stage | Source status | Document |
|---|---|---|---|
| 1 | Orientation | Pass | [01-orientation.md](01-orientation.md) |
| 2 | Locking price | Pass | [02-locking-price.md](02-locking-price.md) |
| 3 | Living with contracts | Pass (source) | [03-living-with-contracts.md](03-living-with-contracts.md) |
| 4 | Collection | Partial (`F35-02`) | [04-collection.md](04-collection.md) |
| 5 | Options hedge | Partial (`V35-02`) | [05-options-hedge.md](05-options-hedge.md) |
| 6 | Plans and forecasts | Pass | [06-plans-and-forecasts.md](06-plans-and-forecasts.md) |
| 7 | Profit | Not established | [07-profit.md](07-profit.md) |

Supporting: [findings-and-fixes.md](findings-and-fixes.md) - [verification.md](verification.md)
