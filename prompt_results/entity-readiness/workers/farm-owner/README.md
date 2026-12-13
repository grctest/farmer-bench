# Farm owner (`W-owner`, role `owner`) readiness audit

Entity: the owner as an operational worker and supervisor - identity, unpriced labour, daily hours, fatigue, delegation authority and interactions with hired hands. Owner household, injury/illness, retirement, succession and death are out of scope.

**Overall verdict: Partially functional** (technical support), economic result **not demonstrated**.

- Technical support: **Partially functional.** The owner is the stable root of `orgChart`, its labour is unpriced at exactly 0 everywhere, the 12-hour band and 1.5x overtime band come from the labour catalog, fatigue feeds scheduler capacity and slip, the span is enforced, and payroll never pays it. But the owner is **not** a `WorkerState`: `labour.workers` is `undefined` on owner-only farms and the org invariant rejects any employed `W-owner` record, so `workerAvailable`, the per-operator daily-hours seam, injury/illness/time-off and `workerSkillFactor` never govern the owner. The audit contract's "owner present in WorkerState with the owner band" reality is absent, though an equivalent wellbeing-based mechanism covers hours and fatigue.
- Economic result: **Not demonstrated.** Owner hours cost 0 by construction, so accounting profit is overstated by the owner's opportunity cost; off-farm wages are the only priced owner time (`record_ancillary_income` with a dominance guard). No fixed-seed owner-only vs hired-crew run was performed.

Fixed evidence setup: seed **42**, current ruleset, default opening scenario (`buildOpeningState`, `src/farmbench/engine/scenario.ts`, labour `undefined`), horizon **365 days**. Runtime behaviour is **not re-probed**; every claim is source-verified unless labelled otherwise.

Stage documents:

- [stage-01-identity-role.md](stage-01-identity-role.md)
- [stage-02-assignment-working-conditions.md](stage-02-assignment-working-conditions.md)
- [stage-03-skills-certifications-training.md](stage-03-skills-certifications-training.md)
- [stage-04-scheduling-capacity-fatigue.md](stage-04-scheduling-capacity-fatigue.md)
- [stage-05-supervision-span.md](stage-05-supervision-span.md)
- [stage-06-payroll-unpriced-labor.md](stage-06-payroll-unpriced-labor.md)
- [stage-07-safety-illness.md](stage-07-safety-illness.md)
- [stage-08-performance-autonomy.md](stage-08-performance-autonomy.md)
- [stage-09-duties-system-interactions.md](stage-09-duties-system-interactions.md)
- [stage-10-capacity-gate-rejection.md](stage-10-capacity-gate-rejection.md)
- [stage-11-observation-recovery.md](stage-11-observation-recovery.md)
- [stage-12-economics-invariants-repeatability.md](stage-12-economics-invariants-repeatability.md)

Also: [findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md)

Finding counts: **0 Critical · 0 High · 2 Medium · 5 Low** (OWN-01..OWN-07).
