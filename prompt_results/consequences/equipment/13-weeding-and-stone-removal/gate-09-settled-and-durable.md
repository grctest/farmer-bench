# Gate 9 - Settled and durable

Whether treatments, repairs, crop sales, receivables, liabilities and NAV post
once and survive replay/year rollover.

| Trace field | Evidence |
|---|---|
| Public tool/action and schema | `repair_machine`, `start_work_order`/`activate_work_order`, `sell_spot`, `sell_machine`, `get_balance_sheet`, `get_cash_flow_statement`. |
| Registration/availability predicate | Machinery/market/finance domains. |
| Handler | `machinery-repair.ts#repairToolEntries`; `scheduler.ts`; `markets-tool-sell-spot.ts`; `machinery.ts#machineryToolEntries`; `finance.ts#financeToolEntries`. |
| Engine mutation | `ledger.ts#postOnceKeyedLedgerEntry`; `#postLedgerEntry`; `#hasLedgerOnceKey`; `agronomy-charges.ts#settleAgronomyCharges`; `agronomy.ts#withWeedOrderTags`; `machinery.ts#applyIdempotentRepair`; `emergency-response.ts#settleMachineFireCleanup`. |
| Scheduler/Night caller | Night agronomy charge; Night machinery maintenance/fire cleanup; dispatcher commit boundary. |
| Persisted state | `ledger.postings` with once keys and `orderIds` tags; `finance.cashCents`; `lastRepairKey`; `lastFireEventId`; `weedResistance.orderId`. |
| Observation/alert | Receipts (`ToolReceipt`), notices, balance sheet/cash-flow from the journal. |
| Recovery action | Retry is safe: same once key returns `ALREADY_SETTLED`. |
| Buyer/disposal gate | Lien guard before sale cash. |
| Ledger/NAV settlement | Exactly once per key; `assertStateInvariants` requires ledger cash == `finance.cashCents`; NAV computed from the same state. |
| Exact source symbol | `src/farmbench/engine/agronomy.ts#ledgerRecordsWeedOrder`; `src/farmbench/engine/ledger.ts#postOnceKeyedLedgerEntry`. |
| Evidence class | source-verified |

**Verdict: PASS.**

Source-derived once-only evidence:

- Weed ladder charge: `weedCompletionCharges` skips any completed order whose
  id already appears as `weed-pass-order:<id>` on a ledger posting; the Night
  posting is balanced `crop_protection` debit / `cash` credit.
- Repair: `repairLedgerOnceKey` combines machine, job, condition and gain;
  `hasLedgerOnceKey` is checked before cash, parts or condition writes, and a
  retry returns `ALREADY_SETTLED`.
- Fire: the condition write is idempotent on the same state pass and the cash
  loss uses `machine-fire-loss:<eventId>`; cleanup uses
  `machine-fire-cleanup:<eventId>`.
- Spill: `spill-cleanup:<machineId>:<onsetTick>` is once-keyed (the chain is
  unreachable, F-13-07, but the settlement key itself is sound).
- Zone commits: the commit bit is checked first and `commitZone` is
  idempotent, so a replayed zone cannot double-apply the proportional effect.
- Year rollover: `clock.ts` changes only year/day; scheduled items, loans,
  postings and inventory carry forward. Replay reproduces state from persisted
  snapshots and the canonical hash.
