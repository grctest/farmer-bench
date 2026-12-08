# Biochar (`biochar`) entity audit

Single input: `biochar` (Biochar, 9,800¢/acre) from `src/farmbench/catalog/data/products/soil_amendment.json:31`.

## Verdict

**Partially functional.** (original verdict -> enhanced verdict: Partially functional -> Partially functional, unchanged after re-verification)

- **Technical support: partial.** Application, persisted field record, uptake/water/N-credit effects, window gate, over-application penalty, observation and invariants are real and source-verified. Inventory is consumed when a delivered lot covers the field (`soil-amendments.ts:279-292`), but partial lots are ignored and the full cash price is charged (NEW-01), the tool exposes no explicit inventory-vs-cash choice, and the status read still hides inventory, window and remaining days.
- **Economic result: not established.** A one-acre biochar application costs 9,800¢ for a +7% uptake multiplier (globally capped at 1.2). Whether that pays back depends on a nutrient-limited stand and on the other active amendments; one seed cannot establish profitability. No fixed-seed run was probed.

**Enhancement pass:** all 6 original findings were re-derived from current source (4 confirmed, 1 corrected, 1 invalidated) and 1 new finding was added: **4/1/1/1** confirmed/corrected/invalidated/new. The High `BC-01` "never consumed" claim no longer reproduces; the remaining inventory defect is Medium (`NEW-01`). Runtime was not re-probed.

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
