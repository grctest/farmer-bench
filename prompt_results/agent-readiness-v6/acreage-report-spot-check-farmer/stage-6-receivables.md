# Stage 6: receivables (acreage-report spot-check, v6 re-run)

**Verdict:** Partially functional. Audit control: seed 1 (recorded, not executed), `standard`, `standard`, 365 days / 1460 ticks; runtime not re-probed.

## Evidence matrix

| Gate | Symbol | Current source | Settlement / invariant | Evidence |
|---|---|---|---|---|
| Effective | `fsaReceivableValuation` | `engine/programs.ts:273` | haircut on pending balance | source-verified |
| Effective | `fsaNetPaymentCents` | `engine/calibrated-finance.ts:318` | sequestration on gross | source-verified |
| Settled | `grantReceiptsNight`, `settlementSweepsNight` | `engine/finance/transfers-night.ts`, `lending-night.ts` | due-year/day rollover, one payment per crop/year | source-verified |
| Observable (gap) | haircut provenance | `engine/fsa.ts#fsaPaymentReadout` reports `signupWindowOpen` but no `receivableHaircutPct`/pending balance | A-04 | source-verified |

## Trace

FSA cash settles at payment (`postFsaArcPlc`) while extended-program receivables are valued by `fsaReceivableValuation` and swept by `grantReceiptsNight`/`settlementSweepsNight`, with sequestration from `fsaNetPaymentCents`. Haircuts apply to real pending balances, not just quotes, and receivables roll over by due year/day into NAV. The payment readout does not expose the haircut percentage or pending balance (A-04, Low), so an auditor must read the engine helper to distinguish immediate cash from haircut receivables.

Finding link: [A-04](../findings-and-fixes.md#a-04--receivable-haircut-is-live-but-its-provenance-is-not-surfaced-in-the-payment-readout).

## Renewal (current source)

Renewed 2026-11-30: A-04 open — `engine/fsa.ts#fsaPaymentReadout` publishes no haircut/pending balance. Current symbols: `FSA_ENROLMENT_DEADLINE_DAY`, `fsaSignupOpen`, `fsaElectionDayFor`, `fsaPaymentReadout#acreageSpotCheck`, `programDocumentClosure`, `programStackingConflict`, `fsaReceivableValuation`. Historical stage analysis above is retained.
