# Stage 3 - Borrowing

Fixed setup: seed 42, ruleset `realism_v1`, scenario `farm-year-1y`, horizon 365
days. Runtime not re-probed. All claims source-verified.

## Evidence matrix

| Tool | Phase | Registration | Engine authority |
|---|---|---|---|
| `borrow_operating_line` | `M/A/E` | `src/farmbench/tools/registry/finance.ts:358` | `borrowOperatingLine` (`src/farmbench/engine/finance.ts:273-313`), limits from `borrowingBaseFromState`, collateral headroom, packages |
| `request_credit` | `M/A/E` | `src/farmbench/tools/registry/finance-credit.ts` (order 21.6) | `creditDecision`, `creditProductAvailable`, `creditRateBps`, `commercialDenialReason`, `CALIBRATED_LENDERS` (`src/farmbench/engine/credit.ts`, `calibrated-finance.ts`) |
| `request_emergency_micro` | `M/A/E` | `finance.ts:...` (order 21.5, `:520-620`) | `emergencyMicroDistressReason`, `emergencyMicroLoanDrawCents`, `requestEmergencyMicro` (`credit.ts:142-160,375-380`; `finance.ts:740-808`) |

## Caller-override integrity (source-verified)

- `borrow_operating_line`: the amount and the draw limit are read from state
  (`finance.ts:380-420`); no caller rating/prime/limit key is read. A caller
  `consent: true` only requests consent - the consent is granted only when the
  published conditions hold (`finance.ts:425-455`).
- `request_credit`: `rating`, rate/tenor keys, `cashFlowProjectionFiled`,
  `farmPlanFiled`, `newStorage`, `promotionalRateOffered`, `downPaymentPct` and
  `guaranteePct` are pushed to `ignoredArgs`; the rating is
  `creditRatingFromApplications` and the prime is `DEFAULT_PRIME_PCT`
  (`finance-credit.ts:226-250,410-415`). Amount is capped by
  `creditProductCapCents` (`:275-276`).
- `request_emergency_micro`: amount is capped at
  `EMERGENCY_MICRO_LOAN_CAP_CENTS` ($5k) and refused unless a state-derived
  distress reason exists (`finance.ts:554-575`).

## Processing lag and scheduled disbursement

`request_credit` schedules a `credit_disbursement` item after
`creditProcessingLagDays` and refuses when it would settle past the crop-year
cutoff (`LEAD_TIME_EXCEEDS_HORIZON`, `finance-credit.ts:389-408`). Night
`settleDueCreditDisbursements` issues the term loan when due
(`finance.ts:815-880`, called from `lending-night.ts:92`).

## Down payment / documents / covenants

- Commercial denial on record unlocks government direct
  (`commercialDenialReason`, `CALIBRATED_LENDERS`).
- Filed lender package unlocks product availability
  (`file_lender_package`, `finance-credit.ts:599`).
- New draws without consent get the covenant marker
  (`finance.ts:454`, `COVENANT_NEW_DEBT_MARKER`).

## Verified finding

- **L34-R2 (Medium):** the `lender_consent:new_debt` application marker is
  never consumed or cleared (`finance.ts:426-431`; grep finds no other writer
  or remover). Once granted, every later operating-line draw in the run is
  treated as consented and skips the new-debt covenant marker, even when the
  conditions that justified the first consent no longer hold.

## Stage verdict

**Partially functional.** Underwriting is state-owned and caller-proof, but
consent is standing rather than per-draw.
