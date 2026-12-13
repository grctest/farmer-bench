# Gate (infrastructure asset) — agentic readiness audit

**Prompt:** `prompts/plan-prompt/infra-06-gate.md`
**Entity:** one `gate` infrastructure asset (due every 140 days).
**Evidence setup:** seed `42`, ruleset `realism_v1` (the only ruleset), opening scenario `standard` diversified farm, horizon 365 days (`yearIndex 0`, days 1–365).
**Evidence classes:** source-verified = read from current `src/`; committed-artifact = a checked-in test/reference file (never re-executed); runtime-probed = none.
**Runtime:** **not re-probed.** No dispatcher probe was authorized in this unattended batch, so no path success/failure, no 365-day run and no profitability figure is claimed.

## Overall verdict

**Partially functional.**

- **Technical support: Partially functional.** One `gate` asset kind is registered, priced, inspectable, failable, repairable, storm/flood-damaged, observable, invariant-checked and NAV-priced, and its failure really raises realized theft loss (the only live service consequence). Material defects: the overdue-day clock ignores the inspection day and adds a full year after any prior-year inspection (H-01); storm damage is stamped by catalog event id, so each event family charges a gate only once per run (H-02); registration does not enforce the 100-asset bound or a real field id (M-01); the general field service derate it writes is never read (M-02); a completed `construct` order does not itself restore the asset (M-03).
- **Economic result: Not verifiable.** No fixed-seed entity-level economics evidence exists. Source arithmetic: registration costs 100,000c (NAV-neutral: cash down, structures bucket up), repair 15,000c, and the only quantified benefit is the theft-exposure uplift (`gate` +0.2 on a 0.7 failure floor, i.e. ×1.06) plus pasture access. An annual theft expected loss of ~125c at the low severity band cannot repay a 15,000c repair; profitability is not established.

## Findings summary

| Severity | Count |
| --- | --- |
| Critical | 0 |
| High | 2 |
| Medium | 3 |
| Low | 4 |

See [findings-and-fixes.md](findings-and-fixes.md).

## Stage index

| Stage | Document | Result |
| --- | --- | --- |
| 1 Identity/registration/discovery | [stage-01-identity-registration-discovery.md](stage-01-identity-registration-discovery.md) | Functional; capacity/field guard weak (M-01) |
| 2 Inspection & condition decay | [stage-02-inspection-condition-decay.md](stage-02-inspection-condition-decay.md) | Partially functional (H-01, L-01) |
| 3 Night failure & notices | [stage-03-night-failure-notices.md](stage-03-night-failure-notices.md) | Functional (risk inherits H-01) |
| 4 Field blocking & work gating | [stage-04-field-blocking-work-gating.md](stage-04-field-blocking-work-gating.md) | Partially functional (M-02) |
| 5 Build/repair/condition restoration | [stage-05-build-repair-condition.md](stage-05-build-repair-condition.md) | Partially functional (M-03) |
| 6 Enterprise interaction | [stage-06-enterprise-interaction.md](stage-06-enterprise-interaction.md) | Partially functional (M-02; theft is live) |
| 7 Storm/flood/weather damage | [stage-07-storm-flood-weather.md](stage-07-storm-flood-weather.md) | Partially functional (H-02; L-02) |
| 8 Observation & alerts | [stage-08-observation-alerts.md](stage-08-observation-alerts.md) | Functional |
| 9 NAV/write-down/scoring | [stage-09-nav-write-down-scoring.md](stage-09-nav-write-down-scoring.md) | Functional |
| 10 Failure modes & recovery | [stage-10-failure-modes-recovery.md](stage-10-failure-modes-recovery.md) | Partially functional (M-01, H-01) |
| 11 Profit, invariants & repeatability | [stage-11-profit-invariants-repeatability.md](stage-11-profit-invariants-repeatability.md) | Not verifiable (economics) |

Method, queries and evidence-class summary: [verification.md](verification.md).
