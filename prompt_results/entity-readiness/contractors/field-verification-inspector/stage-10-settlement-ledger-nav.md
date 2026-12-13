# Stage 10 - Settlement, ledger and NAV

Verdict: **Partially functional.** The credit posts once through the ledger and scoring counts it, but the once-per-run semantics conflict with the year field.

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| Credit posts through `postLedgerEntry` | `verification.ts:810-822` (cash debit / other income credit) | source-verified |
| Cash updated from the ledger at the same tick | `:826-829` | source-verified |
| A second post is guarded | `creditSettlementYearIndex` and `settled` (`:797-808`) | source-verified |
| Scoring counts the credit | `scoring.ts:731-735`, `:775`, `:785` | source-verified |
| NAV reflects the cash | cash is a NAV asset; other income closes to equity | source-verified |
| Outcomes are bounded | `MAX_VERIFICATION_OUTCOMES = 200` (`:689`), slice `:786-788` | source-verified |
| State persists across ticks and years | ordinary `extendedSystems.verification` state | source-verified |
| Credit is not re-earned in a later year | `settled` ignores year (VER-04) | source-verified |

## Trace

Outcome -> record -> `cleanAuditCreditCents` -> ledger -> cash -> `computeNav`/`scoreFarmRun`.

## Notes

- Downstream costs (ration, calibration, missing records) post balanced entries too.
- The bin spoilage dock reduces inventory value, which flows to NAV.
