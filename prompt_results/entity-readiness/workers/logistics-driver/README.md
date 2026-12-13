# Logistics driver (role `logistics`) readiness audit

Entity: the hired `logistics` "Logistics driver" - the 1700-3000 c/hr wage band, the haul gate
(skill plus CDL or the 150-mile farm exemption), the 25-short-ton grain truck, the Feb-Apr
15,000 lb axle limit and 80,000 lb GVW, elevator queue wait, the 5 L fuel reserve and the absent
per-diem. Hired driving is kept strictly distinct from CONTRACTOR hauling.

**Overall verdict: Partially functional** (technical support). Economic result **not
demonstrated**.

- Technical support: **Partially functional.** The role, band, truck, fuel reserve, GVW/axle gates
  and haul settlement are real and state-backed, and hire/activation/dispatch agree on the
  specialty and skill gates. But every weight gate weighs bushels at a fixed 56 lb/bu regardless of
  crop, the CDL requirement is unreachable because no destination is past the 150-mile exemption,
  and elevator queue wait is a readout (or a sale-side fee) that never consumes driver time.
- Economic result: **Not demonstrated.** No fixed-seed 365-day driver season was run; freight,
  wages and queue fees are separately sourced, but driver profitability is not measured here.

Fixed evidence setup: seed **42**, current ruleset (`realism_v1`), canonical `standard` opening
(`buildOpeningState`), horizon **365 days**. No runtime probe; every claim source-verified unless
labelled otherwise.

Stages: [01](stage-01-identity-hire.md) · [02](stage-02-assignment-working-conditions.md) ·
[03](stage-03-skills-certifications-training.md) · [04](stage-04-scheduling-capacity-queue-fuel.md) ·
[05](stage-05-task-assignment-review-authority.md) · [06](stage-06-payroll-morale-retention.md) ·
[07](stage-07-safety-ppe-health.md) · [08](stage-08-performance-coaching-autonomy.md) ·
[09](stage-09-driver-duties-interactions.md) · [10](stage-10-failure-modes.md) ·
[11](stage-11-observation-status.md) · [12](stage-12-economics-invariants-repeatability.md)

Also: [findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md)

Finding counts: **0 Critical · 0 High · 4 Medium · 5 Low** (LOG-01..LOG-09).
