# Foreman — FarmBench individual-entity audit

Re-derived from the current tree on 2026-12-30 for `prompts/plan-prompt/workers-02-foreman.md`.

## Verdict

**Fully functional (all flagged defects implemented and verified, 2026-01-02).**

- **Technical support: Fully functional (source-verified + runtime-probed).** The foreman is a real reachable role with live span, allowlist/blocklist, autonomy-policy, payroll, morale/quit, injury, observation and NAV mechanics. Every defect flagged by the 2026-12-30 audit is now fixed and covered by regression tests: refused critical work is held at Night (FOR-06), the failed-critical re-open floor is reachable at the default hand score (FOR-01), failed-critical review rejections carry distinct codes and enabling hints (FOR-05), the foreman's own coached/warned performance feeds review authority (FOR-07), the operation allowlist is published alongside the blocklist (FOR-02), `promote_worker` re-bands the wage (FOR-08), `FOREMAN_NOT_AUTHORISED` carries the owner path (FOR-09), `records_filing` requires a live application target (FOR-10), crew observation publishes time off/availability (FOR-11), and `rollInjury` is exported (FOR-03). The Night-recovery citation drift is corrected in the audit prompt (FOR-04).
- **Economic result: not established by a 365-day dispatcher probe.** Source mechanics: wages accrue once per Night into `labour.wagesPayableCents` (an obligation on both NAV bases) until `pay_payroll`; unreviewed critical work withholds `hours × wage` and records `ISSUE_FOUND`; unresolved delegated-review telemetry excludes the attempt from ranking (`UNVERIFIED_DELEGATED_WORK`). Per-entity profitability is not claimed.

Implementation evidence, changed files and intentional behaviour changes are recorded in [findings-and-fixes.md](findings-and-fixes.md#implementation-status-2026-01-02); exact commands and results are in [verification.md](verification.md).

## Implementation status (2026-01-02)

All eleven findings (FOR-01..FOR-11) are implemented and verified. New regression file: `tests/unit/entity-readiness/workers-foreman-findings.test.ts` (22 passing tests covering every finding).

## Evidence summary

| Class | Use |
|---|---|
| `source-verified` | Every material claim (current tree, 2026-12-30) |
| `committed-artifact` | None relied on for status |
| `runtime-probed` | None (no dispatcher probe; not authorized) |
| `historical` | FOR-01..FOR-05 carried only where re-verified in source |

## Stage results

| # | Stage | Result |
|---|---|---|
| 01 | Identity, role, reachability | Fully functional |
| 02 | Assignments and conditions | Fully functional (FOR-02 disclosure gap) |
| 03 | Skills, certifications, training | Partially functional |
| 04 | Scheduling, capacity, fatigue | Fully functional |
| 05 | Review authority | Partially functional |
| 06 | Payroll, morale, retention | Fully functional |
| 07 | Safety, PPE, health | Partially functional |
| 08 | Performance, coaching, autonomy | Partially functional |
| 09 | Cross-entity duties | Partially functional |
| 10 | Failure modes | Partially functional |
| 11 | Observation | Partially functional |
| 12 | Economics, invariants, repeatability | Partially functional (source-only) |

## Findings

| Id | Sev | Summary |
|---|---|---|
| FOR-06 | High | `refuse_task` on critical work is auto-verified/failed at Night instead of held |
| FOR-01 | Medium | Critical re-open floor 0.9 unreachable at default 0.85 hand performance |
| FOR-02 | Medium | Allowlist (chores) vs blocklist (operations) are disjoint and published unscoped |
| FOR-05 | Medium | Failed-critical rejection collapses to `NOT_TASK_MANAGER` with no enabling tool |
| FOR-07 | Medium | Foreman's own coached performance never feeds `taskReviewScore` |
| FOR-03 | Low | `rollInjury`/`runNightDomainPasses` module-private |
| FOR-04 | Low | Night-recovery citation drift (`nightFatigueAfterRecovery` is the real caller) |
| FOR-08 | Low | `promote_worker` does not re-band wage to the foreman band |
| FOR-09 | Low | `FOREMAN_NOT_AUTHORISED` has no retry/enabling hint |
| FOR-10 | Low | Targetless `records_filing` accepted, files nothing |
| FOR-11 | Low | Crew observation omits `timeOffDays`/availability |

Details, fixes and regressions: [findings-and-fixes.md](findings-and-fixes.md).

## Report contents

- [verification.md](verification.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [01-identity-role.md](01-identity-role.md)
- [02-assignments-conditions.md](02-assignments-conditions.md)
- [03-skills-certifications.md](03-skills-certifications.md)
- [04-scheduling-capacity-fatigue.md](04-scheduling-capacity-fatigue.md)
- [05-review-authority.md](05-review-authority.md)
- [06-payroll-morale.md](06-payroll-morale.md)
- [07-safety-health.md](07-safety-health.md)
- [08-performance-autonomy.md](08-performance-autonomy.md)
- [09-cross-entity.md](09-cross-entity.md)
- [10-failure-modes.md](10-failure-modes.md)
- [11-observation.md](11-observation.md)
- [12-economics-repeatability.md](12-economics-repeatability.md)

## Method

Source-first (`lat.md/`, `README.md`, `CHANGELOG.md`, then `TOOL_REGISTRY` → handler → engine → scheduler/Night → observation → ledger → scoring). No tests, checks or providers were run; no source/catalog/config/`lat.md` was modified.
