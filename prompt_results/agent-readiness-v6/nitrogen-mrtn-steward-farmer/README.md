# Nitrogen-MRTN steward farmer - readiness audit (v6)

Prompt: `prompts/scenario-prompts/29-nitrogen-mrtn-steward-farmer.md`

Run configuration: `seed` 1 (illustrative; no run executed), `rulesetId` `realism_v1`, opening `standard`, horizon 365 days / 1,460 ticks.

## Verdict: Partially functional

- **Technical support:** MRTN guidance, soil tests, fertilizer orders, timing gates, beta uptake and capped harvest export are wired. The advertised `fallPlan` argument never reaches the rate builder (`N29-R1`), and the MRTN readout and builder compute the nitrate credit differently (`V29-04`).
- **Economic viability:** **not established**. No 365-day nitrogen-focused season was executed.

Evidence classes: **SV** source-verified, **CA** committed-artifact, **RP** runtime-probed (none), **H** historical. Runtime not re-probed.

## Stage documents

| # | Stage | Source status | Document |
|---|---|---|---|
| 1 | Orientation | Pass | [01-orientation.md](01-orientation.md) |
| 2 | Guidance | Partial (`V29-04`) | [02-guidance.md](02-guidance.md) |
| 3 | Application | Partial (`N29-R1`) | [03-application.md](03-application.md) |
| 4 | Timing | Pass | [04-timing.md](04-timing.md) |
| 5 | Uptake and export | Pass | [05-uptake-and-export.md](05-uptake-and-export.md) |
| 6 | Manure overlap | Reachability-limited | [06-manure-overlap.md](06-manure-overlap.md) |
| 7 | Profit | Not established | [07-profit.md](07-profit.md) |

Supporting: [findings-and-fixes.md](findings-and-fixes.md) - [verification.md](verification.md)
