# Gate 9 - Settled and durable

Prompt `10-fish-pond` | Evidence: **source-verified**; no runtime probe.

Trace tuple:

- **Settlement**: build posts capital to structures (400,000c/acre); stock posts fingerling and feed cost; Night posts mortality disposal (`losses`/`cash`); care posts `feed`/`cash`;
  harvest mints the lot at graded value with no cash; `sellFish` removes the lot and posts
  `cash`/`livestock_sales`; `src/farmbench/engine/scoring.ts#pondStructureConditionCents` writes
  structure condition into NAV.
- **Once-only guards**: one care per pond-day; work order completion; single harvest; dispatcher
  idempotency; no double-counting of survival at harvest (comment: nightly mortality already
  reduced `fingerlings`).
- **Durability**: ponds, structures, lots and ledger persist across snapshots and rollover.

Result: **PASS**.
