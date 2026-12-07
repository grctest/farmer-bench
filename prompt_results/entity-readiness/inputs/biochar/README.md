# Biochar (`biochar`) entity audit

Single input: `biochar` (Biochar, 9,800¢/acre) from `src/farmbench/catalog/data/products/soil_amendment.json:31`.

## Verdict

**Partially functional.**

- **Technical support: partial.** Application, persisted field record, uptake/water/N-credit effects, window gate, over-application penalty, observation and invariants are real and source-verified. The advertised *purchase-and-inventory* half of the loop is disconnected: `apply_soil_amendment` never consumes input inventory, so ordering biochar and then applying it double-charges cash and leaves the purchased lot idle.
- **Economic result: not established.** A one-acre biochar application costs 9,800¢ for a +7% uptake multiplier (globally capped at 1.2). Whether that pays back depends on a nutrient-limited stand and on the other active amendments; one seed cannot establish profitability. No fixeds-seed run was probed.

Fixed evidence setup for every claim: seed `42`, current ruleset, opening scenario "standard diversified farm", horizon 365 days. Runtime behaviour is **not re-probed**.

## Deliverables

- [stage-1-identity-and-catalog.md](stage-1-identity-and-catalog.md)
- [stage-2-purchase-and-inventory.md](stage-2-purchase-and-inventory.md)
- [stage-3-application-mechanics.md](stage-3-application-mechanics.md)
- [stage-4-best-and-worst-use.md](stage-4-best-and-worst-use.md)
- [stage-5-interaction-with-enterprise.md](stage-5-interaction-with-enterprise.md)
- [stage-6-observation-and-alerts.md](stage-6-observation-and-alerts.md)
- [stage-7-failure-modes-and-recovery.md](stage-7-failure-modes-and-recovery.md)
- [stage-8-profit-invariants-repeatability.md](stage-8-profit-invariants-repeatability.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)

## Evidence classes

source-verified (primary), historical (prompt premises cross-checked against source), committed-artifact/none, runtime-probed/none.
