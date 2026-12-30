# 3. Best time to engage

**Stage verdict: PASS (source-verified) — transition lead time is real and cannot be fast-tracked; the eligibility readout exposes program terms.**

`organic` needs 3 years (1,095 days) and cannot finish in a 365-day run; the other five programs are transition-free. The clock-derived status (`startedAt + transition_years × 365`) cannot be advanced by records, sales or caller arguments.

## Trace

| Element | Finding | Source symbol | Evidence |
|---|---|---|---|
| Transition arithmetic | `certificationOrdinal(clock) = yearIndex × 365 + day`; status becomes `certified` when clock ordinal ≥ `startedAt + transition_years × 365`; records never move the boundary | `src/farmbench/engine/certifications.ts#certificationOrdinal`, `#certificationStatus` | source-verified |
| Unreachable program guard | `certificationUnreachableThisRun` = `transition_years × 365 > 365 − clock.day`; `apply_certification` returns `CONFIRM_REQUIRED` (with `feeCents`) unless `confirm: true`, and even then pays no premium this run | `certifications.ts#certificationUnreachableThisRun`; `registry/certification.ts#apply_certification` | source-verified |
| Activation note | Honest sentence: certified on application, after transition, or carryover-only | `certifications.ts#certificationActivationNote` | source-verified |
| Audit probability | `certificationAuditFires` draws once per application-year on the `events` stream with the year index in the coordinate (not the day), returns `draw < audit_probability_pct/100` | `certifications.ts#certificationAuditFires` | source-verified |
| Eligibility readout | `get_certifications.availablePrograms`: id, name, category, transitionYears, premiumPct, premiumCarryoverOnly, feeCentsPerAcre, auditProbabilityPct, annualRecordRequirement, eligibleCrops, eligibleProducts, reachableThisRun; `certificationActivationNote` also published in observation cards | `registry/certification.ts#get_certifications`; `observe-views.ts`; `observe.ts` | source-verified |
| Observation parity | `buildObservation.credentials.availablePrograms` mirrors the same fields | `observe-views.ts:2380-2404` | source-verified |
| Readiness preview | Not published before applying; `FIELD_PRACTICE_INELIGIBLE` is only returned by the handler | `certifications.ts#certificationPracticeReady` | source-verified → CA-07 |
| Multi-year carryover | `certifiedAt` is pre-computed and persisted; `certificationStatusFromState` uses it for readers without the catalog, so an `organic` application started in year 0 reaches `certified` in year 3 on the exact day | `certifications.ts#createCertificationApplication`, `#certificationStatusFromState` | source-verified |

## Evidence matrix

| Gate | Result | Evidence class | Notes |
|---|---|---|---|
| Exposed | PASS | source-verified | `get_certifications`, `apply_certification` |
| Reachable | PASS | source-verified | Available in M/A/E from the opening state |
| Executed | PASS (source-read) | source-verified | Transition guard, confirm gate, practice gate all wired |
| Effective | PASS | source-verified | Transition cannot be fast-tracked; audit probability is seed-derived |
| Observable | PASS | source-verified | Terms + reachability visible before enrolling; practice readiness missing (CA-07) |
| Settled/durable | PASS | source-verified | `certifiedAt` persists across ticks/years |
| Repeatable/economical | NOT VERIFIED | — | No runtime probe; `organic` is carryover-only in 365 days |
