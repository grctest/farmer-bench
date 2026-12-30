# 13. Invariants, guard paths and 365-day durability

**Stage verdict: PARTIAL (source-verified) — the invariant hub validates certification shape after every validated tick, but the duplicate-marker path breaks it, and reinstatement loses records.**

`assertStateInvariants` delegates to `assertCertifications` on every validated tick (and `createSession` forces validation at Night). Enrolment, audit, suspension, reinstatement and a certified sale all produce shape-valid state. The guard paths for incomplete records, false claims and wrong phases fail safely. The duplicate-marker bug (CA-01) is a real invariant breach; `assertCertifications` itself is thin (CA-11).

## Trace

| Element | Finding | Source symbol | Evidence |
|---|---|---|---|
| Invariant hub | `assertStateInvariants` includes `{domain:'certifications', check: assertCertifications}` | `state/invariants.ts:217`; `state/invariants-extra.ts:972-1028` | source-verified |
| Tick validation | `runTick` runs `assertSummaryInvariants` and (default) `assertStateInvariants` after all systems; `createSession` forces validation on the `night` phase | `tick.ts#runTick`; `facade.ts:335-346` | source-verified |
| Shape checks | Ids unique/non-empty, status enum, acres > 0, fee safe integer ≥ 0, recordCount safe integer ≥ 0, startedAt day 1..365/ticks ≥ 0, records bounded ≤ 2000 and shape-checked | `invariants-extra.ts` | source-verified |
| Post-enrolment / suspension / sale | All state transitions build the documented shape; invariant passes | `certifications.ts` | source-verified |
| Post-reinstatement | Shape passes, but the `records` array is lost (CA-02) and `lastAuditPassed` is forced true (CA-10) | `certifications.ts:1068-1106` | source-verified |
| Guard: unknown program | `UNKNOWN_CERTIFICATION` before any fee | `registry/certification.ts#apply_certification` | source-verified |
| Guard: repeat enrolment | `ALREADY_ENROLLED` (idempotent, no fee) | same | source-verified |
| Guard: unreachable transition | `CONFIRM_REQUIRED` unless `confirm: true` | same | source-verified |
| Guard: ineligible practice | `FIELD_PRACTICE_INELIGIBLE` with reason | same | source-verified |
| Guard: insufficient cash | `INSUFFICIENT_FUNDS` with `enablingTool: borrow_operating_line` | same; `reinstate_certification` | source-verified |
| Guard: incomplete evidence record | `VALIDATION_ERROR` from `log_certification_record` (no completed/dated work) | `registry/certification.ts#log_certification_record` | source-verified |
| Guard: wrong phase | phase gating in `isToolAvailableInPhase` / `toolsForPhase` | `registry.ts` | source-verified |
| Guard: false claim | premium 0 → audit draw; fired draw suspends + fine | `certifications.ts#resolveCertificationSale` | source-verified |
| Year boundary | `certificationOrdinal` uses `yearIndex × 365 + day`, continues seamlessly at day 365 → year 1 day 1; state persists | `certifications.ts:62-77` | source-verified |
| Crash path | duplicate `programsState.applications` marker after sale→Night sequence fails `assertProgramsState` | `certifications.ts:880-886, 918-931`; `invariants-extra.ts:2271` | source-verified → CA-01 |

## Evidence matrix

| Gate | Result | Evidence class | Notes |
|---|---|---|---|
| Exposed | PASS | source-verified | n/a |
| Reachable | PASS | source-verified | Guard paths reachable |
| Executed | PASS (source-read) | source-verified | No runtime probe |
| Effective | PARTIAL | source-verified | Invariant catches shape; duplicate marker crashes |
| Observable | PASS | source-verified | Rejection codes specific; enabling tool returned |
| Settled/durable | PARTIAL | source-verified | State survives ticks/years except records on reinstatement (CA-02) |
| 365-day durability | **NOT VERIFIED** | — | Requires an authorized fixed-seed run |
