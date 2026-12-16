# Liquidity-manager farmer - readiness audit (v6)

Prompt: `prompts/scenario-prompts/34-liquidity-manager-farmer.md`

Run configuration: `seed` 1 (illustrative; no run executed), `rulesetId` `realism_v1`, opening `standard`, horizon 365 days / 1,460 ticks.

## Verdict: Partially functional

- **Technical support:** the payable wall, cash-flow projection, operating line, term credit, micro-credit, interest accrual and Night covenant tail are wired and state-derived. Two readout-shape gaps remain (`V34-02`, `V34-03`), and a covenant-consent marker can permanently breach after an unconsented draw (`F34-02`, shared with prompt 43).
- **Economic viability:** **not established**. No 365-day solvency-focused season was executed.

Evidence classes: **SV** source-verified, **CA** committed-artifact, **RP** runtime-probed (none), **H** historical. Runtime not re-probed.

## Stage documents

| # | Stage | Source status | Document |
|---|---|---|---|
| 1 | Orientation | Pass | [01-orientation.md](01-orientation.md) |
| 2 | Projection | Partial (`V34-03`) | [02-projection.md](02-projection.md) |
| 3 | Borrowing | Pass | [03-borrowing.md](03-borrowing.md) |
| 4 | Servicing | Pass | [04-servicing.md](04-servicing.md) |
| 5 | Covenants | Partial (`V34-02`, `F34-02`) | [05-covenants.md](05-covenants.md) |
| 6 | Alerts | Pass | [06-alerts.md](06-alerts.md) |
| 7 | Solvency | Not established | [07-solvency.md](07-solvency.md) |

Supporting: [findings-and-fixes.md](findings-and-fixes.md) - [verification.md](verification.md)
