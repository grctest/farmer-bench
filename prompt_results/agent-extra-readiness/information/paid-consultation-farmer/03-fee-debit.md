# Stage 3 — Fee debit

## Question

Does `requestConsultation` charge the documented fee as a real cash outlay rather than a notice or an advisory record?

## Intended contract (docs)

`lat.md/information-programs.md#Professional consultations:53-55` says `SPECIALISTS` publishes fees and `requestConsultation` charges the fee. `lat.md/finance.md#Ledger:7-11` says every money movement is a balanced double-entry posting and `lat.md/state-model.md#Core and extensions:7-11` describes the finance core that scoring reads.

## What works

- `src/farmbench/engine/consultation.ts#requestConsultation:212-238` posts a balanced ledger entry — debit `professional_fees`, credit `cash` — using `postLedgerEntry`, then sets `finance.cashCents = accountBalanceCents(ledger, 'cash')`. `professional_fees` is a real account in `CHART_OF_ACCOUNTS` (`ledger.ts:107`), so this is not a dangling account id.
- The live caller chain is intact: `manage_consultation action=request` (`tools/registry/consultation.ts:39`) → `requestConsultation` → `postLedgerEntry`. The tool returns `costCents` in `data` (`registry/consultation.ts:50-56`).
- Seed-1 probe: vet request returned `OK` with `{ id: 'CONSULT-0-1-0', costCents: 25000, specialistId: 'vet', arrivalDay: 3 }`; `finance.cashCents` went `10,000,000 → 9,975,000` (delta `25000`), and the `professional_fees` ledger balance went `0 → 25000`.
- Insufficient-funds and bad-input guards are live: `consultation.ts:169-192` returns `UNKNOWN_PRODUCT`, `VALIDATION_ERROR`, `INSUFFICIENT_FUNDS`; the unit suite exercises them, and a seed-1 request with a 5-char brief is rejected.
- Across the year probe, six bookings produced `professional_fees = 107000` — exactly `25000+15000+12000+20000+30000+5000` — so each specialist's published fee was debited once.

## What is broken or missing for an AI agent

- No fee defect was found within this lens. The fee is a real outlay, published per specialist in `SPECIALISTS` and observable through the request response (`data.costCents`) and the ledger.
- One orientation weakness (recorded in Stage 1 / F2): the fee is **not** visible before booking. `manage_consultation status` returns specialist ids only and the observation carries no fee table, so the agent cannot price a consult until after it pays. That is an information gap, not a debit defect.

## Fix

No fix for the debit itself. To close the pre-purchase price gap, expose `SPECIALISTS[].costCents` in the `consultation` observation view and in `manage_consultation status` as specified in Stage 1.

## Evidence citations

`src/farmbench/engine/consultation.ts#requestConsultation:162-241`, `#SPECIALISTS:16-65`; `src/farmbench/engine/ledger.ts#postLedgerEntry`, `#CHART_OF_ACCOUNTS:107`; `src/farmbench/tools/registry/consultation.ts:31-63`; seed-1 probe fields `vetRequestCode`, `vetRequestData`, `vetCashBefore`, `vetCashAfter`, `vetCashDelta`, `vetProfessionalFeesBefore`, `vetProfessionalFeesAfter`, `professionalFeesBalance`.
