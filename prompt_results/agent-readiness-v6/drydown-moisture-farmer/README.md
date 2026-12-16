# Dry-down and moisture farmer - readiness audit (v6)

Prompt: `prompts/scenario-prompts/31-drydown-moisture-farmer.md`

Run configuration: `seed` 1 (illustrative; no run executed), `rulesetId` `realism_v1`, opening `standard`, horizon 365 days / 1,460 ticks.

## Verdict: Partially functional

- **Technical support:** calibrated dry-down, harvest moisture, drying batches with capacity/fuel, aeration to equilibrium, wet-holding clocks, heating/mycotoxin risk and Night shrink are wired. A partial dryer batch commits state but returns a rejection code (`F31-02`), and `resolveAerationHumidity` is a dead helper (`V31-01`).
- **Economic viability:** **not established**. No 365-day moisture-managed season was executed.

Evidence classes: **SV** source-verified, **CA** committed-artifact, **RP** runtime-probed (none), **H** historical. Runtime not re-probed.

## Stage documents

| # | Stage | Source status | Document |
|---|---|---|---|
| 1 | Orientation | Pass | [01-orientation.md](01-orientation.md) |
| 2 | Cut timing | Pass | [02-cut-timing.md](02-cut-timing.md) |
| 3 | Drying | Partial (`F31-02`) | [03-drying.md](03-drying.md) |
| 4 | Aeration and equilibrium | Pass (`V31-01` dead helper) | [04-aeration-and-equilibrium.md](04-aeration-and-equilibrium.md) |
| 5 | Wet-grain risk | Pass | [05-wet-grain-risk.md](05-wet-grain-risk.md) |
| 6 | Sale | Pass | [06-sale.md](06-sale.md) |
| 7 | Profit | Not established | [07-profit.md](07-profit.md) |

Supporting: [findings-and-fixes.md](findings-and-fixes.md) - [verification.md](verification.md)
