# Stage 3 — Night auto-settlement

## Question

Does the Night path settle the same record once and honour the completion marker?

## Intended contract

`lat.md/finance-night.md#Lifecycle and household`: Night auto-settlement touches a verified record once.

## Evidence

- **Source-verified:** two Night-capable paths exist:
  1. `src/farmbench/engine/ecosystem-markets.ts#expireEcosystemRecordsForState:477-560` — live caller `engine/compliance.ts:250` inside the compliance sweep; checks `record.status === 'expired' && note !== 'credits settled' && prior status === 'verified'` (`:493-500`), pays `settlementQuoteCents` (`:501-515`), writes `note:'credits settled'` (`:529`).
  2. `src/farmbench/engine/financial-lifecycle.ts#advanceFinancialLifecycles:242-314` — live caller `engine/finance/lifecycle-night.ts:39`; checks `status==='verified'` and `note!=='credits settled'` (`:248-252`), pays catalog-derived amount (`:253-294`), writes marker with `status:'expired'` (`:289-293`).
- **Runtime-probed:** Night-first probe on a synthetic expired verified record: `expireEcosystemRecordsForState` paid `10,000¢` (the stored quote) with 1 posting, set `note:'credits settled'` and `status:'expired'`; a second sweep and `advanceFinancialLifecycles` both produced `0` additional cash/postings.

## Verdict

**Works; both Night paths honour the marker.** Findings F1/F2 in [findings-and-fixes.md](findings-and-fixes.md).
