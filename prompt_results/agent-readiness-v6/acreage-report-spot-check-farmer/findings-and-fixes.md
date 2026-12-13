# Findings and fixes

All findings are **source-verified** against current
`/workspace/farmer-bench/src/farmbench` (2026-12-13). No runtime probe was
authorized.

## AC-01 (High) - two FSA deadline authorities

- **Evidence.** `FSA_ENROLMENT_DEADLINE_DAY = FSA_DEADLINE_BASIS_DAY` (30) is enforced by `fsaEligibility` (`programs.ts:122-127, 336-341`), while elections use the Sep 16-Dec 11 signup window and `fsaElectionDayFor` rewrites a window election to day 30 (`programs.ts:135-185`). Prior A-01 remains open.
- **Fix.** Pass the recorded election day (or the signup-window basis) to `fsaEligibility` at `programs.ts:1041-1045`, or retire the day-30 constant from reads.
- **Positive regression.** A day-280 election in the signup window is reported and accepted as day 280.
- **Negative regression.** A day-100 election still reports `MISSED_ENROLMENT`.

## AC-02 (High) - caller-listed documents close the payment gate

- **Evidence.** `documents` from the caller are merged into `filedDocuments` and persisted as `program_doc:` markers (`registry/programs.ts:1845-1955`); only `acreage_report` and crop proof-of-loss have state checks. `postFsaArcPlc` then releases payment on the closure marker (`programs.ts:1588-1604`).
- **Fix.** In `close_program_documents`, validate every submitted document id against an engine evidence source or a closed catalog with state-derived proof before writing `programDocFiledKey`.
- **Positive regression.** `documents: ['deed']` without a recorded deed is refused.
- **Negative regression.** A state-backed document still closes.

## AC-03 (Medium) - base-acre fallback makes the spot check tautological

- **Evidence.** `fsaPlantedAcresForCrop` falls back to `programs.baseAcres` (`programs.ts:1163-1168`); the payment uses base acres and APH (`programs.ts:1560-1618`).
- **Impact.** A fallow farm filing base acres passes and is paid.
- **Fix.** Return the base-acre source as advisory only and withhold payment when no standing/history evidence exists.
- **Positive regression.** Zero planted and zero history withholds the payment.
- **Negative regression.** A harvested crop with history still pays.

## AC-04 (Medium) - zone planting counts whole-field acres

- **Evidence.** Any matching history row adds `field.acres` (`programs.ts:1147-1161`).
- **Fix.** Sum zone acres from `zoneHistories`/zone stands.
- **Positive regression.** A 10-acre zone on a 100-acre field reports 10.
- **Negative regression.** A whole-field planting reports 100.

## AC-05 (Medium) - FSA receivable haircut is quote-only

- **Evidence.** `fsaReceivableValuation` has only read/notice callers (`programs.ts:429-460`; `finance.ts:1727`); no NAV bucket consumes it.
- **Fix.** Carry it in the NAV receivable bucket or document FSA as cash-basis.
- **Positive regression.** Pre-payment NAV includes the haircut value.
- **Negative regression.** Post-payment it is zero and cash is counted once.

## AC-06 (Low) - legacy no-day report is timely

- **Evidence.** `acreageReportTimely` returns true when the day is null (`programs.ts:1062-1071`).
- **Fix.** Treat a missing day as the deadline day, not as on-time.

## AC-07 (Low) - acres and day read from different rows

- **Evidence.** `filedAcreageFor` takes the last match; `acreageReportDayFor` takes the min day (`programs.ts:994-1091`).
- **Fix.** Read both from the same latest key.

## AC-08 (Low) - under-filing shares the zero-planted code

- **Evidence.** `PLANTED_ACRES_MISMATCH` for both (`programs.ts:1734-1744, 1759-1768`).
- **Fix.** Add `FILED_BELOW_PLANTED`.

## AC-09 (Low) - caller references are unbounded

- **Evidence.** `references` entries are merged without a node/depth bound (`registry/programs.ts:1848-1862`).
- **Fix.** Cap nodes/depth and reject references for unknown documents.

## AC-10 (Low) - settlement notice haircut is always zero

- **Evidence.** The valuation is computed with the payment day (`programs.ts:1670-1675`), where the due branch zeroes the haircut (`programs.ts:450-452`).
- **Fix.** Print the pre-payment valuation or drop the field from the notice.

## AC-11 (Medium, economic) - reporting edge is partly caller-controlled

- **Evidence.** AC-02 and AC-03; no run.
- **Impact.** Profitability from accurate reporting is not established.

## Re-audit guard status

- **A-01:** still open (AC-01).
- **A-03:** partially mitigated - `get_fsa_payment` returns `acreageSpotCheck`
  and `fsaElectionDayFor` exists as a single-day helper; the deadline
  contradiction remains.
