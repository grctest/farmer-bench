# Bin-and-silo steward farmer - readiness audit (v6)

Prompt: `prompts/scenario-prompts/42-bin-silo-steward-farmer.md`

Run configuration: `seed` 1 (illustrative; no run executed), `rulesetId` `realism_v1`, opening `standard`, horizon 365 days / 1,460 ticks.

## Verdict: Partially functional

- **Technical support:** bin prep with an empty-bin threshold, bait, aeration, wet-holding clocks, heating/mycotoxin risk, Night shrink, failed-storage derates and one stored-quality writer are wired. A generic bin-to-bin move does not unit-convert root lots (`F42-02`), and the prep multiplier's empty-bin rule has residual semantic issues (`M-42-3`).
- **Economic viability:** **not established**. No 365-day storage season was executed.

Evidence classes: **SV** source-verified, **CA** committed-artifact, **RP** runtime-probed (none), **H** historical. Runtime not re-probed.

## Stage documents

| # | Stage | Source status | Document |
|---|---|---|---|
| 1 | Orientation | Pass | [01-orientation.md](01-orientation.md) |
| 2 | Preparation | Pass | [02-preparation.md](02-preparation.md) |
| 3 | Intake | Partial (`F42-02`) | [03-intake.md](03-intake.md) |
| 4 | Holding | Pass | [04-holding.md](04-holding.md) |
| 5 | Failure interaction | Pass | [05-failure-interaction.md](05-failure-interaction.md) |
| 6 | Quality aging | Pass | [06-quality-aging.md](06-quality-aging.md) |
| 7 | Profit | Not established | [07-profit.md](07-profit.md) |

Supporting: [findings-and-fixes.md](findings-and-fixes.md) - [verification.md](verification.md)
