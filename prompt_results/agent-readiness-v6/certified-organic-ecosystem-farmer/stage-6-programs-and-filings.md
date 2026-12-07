# Stage 6 - Programs and filings

Fixed setup: seed 42, current ruleset, "standard diversified farm", 365 days. Runtime: **not re-probed**.

## Evidence matrix

| Gate | Result | Evidence | Class |
|------|--------|----------|-------|
| Exposed | Pass | `apply_grant`, `file_acreage_report`, `close_program_documents` and related entries in `programsToolEntries` | source-verified |
| Reachable | Pass | FSA election/acreage gates read persisted keys (`programs.ts:1027-1063`) | source-verified |
| Executed | Pass | `postFsaArcPlc` called from `settlementSweepsNight` (`lending-night.ts:142`); `crpRentalNight` from `finance-system.ts:189` | source-verified |
| Effective | Pass | eligibility rechecked at payment: enrolment, acreage report, AGI, base acres, conservation, spot check, document closure (`programs.ts:1502-1576`) | source-verified |
| Observable/recoverable | Pass | `FSA_PAYMENT`, `FSA_PAYMENT_WITHHELD`, `ACREAGE_REPORT_LATE`, `FSA_SPOT_CHECK`, `FSA_DOCUMENTS_INCOMPLETE`, `ARC_BENCHMARK_INVALID` notices | source-verified |
| Settled/durable | Pass | one payment per crop-year via `FSA_PAID_PREFIX` marker (`programs.ts:1503,1669`); cash + `gov_payments` | source-verified |
| Repeatable | Pass | paid-key dedupe; next year is a new key | source-verified |

## Trace

- **Tool/schema:** FSA election, acreage report, program document filing/closure, CRP enrolment, grant application.
- **Registration/availability:** `programsToolEntries`.
- **Handler:** program registry handlers.
- **Engine mutation:** `postFsaArcPlc` (`programs.ts:1484-1672`) computes PLC/ARC payment, rechecks gates, validates planted-acre evidence, spot check and document closure, posts cash/gov_payments, records the paid key.
- **Scheduler/Night:** `settlementSweepsNight` (`lending-night.ts:119-159`) also runs `sweepComplianceFilings`, `auditComplianceFilings`, `postUnderpaymentPenalty`, `postYearEndTaxExtension`; `crpRentalNight` (`transfers-night.ts:310`) pays CRP rent and handles cover-crop breaches.
- **Persisted state/invariants:** `programsState.applications`, `programsState.funds`, CRP markers.
- **Observation/alert:** notices listed above; upcoming obligations.
- **Ledger/NAV:** cash and `gov_payments`; CRP rent via cash; breach fine with payable remainder (`transfers-night.ts:344-386`).
- **Source symbols:** `src/farmbench/engine/programs.ts#postFsaArcPlc`, `#fsaEligibility`, `#programStackingConflict`, `#allocateExtendedPrograms`, `#crpEnrollmentEffects`, `#fsaElectionDayFor`; `src/farmbench/engine/finance/lending-night.ts#settlementSweepsNight`; `src/farmbench/engine/finance/transfers-night.ts#crpRentalNight`.
- **Evidence class:** source-verified.

Stacking is enforced by `programStackingConflict` (`programs.ts:78-105`), which rejects same-id pairs and the ARC/PLC same-crop opposite-election case plus the published CRP/EQIP/ARC/PLC conflict set. The stage is **fully functional** at the source level; actual payment still depends on the fixed-seed market price and planted evidence (not re-probed).
