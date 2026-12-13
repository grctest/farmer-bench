# Equipment operator (`operator`) readiness audit

Entity: one hired equipment operator - the default hireable role - with the `machinery` wage band, skill/shift/no-show bounds, spray/haul/specialty gates, fatigue and overtime.

**Overall verdict: Partially functional** (technical support), economic result **not demonstrated**.

- Technical support: **Partially functional.** The operator is the default role (`stringArg(input,'role') || 'operator'`), wage resolution maps `operator` to the `machinery` band and validates it, skill/shift/reliability/no-show bounds are enforced by the handler, spray requires the cert pair, haul requires `HAUL_MIN_SKILL` plus CDL or the 150-mile exemption, specialty floors and the `shiftHours × 1.5` overtime band bind, and wages settle once. One Medium defect was found: `set_worker_schedule` silently resets `timeOffDays` to 0 when the argument is omitted, cancelling booked rest, while its description mentions only `escalationContact`.
- Economic result: **Not demonstrated.** Wages, overtime, penalties, comp and no-show losses are real cash paths at the `machinery` band; the value of work completed was not measured in a fixed-seed run.

Fixed evidence setup: seed **42**, current ruleset, default opening scenario (`buildOpeningState`, `src/farmbench/engine/scenario.ts`), horizon **365 days**. Runtime behaviour is **not re-probed**; every claim is source-verified unless labelled otherwise.

Stage documents:

- [stage-01-identity-hire.md](stage-01-identity-hire.md)
- [stage-02-assignment-working-conditions.md](stage-02-assignment-working-conditions.md)
- [stage-03-skills-certifications-training.md](stage-03-skills-certifications-training.md)
- [stage-04-scheduling-capacity-fatigue.md](stage-04-scheduling-capacity-fatigue.md)
- [stage-05-assignment-review-authority.md](stage-05-assignment-review-authority.md)
- [stage-06-payroll-morale-retention.md](stage-06-payroll-morale-retention.md)
- [stage-07-safety-ppe-health.md](stage-07-safety-ppe-health.md)
- [stage-08-performance-coaching-autonomy.md](stage-08-performance-coaching-autonomy.md)
- [stage-09-duties-system-interactions.md](stage-09-duties-system-interactions.md)
- [stage-10-failure-modes.md](stage-10-failure-modes.md)
- [stage-11-observation-status.md](stage-11-observation-status.md)
- [stage-12-economics-invariants-repeatability.md](stage-12-economics-invariants-repeatability.md)

Also: [findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md)

Finding counts: **0 Critical · 0 High · 1 Medium · 5 Low** (OPE-01..OPE-06).
