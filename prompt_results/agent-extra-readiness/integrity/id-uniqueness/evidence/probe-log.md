# Fixed-seed probe log — id uniqueness

```
seed=1; dispatcher tool-commit hub probe (shared with fail-fast/ledger audits):
  finance.cashCents = ledgerCash + 1 -> invokeTool('soil_test',...) rejected with
    VALIDATION_ERROR / INVARIANT_VIOLATION
  (the same hub invokes assertUniqueIds at invariants.ts:111)

seed=1; prior season sell/re-buy probe: machine sell then re-buy minted M-1
  without recycling an id (nextSequenceNumber at machinery.ts:294).
```

Source-verified remaining seams: `W-${existing.length + 1}` at `labor.ts:594`,
`WO-${...length + 1}` at `registry-work-orders.ts:824` / `agronomy.ts:811` /
`scheduler.ts:773,877`, `POST-${postings.length + 1}` at `ledger.ts:191`,
and `uniquePrefixedId('WC', taken)` at `wildlife.ts:614`.
