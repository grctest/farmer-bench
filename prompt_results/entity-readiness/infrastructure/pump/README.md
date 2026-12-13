# Pump (infrastructure asset) — agentic readiness audit

**Prompt:** `prompts/plan-prompt/infra-07-pump.md`
**Entity:** one `pump` infrastructure asset (due every 110 days).
**Evidence setup:** seed `42`, ruleset `realism_v1` (the only ruleset), opening scenario `standard` diversified farm, horizon 365 days (`yearIndex 0`, days 1–365).
**Evidence classes:** source-verified = read from current `src/`; committed-artifact = checked-in test/reference (never re-executed); runtime-probed = none.
**Runtime:** **not re-probed.** No dispatcher probe was authorized, so no path success/failure and no profitability figure is claimed.

## Overall verdict

**Partially functional.**

- **Technical support: Partially functional.** A registered pump is inspects, fails, repairs, takes storm/flood damage, is observable and NAV-priced, and a failed pump really stops stock water for herds and refuses new irrigation orders. Defects: the overdue clock adds a full year after any prior-year inspection (H-01); storm damage is stamped by catalog event id so each event family charges once per run (H-02); a pump failing after an irrigation order is bound only emits a notice and the order still delivers water at completion (H-03); registration does not enforce the 100-asset bound or a real field id (M-01); the general field derate is unread (M-02); a completed construct order does not restore the asset (M-03).
- **Economic result: Not verifiable.** No fixed-seed entity-level evidence. Source arithmetic: a pump asset is optional (the stock-water system works without one), registration is 100,000c NAV-neutral, repair is 15,000c, and there is no theft or power benefit. Registering a pump adds a failure mode that can zero stock water without adding a service the farm did not already have. Viability is not established.

## Findings summary

| Severity | Count |
| --- | --- |
| Critical | 0 |
| High | 3 |
| Medium | 3 |
| Low | 4 |

See [findings-and-fixes.md](findings-and-fixes.md).

## Stage index

| Stage | Document | Result |
| --- | --- | --- |
| 1 Identity/registration/discovery | [stage-01-identity-registration-discovery.md](stage-01-identity-registration-discovery.md) | Functional; capacity/field guard weak (M-01) |
| 2 Inspection & condition decay | [stage-02-inspection-condition-decay.md](stage-02-inspection-condition-decay.md) | Partially functional (H-01, L-01) |
| 3 Night failure & notices | [stage-03-night-failure-notices.md](stage-03-night-failure-notices.md) | Functional (risk inherits H-01) |
| 4 Field blocking & work gating | [stage-04-field-blocking-work-gating.md](stage-04-field-blocking-work-gating.md) | Partially functional (H-03, M-02) |
| 5 Build/repair/condition restoration | [stage-05-build-repair-condition.md](stage-05-build-repair-condition.md) | Partially functional (M-03) |
| 6 Enterprise interaction | [stage-06-enterprise-interaction.md](stage-06-enterprise-interaction.md) | Functional for stock water/irrigation; power absent |
| 7 Storm/flood/weather damage | [stage-07-storm-flood-weather.md](stage-07-storm-flood-weather.md) | Partially functional (H-02; L-02) |
| 8 Observation & alerts | [stage-08-observation-alerts.md](stage-08-observation-alerts.md) | Functional |
| 9 NAV/write-down/scoring | [stage-09-nav-write-down-scoring.md](stage-09-nav-write-down-scoring.md) | Functional; committed test drift (L-03) |
| 10 Failure modes & recovery | [stage-10-failure-modes-recovery.md](stage-10-failure-modes-recovery.md) | Partially functional (H-01, H-03, M-01) |
| 11 Profit, invariants & repeatability | [stage-11-profit-invariants-repeatability.md](stage-11-profit-invariants-repeatability.md) | Not verifiable (economics) |

Method, queries and evidence-class summary: [verification.md](verification.md).
