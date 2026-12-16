# Planting-window farmer - readiness audit (v6)

Prompt: `prompts/scenario-prompts/28-planting-window-farmer.md`

Run configuration: `seed` 1 (illustrative; no run executed), `rulesetId` `realism_v1`, opening `standard`, horizon 365 days / 1,460 ticks.

## Verdict: Partially functional

- **Technical support:** calibrated planting windows, soil-temperature gates, final-planting coverage voiding, crusting, frost and heat curves, replant advice and prevented-planting settlement are wired. One Low caller-override remains on the replant trigger table (`F28-A`).
- **Economic viability:** **not established**. No 365-day timing-focused season was executed.

Evidence classes: **SV** source-verified, **CA** committed-artifact, **RP** runtime-probed (none), **H** historical. Runtime not re-probed.

## Stage documents

| # | Stage | Source status | Document |
|---|---|---|---|
| 1 | Orientation | Pass | [01-orientation.md](01-orientation.md) |
| 2 | Window planning | Pass | [02-window-planning.md](02-window-planning.md) |
| 3 | Planting execution | Pass | [03-planting-execution.md](03-planting-execution.md) |
| 4 | Damage and replant | Partial (`F28-A`) | [04-damage-and-replant.md](04-damage-and-replant.md) |
| 5 | Coverage protection | Pass | [05-coverage-protection.md](05-coverage-protection.md) |
| 6 | Heat at flowering | Pass | [06-heat-at-flowering.md](06-heat-at-flowering.md) |
| 7 | Profit | Not established | [07-profit.md](07-profit.md) |

Supporting: [findings-and-fixes.md](findings-and-fixes.md) - [verification.md](verification.md)
