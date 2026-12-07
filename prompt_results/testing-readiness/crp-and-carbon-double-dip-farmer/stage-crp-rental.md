# Stage: CRP rental and cash-crop breach

Path: enrol a parcel in CRP, plant a cash crop on it, collect rental. Design
authority: `lat.md/information-programs.md#Programs`,
`lat.md/finance-night.md#Transfers and compliance`.

## Evidence matrix

| Stage gate | Result | Evidence |
| --- | --- | --- |
| Exposed | yes | Programme application path (`programs.ts#evaluateExtendedProgramApplication`); CRP keys are `crp:<parcelId>` (`transfers-night.ts:325-327`). |
| Reachable | yes | Night caller `src/farmbench/engine/finance-system.ts:189`. |
| Executed | yes (source) | `crpRentalNight` at `src/farmbench/engine/finance/transfers-night.ts:310`. |
| Effective | partial | Cash-crop stand triggers withholding + $250 fine + unenrolment, but a `failed` stand is explicitly exempt (F2). |
| Observable/recoverable | yes | `CRP_BREACH` notice (`transfers-night.ts:390-400`); lease clawback via `applyLeaseClawback`. |
| Settled/durable | yes | Unenrolled applications are filtered out (`:437-447`); `paidKey` prevents a second annual payment. |
| Repeatable/economical | yes | Annual sweep, cap-bounded. |

## Per-stage trace

- Handler: Night transfer pass.
- Engine: `crpCoverCashCropBreached` (`transfers-night.ts:299-307`) returns
  false when `cropStand.stage === 'failed'` or when no `cropStand` exists.
- Payment: on the paid day, for each enrolled parcel, a breach posts the fine
  (cash plus `accounts_payable` for the unpaid part) and unenrols; otherwise
  rental posts `cash`/`gov_payments` capped by the calibrated annual cap
  (`transfers-night.ts:404-435`).
- Persisted state: `programsState.applications` and `funds[paidKey]`.
- Observation: breach notice.
- Ledger/NAV: rental credits `gov_payments`; fine debits `fines`.
- Source symbol:
  `src/farmbench/engine/finance/transfers-night.ts#crpRentalNight`,
  `#crpCoverCashCropBreached`.
- Evidence class: source-verified.

## Assessment

Condition-gated as documented for a live crop, but the failed-stand exemption
lets a planted-then-failed cash crop keep the rental. See F2.
