# Grain-grade-haircut farmer - agent sales readiness audit

Lens: grain grade drives a fixed sale discount, and two different grade
helpers may disagree. Fixed evidence setup: seed 1 (`--seed 1`), current
ruleset, standard opening scenario, horizon 365 days. Runtime is **not
re-probed**; every claim is source-verified.

## Overall verdict

**Functional.**

- Technical result: the grade haircut is live and singular. All grade tables
  derive from one canonical object (`src/farmbench/engine/grade-discounts.ts:21-70`,
  forwarded by `market-sale-paths.ts:368-377` and `elevator.ts:344-345`).
  `qualityAdjustedPriceCents` is consumed by the settlement choke point
  (`src/farmbench/engine/market-sale-paths.ts:562`), the elevator ticket
  (`src/farmbench/tools/registry/logistics.ts:1876-1896`) and contract pricing
  (`src/farmbench/engine/marketing-contracts.ts:1256`).
  `settledLotPriceCents` applies the haircut inside the final payable price
  (`market-sale-paths.ts:474-711`), and `settle_elevator` reconciles the ticket
  net against posted cash before accepting the settlement
  (`src/farmbench/tools/registry/logistics.ts:1975-2005`,
  `src/farmbench/engine/elevator.ts:1203-1212`).
- Economic result: the named suspect ("two helpers disagree; the second is
  dead") is **not confirmed** - both helpers are live and agree numerically
  because they read the same table. Drying can genuinely improve a
  `high moisture` lot's grade and therefore its realized price
  (`src/farmbench/engine/crop-quality.ts:2760-2778`,
  `src/farmbench/engine/drying.ts:840-865`). Residual issues are Low: a
  display-only ticket line, a frozen derived copy of an unfrozen table, and a
  duplicated grade-resolution seam.

Counts: Critical 0, High 0, Medium 0, Low 3 (see
[findings-and-fixes.md](findings-and-fixes.md)).

## Files

- [stage-1-orientation.md](stage-1-orientation.md)
- [stage-2-grade-formation.md](stage-2-grade-formation.md)
- [stage-3-discount-helpers.md](stage-3-discount-helpers.md)
- [stage-4-buyer-quote.md](stage-4-buyer-quote.md)
- [stage-5-settlement-ticket.md](stage-5-settlement-ticket.md)
- [stage-6-competing-helper.md](stage-6-competing-helper.md)
- [stage-7-regrade-opportunity.md](stage-7-regrade-opportunity.md)
- [stage-8-settlement-and-evidence.md](stage-8-settlement-and-evidence.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)
