# Stage 2 — Enrollment (conservation-lease farmer)

## Stage verdict

**Functional.** `enroll_land_enterprise` validates field/kind/acres, caps records, guards duplicates and posts the annual payment immediately as balanced ledger entries.

## Scope

`enroll_land_enterprise` with `fieldId`/`field_id`, `kind`, positive `acres`; conservation easement versus hunting lease, field ownership/eligibility, record caps, duplicate guards, annual cash and bounded ids.

## Evidence chain

| Gate | Current source | Label |
|---|---|---|
| Registry entry + phase | `enroll_land_enterprise`, operations domain, M/A/E in `src/farmbench/tools/registry/land-enterprises.ts#landEnterpriseToolEntries:22` | source-verified |
| Provider schema / aliases | `fieldId`/`field_id`, `kind`, `acres`; unknown kind returns `UNKNOWN_PRODUCT` | source-verified |
| Dispatcher validation | `src/farmbench/runner/dispatcher.ts#invokeTool` | source-verified |
| Handler | `registry/land-enterprises.ts:28-45` delegates to `src/farmbench/engine/land-enterprises.ts#enrollLandEnterprise` | source-verified |
| Engine mutation | Bounds: `acres>0 && acres<=field.acres`, `maxLandEnrollments`, no active enrollment on same field, no pre-existing `enterpriseUse` for restricting kinds; ledger `gov_payments`/`other_income` credit + cash debit; `finance.cashCents` recomputed from ledger | source-verified |
| Scheduler / Night caller | `src/farmbench/engine/events.ts:647` night sweep | source-verified |
| Persisted state / invariants | `LandEnrollment.id = LAND-${kind}-${year}-${n+1}`; `assertLandEnterpriseState` checks ids/bounds | source-verified |
| Observation | Enrollment notice `NOTICE-LAND-${id}`; alerts in `landEnterpriseAlerts` | source-verified |
| Ledger / NAV / scoring | `src/farmbench/engine/ledger.ts#postLedgerEntry`; payment in cash once, no receivable double count in `src/farmbench/engine/scoring.ts#computeDetailedNav` | source-verified |

## Positive path

Enrolling 10 acres of a field in a conservation easement posts 65,000 c to `gov_payments` and debits cash, sets `enterpriseUse`, seeds a stewardship duty due day 120, and appends a notice. A hunting lease of the same acres posts 25,000 c to `other_income` and leaves `enterpriseUse` untouched.

## Negative / guard path

Unknown kind → `UNKNOWN_PRODUCT`; missing field → `UNKNOWN_FIELD`; acres ≤0 or > field acres → `VALIDATION_ERROR`; cap → `RECORD_CAP_EXCEEDED`; duplicate active field enrollment or pre-existing `enterpriseUse` → `PRECONDITION_FAILED`. All failures return unchanged state.

## Citations

`src/farmbench/tools/registry/land-enterprises.ts#landEnterpriseToolEntries`, `src/farmbench/engine/land-enterprises.ts#enrollLandEnterprise`, `src/farmbench/engine/land-enterprises.ts#LAND_ENTERPRISES`, `src/farmbench/engine/land-enterprises.ts#sweepExpiredLandEnterprises`, `src/farmbench/engine/state/invariants-extra.ts#assertLandEnterpriseState`, `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/scoring.ts#computeDetailedNav`, `src/farmbench/engine/state/foundation-seams.ts#FOUNDATION_BOUNDS`.

## Evidence labels

All claims source-verified. Runtime not re-probed.

## Stage findings

CL-78-2 (Medium) is recorded at stage 3; no stage-2 structural defect was found.
