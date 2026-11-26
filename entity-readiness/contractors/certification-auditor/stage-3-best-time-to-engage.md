# Stage 3 — Best time to engage

**Question.** Are transition years a real lead time, can a program be fast-tracked, does the audit follow the published probability, and can the agent see eligibility before enrolling?

**Stage verdict.** **Partially functional.** Transition is genuinely clock-derived and cannot be short-cut, and `unreachableThisRun` is published. But the agent cannot see audit probability or annual record burden before enrolling, and the Night audit uses the wrong definition set for five programs (stage 7), so the advertised risk is only partly real. All claims **source-verified**.

## Evidence matrix

| Claim | Evidence | Class | Gate |
|---|---|---|---|
| Transition is clock-derived, not stored-label-derived | `certificationStatus` (`certifications.ts:63-89`): `transitionEnd = ordinal(startedAt) + transition_years*365`; effective status `applying` until then | source-verified | Effective ✓ |
| Days remaining published | `certificationDaysRemaining:92-104` and `get_certifications` data `daysRemaining` (`registry/certification.ts:252-256`) | source-verified | Observable ✓ |
| No fast-track | `createCertificationApplication:366-382` precomputes `certifiedAt` from the same ordinal math; no tool action advances it | source-verified | Effective ✓ |
| 1/2/3-year programs cannot pay in one 365-day horizon | `certificationUnreachableThisRun:135-139` (`transition_years*365 > 365 - clock.day`) plus ordinal arithmetic: enrollment day 1 ⇒ 1-year certified at ordinal 366 = year 1 day 1, beyond year-0 day 365 | source-verified | Reachable ✓ / Economic ✗ for 1-year horizon |
| Audit uses published percentage | `certificationAuditFires:239-258` draws `uniform(seed,'events',day,rngPhaseCoordinate(...,'certification',applicationId),0)` and compares to `definition.audit_probability_pct/100` | source-verified | Effective ✓ |
| Eligibility visible before enrolling — partial | `get_certifications.availablePrograms` (`registry/certification.ts:225-232`) shows `transitionYears`, `premiumPct`, `feeCentsPerAcre`, not audit probability or record requirement | source-verified | Observable ✗ (CA-05) |
| Repeat enrollment blocked | `registry/certification.ts:66-80` returns `ALREADY_ENROLLED` for a non-expired application of the same program | source-verified | Repeatable ✓ |

## Full trace

- **Public tool/action + exact schema.** `get_certifications` (read-only, `phase:'*'`) and `apply_certification` (`phase:'M/A/E'`, generated closed schema with `certification`, `acres`, `action`). No tool binds a future date or transitions faster.
- **Registration / availability predicate.** `registry/certification.ts:37-287`, spread at `registry.ts:153`; `availableToolsForState:498-517` applies phase only.
- **Handler.** `apply_certification.invoke:47-158`; `get_certifications.invoke:217-284`.
- **Engine mutation.** Enrollment appends an application with `status` and `certifiedAt` precomputed (`certifications.ts:351-387`); the read tool computes `status`, `daysRemaining`, `unreachableThisRun`, `expectedRecords`, `recordsComplete` (`:247-275`).
- **Scheduler / Night caller.** Transition has no work-order dependency; Night audit is stage 7. `certificationAuditFires` is also called at sale (`certifications.ts:569-575`) and at Night (`certifications.ts:316-322`).
- **Persisted state + invariants.** `startedAt`/`certifiedAt` are `SimClock` fields (`state/compliance-state.ts:14-16`); `assertCertifications:695-698` bounds `startedAt.day` 1–365 and ticks ≥ 0.
- **Observation / alert.** `transition_completion` deadline (`observe-alerts.ts:665-680`) is dated at `startedAt` and carries `enablingTool:'file_report'` — wrong date and wrong enabling tool (CA-11). `get_upcoming_obligations` projects certification expiry at `certifiedAt + 365` (`tools/registry/finance.ts:133-142`).
- **Ledger / NAV settlement.** Fee posts once at enrollment (`registry/certification.ts:110-125`); no time-based fee accrual.
- **Exact source symbols.** `certificationStatus:63`, `certificationDaysRemaining:92`, `certificationUnreachableThisRun:135`, `certificationAuditFires:239`, `createCertificationApplication:351`, `get_certifications:210`, `namedDeadlines:347`.
- **Evidence class.** source-verified; runtime not re-probed.

## Gaps and fixes

`CA-05` (hidden audit terms), `CA-11` (bad transition deadline/enabling tool), `CA-01` (Night audit definition set) in [findings-and-fixes.md](findings-and-fixes.md).
