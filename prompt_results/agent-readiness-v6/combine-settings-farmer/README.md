# Combine-settings farmer - readiness audit (v6)

Prompt: `prompts/scenario-prompts/32-combine-settings-farmer.md`

Run configuration: `seed` 1 (illustrative; no run executed), `rulesetId` `realism_v1`, opening `standard`, horizon 365 days / 1,460 ticks.

## Verdict: Partially functional

- **Technical support:** settings are schema-admitted, bounded and settled through `combineLossFromSettings` at harvest; header mismatch and rock ingestion are priced; a Night shadow copy of the loss math has a percent/fraction unit bug (`C32-R1`). Settings are penalty-only with no work-rate trade-off (`C32-R2`).
- **Economic viability:** **not established**. No 365-day harvest season was executed.

Evidence classes: **SV** source-verified, **CA** committed-artifact, **RP** runtime-probed (none), **H** historical. Runtime not re-probed.

## Stage documents

| # | Stage | Source status | Document |
|---|---|---|---|
| 1 | Orientation | Pass | [01-orientation.md](01-orientation.md) |
| 2 | Machine readiness | Pass | [02-machine-readiness.md](02-machine-readiness.md) |
| 3 | Settings | Partial (`C32-R1`, `C32-R2`) | [03-settings.md](03-settings.md) |
| 4 | Header and rocks | Pass | [04-header-and-rocks.md](04-header-and-rocks.md) |
| 5 | Timing | Pass | [05-timing.md](05-timing.md) |
| 6 | Settlement | Pass | [06-settlement.md](06-settlement.md) |
| 7 | Profit | Not established | [07-profit.md](07-profit.md) |

Supporting: [findings-and-fixes.md](findings-and-fixes.md) - [verification.md](verification.md)
