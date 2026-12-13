# Spray hand (`spray_hand` specialty) readiness audit

Entity: the `spray_hand` production specialty ("Crop-protection application", `minSkill 0.6`) -
the crop-protection capacity of a hired worker - including its two required certificates, spray
work-order binding, label/PHI/REI/plant-back/buffer gates, drift and neighbour consequences,
pollinator coordination, rinsate/changeover and calibration, pay and retention.

**Overall verdict: Partially functional** (technical support). Economic result **not
demonstrated**.

- Technical support: **Partially functional.** The specialty, the two-certificate gate, the
  legal-mirror and compliance-critical hard blocks, drift complaints with standing loss, tank and
  residue refusals and calibration-driven over-application are all real. But the required buffer
  is caller-controlled and can be zeroed, the hand's skill has no effect on application quality or
  drift risk, and sprayer setup quality is advisory-only.
- Economic result: **Not demonstrated.** No fixed-seed 365-day spray season was run.

Fixed evidence setup: seed **42**, current ruleset, canonical `standard` opening, horizon
**365 days**. No runtime probe; every claim source-verified unless labelled otherwise.

Stages: [01](stage-01-identity-reachability.md) · [02](stage-02-best-worst-conditions.md) ·
[03](stage-03-skill-certification-training.md) · [04](stage-04-scheduling-capacity-fatigue.md) ·
[05](stage-05-task-assignment-review-delegation.md) · [06](stage-06-payroll-morale-retention.md) ·
[07](stage-07-safety-ppe-health.md) · [08](stage-08-performance-coaching-autonomy.md) ·
[09](stage-09-label-phi-rei-plantback-buffer.md) · [10](stage-10-drift-neighbours-pollinators.md) ·
[11](stage-11-rinsate-changeover-calibration.md) · [12](stage-12-failure-modes.md) ·
[13](stage-13-economics-invariants-repeatability.md)

Also: [findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md)

Finding counts: **0 Critical · 1 High · 2 Medium · 4 Low** (SPRAY-01..SPRAY-07).
