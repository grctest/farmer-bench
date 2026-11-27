# Stage 4 — Notices and duties (conservation-lease farmer)

## Stage verdict

**Functional.** Duty acknowledgement, one-time guard, nightly breach detection, capped clawback posting and observable alerts are all live and wired.

## Scope

`honour_land_enterprise_duty` with `enrollmentId` and `dutyCode`; due-day timing, one-time acknowledgement, observable alerts, Night breach detection and clawback posting.

## Evidence chain

| Gate | Current source | Label |
|---|---|---|
| Registry entry + phase | `honour_land_enterprise_duty`, operations domain, M/A/E in `src/farmbench/tools/registry/land-enterprises.ts#landEnterpriseToolEntries:73` | source-verified |
| Provider schema / aliases | `enrollmentId`/`enrollment_id`, `dutyCode`/`duty_code` via `stringArgAny` | source-verified |
| Dispatcher validation | `src/farmbench/runner/dispatcher.ts#invokeTool` | source-verified |
| Handler | `registry/land-enterprises.ts:79-96` delegates to `src/farmbench/engine/land-enterprises.ts#honourLandEnterpriseDuty` | source-verified |
| Engine mutation | Acknowledgement stamps `acknowledgedYearIndex`/`acknowledgedDay`; appends `${dutyCode} Honoured` notice; no cash movement | source-verified |
| Scheduler / Night caller | `src/farmbench/engine/events.ts#createEventSystem:647` calls `advanceLandEnterpriseNight` on night for all farms | source-verified |
| Persisted state / invariants | `LandEnterpriseDuty.breached`, `acknowledgedDay`, `penalized` state via extendedSystems; `assertLandEnterpriseState` | source-verified |
| Observation | `landEnterpriseAlerts` emits due/honoured/breached alerts with `enablingTool` on due duties; merged in `observe-views.ts:1780` | source-verified |
| Ledger / NAV / scoring | `advanceLandEnterpriseNight:408-446` posts `LAND_ENTERPRISE_BREACH` clawback capped at cash through `postLedgerEntry` | source-verified |

## Positive path

Acknowledging stewardship duty code `Easement Stewardship` before day 120 marks the duty honoured and publishes a notice; the Night sweep skips it. Missing the duty causes the first night after day 120 to mark it `breached`, debit the payment account by the capped clawback and credit cash, once.

## Negative / guard path

Unknown enrollment → `UNKNOWN_ID`; unknown duty → `UNKNOWN_DUTY`; late call → `DUTY_OVERDUE`; already acknowledged or breached → `ALREADY_RESOLVED`. Breach notice id `NOTICE-LAND-BREACH-${id}-${year}` is stable per year; repeated nights skip because `duty.breached` is set.

## Citations

`src/farmbench/tools/registry/land-enterprises.ts#landEnterpriseToolEntries`, `src/farmbench/engine/land-enterprises.ts#honourLandEnterpriseDuty`, `src/farmbench/engine/land-enterprises.ts#advanceLandEnterpriseNight`, `src/farmbench/engine/land-enterprises.ts#landEnterpriseAlerts`, `src/farmbench/engine/events.ts#createEventSystem`, `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/state/invariants-extra.ts#assertLandEnterpriseState`.

## Evidence labels

All claims source-verified. Runtime not re-probed.

## Stage findings

No stage-specific defect was found in current source.
