# Foreman entity audit (`foreman` role string)

**Overall verdict: Partially functional.**
- **Technical support: Partially functional.** The engine loop is real and largely complete (hire/promote, span of control, allowlist/blocklist, review authority, Night fail-closed, payroll, injury/fatigue, observation, invariants), but the **Exposed** gate fails for three provider-facing tools: `set_autonomy_policy`, `verify_task`, `delegate_work_order` (their generated input schemas omit handler arguments).
- **Economic: Not verifiable source-only.** Wages per role band, payroll penalty, workers-comp premium and NAV treatment are source-verified; review-throughput value is **not** established without a fixed-seed run. No dispatcher probe was run (no operator authorization).

Evidence basis: seed `farmbench-audit-foreman-01` (documented audit seed only — no run performed), ruleset `standard`, opening: home place with one hired hand promoted/available for promotion to foreman, horizon 365 days / 1,460 ticks. All material claims below are **source-verified** against current `src/` and `lat.md/`; no claim of runtime success is made.

## Documents — one per section-3 stage

| # | Stage | Document | Result |
|---|---|---|---|
| 1 | Identity, role string, reaching the role | [01-identity-role.md](01-identity-role.md) | Pass |
| 2 | Best/worst assignments and working conditions | [02-assignments-conditions.md](02-assignments-conditions.md) | Pass with caveat (F-M2) |
| 3 | Skills, certifications, training | [03-skills-certifications.md](03-skills-certifications.md) | Pass with caveat (F-M4) |
| 4 | Scheduling, capacity, fatigue | [04-scheduling-capacity-fatigue.md](04-scheduling-capacity-fatigue.md) | Pass |
| 5 | Task assignment and review/delegation authority | [05-review-authority.md](05-review-authority.md) | **Partial** (F-C1, F-H1, F-H2, F-H3, F-M1) |
| 6 | Payroll, morale, retention | [06-payroll-morale.md](06-payroll-morale.md) | Pass |
| 7 | Safety, PPE, health | [07-safety-health.md](07-safety-health.md) | Pass with caveat (F-L1) |
| 8 | Performance, coaching, autonomy | [08-performance-autonomy.md](08-performance-autonomy.md) | **Partial** (F-C1) |
| 9 | Duties and cross-entity interactions | [09-cross-entity.md](09-cross-entity.md) | Pass with caveat (F-M2) |
| 10 | Failure modes | [10-failure-modes.md](10-failure-modes.md) | Pass with caveat (F-H3) |
| 11 | Observation, status, next enabling tool | [11-observation.md](11-observation.md) | Pass |
| 12 | Economics, profit, invariants, repeatability | [12-economics-repeatability.md](12-economics-repeatability.md) | Not verifiable (no runtime) |

Cross-cutting: [findings-and-fixes.md](findings-and-fixes.md) · method, evidence classes and [Resolved since prior audit](verification.md#resolved-since-prior-audit): [verification.md](verification.md).

## Findings summary

| Severity | Count | IDs |
|---|---|---|
| Critical | 1 | F-C1 |
| High | 3 | F-H1, F-H2, F-H3 |
| Medium | 4 | F-M1, F-M2, F-M3, F-M4 |
| Low | 2 | F-L1, F-L2 |

Top findings: (1) `autoVerify` absent from the exported `set_autonomy_policy` schema, so a schema-conformant agent cannot grant foreman review authority; (2) `outcome` absent from the exported `verify_task` schema, so a negative review cannot be expressed; (3) `managerId` absent from the exported `delegate_work_order` schema, so foreman-supervised delegation is unreachable through the advertised surface.
