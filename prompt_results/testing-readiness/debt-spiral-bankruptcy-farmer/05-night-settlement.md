# Stage 5: Night settlement

Docs: `lat.md/finance-night.md`, `lat.md/finance.md` (Night settlement;
Idempotent settlement and observation parity). Source:
`src/farmbench/engine/finance-system.ts`,
`src/farmbench/engine/finance/*.ts`,
`src/farmbench/engine/ledger.ts`.

## Attempts

### Force a penalty or interest to post twice

- The composer (`createFinanceSystem`, `finance-system.ts`) runs a fixed
  ordered pass list; order is run identity.
- Once-only mechanisms found in source: `postCappedLiabilityOnce` and
  `repairLedgerOnceKey` (`ledger.ts`), persisted completion keys per
  obligation, `premiumBilledYearIndex` for insurance billing,
  `microInterestChargedThroughDay` for micro interest, the per-year
  overdraft-distress marker, `paymentFailure` candidate (set, not
  duplicated), and application markers in the compliance/lease sweeps.
- Re-running a Night pass is idempotent for these postings; a repeated
  `postLedgerEntry` with the same once-key is a no-op.
- Classification: **guarded**.

### Leak a negative NAV

- A shortfall posts through `postUncoveredObligation` once per year as a
  payable instead of being truncated (`obligations-night.ts`), and
  `payOrAccrue` charges the full fine, accruing the remainder.
- The composer's covenants tail promotes the failure candidate when cash is
  below -200,000 and debt has reached the line (`lending-night.ts`), and the
  next `bankruptcyReason` read is terminal.
- Classification: **guarded** (liability is carried, not dropped).

### Reorder the passes to avoid a charge

- The order is hard-coded in the composer and checked by system-order
  validation; agents cannot reorder it.
- Classification: **guarded**.
