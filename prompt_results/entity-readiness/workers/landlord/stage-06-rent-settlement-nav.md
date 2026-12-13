# Stage 6 - Rent settlement and standing in NAV

Stage verdict: **Fully functional** technically.

Rent posts once per installment through the ledger, the remaining obligation is reserved, and landlord standing is priced into NAV.

## Trace

| Concern | Evidence (source-verified) |
|---|---|
| Installments | `LEASE_INSTALLMENT_DAYS = [1, 215]` (lease-engine.ts:41); `splitLeaseRent`/`leaseInstallments` and `payableLeaseInstallmentCents` (306-330, 441-456). |
| Night settlement | finance obligations pass (`obligations-night.ts`): rent due posts to `rent`/`cash`, tracks mandatory-payment failure, and stamps the paid key. |
| Obligation reserve | [[src/farmbench/engine/lease-engine.ts#remainingContractedLeaseRentCents]] (457-510). |
| NAV | Landlord standing at scoring.ts:691-695; lease obligations as payables in NAV (scoring.ts:1571-1604). |
| No double pay | Installment keys are persisted; a second call for the same installment is a no-op. |
| Missed rent | `mandatoryPaymentFailure` feeds owner distress (labor-system.ts:360-380). |

## Findings

None.
