# Stage 02 — Enrolment and eligibility

**Verdict: Functional (source-verified).** `apply_certification` records a dated `local_csa` application, gates on state-derived crop evidence, charges the published 800c/acre fee once, and leaves state untouched on every rejection.

## Scope

`apply_certification` for `local_csa`: state gates (acres, crops, history, prior enrolment), fee posting, dated status, duplicate and rejection behaviour.

## Trace

| Step | Detail | Symbol — evidence |
|---|---|---|
| Exposure | `apply_certification`, order 75, domain `certification`, phase `M/A/E`; no availability predicate; one registration | `src/farmbench/tools/registry/certification.ts` (line 73) — source-verified |
| Schema | props `certification`, `certificationId`, `certification_id`, `program`, `acres` (>0), `confirm`, `answers`, `notes`; `additionalProperties: false`; aliases `TOOL_ARG_ALIASES` mirror `certification_id → certificationId` | `tools/registry/certification.ts` lines 80–93; `tools/registry-types.ts#normalizeToolArgKeys` — source-verified |
| Handler | `stringArgAny(certification, certificationId, certification_id, program)` → `definitionsFrom(context)`; unknown → `UNKNOWN_CERTIFICATION`; existing non-expired application for the same id → `ALREADY_ENROLLED` | `tools/registry/certification.ts` lines 103–141 — source-verified |
| Acres | `numberArg(input, 'acres', totalAcres)`; rejects non-finite, ≤0, or > total field acres with `VALIDATION_ERROR` | same, lines 143–156 — source-verified |
| Dated application | `createCertificationApplication` sets `startedAt = clock`, `certifiedAt = startedAt` for zero transition (local_csa), `status: 'certified'`; fee = round(800 × acres); id `CERT-<year>-<day>-<n>` | `engine/certifications.ts#createCertificationApplication` (line 946) — source-verified |
| Reachability gate | `certificationUnreachableThisRun(local_csa) === false`, so no `CONFIRM_REQUIRED` | `engine/certifications.ts#certificationUnreachableThisRun` (line 187) — source-verified |
| Practice gate | `certificationPracticeReady` for category `local`: `coveredCrops = local_csa.crop_ids`; requires `programs.baseAcres[crop] > 0`, a current `cropStand` on a covered crop, or a matching `fieldHistory` entry; else `FIELD_PRACTICE_INELIGIBLE` with reason | `engine/certifications.ts#certificationPracticeReady` (line 465) — source-verified |
| Funds | `state.finance.cashCents < feeCents` → `INSUFFICIENT_FUNDS` with `enablingTool: borrow_operating_line` | `tools/registry/certification.ts` lines 192–203 — source-verified |
| Ledger | debit `marketing`, credit `cash` via `postLedgerEntry`; `finance.cashCents = accountBalanceCents(ledger, 'cash')` | same, lines 205–223 — source-verified |
| Persisted state | `extendedSystems.certifications.applications` appends the application (records `[]`, `recordCount: 0`) | `state/compliance-state.ts#CertificationApplicationState` — source-verified |
| Invariants | `assertCertifications` validates unique ids, status enum, acres > 0, safe-int fee, dated start, bounded records; called by `assertStateInvariants` (`state/invariants.ts`, line 217) on every tick | `state/invariants-extra.ts` (line 971) — source-verified |
| Observation | `get_certifications` reports the application with `status`, `daysRemaining: 0`, `premiumPct: 12`, `recordCount: 0`, `expectedRecords: 1`, `recordsComplete: false`, `enablingTool: log_certification_record` | `tools/registry/certification.ts` lines 441–490 — source-verified |

## Evidence matrix

| Concern | Tool / action | Reachable predicate | Engine mutation | Persisted | Effect | Symbol | Evidence |
|---|---|---|---|---|---|---|---|
| Enrol | `apply_certification {certification:"local_csa", acres}` | phase M/A/E, no tool predicate; state gate = eligible crop acreage | `createCertificationApplication` + `certificationPracticeReady` | `extendedSystems.certifications.applications[]` | immediate `certified` status | `certifications.ts#createCertificationApplication`; `#certificationPracticeReady` | source-verified |
| Fee | same | cash ≥ fee | `postLedgerEntry` | ledger; `finance.cashCents` | `marketing` debit / `cash` credit 800 × acres | `tools/registry/certification.ts` lines 205–223 | source-verified |
| Duplicate | same | any non-expired application for id | none | — | `ALREADY_ENROLLED` + existing applicationId | `tools/registry/certification.ts` lines 117–141 | source-verified |
| Ineligible | same | no eligible crop evidence | none | — | `FIELD_PRACTICE_INELIGIBLE` with reason | `certifications.ts#certificationPracticeReady` | source-verified |

## Notes

- `acres` is caller-chosen in `(0, totalAcres]`. For `local_csa` the same `acres` scales both the fee (800c/ac) and the annual premium cap (`acres × 200`), so choosing a tiny acreage cannot buy a large fee discount against an uncapped premium (the welfare-style CER-02 asymmetry does not apply here; the remaining cap defect is unit-blindness, recorded as CER-02 in stage 04).
- A suspended `local_csa` application is not expired, so `apply_certification` returns `ALREADY_ENROLLED`; recovery is `reinstate_certification` (see stage 07).
- No explicit enrolment deadline exists for `local_csa`; the constraint is the crop/record year.

## Issues

None in this stage.
