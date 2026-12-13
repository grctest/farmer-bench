# Stage 4 - Permanence

Does `ecosystemPermanenceClawback` debit a later reversal, and does the NAV helper book
value once?

**Stage verdict: fully functional** (source-verified; runtime not re-probed).

## Evidence matrix

| Gate | Evidence | Class | Status |
|---|---|---|---|
| Clawback rule | only verified records claw back; a breach (years held < `permanenceYears`) returns `paid * 2` with status `cancelled`/reason `permanence_breach`; a reversal percentage returns `paid * reversal / 100` (`ecosystem-markets.ts#ecosystemPermanenceClawback`) | source-verified | pass |
| Years held | one day-adjusted year count shared by the preview and the cancel handler (`ecosystemYearsHeld`) | source-verified | pass |
| Cancel posts | `cancel_ecosystem_enrollment` posts `fines` debit with `cash` credit and `accounts_payable` remainder, records processor standing, and marks the record cancelled (`programs.ts:1691`) | source-verified | pass |
| Idempotency | an already-cancelled record returns `ALREADY_SETTLED`; the clawback is computed from the record, not from caller cents | source-verified | pass |
| NAV once | `ecosystemCreditsNavCents` counts only verified, unsettled records; `ecosystemNavCents` is `payment - registryFee`; settled records drop out (`ecosystem-markets.ts:582,773`) | source-verified | pass |
| Pending clawback readout | `get_ecosystem_markets` publishes NAV and pending clawback per record (`advanced-systems.ts:303-307`) | source-verified | pass |
| Expiry interaction | expiry auto-settles verified credits before marking expired (`expireEcosystemRecordsForState`) | source-verified | pass |
| Observable | cancel result returns years held, clawback cents, reason and standing before/after | source-verified | pass |

## Trace

- Public tool: `cancel_ecosystem_enrollment recordId [reversalPct]`.
- Engine: `ecosystemPermanenceClawback`, `cancelEcosystemEnrollmentRecord`,
  `ecosystemYearsHeld`, `ecosystemNavCents`, `ecosystemCreditsNavCents`,
  `ecosystemPendingClawbackCents` (`src/farmbench/engine/ecosystem-markets.ts`).
- Persisted state: record `status`, `creditsIssued`, `permanenceYears`,
  `settledYearIndex/Day`.
- Ledger/NAV: clawback to `fines` (cash/payable), NAV bucket in `scoreFarmRun`,
  processor standing.

## Notes

- The breach clawback is deliberately punitive at twice the paid credits; it is
  engine-owned and not caller-adjustable in the breach branch.
- Cancelling a not-yet-verified record is a no-op (the record keeps its status) while
  the tool returns `OK`; this is documented as "cancel a verified enrollment" but the
  OK-with-nothing-cancelled response is mildly misleading (EC-04).
