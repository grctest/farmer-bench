# Generator (infrastructure asset) — agentic readiness audit

**Prompt:** `prompts/plan-prompt/infra-08-generator.md`
**Entity:** one `generator` infrastructure asset (due every 100 days), distinct from the `generator_auto_transfer` automation purchase.
**Evidence setup:** seed `42`, ruleset `realism_v1` (the only ruleset), opening scenario `standard` diversified farm, horizon 365 days (`yearIndex 0`, days 1–365).
**Evidence classes:** source-verified = read from current `src/`; committed-artifact = checked-in test/reference (never re-executed); runtime-probed = none.
**Runtime:** **not re-probed.** No dispatcher probe was authorized, so no path success/failure and no profitability figure is claimed.

## Overall verdict

**Partially functional.**

- **Technical support: Partially functional.** A registered generator is a real power asset: registration installs 20 kW / 100 L with auto-transfer, `generatorInfrastructureFactor` bridges the physical asset into `generatorUsable`/`powerAvailable`/`derivePowerAvailabilityFactor`, a failed or ≤20-condition generator disables backup power and pauses automation during an outage, fuel burns at 0.05 L/kW-night with a low-reserve alert, and repair restores it. Defects: the overdue clock adds a full year after any prior-year inspection (H-01); storm damage is stamped by catalog event id (H-02); registration does not enforce the 100-asset bound or a real field id (M-01); the general field derate is unread (M-02); a completed construct order does not restore the asset (M-03).
- **Economic result: Not verifiable.** No fixed-seed entity-level evidence. Registration is 100,000c NAV-neutral, repair 15,000c, and the benefit is backup power across ~3-day outages (0.25 background + 0.20 catalog event probability per year) that would otherwise pause automation. Whether that repays the outlay depends on automation revenue at risk, which is not measured here.

## Findings summary

| Severity | Count |
| --- | --- |
| Critical | 0 |
| High | 2 |
| Medium | 3 |
| Low | 5 |

See [findings-and-fixes.md](findings-and-fixes.md).

## Stage index

| Stage | Document | Result |
| --- | --- | --- |
| 1 Identity/registration/discovery | [stage-01-identity-registration-discovery.md](stage-01-identity-registration-discovery.md) | Functional; capacity/field guard weak (M-01) |
| 2 Inspection & condition decay | [stage-02-inspection-condition-decay.md](stage-02-inspection-condition-decay.md) | Partially functional (H-01, L-01) |
| 3 Night failure & notices | [stage-03-night-failure-notices.md](stage-03-night-failure-notices.md) | Functional (risk inherits H-01) |
| 4 Field blocking & work gating | [stage-04-field-blocking-work-gating.md](stage-04-field-blocking-work-gating.md) | Partially functional (M-02) |
| 5 Build/repair/condition restoration | [stage-05-build-repair-condition.md](stage-05-build-repair-condition.md) | Partially functional (M-03) |
| 6 Enterprise interaction | [stage-06-enterprise-interaction.md](stage-06-enterprise-interaction.md) | Functional: the power bridge exists |
| 7 Storm/flood/weather damage | [stage-07-storm-flood-weather.md](stage-07-storm-flood-weather.md) | Partially functional (H-02; L-02) |
| 8 Observation & alerts | [stage-08-observation-alerts.md](stage-08-observation-alerts.md) | Functional; watch mapping gap (L-05) |
| 9 NAV/write-down/scoring | [stage-09-nav-write-down-scoring.md](stage-09-nav-write-down-scoring.md) | Functional |
| 10 Failure modes & recovery | [stage-10-failure-modes-recovery.md](stage-10-failure-modes-recovery.md) | Partially functional (H-01, M-01) |
| 11 Profit, invariants & repeatability | [stage-11-profit-invariants-repeatability.md](stage-11-profit-invariants-repeatability.md) | Not verifiable (economics) |

Method, queries and evidence-class summary: [verification.md](verification.md).
