# Processor/regulator counterparty audit index: processor

Overall verdict: **Partially functional**. Technical support: partial — key, pricing and observation source-verified; welfare writer absent. Economics: not verifiable — no runtime probe.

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

- **High P-02** — Completed processor sales never record processor standing
- **High P-04** — `recordWelfareReputation` is a dead helper
- **Medium P-03** — Processor terms multiplier is published but unused
- **Low P-05** — Observation uses a band-derived quote, not the live multiplier
- **Low P-01** — Processor is a global key, not a per-processor catalog id

See [findings-and-fixes.md](findings-and-fixes.md) for fixes and regression scenarios, and [verification.md](verification.md) for the evidence-class ledger.
