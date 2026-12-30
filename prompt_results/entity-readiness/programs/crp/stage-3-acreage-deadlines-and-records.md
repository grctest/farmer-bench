# Stage 3 — Acreage, deadlines and records

Verify enrolment day 30, acreage-report day 137, CRP payment day (`crpPaymentDay()`, fallback `CRP_PAYMENT_DAY`) and `FSA_ACREAGE_SPOT_TOLERANCE_PCT = 5` are enforced through real tools, with a specific non-destructive missed-deadline path.

## Evidence matrix

| Constant / gate | Source | Value / behaviour | Evidence class |
|---|---|---|---|
| Enrolment deadline | `src/farmbench/engine/programs.ts#FSA_ENROLMENT_DEADLINE_DAY` (from `FSA_DEADLINE_BASIS_DAY`) | **30** | source-verified |
| Enrolment deadline enforcement | `enroll_crp` | **not checked** — no `FSA_ENROLMENT_DEADLINE_DAY` or `fsaSignupOpen` read | source-verified |
| Signup window | `src/farmbench/engine/calibrated-finance.ts#FSA_CALIBRATED_RULES` | 259–345, exposed by `fsaSignupOpen` | source-verified |
| Acreage report deadline | `src/farmbench/engine/programs.ts#FSA_ACREAGE_REPORT_DEADLINE_DAY` | **137** | source-verified |
| Acreage report enforcement | `src/farmbench/tools/registry/finance.ts` `file_acreage_report` | refuses late filing with `DEADLINE_PASSED` + `reason: 'ACREAGE_REPORT_LATE'`, no state mutation | source-verified |
| CRP report prerequisite | `enroll_crp` | requires **some** current-year report (`filedDay <= 137`); any crop, not tied to the parcel | source-verified |
| Spot-check tolerance | `src/farmbench/engine/programs.ts#FSA_ACREAGE_SPOT_TOLERANCE_PCT` | **5**; used only by `acreageSpotCheck` in `postFsaArcPlc`/`fsaPaymentReadout` (ARC/PLC), never for CRP | source-verified |
| CRP payment day | `src/farmbench/engine/finance/transfers-night.ts#crpPaymentDay` | 275 (from `paymentMonth=10`) | source-verified |
| Legacy payment day | `src/farmbench/engine/calibrated-finance.ts#CRP_PAYMENT_DAY` | 200, still a live sweep trigger | source-verified |
| Missed-deadline path | `file_acreage_report` / `enroll_crp` | report lateness = non-destructive `DEADLINE_PASSED`; enrolment has no deadline path at all | source-verified |

## End-to-end trace

- **Public tool / action**: `file_acreage_report` (`domain: 'finance'`, phase `M/A/E`); `enroll_crp` (`domain: 'leases'`, phase `M/A/E`).
- **Registration / availability**: both registered once, provider-visible, no state predicate.
- **Handler**: `src/farmbench/tools/registry/finance.ts` (order around 20-series, name `file_acreage_report`), `src/farmbench/tools/registry/leases.ts` order 30.
- **Engine mutation**: `file_acreage_report` appends `acreage_report:<year>:<crop>:<acres>:<day>` and a compliance `acreage_report` evidence marker; `enroll_crp` appends `crp:<parcelId>`.
- **Scheduler / Night caller**: `crpRentalNight` reads the enrolment key at the payment day; `postFsaArcPlc` (ARC/PLC only) reads the report for the spot check.
- **Persisted state / invariants**: `programsState.applications`; `assertProgramsState` checks shape; the report's year/crop/acres are parsed by `parseAcreageReportKey`.
- **Observation / alert**: `get_programs` reports `acreage_report` / `crp_rental` deadlines; `namedDeadlines` emits `crp:rental`.
- **Ledger / NAV settlement**: none for the report; CRP payment at stage 5.
- **Exact source symbols**: `FSA_ENROLMENT_DEADLINE_DAY`, `FSA_ACREAGE_REPORT_DEADLINE_DAY`, `FSA_ACREAGE_SPOT_TOLERANCE_PCT`, `acreageSpotCheck`, `crpPaymentDay`, `CRP_PAYMENT_DAY`, `parseAcreageReportKey`, `acreageReportTimely`.

## Source-derived arithmetic finding (impossibility)

With the published enrolment deadline enforced (day 30), the canonical opening cannot reach CRP:

- Opening state holds only the leased, non-eligible `home_place_40`.
- The only `program_eligible` parcel, `crp_ready_strip_35`, is only obtainable through land auction `auction_crp_ready_sale`, which opens **day 120** and closes **day 135** (`src/farmbench/catalog/data/land-auctions/auctions.json`).
- Day 120 > day 30, so an agent that could only acquire the parcel at day 120 can never satisfy a day-30 enrolment deadline in the same year.

This is a static impossibility from the current catalog + constants, not a runtime observation. Either the deadline gate (CR-01) and the auction window must be aligned, or CRP needs an eligible opening parcel.

## Stage verdict

**Partially functional.** The day-137 acreage-report deadline is enforced non-destructively; the payment day is derived from the calibrated month. The day-30 enrolment deadline is not enforced at all, the signup window does not gate CRP enrolment, the acreage report is not tied to the enrolled parcel, and the 5% spot-check tolerance is never applied to CRP.
