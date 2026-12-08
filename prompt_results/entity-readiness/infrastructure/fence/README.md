# Fence (infrastructure asset) — agentic readiness audit

**Prompt:** `prompts/plan-prompt/infra-05-fence.md`
**Entity:** one `fence` infrastructure asset (due every 140 days).
**Evidence setup:** seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days.
**Runtime:** not re-probed (source-only audit; no dispatcher probe authorized).

## Overall verdict

**Partially functional.**

- **Technical support: Partially functional.** Registration, 140-day clock, seeded inspection, Night failure, repair, storm/flood damage, notices, NAV and the theft-exposure consequence are present and wired. Three material gaps remain: the inventory capacity bound is enforced only by the invariant (not at registration), the persisted general field derate has no live reader, and overdue-day arithmetic ignores the inspection day.
- **Economic result: Not verifiable.** No fixed-seed entity-level economics evidence exists. Source-verified costs are a 100,000c registration and a 15,000c repair; the only quantified benefit is the theft-exposure uplift (`fence` +0.35, capped 2x) plus pasture-access gating. Whether that repays the outlay depends on theft frequency, which this audit did not probe.

## Enhancement pass

Verdict: **Partially functional -> Partially functional** (unchanged).

Counts: **8 confirmed, 1 corrected, 0 invalidated, 1 new**. F-01 was re-graded
High -> Medium: the 101st registration and a bad `fieldId` are rejected by the
dispatcher's post-tool invariant check (`runner/dispatcher.ts:1518-1534`), so no
cash is lost and the harness does not crash on the agent path; the missing
registration validation is still real. NEW-01 adds the over-broad pasture gate
(any failed asset kind blocks pasture, and the named tool does not exist).
F-04's fix must be coordinated with the culvert/ditch/field-entrance `F-2`
reports. See [findings-and-fixes.md](findings-and-fixes.md).

## Findings summary

| Severity | Count (enhanced) |
| --- | --- |
| Critical | 0 |
| High | 0 (was 1) |
| Medium | 5 (was 3) |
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
