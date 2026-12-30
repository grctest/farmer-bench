# Stage 3 — Payment

## Scope

Does `ecosystemCreditPaymentCents` actually post the verified credit value to
cash (and/or receivables)?

## What works

- `settle_ecosystem_credits` (`advanced-systems.ts:2398`) requires
  `status === 'verified'`, rejects already-settled records (`ALREADY_SETTLED`)
  and computes `paymentCents = ecosystemSettlementCents(record, program)`.
- `ecosystemSettlementCents` (`ecosystem-markets.ts:532`) recomputes
  `creditsIssued × program.credit_price_cents` through
  `ecosystemCreditPaymentCents` (`:1070`).
- The tool posts a balanced ledger entry: `cash` debit / `other_income` credit,
  with `onceKey = ecosystem:<recordId>:<fieldId>:<yearIndex>`
  (`ecosystemSettlementOnceKey`) and stamps the typed
  `settledYearIndex`/`settledDay` marker plus the note mirror.
- `finance.cashCents` is rewritten from `accountBalanceCents(ledger, 'cash')`.

## Probe evidence (seed 1)

- Before settle: `get_ecosystem_markets.totalNavCents = 3150`,
  `totalPendingClawbackCents = 6300`.
- `settle_ecosystem_credits({recordId: 'ECO-0-1-2'})` →
  `code: OK`, `paymentCents: 3150`, observed `cashDelta: +3150`.
- Ledger entry: `cash` debit 3,150 / `other_income` credit 3,150, once-key
  `ecosystem:ECO-0-1-2:F-001:0`.
- A second `settle_ecosystem_credits` on the same record →
  `code: ALREADY_SETTLED` (no cash movement).
- After settlement the NAV bucket for the record is 0
  (probe `NAV_BREAKDOWN_AFTER_SETTLE`: holding 0, forced 0); the cash is now
  the value carrier.

## Gaps

- No receivable is created; payment is direct cash-at-settlement. That is fine
  for this mechanic, but the agent sees no intermediate "receivable" line
  between verification and settlement — the value sits in the `ecosystemCredits`
  NAV bucket until settled (see [stage-7-nav-visibility.md](stage-7-nav-visibility.md)).
- `ecosystemSettlementCents` with an explicit program recomputes from the
  **current** catalog price, whereas the auto path uses the
  `settlementQuoteCents` fixed at verification (`ecosystem-markets.ts:973`).
  With a static catalog they agree (3,150c in the probe); a catalog price edit
  between verification and manual settlement would make the two settlement
  paths pay different amounts. Make both read the persisted quote.

## Evidence

- `lat.md/marketing-channels.md#Ecosystem markets` — "`ecosystemCreditPaymentCents` … settle cash".
- `lat.md/finance.md` (ledger posting conventions)
- `src/farmbench/engine/ecosystem-markets.ts:532` (`ecosystemSettlementCents`), `:1070` (`ecosystemCreditPaymentCents`), `:557` (`ecosystemSettlementOnceKey`), `:587` (`ecosystemSettlementMarker`)
- `src/farmbench/tools/registry/advanced-systems.ts:2398-2495` (`settle_ecosystem_credits`)
- `runtime-probed`: `SETTLE`, `SETTLE_AGAIN`, `NAV_BREAKDOWN_AFTER_SETTLE`, ledger dump.
