# Irrigation and water-rights farmer - readiness audit (v6)

Prompt: `prompts/scenario-prompts/27-irrigation-water-rights-farmer.md`

Run configuration: `seed` 1 (illustrative; no run executed), `rulesetId` `realism_v1`, opening `standard`, horizon 365 days / 1,460 ticks.

## Verdict: Partially functional

- **Technical support:** water rights, feasibility gates, stage-weighted irrigation, VRI, frost arming, winterisation and burst-pipe refusal are all wired in source. One High defect remains: VRI-weighted delivery is not reflected in water-right consumption or pumping energy (`F27-01`).
- **Economic viability:** **not established**. No 365-day irrigated year was executed.

Evidence classes: **SV** source-verified, **CA** committed-artifact, **RP** runtime-probed (none), **H** historical. Runtime not re-probed.

## Stage documents

| # | Stage | Source status | Document |
|---|---|---|---|
| 1 | Orientation | Pass | [01-orientation.md](01-orientation.md) |
| 2 | Rights | Pass | [02-rights.md](02-rights.md) |
| 3 | Scheduling | Pass | [03-scheduling.md](03-scheduling.md) |
| 4 | Precision water | Partial (`F27-01`) | [04-precision-water.md](04-precision-water.md) |
| 5 | Frost and winter | Pass | [05-frost-and-winter.md](05-frost-and-winter.md) |
| 6 | Settlement | Partial (`F27-01`) | [06-settlement.md](06-settlement.md) |
| 7 | Profit | Not established | [07-profit.md](07-profit.md) |

Supporting: [findings-and-fixes.md](findings-and-fixes.md) - [verification.md](verification.md)
