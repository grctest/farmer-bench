# Field worker (`field`) readiness audit

Entity: one hired field worker - role string `field`, `field` wage band 1500–2600¢/hr - executing crop work orders, scouting, soil tests, irrigation and harvest support under `FIELD_WORK_MIN_SKILL = 0.5`, the 14-day onboarding ramp and the documented fatigue formula.

**Overall verdict: Partially functional** (technical support), economic result **not demonstrated**.

- Technical support: **Partially functional.** The role/band mapping, wage validation, 14-day ramp with 1.25× hours (1.5× for vague instructions), `5 × max(0, hours − 8)` fatigue with 12-point Night recovery, skill floors at work-order binding, `soil_test` with real 1–3 business-day latency and persisted pending results, and irrigation/harvest crop effects are all real and source-verified. One Medium defect: `soil_test`'s `OPERATOR_EXHAUSTED` payload swaps the `enablingTool` against its own reason, sending the agent to hire when it should rest or reschedule.
- Economic result: **Not demonstrated.** Field wages, ramp inefficiency, overtime, penalties and comp are real cash paths; the value of crop work completed was not measured in a fixed-seed run.

Fixed evidence setup: seed **42**, current ruleset, default opening scenario (`buildOpeningState`, `src/farmbench/engine/scenario.ts`), horizon **365 days**. Runtime behaviour is **not re-probed**; every claim is source-verified unless labelled otherwise.

Stage documents:

- [stage-01-identity-hire.md](stage-01-identity-hire.md)
- [stage-02-assignment-working-conditions.md](stage-02-assignment-working-conditions.md)
- [stage-03-skills-certifications-training.md](stage-03-skills-certifications-training.md)
- [stage-04-scheduling-capacity-ramp.md](stage-04-scheduling-capacity-ramp.md)
- [stage-05-assignment-review-authority.md](stage-05-assignment-review-authority.md)
- [stage-06-payroll-morale-retention.md](stage-06-payroll-morale-retention.md)
- [stage-07-safety-ppe-health.md](stage-07-safety-ppe-health.md)
- [stage-08-performance-coaching-autonomy.md](stage-08-performance-coaching-autonomy.md)
- [stage-09-duties-system-interactions.md](stage-09-duties-system-interactions.md)
- [stage-10-failure-modes.md](stage-10-failure-modes.md)
- [stage-11-observation-status.md](stage-11-observation-status.md)
- [stage-12-economics-invariants-repeatability.md](stage-12-economics-invariants-repeatability.md)

Also: [findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md)

Finding counts: **0 Critical · 0 High · 1 Medium · 5 Low** (FW-01..FW-06).
