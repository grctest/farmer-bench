# Gate (infrastructure asset) — agentic readiness audit

**Prompt:** `prompts/plan-prompt/infra-06-gate.md`
**Entity:** one `gate` infrastructure asset (due every 140 days).
**Evidence setup:** seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days.
**Runtime:** not re-probed (source-only audit; no dispatcher probe authorized).

## Overall verdict

**Partially functional.** (original verdict -> enhanced verdict: Partially functional -> Partially functional)

> **Enhancement pass:** all 9 findings re-derived from current source; confirmed 9
> (F-08 handler half only), corrected 0, invalidated 0, new 1 (NEW-01, Low). Runtime not
> re-probed. Counts after the pass: Critical 0, High 1, Medium 3, Low 6. See
> `findings-and-fixes.md#enhancement-pass-summary`.

- **Technical support: Partially functional.** Registration, the 140-day clock, seeded inspection, Night failure, repair, storm/flood damage, notices, NAV and the theft-exposure consequence are present and wired. Material gaps: the capacity bound is enforced only by the invariant (not at registration), the persisted general field derate has no live reader, and overdue-day arithmetic ignores the inspection day.
- **Economic result: Not verifiable.** No fixed-seed entity-level economics evidence. Costs are 100,000c registration and 15,000c repair; the only quantified benefits are the theft-exposure uplift (`gate` +0.2, capped 2x) and pasture access. Whether that repays the outlay depends on theft frequency, not probed here.

## Findings summary

| Severity | Count |
| --- | --- |
| Critical | 0 |
| High | 1 |
| Medium | 3 |
| Low | 5 |

See [findings-and-fixes.md](findings-and-fixes.md).

## Stage index

| Stage | Document | Result |
| --- | --- | --- |
| 1 Identity/registration/discovery | [stage-01-identity-registration-discovery.md](stage-01-identity-registration-discovery.md) | Functional (capacity guard weak) |
| 2 Inspection & condition decay | [stage-02-inspection-condition-decay.md](stage-02-inspection-condition-decay.md) | Partially functional |
| 3 Night failure & notices | [stage-03-night-failure-notices.md](stage-03-night-failure-notices.md) | Functional |
| 4 Field blocking & work gating | [stage-04-field-blocking-work-gating.md](stage-04-field-blocking-work-gating.md) | Partially functional |
| 5 Build/repair/condition restoration | [stage-05-build-repair-condition.md](stage-05-build-repair-condition.md) | Partially functional |
| 6 Enterprise interaction | [stage-06-enterprise-interaction.md](stage-06-enterprise-interaction.md) | Partially functional |
| 7 Storm/flood/weather damage | [stage-07-storm-flood-weather.md](stage-07-storm-flood-weather.md) | Functional (write-down reporting low) |
| 8 Observation & alerts | [stage-08-observation-alerts.md](stage-08-observation-alerts.md) | Functional |
| 9 NAV/write-down/scoring | [stage-09-nav-write-down-scoring.md](stage-09-nav-write-down-scoring.md) | Functional |
| 10 Failure modes & recovery | [stage-10-failure-modes-recovery.md](stage-10-failure-modes-recovery.md) | Partially functional |
| 11 Profit, invariants & repeatability | [stage-11-profit-invariants-repeatability.md](stage-11-profit-invariants-repeatability.md) | Not verifiable (economics) |

Method, queries and evidence-class summary: [verification.md](verification.md).
