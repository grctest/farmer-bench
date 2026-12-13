# Machine operator specialty readiness audit

Entity: the `machine_operator` production specialty ("Field and harvest machinery", `minSkill
0.6`) - the field and harvest capacity of a hired worker: operation mapping, machine binding,
engine hours and service, condition and grounding, cold start and lay-up, fuel reserve,
trafficability, combine/header setup, and contractor fallback.

**Overall verdict: Fully functional** (technical support). Economic result **not
demonstrated**.

- Technical support: **Fully functional.** The specialty is the single gate for every mapped
  operation, the shared `machineCapabilityVerdict` refuses grounded, laid-up, cold, dry, overdue,
  undelivered and wrong-field machines with specific codes and enabling tools, engine hours and
  100 h service are persisted, combine settings and header scope persist real harvest loss, and a
  rejected activation consumes no fuel or engine hours.
- Economic result: **Not demonstrated.** No fixed-seed 365-day season was run.

Fixed evidence setup: seed **42**, current ruleset, canonical `standard` opening, horizon
**365 days**. No runtime probe; every claim source-verified unless labelled otherwise.

Stages: [01](stage-01-identity-reachability.md) · [02](stage-02-best-worst-conditions.md) ·
[03](stage-03-skill-qualification-training.md) · [04](stage-04-scheduling-capacity-fatigue.md) ·
[05](stage-05-task-assignment-review-delegation.md) · [06](stage-06-payroll-morale-retention.md) ·
[07](stage-07-safety-ppe-health.md) · [08](stage-08-performance-coaching-autonomy.md) ·
[09](stage-09-engine-hours-service-condition.md) ·
[10](stage-10-cold-start-layup-fuel-trafficability.md) ·
[11](stage-11-combine-header-losses.md) · [12](stage-12-contractor-fallback.md) ·
[13](stage-13-failures-economics-invariants.md)

Also: [findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md)

Finding counts: **0 Critical · 0 High · 0 Medium · 5 Low** (MO-01..MO-05).
