# Weed-program farmer - readiness audit (v6)

Prompt: `prompts/scenario-prompts/41-weed-program-farmer.md`

Run configuration: `seed` 1 (illustrative; no run executed), `rulesetId` `realism_v1`, opening `standard`, horizon 365 days / 1,460 ticks.

## Verdict: Partially functional

- **Technical support:** the seedbank and carryover tick, same-mode resistance, spray and mechanical completion effects, tillage policy and rotation quality are all wired. The advisory seedbank projection uses fixed assumptions that disagree with live math (`F41-02`), and the resistance gate is booking-time only (`F41-03`, shared with IPM-01).
- **Economic viability:** **not established**. No 365-day weed program was executed.

Evidence classes: **SV** source-verified, **CA** committed-artifact, **RP** runtime-probed (none), **H** historical. Runtime not re-probed.

## Stage documents

| # | Stage | Source status | Document |
|---|---|---|---|
| 1 | Orientation | Pass | [01-orientation.md](01-orientation.md) |
| 2 | Seedbank and carryover | Pass | [02-seedbank-and-carryover.md](02-seedbank-and-carryover.md) |
| 3 | Mode rotation | Partial (`F41-03`) | [03-mode-rotation.md](03-mode-rotation.md) |
| 4 | Mechanical control | Pass | [04-mechanical-control.md](04-mechanical-control.md) |
| 5 | Tillage and rotation | Pass | [05-tillage-and-rotation.md](05-tillage-and-rotation.md) |
| 6 | Label gates | Pass | [06-label-gates.md](06-label-gates.md) |
| 7 | Profit | Not established | [07-profit.md](07-profit.md) |

Supporting: [findings-and-fixes.md](findings-and-fixes.md) - [verification.md](verification.md)
