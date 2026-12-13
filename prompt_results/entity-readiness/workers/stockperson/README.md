# Stockperson specialty readiness audit

Entity: the `stockperson` production specialty (`WORKER_SPECIALTIES.stockperson`, label "Stock
handling and health", `minSkill 0.5`) - a capability assigned to a hired worker, never a role
string, with no wage band of its own. Scope: chores, BCS, FEC/drench, footbath/shear, quarantine,
movement, deadstock, biosecurity and the herd-health programme, as far as the stockperson touches
them.

**Overall verdict: Partially functional** (technical support). Economic result **not
demonstrated**.

- Technical support: **Partially functional.** The specialty definition, 0.5 floor, seam
  persistence, care-task gating, night-chore gating and named-worker diagnostic gate are real.
  But the Night standing-duty round executes stockperson care tasks without their cash cost or
  domain settlement, duties cannot be cancelled, several advertised stockperson duties (BCS,
  footbath, quarantine, movement) bind no worker at all, and a drench does not clear the persisted
  FEC burden.
- Economic result: **Not demonstrated.** No fixed-seed 365-day season was run.

Fixed evidence setup: seed **42**, current ruleset, canonical `standard` opening, horizon
**365 days**. No runtime probe; every claim source-verified unless labelled otherwise.

Stages: [01](stage-01-identity-specialty.md) · [02](stage-02-assignment-working-conditions.md) ·
[03](stage-03-skills-certifications-training.md) · [04](stage-04-scheduling-capacity-duties.md) ·
[05](stage-05-task-assignment-review-authority.md) · [06](stage-06-payroll-morale-retention.md) ·
[07](stage-07-safety-ppe-health.md) · [08](stage-08-performance-coaching-autonomy.md) ·
[09](stage-09-stockperson-duties-interactions.md) · [10](stage-10-failure-modes.md) ·
[11](stage-11-observation-status.md) · [12](stage-12-economics-invariants-repeatability.md)

Also: [findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md)

Finding counts: **0 Critical · 1 High · 4 Medium · 4 Low** (STK-01..STK-09).
