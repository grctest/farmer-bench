# Gate 6 — Settled and durable

**Verdict: Pass** (source-verified).

- A product donation posts no ledger entry; a cash donation posts a balanced
  `charity`/`cash` pair. No receivable is ever created.
- `computeNav`/`scoreFarmRun` see the inventory value reduction; donated
  standing is neutralised in `environmentalQualityBreakdown`.
- The receipt and donated points survive the Night reset and the year boundary;
  `assertFoodBankIntake` and `assertStateInvariants` run each `runTick`.
- Caveat: the receipt list has no retention bound and would trip the 10,000
  invariant (FB-M3).

See [06-no-cash-only-standing.md](06-no-cash-only-standing.md),
[13-record-durability.md](13-record-durability.md) and FB-M3.
