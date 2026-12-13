# Livestock worker (role `livestock`) readiness audit

Entity: the `livestock` "Livestock worker" role (`WorkerRole` member) with the `milker` and
`stockperson` production specialties attached, the standing care duties feed, water, bedding,
clean, vaccinate, deworm, foot_trim, shear, inspect, dispose and vet, duty status
present/late/no_show, the 7-day bedding welfare window and the `night_check`/`lambing_watch`
`night_work` exposure. Herds, health programmes and the `milker`/`stockperson` specialties are
audited here only as they attach to this one worker.

**Overall verdict: Partially functional** (technical support). Economic result **not
demonstrated**.

- Technical support: **Partially functional.** The role string, the 1600-2800 c/hr livestock band,
  the two 0.5-skill specialties, duty status, stale-bedding consequences and night-work fatigue are
  real and state-backed. But the Night standing-duty round executes care tasks without their cash
  cost or the husbandry tool's domain settlement, duties cannot be cancelled, and night duty hours
  settle outside the single daily shift band. The `livestock` role itself is only a wage-band key:
  no capability is attached to the role string.
- Economic result: **Not demonstrated.** No fixed-seed 365-day livestock-worker season was run.
  Source arithmetic shows the Night duty path is cheaper than the manual round for priced care
  tasks (a free 15,000 c vet), so entity profitability cannot be asserted from the scripted
  reference or one seed.

Fixed evidence setup: seed **42**, current ruleset (`realism_v1`), canonical `standard` opening
(`buildOpeningState`), horizon **365 days**. No runtime probe was performed; every claim is
source-verified unless labelled otherwise.

Stage documents (one per section-3 stage of the prompt):

- [stage-01-identity-hire.md](stage-01-identity-hire.md)
- [stage-02-assignment-working-conditions.md](stage-02-assignment-working-conditions.md)
- [stage-03-skills-certifications-training.md](stage-03-skills-certifications-training.md)
- [stage-04-scheduling-capacity-duties.md](stage-04-scheduling-capacity-duties.md)
- [stage-05-task-assignment-review-authority.md](stage-05-task-assignment-review-authority.md)
- [stage-06-payroll-morale-retention.md](stage-06-payroll-morale-retention.md)
- [stage-07-safety-ppe-health.md](stage-07-safety-ppe-health.md)
- [stage-08-performance-coaching-autonomy.md](stage-08-performance-coaching-autonomy.md)
- [stage-09-duties-system-interactions.md](stage-09-duties-system-interactions.md)
- [stage-10-failure-modes.md](stage-10-failure-modes.md)
- [stage-11-observation-status.md](stage-11-observation-status.md)
- [stage-12-economics-invariants-repeatability.md](stage-12-economics-invariants-repeatability.md)

Also: [findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md)

Finding counts: **0 Critical · 1 High · 3 Medium · 8 Low** (LW-01..LW-12).
