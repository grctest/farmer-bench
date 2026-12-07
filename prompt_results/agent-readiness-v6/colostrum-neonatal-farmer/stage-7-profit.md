# Stage 7 — Profit

Compare timely, missed, poisoned and unassisted births through surviving
productive head, treatment cost, withdrawals, cash and NAV.

## Evidence matrix

| Gate | Result | Evidence |
| --- | --- | --- |
| Exposed | Pass | Neonatal, mineral, copper, dystocia and sale tools |
| Reachable | Pass (source) | Inventory/cash for minerals and treatments |
| Executed | Partial | Intervention paths traced; full season not run |
| Effective | Partial | Survival responds to colostrum; colostrum has no cost (CN-D) |
| Observable/recoverable | Pass (source) | Status/withdrawal |
| Settled/durable | Pass (source) | Treatments, withdrawal, head/value |
| Repeatable/economical | **Not established** | No 365-day run |

## Trace

- **Money path.** Mineral/treatment purchases debit inventory or cash; poisoning
  posts vet cost and removes dead-head value; withdrawal blocks sale.
- **Colostrum.** Free mortality reduction (CN-D) inflates the apparent value of
  the colostrum strategy.
- **NAV.** Surviving weaned head valued at sale; withdrawn animals ineligible.
- **Source symbols.** `giveColostrum`, `applyCopperPoisoning`,
  `livestockSaleGate`, `scoreFarmRun`.
- **Evidence class.** source-verified skeleton.

## Result

**Technical:** births, minerals, copper, dystocia and sale gates are live; the
colostrum intervention lacks a cost leg. **Economic:** not established. Because
colostrum feeding is free in the current model, any measured advantage would be
overstated; profitability of timely vs missed births cannot be claimed without a
fixed-seed 365-day run.
