# Stage 2 - Enrolment and eligibility (`organic`)

**Stage verdict: Pass with defects.** Enrolment is state-gated, requires an explicit confirmation for the three-year transition, charges the published fee exactly once, and every rejection leaves state untouched. The acre basis is weaker than the stage gate asks: enrolled acres are bounded only by total field acres, not by eligible crop acres, and the same category can be enrolled twice under different ids.

- Fixed scenario: standard opening - one 40-acre field, cash 10,000,000c, base acres corn 20 / soybean 16 / winter_wheat 4.
- Evidence: `source-verified`; no runtime probe.

## Evidence matrix

| Claim | Evidence class | Source | Result |
|---|---|---|---|
| `apply_certification` is exposed and callable in M/A/E | `source-verified` | `registry/certification.ts:80-102`; `registry.ts#availableToolsForState` | no availability or prerequisite gate; phase `M/A/E` |
| Unknown id is a specific rejection | `source-verified` | handler lines 112-121 | `UNKNOWN_CERTIFICATION` with the supplied id |
| A live application for the same id blocks re-enrolment | `source-verified` | lines 122-136 | `ALREADY_ENROLLED` with `applicationId`, for every status except `expired` |
| Acres are validated against the farm | `source-verified` | lines 137-152; `scenario.ts:710` | `acres` finite, > 0, <= 40 (`totalAcres`), else `VALIDATION_ERROR` |
| A three-year transition requires explicit confirmation | `source-verified` | lines 159-179; `certificationUnreachableThisRun` | `CONFIRM_REQUIRED` with `unreachableThisRun`, `daysRemaining`, `reason`, `feeCents`; `confirm:true` proceeds |
| Enrolment is gated on persisted practice evidence | `source-verified` | lines 180-187; `#certificationPracticeReady` (441-524) | organic uses `crop_ids` list; `hasCommodity` from base acres or field stand/history; failure is `FIELD_PRACTICE_INELIGIBLE` |
| Cash must cover the fee | `source-verified` | lines 188-197 | `INSUFFICIENT_FUNDS` with `enablingTool: borrow_operating_line` |
| The fee is the published per-acre fee | `source-verified` | `#createCertificationApplication` (852-888); catalog 3,000c/acre | default 40 acres -> 120,000c; ledger marketing debit / cash credit |
| State is written once, after every gate | `source-verified` | lines 198-230 | one application appended; id `CERT-<year>-<day>-<n+1>`; no posting on any rejection |
| Application records the dated status | `source-verified` | `#createCertificationApplication` | `startedAt = clock`; `status = applying` (transition > 0); `certifiedAt = clock + 3*365` |
| Invariants accept the new application | `source-verified` | `state/invariants-extra.ts#assertCertifications` (900-955) | unique id, positive acres, safe fee/record count, valid started day/ticks |
| Opening makes organic enrolment reachable | `source-verified` | `scenario.ts:794` `baseAcres: {corn:20,...}` | `hasCommodity` true, cash 10M >> 120,000c |

## Full trace

| Trace field | Value |
|---|---|
| Public tool/action and exact schema | `apply_certification` (order 75, phase `M/A/E`), `inputSchema` closed: `certification`, `certificationId`, `certification_id`, `program`, `acres` (number, exclusiveMin 0), `confirm` boolean, `answers` object, `notes` string; no `required`. |
| Registration and availability predicate | `certificationToolEntries` -> `TOOL_REGISTRY`; always visible in M/A/E; no domain prerequisite. |
| Handler | `registry/certification.ts` lines 103-252. |
| Engine mutation | `createCertificationApplication` builds the record; `certificationPracticeReady` is the state gate; `certificationUnreachableThisRun`/`certificationDaysRemaining` drive the confirm gate. |
| Scheduler / Night caller | None at enrolment. The Night audit later reads the application through `activeCertifications` (stage 5). |
| Persisted state and invariants | `extendedSystems.certifications.applications[]` (`CertificationApplicationState`); `assertCertifications` re-validates at every Night close and snapshot. |
| Observation / alert | `get_certifications` lists the application with status, daysRemaining, recordCount, expectedRecords, recordsComplete, audit history/schedule, enablingTool; `get_nmp_status` adds a `certification:<id>` requirement row (stage 6). |
| Ledger / NAV settlement | Ledger: debit `marketing`, credit `cash` for `round(fee_per_acre * acres)`. NAV: `certificationNavCents` adds the fee only when certified (stage 8), so an applying organic application is a pure cash reduction. |
| Exact source symbols | `certificationToolEntries`; `createCertificationApplication`; `certificationPracticeReady`; `certificationUnreachableThisRun`; `assertCertifications`; `CertificationApplicationState`. |
| Evidence class | `source-verified`. |

## Findings in this stage

- **CER-33 (Medium)** - enrolled acres are bounded by total field acres only; a claim can enrol 40 acres while owning e.g. 4 eligible crop acres, and the premium proration later reads the enrolled acres.
- **CER-41 (Low)** - dedupe is per `certificationId`, so `organic` and `organic_transitional` (same category, same crop scope) can both be enrolled, paying two fees and creating two record/audit duties while the premium takes the max of the two.
- **CER-39 (Low)** - the success payload omits `unreachableThisRun`/carryover note (the `CONFIRM_REQUIRED` payload had it), and the declared `notes` argument is neither read nor echoed (tolerated only by the migration key set; `answers` is rejected as audited-unsupported).

## What would verify it (not run)

Fixed-seed dispatcher sequence: (1) `apply_certification {certification:'organic'}` -> `CONFIRM_REQUIRED` with 1095 days and cash unchanged; (2) `apply_certification {certification:'organic', confirm:true}` -> `OK`, cash -120,000c, one application `applying`; (3) repeat -> `ALREADY_ENROLLED`, cash unchanged; (4) `apply_certification {certification:'organic', acres:41, confirm:true}` -> `VALIDATION_ERROR`, cash unchanged.
