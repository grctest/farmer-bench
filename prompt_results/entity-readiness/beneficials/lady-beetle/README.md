# Entity readiness — Lady beetle (`lady_beetle`)

Re-run against current `src/` and `lat.md/`. Evidence: **source-verified**, **committed-artifact**, **runtime-probed** (none authorized), **historical** (stale claims only in resolved section).

## Verdict

**Partially functional.** The biological control is simulated end to end: profile, per-acre priced release, six-release cap, live suppression into harvest quality, deterministic expiry, observation and settlement are present. Four Low gaps remain: B-F1 (flat "1,800¢" in the prompt vs per-acre engine price, though disclosed in the catalog), B-F2 (release tool cannot select an explicit input lot), B-F3 (`MIN_SUPPRESSION` private), B-F4 (`lat.md` names the scouting helper as the settlement helper). The stale "dead live path / `beneficialFieldFactor` only read-only" claim does **not** reproduce.

- **Technical support:** supported with four Low gaps.
- **Economic viability:** **not verifiable** from source alone (1,800¢/ acre charge, 30-day window; no authorized fixed-seed run).

## Persona and evidence frame

- Seed `'farmbench'` default; horizon 365 days / 1 crop year; second season described, not re-run.
- Opening: soybean field with `soybean_aphid` pressure, cash ≥ 1,800¢/acre.
- Ruleset: release chosen instead of a spray; ruleset default. Runtime **not re-probed**.

## Stage index

| Stage | Document | Gate result |
| --- | --- | --- |
| 1 Identity and profile | [stage-01](stage-01-identity-and-profile.md) | Pass with gap B-F3 |
| 2 Release action and cost | [stage-02](stage-02-release-action-and-cost.md) | Pass with gaps B-F1, B-F2 |
| 3 Suppression math and live seam | [stage-03](stage-03-suppression-math-and-live-seam.md) | Pass with gap B-F4 |
| 4 Pest interaction | [stage-04](stage-04-pest-interaction.md) | Pass |
| 5 Expiry and repeatability | [stage-05](stage-05-expiry-and-repeatability.md) | Pass |
| 6 Observation and alerts | [stage-06](stage-06-observation-and-alerts.md) | Pass |
| 7 Failure modes and recovery | [stage-07](stage-07-failure-modes-and-recovery.md) | Pass |
| 8 Profit, invariants, repeatability | [stage-08](stage-08-profit-invariants-and-repeatability.md) | Technical pass; economics not verifiable |
| Findings | [findings-and-fixes](findings-and-fixes.md) | 4 current, 4 resolved |
| Verification | [verification](verification.md) | — |

## Current findings at a glance

| ID | Severity | Title |
| --- | --- | --- |
| B-F1 | Medium | Published 1,800¢ price is per-acre, not a flat release cost |
| B-F2 | Low | Public release tool cannot select a specific input lot |
| B-F3 | Low | `MIN_SUPPRESSION` floor not exported |
| B-F4 | Low | `lat.md` names the scouting helper as the settlement helper |

Resolved: stale "beneficialFieldFactor read-only / dead live path" claim; empty-schema claim; hidden-release claim; remediation history. See `findings-and-fixes.md`.
