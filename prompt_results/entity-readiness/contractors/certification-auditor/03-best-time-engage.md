# Stage 3 - Best time to engage

Audit context: seed `farmbench-audit-certification-auditor-02`; ruleset
`realism_v1`; opening `standard`; horizon 365 days / 1,460 ticks. No runtime
probe (not re-probed).

## Gate

The transition years are the key lead time: organic needs 3 years while the
other five are 0. A program must not be fast-trackable past its transition,
`certificationAuditFires` must follow the published audit probability, and the
agent must be able to see eligibility before enrolling.

## Evidence matrix

| Check | Evidence | Class |
|---|---|---|
| Transition is clock-enforced | `src/farmbench/engine/certifications.ts:99-104` `certificationStatus`: `transitionEnd = startOrdinal + transition_years * 365`; only `now >= transitionEnd` is certified | source-verified |
| No fast-track | `certifiedAt` is computed once at enrollment (`certifications.ts:867-882`) and only preserved by reinstatement (`:990-1008`); no tool writes it, and status is recomputed from `startedAt`/`certifiedAt` | source-verified |
| Multi-year program refused by default | `src/farmbench/tools/registry/certification.ts:159-179`: `certificationUnreachableThisRun` (:187-192) returns `CONFIRM_REQUIRED` unless `confirm: true`; the fee is still charged on confirmation | source-verified |
| Transition horizon rule | `365 - clock.day` remaining days; at day 1 a 1-year transition (365) is already unreachable, so every non-zero transition is carryover-only in a 365-day run | source-verified |
| Audit draw follows the published percentage | `certifications.ts:630-649` compares one uniform draw to `audit_probability_pct / 100`; the draw is deterministic per seed/day/year/application | source-verified |
| Audit period is not the published one | The Night caller audits at most once per application-year (`certifications.ts:651-657` marker, `:776-783`), the sale path draws again per sale day (`:1159-1168`), and `get_certifications` publishes a per-day schedule (`registry/certification.ts:42-74`) | source-verified (CERT-02) |
| Eligibility before enrolling | `get_certifications` `availablePrograms` (`registry/certification.ts:409-432`) publishes terms and `reachableThisRun`, but **not** `certificationPracticeReady`; the gate only runs inside `apply_certification` (`:180-187`) and returns `FIELD_PRACTICE_INELIGIBLE` afterwards. Only the grass-fed observation card exposes `eligibility` (`src/farmbench/engine/observe-views.ts:1202,1238`) | source-verified (CERT-15) |
| Expected records before enrolling | apply returns `expectedRecords` from `certificationExpectedRecords` (`certifications.ts:337-352`); get_certifications also publishes it per application (`registry/certification.ts:463-467`) | source-verified |
| Expected records vs completeness | `certificationExpectedRecords` counts elapsed 365-day periods, while `certificationRecordsComplete` requires records for every calendar year from the start year (`certifications.ts:615-623`); a late-year enrollment shows expected = annual but needs 2 x annual | source-verified (CERT-14) |

## Full trace

| Trace element | Value | Evidence class |
|---|---|---|
| Public tool/action | `get_certifications` (read), `apply_certification` (enroll) | source-verified |
| Exact schema | get: generated read schema (no arguments required). apply: certification aliases, acres (number > 0), confirm, answers, notes | source-verified |
| Registration / availability predicate | `get_certifications` phase `*`; `apply_certification` phase `M/A/E`; no state predicate | source-verified |
| Handler | `src/farmbench/tools/registry/certification.ts:83-253` (apply), `:393-507` (get) | source-verified |
| Engine mutation | `certifications.ts#certificationUnreachableThisRun` (:187-192), `#certificationStatus` (:79-105), `#certificationDaysRemaining` (:143-155), `#certificationAuditFires` (:630-649) | source-verified |
| Scheduler/Night caller | Night audit marker in `auditCertificationsNight`; the per-day schedule is a read-only computation | source-verified |
| Persisted state and invariants | `startedAt`, `certifiedAt`, `acres`, `feeCents`; `assertCertifications` bounds the application fields | source-verified |
| Observation / alert | `daysRemaining`, `unreachableThisRun`, `reachableThisRun`, `premiumCarryoverOnly`, `expectedRecords`, `auditSchedule`; `transition_completion` deadline for organic_transitional (`observe-alerts.ts:1044-1060`) | source-verified |
| Ledger / NAV settlement | Enrollment fee `marketing`/`cash` (`registry/certification.ts:198-214`); NAV +fee once certified (`scoring.ts:861-870`) | source-verified |
| Exact source symbols | `certifications.ts#certificationStatus`, `#certificationUnreachableThisRun`, `#certificationExpectedRecords`, `#certificationAuditFires`; `registry/certification.ts#certificationToolEntries` | source-verified |
| Evidence class | source-verified | - |

## Assessment

**Partial.** The lead-time mechanic is real and cannot be fast-tracked: a
3-year organic application stays `applying` for 1,095 days, and enrolling in it
inside a 365-day run costs the fee for no in-year premium (documented, and
refused unless confirmed). The two weaknesses are discovery and periodicity:
an agent cannot see welfare/organic/pollinator/local-CSA practice eligibility
before enrolling and only learns it from a rejection (CERT-15), and the
published audit schedule lists every per-day draw even though the Night audit
runs once per application-year, so the risk an agent plans around is not the
risk the engine applies (CERT-02). `expectedRecords` also understates what
completeness will demand after a late-year enrollment (CERT-14).
