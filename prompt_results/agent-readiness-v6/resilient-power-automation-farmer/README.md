# Resilient-power and automation farmer - readiness audit (v6)

Prompt: `prompts/scenario-prompts/39-resilient-power-automation-farmer.md`

Run configuration: `seed` 1 (illustrative; no run executed), `rulesetId` `realism_v1`, opening `standard`, horizon 365 days / 1,460 ticks.

## Verdict: Partially functional

- **Technical support:** grid/generator availability, bounded outages, Night fuel burn, automation rules and asset effects, carry-over resume and failed-infrastructure gates are wired. Backup power is usable without the `generator_auto_transfer` asset (`M-39-1`).
- **Economic viability:** **not established**. No 365-day uptime season was executed.

Evidence classes: **SV** source-verified, **CA** committed-artifact, **RP** runtime-probed (none), **H** historical. Runtime not re-probed.

## Stage documents

| # | Stage | Source status | Document |
|---|---|---|---|
| 1 | Orientation | Pass | [01-orientation.md](01-orientation.md) |
| 2 | Power | Partial (`M-39-1`) | [02-power.md](02-power.md) |
| 3 | Automation rules | Pass | [03-automation-rules.md](03-automation-rules.md) |
| 4 | Carry-over | Pass | [04-carry-over.md](04-carry-over.md) |
| 5 | Capital and NAV | Pass | [05-capital-and-nav.md](05-capital-and-nav.md) |
| 6 | Failure drills | Pass | [06-failure-drills.md](06-failure-drills.md) |
| 7 | Profit | Not established | [07-profit.md](07-profit.md) |

Supporting: [findings-and-fixes.md](findings-and-fixes.md) - [verification.md](verification.md)
