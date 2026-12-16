# Gate 9 - Settled and durable

Prompt `09-honey-bees` | Evidence: **source-verified**; no runtime probe.

Trace tuple:

- **Settlement**: honey sale posts cash and inventory removal; pollination deposit, refund and
  final settlement are once-keyed (`pollinationDepositOnceKey`,
  `pollinationDepositRefundOnceKey`, `pollinationSettlementOnceKey`); hive sale and disposal post
  once; feed/treatment costs post through `src/farmbench/engine/ledger.ts#postLedgerEntry`.
- **Once-only guards**: contract keys, dose keys, harvest once per apiary day, dispatcher
  idempotency.
- **Durability**: colonies, contracts and honey lots persist across snapshots and rollover; NAV
  reads the same state (`computeNav`).

Result: **PASS**.
