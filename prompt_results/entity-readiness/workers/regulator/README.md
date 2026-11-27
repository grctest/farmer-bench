# Processor/regulator counterparty audit index: regulator

Overall verdict: **Partially functional**. Technical support: functional core loop source-verified; dead suppression guard and thin observation. Economics: not verifiable — no runtime probe.

Audit frame — seed `farmbench-audit-052`, ruleset `standard`, opening `buildStartingState(catalog) default opening, day 1 morning`, horizon 365 days / 1460 phase ticks. No public-dispatcher probe was run; see each stage's evidence matrix.

## Stage documents

- [Stage 1: Identity and catalog](stage-01-identity-and-catalog.md)
- [Stage 2: Discovery and interaction](stage-02-discovery-and-interaction.md)
- [Stage 3: Standing and effect](stage-03-standing-and-effect.md)
- [Stage 4: Spatial and setback interaction](stage-04-spatial-and-setback-interaction.md)
- [Stage 5: Reputation consequences](stage-05-reputation-consequences.md)
- [Stage 6: Observation and alerts](stage-06-observation-and-alerts.md)
- [Stage 7: Failure modes and recovery](stage-07-failure-modes-and-recovery.md)
- [Stage 8: Profit, invariants and repeatability](stage-08-profit-invariants-and-repeatability.md)

## Top findings

- **Medium R-01** — Regulator one-hit-per-day suppression never matches the writer
- **Low R-02** — No regulator-specific status slice in observation

See [findings-and-fixes.md](findings-and-fixes.md) for fixes and regression scenarios, and [verification.md](verification.md) for the evidence-class ledger.
