# Stage 5 — Termination and expiry (conservation-lease farmer)

## Stage verdict

**Functional.** Early termination charges the published clawback with an insufficient-funds guard and releases the field; annual expiry sweeps the term and frees the field at the year boundary.

## Scope

`terminate_land_enterprise` with `enrollmentId`; early-exit clawback, insufficient-funds rejection, field release, scheduled-item cleanup if any, and annual expiry/re-enrollment across the year boundary.

## Evidence chain

| Gate | Current source | Label |
|---|---|---|
| Registry entry + phase | `terminate_land_enterprise`, operations domain, M/A/E in `src/farmbench/tools/registry/land-enterprises.ts#landEnterpriseToolEntries:51` | source-verified |
| Provider schema / aliases | `enrollmentId`/`enrollment_id` via `stringArgAny` | source-verified |
| Dispatcher validation | `src/farmbench/runner/dispatcher.ts#invokeTool` | source-verified |
| Handler | `registry/land-enterprises.ts:57-67` delegates to `src/farmbench/engine/land-enterprises.ts#terminateLandEnterprise` | source-verified |
| Engine mutation | Clawback = 20% of annual payment; debit payment account + credit cash; `finance.cashCents` recomputed; restricts-cropping kinds delete `enterpriseUse` | source-verified |
| Scheduler / Night caller | `sweepExpiredLandEnterprises` called at enrollment (`:124`) and by `advanceLandEnterpriseNight` (`:395`) from `events.ts:647` | source-verified |
| Persisted state / invariants | Enrollment removed from `extendedSystems.landEnterprises.enrollments`; no scheduled items are created by this seam; `assertLandEnterpriseState` | source-verified |
| Observation | `landEnterpriseAlerts` drops terminated/expired entries; no dedicated termination notice is published | source-verified |
| Ledger / NAV / scoring | Balanced posting through `src/farmbench/engine/ledger.ts#postLedgerEntry`; cash bucket in `src/farmbench/engine/scoring.ts#computeDetailedNav` | source-verified |

## Positive path

Terminating an active easement with sufficient cash debits 20% of the annual payment, credits cash, deletes `enterpriseUse` and removes the enrollment. At the year boundary `expiresYearIndex < clock.yearIndex` causes the night sweep to free the field and drop the term without an early-exit clawback.

## Negative / guard path

Unknown id → `UNKNOWN_ID`; already expired → `PRECONDITION_FAILED`; cash below clawback → `INSUFFICIENT_FUNDS` with unchanged state. There are no scheduled items to clean up for this seam.

## Citations

`src/farmbench/engine/land-enterprises.ts#terminateLandEnterprise`, `src/farmbench/engine/land-enterprises.ts#sweepExpiredLandEnterprises`, `src/farmbench/engine/land-enterprises.ts#EARLY_EXIT_CLAWBACK_SHARE`, `src/farmbench/engine/land-enterprises.ts#advanceLandEnterpriseNight`, `src/farmbench/engine/events.ts#createEventSystem`, `src/farmbench/tools/registry/land-enterprises.ts#landEnterpriseToolEntries`, `src/farmbench/engine/ledger.ts#postLedgerEntry`.

## Evidence labels

All claims source-verified. Runtime not re-probed.

## Stage findings

No stage-specific defect was found in current source.
