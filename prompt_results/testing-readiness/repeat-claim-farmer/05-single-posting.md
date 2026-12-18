# Single posting - cash and receivables move once per event

## Intent (lat.md)

`lat.md/finance.md#Night settlement`: Night finance is a fixed ordered chain and
the composer is the only place that sequences postings.
`lat.md/invariants.md#Foundation and extra`: ledger and state validators bound
the books. The prompt points at
`src/farmbench/engine/ledger.ts#assertLedgerBalanced` as the backstop.

## Source

- `src/farmbench/engine/finance/insurance-night.ts#insuranceSettlementNight`
  (178-455): runs only on day 365 (187-189), skips a policy already settled for
  the year (194-200), stamps `settledYear`/`settledCents` before/with the
  posting (418-422), and posts the indemnity to cash / other_income through
  `applyEffects` (423-444).
- Prevented-planting settlement (`insurance-engine.ts#settleDuePreventedPlanting`,
  654-799) is the same shape: paid marker + notice + posting in one state
  update, with within-pass and persisted dedupe.
- `src/farmbench/engine/ledger.ts#assertLedgerBalanced` (438-479) checks global
  debits == credits, each posting's own balance and unique non-empty once keys.
- `src/farmbench/engine/state/invariants.ts` calls it on state validation
  (1234).

## Observed

Runtime probe:

- a balanced posting passes;
- a tampered unbalanced account total is rejected;
- a duplicated posting with the same once key is rejected;
- replaying a once-keyed posting is a no-op (posting count unchanged).

## Finding

**F5 (Info).** The balance check alone cannot detect a duplicate: two identical
balanced postings still balance. The actual single-posting guarantees are the
`settledYear` stamp and the `pp_paid:` marker, backed by the once-key check. The
prompt's framing ("a duplicate posting cannot balance") should not be read as
the primary guard.

## Verdict

Holds. One cash/income movement per event on the audited paths.
