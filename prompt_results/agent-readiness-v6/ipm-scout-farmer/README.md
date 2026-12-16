# IPM threshold-scout farmer - readiness audit (v6)

Prompt: `prompts/scenario-prompts/40-ipm-scout-farmer.md`

Run configuration: `seed` 1 (illustrative; no run executed), `rulesetId` `realism_v1`, opening `standard`, horizon 365 days / 1,460 ticks.

## Verdict: Partially functional

- **Technical support:** scouting, threshold advice, spray label gates, resistance recording, beneficial releases and mechanical weed control are wired. The threshold is not re-checked at activation (`IPM-01`), zone scouting persists as a field record (`IPM-02`), and the multi-season resistance projector has no live caller (`F40-02`).
- **Economic viability:** **not established**. No 365-day IPM season was executed.

Evidence classes: **SV** source-verified, **CA** committed-artifact, **RP** runtime-probed (none), **H** historical. Runtime not re-probed.

## Stage documents

| # | Stage | Source status | Document |
|---|---|---|---|
| 1 | Orientation | Pass | [01-orientation.md](01-orientation.md) |
| 2 | Scouting | Partial (`IPM-02`) | [02-scouting.md](02-scouting.md) |
| 3 | Thresholds | Pass (source) | [03-thresholds.md](03-thresholds.md) |
| 4 | Treatment | Partial (`IPM-01`) | [04-treatment.md](04-treatment.md) |
| 5 | Alternatives | Pass | [05-alternatives.md](05-alternatives.md) |
| 6 | Trajectory | Partial (`F40-02`) | [06-trajectory.md](06-trajectory.md) |
| 7 | Profit | Not established | [07-profit.md](07-profit.md) |

Supporting: [findings-and-fixes.md](findings-and-fixes.md) - [verification.md](verification.md)
