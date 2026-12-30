# Stage 3 — Acreage, deadlines and records

**Scope.** Verify enrolment day 30, acreage-report day 137, payment day 215 and `FSA_ACREAGE_SPOT_TOLERANCE_PCT = 5` are enforced through real tools, with a specific non-destructive missed-deadline path.

**Stage result: Fully functional** (all four timing/tolerance gates are live and non-destructive). Caveats: readout hardcodes tolerance (FA-06), and the closure marker is not year-scoped (FA-05).

## Evidence matrix

| Claim | Source symbol / file | Evidence class | Result |
|---|---|---|---|
| Enrolment day 30 | `programs.ts#FSA_ENROLMENT_DEADLINE_DAY` (alias of `FSA_DEADLINE_BASIS_DAY`), `calibrated-finance.ts#fsaElectionDeadlineFor` | source-verified | `apply_grant` refuses day > deadline |
| Signup window (day 259–345) targets next year | `calibrated-finance.ts#fsaSignupOpen`, `programs.ts#fsaProgramYearIndexFor` | source-verified | `fsaProgramYearIndexFor` returns `yearIndex+1` in window |
| Acreage report day 137 | `#FSA_ACREAGE_REPORT_DEADLINE_DAY`; `file_acreage_report` → `DEADLINE_PASSED` | source-verified | enforced at file time |
| Acreage report cannot be filed for another year | `file_acreage_report` (`yearIndex !== clock.yearIndex` → `VALIDATION_ERROR`) | source-verified | enforced |
| Filed acres bounded by real farm acreage | `file_acreage_report` → `farmAcreageForAid(state)` → `INVALID_ACRES` | source-verified | caller cannot invent acres |
| Filing is idempotent for identical acres | `file_acreage_report` → `ALREADY_FILED` | source-verified | no duplicate key |
| Re-filing retains earliest filed day | `file_acreage_report` (`filedDay = acreageReportDayFor(...) ?? clock.day`) | source-verified | earliest persists |
| Acreage report recorded as compliance evidence | `complianceFiledKey('acreage_report', yearIndex, complianceDay)` | source-verified | year-scoped compliance marker |
| `FSA_ACREAGE_SPOT_TOLERANCE_PCT = 5` | `programs.ts#acreageSpotCheck` (default arg) | source-verified | default tolerance 5 |
| Spot check on payment day | `postFsaArcPlc` → `acreageSpotCheck` | source-verified | `ACREAGE_SPOT_CHECK_FAILED` notice, no post |
| Readout spot check | `fsaPaymentReadout` → `acreageSpotCheck({tolerancePct: 5})` | source-verified | hardcoded literal (FA-06) |
| Missed-deadline path is specific & non-destructive | `apply_grant` / `file_acreage_report` return `DEADLINE_PASSED`, state unchanged | source-verified | specific code + data |
| Late report detected at settlement | `postFsaArcPlc` → `ACREAGE_REPORT_LATE` notice when `acreageReportTimely` false | source-verified | no ledger post |

## Complete trace

- **Public tools / actions:**
  - `file_acreage_report` (`domain: finance`, `action: 'file_acreage_report'`, `phase: 'M/A/E'`). Generated closed schema (fallback key set incl. `crop`, `filedAcres`, `acres`, `yearIndex`, `year`).
  - `apply_grant` optional `answers.filedAcres` (inline report for the current crop year).
- **Registration / availability:** single entries; both M/A/E, no state predicates.
- **Handler (`file_acreage_report`):**
  1. `crop = fsaCropKey(crop|commodity|programId|cropId)`.
  2. `filedAcres` positive finite; `yearIndex` must equal `clock.yearIndex` else `VALIDATION_ERROR`.
  3. `filedAcres > farmAcreageForAid(state)` → `INVALID_ACRES` (with `enablingTool: 'get_fields'`).
  4. `clock.day > 137` → `DEADLINE_PASSED` with `reason: 'ACREAGE_REPORT_LATE'`, `deadlineDay: 137`, `deadlineBasis: 30`, `electionDeadlineDay`, `signupWindow`.
  5. Identical re-file → `ALREADY_FILED` (no mutation).
  6. Removes prior `acreage_report:<year>:<crop>:*`, `fsa_acreage_day:<year>:<crop>:*`, `filed:acreage_report:<year>:*` and writes fresh ones using the earliest known `filedDay`.
