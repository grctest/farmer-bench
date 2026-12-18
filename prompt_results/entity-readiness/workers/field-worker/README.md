# Field-worker entity audit (`field` role) — re-run

**Scope:** one stakeholder only — the `field` "Field worker" (role string `field`, wage band 1500–2600¢/hr), the 14-day onboarding ramp (1.25× hours; 1.5× vague instructions), `FIELD_WORK_MIN_SKILL = 0.5`, `5 × max(0, hours − 8)` fatigue with 12 points nightly recovery, crop work orders / scouting / irrigation / harvest support, and the `soil_test` direct action with 1–3 business-day result latency. Crops, soil, herds, machines and buyers are in scope only where a field action directly depends on them. Workers are working capacity only — no home/off-duty simulation.

**Evidence basis:** source-only. No `bun test`, no check chain, no live provider, and no fixed-seed dispatcher probe (operator-forbidden). Seed label `farmbench-audit-field-01` carried from the prior pack as a **historical** label only; it was not executed. Ruleset `standard`; opening scenario "no hired hands"; horizon 365 days (4 phases/day, 1,460 ticks). Claims are labelled **source-verified**, **committed-artifact**, **runtime-probed**, or **historical**. No runtime success is claimed.

## Overall verdict

| Axis | Result |
|---|---|
| Overall | **Partially functional** (source-verified) |
| Technical support | **Partially functional** — every section-3 loop is wired and persisted, but a confirmed inverted enabling-tool defect plus three disclosure defects remain (FW-01..FW-04). |
| Economic viability | **Not verifiable** from source alone; not inferred from the scripted reference or one seed. Ramp/vague inefficiency, overtime and payroll penalties are priced and observable, but no fixed-seed 365-day run was probed. |

## Gate crosswalk

| Gate | Verdict |
|---|---|
| Exposed | Pass |
| Reachable | Pass |
| Executed | Pass with caveat (FW-01) |
| Effective | Pass |
| Observable and recoverable | Partial (FW-01, FW-02, FW-03, FW-04) |
| Settled and durable | Pass |
| Repeatable and economical | Not verifiable (no runtime probe) |

## Section-3 stage documents (one per stage)

1. [stage-01-identity-and-hire.md](stage-01-identity-and-hire.md) — role string, hire paths, wage band
2. [stage-02-assignment-and-conditions.md](stage-02-assignment-and-conditions.md) — best/worst work, skill gate, clarity, fatigue
3. [stage-03-skills-certifications-training.md](stage-03-skills-certifications-training.md) — skill factor, training, certs
4. [stage-04-ramp-capacity-fatigue.md](stage-04-ramp-capacity-fatigue.md) — 14-day ramp, 1.25×/1.5×, night −12
5. [stage-05-assignment-review-authority.md](stage-05-assignment-review-authority.md) — bind, delegate, verify, foreman allowlist
6. [stage-06-payroll-morale-retention.md](stage-06-payroll-morale-retention.md) — wage settlement, penalty, comp, morale
7. [stage-07-safety-ppe-health.md](stage-07-safety-ppe-health.md) — injury, gates, recovery
8. [stage-08-performance-coaching-autonomy.md](stage-08-performance-coaching-autonomy.md) — tiers, coach/warn, autonomy
9. [stage-09-duties-and-state-interactions.md](stage-09-duties-and-state-interactions.md) — crops, soil, water, soil_test latency
10. [stage-10-failure-modes.md](stage-10-failure-modes.md) — no-show, injury, quit, failed review, gates
11. [stage-11-observation-and-enabling-tool.md](stage-11-observation-and-enabling-tool.md) — observation, alerts, next action
12. [stage-12-economics-invariants-repeatability.md](stage-12-economics-invariants-repeatability.md) — wages, NAV, invariants, repeatability

## Gate-level rollups (retained from the prior pack, refreshed)

[01-exposed.md](01-exposed.md) · [02-reachable.md](02-reachable.md) · [03-executed.md](03-executed.md) · [04-effective.md](04-effective.md) · [05-observable-recoverable.md](05-observable-recoverable.md) · [06-settled-durable.md](06-settled-durable.md) · [07-repeatable-economical.md](07-repeatable-economical.md)

## Findings and verification

- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings, exact file/symbol fixes, positive and negative regression scenarios, and "Resolved since prior audit".
- [verification.md](verification.md) — what was checked, what was not run, evidence-class ledger.
