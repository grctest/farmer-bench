# Harvest-logistics farmer - readiness audit (v6)

Prompt: `prompts/scenario-prompts/33-harvest-logistics-farmer.md`

Run configuration: `seed` 1 (illustrative; no run executed), `rulesetId` `realism_v1`, opening `standard`, horizon 365 days / 1,460 ticks.

## Verdict: Partially functional

- **Technical support:** `manage_harvest` is registered and persisted; crew bookings really gate hand harvest (V33-02 resolved). Cart assignment is alert-only with caller-authored capacity (`V33-01`), and straw fate is persisted but unconsumed (`V33-03`).
- **Economic viability:** **not established**. No coordinated-harvest season was executed.

Evidence classes: **SV** source-verified, **CA** committed-artifact, **RP** runtime-probed (none), **H** historical. Runtime not re-probed.

## Stage documents

| # | Stage | Source status | Document |
|---|---|---|---|
| 1 | Orientation | Pass | [01-orientation.md](01-orientation.md) |
| 2 | Grain carts | **Not functional** (`V33-01`) | [02-grain-carts.md](02-grain-carts.md) |
| 3 | Custom crews | Partial (`F33-02`) | [03-custom-crews.md](03-custom-crews.md) |
| 4 | Standing effects | Pass (source) | [04-standing-effects.md](04-standing-effects.md) |
| 5 | Straw fate | **Persisted, inactive** (`V33-03`) | [05-straw-fate.md](05-straw-fate.md) |
| 6 | Cost settlement | Pass (source) | [06-cost-settlement.md](06-cost-settlement.md) |
| 7 | Profit | Not established | [07-profit.md](07-profit.md) |

Supporting: [findings-and-fixes.md](findings-and-fixes.md) - [verification.md](verification.md)
