# Milker specialty readiness audit

Entity: the `milker` production specialty (`WORKER_SPECIALTIES.milker`, label "Milking and parlor
care", `minSkill 0.5`) - a capability assigned to a hired worker, never a role string, with no
wage band of its own. Scope: specialty assignment, `SPECIALTY_FOR_OPERATION` consumption, dairy
parlor cadence and hours, SCC/mastitis, bulk-tank temperature, antibiotic withdrawal, and the
worker's pay/fatigue/retention as far as milking depends on them.

**Overall verdict: Partially functional** (technical support). Economic result **not
demonstrated**.

- Technical support: **Partially functional.** The specialty definition, 0.5 floor, seam
  persistence, parlor gate, withdrawal/SCC/tank blocks, and the priced milk lot are real. But the
  specialty lives on `workerSeams` rather than `WorkerState` and is role-free, each collect call
  charges the whole day's parlor hours instead of one session, and the registered `milking`
  work-order operation is a shell with no parlor semantics.
- Economic result: **Not demonstrated.** No fixed-seed 365-day dairy season was run.

Fixed evidence setup: seed **42**, current ruleset, canonical `standard` opening, horizon
**365 days**. No runtime probe; every claim source-verified unless labelled otherwise.

Stages: [01](stage-01-identity-specialty.md) · [02](stage-02-assignment-working-conditions.md) ·
[03](stage-03-skills-certifications-training.md) · [04](stage-04-scheduling-capacity-cadence.md) ·
[05](stage-05-task-assignment-review-authority.md) · [06](stage-06-payroll-morale-retention.md) ·
[07](stage-07-safety-ppe-health.md) · [08](stage-08-performance-coaching-autonomy.md) ·
[09](stage-09-milker-duties-interactions.md) · [10](stage-10-failure-modes.md) ·
[11](stage-11-observation-status.md) · [12](stage-12-economics-invariants-repeatability.md)

Also: [findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md)

Finding counts: **0 Critical · 0 High · 2 Medium · 4 Low** (MILK-01..MILK-06).
