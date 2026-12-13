# Foreman (`foreman`) readiness audit

Entity: one hired or promoted foreman - role string `foreman`, span `FOREMAN_SPAN_OF_CONTROL = 5`,
chore allowlist, spray/harvest blocklist, and `set_autonomy_policy`-gated review authority.

**Overall verdict: Partially functional** (technical support), economic result **not demonstrated**.

- Technical support: **Partially functional.** Hire and promotion produce a real `foreman` `WorkerState`; span enforcement, the chore allowlist, the work-order blocklist, the owner root, fail-closed Night review and policy-gated manual review are all live and source-verified. The remaining Medium defect is that `taskReviewScore` is capped by the subordinate hand's rolling performance (default 0.85), so the published foreman critical-override floor of 0.9 is unreachable for any hand at default performance regardless of the foreman's own record. The prior run's two Medium authority findings (Night auto-verify ignoring foreman availability; haul review not scoped to the operator's manager) are fixed in current source.
- Economic result: **Not demonstrated.** The foreman is paid once from the hired wage band at Night, with payroll penalties, workers' comp and morale-driven resignation live; the value of delegated-review throughput versus owner-only review is structurally present but unmeasured. No fixed-seed 365-day run was performed.

Fixed evidence setup: seed **42**, current ruleset, default opening scenario (`buildOpeningState`, `src/farmbench/engine/scenario.ts`), horizon **365 days**. Runtime behaviour is **not re-probed**; every claim is source-verified unless labelled otherwise.

Stage documents:

- [stage-01-identity-role.md](stage-01-identity-role.md)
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

Finding counts: **0 Critical · 0 High · 1 Medium · 4 Low** (FOR-01..FOR-05).