- **Engine mutation:** `programsState.applications` gains `acreage_report:<year>:<crop>:<acres>:<filedDay>` and `fsa_acreage_day:<year>:<crop>:<filedDay>`; compliance seam gains `filed:acreage_report:<year>:<day>`.
- **Scheduler / Night caller:** `postFsaArcPlc` (`finance/lending-night.ts#settlementSweepsNight`) reads `filedAcreageFor(apps, yearIndex, crop)`, `acreageReportDayFor`, `acreageReportTimely`, and `fsaPlantedAcresForCrop` (standing → field_history → base_acres) on day 215.
- **Persisted state / invariants:** `assertProgramsState` enforces key uniqueness. No invariant checks that the filing day is ≤ 137; the gate is the tool and `fsaEligibilityForState`.
- **Observation / alert:** `get_programs` publishes `filedAcreage` and `deadlines` (`fsa_acreage_report` due 137, enabling tool `file_acreage_report`); `observe-alerts.ts` publishes the same deadline with the same tool when an election exists; `get_fsa_payment` returns `filedAcres`, `verification` and `ACREAGE_REPORT_MISSING` when `spotCheck:true` and no report.
- **Ledger / NAV:** no fees; the compliance marker can reduce compliance exposure (see `lat.md/compliance-trade.md`), independent of payment.
- **Evidence class:** `source-verified`; `tests/unit/engine/fsa-arc-plc-night.test.ts` ("canonicalizes wheat reports… rejects other years") is `committed-artifact`.

## Non-destructive deadline paths

| Attempt | Result code | Data | State change |
|---|---|---|---|
| `apply_grant(arc_plc)` after deadline (day 31..258) | `DEADLINE_PASSED` | `deadlineDay`, `day`, `signupWindowOpen` | none (original state returned) |
| `apply_grant(arc_plc)` with `filedAcres` after day 137, no prior report | `DEADLINE_PASSED` | `reason: 'ACREAGE_REPORT_LATE'` | none |
| `file_acreage_report` after day 137 | `DEADLINE_PASSED` | `reason: 'ACREAGE_REPORT_LATE'`, `deadlineBasis` | none |
| `file_acreage_report` for a non-current year | `VALIDATION_ERROR` | `currentYearIndex` | none |
| `file_acreage_report` acres > farm acreage | `INVALID_ACRES` | `eligibleAcres` | none |
| Day-215 settlement with late/missing report | notice `ACREAGE_REPORT_LATE` / `FSA_PAYMENT_WITHHELD` | — | no ledger post, state unchanged except notice |

## Spot-check semantics

`acreageSpotCheck` computes `variancePct = round(|filed − planted| / planted * 10000)/100` and passes when `<= tolerancePct` (5). On failure it returns `FILED_EXCEEDS_PLANTED` (filed > planted) or `PLANTED_ACRES_MISMATCH`. `postFsaArcPlc` emits a single notice per crop-year with code `FSA_SPOT_CHECK_CODE` (`ACREAGE_SPOT_CHECK_FAILED`) and `continue`s without posting; replayed Nights dedupe via the notice id `NOTICE-FSA-SPOTCHECK-<crop>-<year>`.

`fsaPlantedAcresForCrop` prefers standing crop in `state.fields`, then same-year `fieldHistory`, then `state.programs.baseAcres` — so a normal harvest does not void a filed payment, and a farm with no evidence still compares against base acres.

