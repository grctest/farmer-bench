# extension bulletin — individual-entity readiness audit

Audit target: the single `extension_bulletin` free advice source (accuracy 0.78, bias 0.02, 3-day lag, 0.25 owner-hours, 0¢). The question is whether this one zero-cash source is simulated end to end: published profile, real owner-hours and lag, seeded noisy advice, persistence and observation.

## Verdicts

| Scope | Verdict |
|---|---|
| Overall | **Partially functional** |
| Technical support | **Partially functional** |
| Economic viability | **Not verifiable** |

The published profile, zero-cash access, real owner-hour charge, integer-day lag, seeded bounded observation, no-conflict flag, persistence, staleness and idempotency are all source-verified. A `price` read can move a spot quote inside the 100 bps cap. The remaining gaps are disclosure/economics: the usable window is not published as a separate clock, the error band originates in a fixed table, and no fixed-seed run measures whether the owner-hours buy any value.

## Evidence policy and persona record

Evidence classes: source-verified = direct read of current src/ symbol; committed-artifact = dated repository artifact; historical = prior audit; runtime-probed = only if a fixed-seed dispatcher probe was actually run (none were run here). All claims below are source-verified unless marked otherwise.

Persona record: ruleset `standard`; opening scenario `createRun` / `scripted_farm_year`; horizon 365 days / 1,460 ticks (winter wheat requires a 730-day horizon to reach its year_offset=1 harvest). Seeds 1-3 are referenced only via the committed baseline artifact and are not treated as proof of entity viability. No fixed-seed dispatcher probe, `bun test`, check chain, or live model provider was run; runtime behavior is NOT re-probed.

## Stage index

| Stage | File | Verdict |
|---|---|---|
| 1. Identity and published profile | [stage-01-identity-profile.md](stage-01-identity-profile.md) | Fully functional |
| 5. Zero-fee access and real cost | [stage-02-zero-fee-real-cost.md](stage-02-zero-fee-real-cost.md) | Fully functional |
| 7. Advice generation and error band | [stage-03-advice-error-band.md](stage-03-advice-error-band.md) | Partially functional |
| 4. Lag and decision value | [stage-04-lag-decision-value.md](stage-04-lag-decision-value.md) | Partially functional |
| 11. Conflict and disclosure | [stage-05-conflict-disclosure.md](stage-05-conflict-disclosure.md) | Fully functional |
| 3. Observation and persistence | [stage-06-observation-persistence.md](stage-06-observation-persistence.md) | Partially functional |
| 8. Failure modes and recovery | [stage-07-failure-recovery.md](stage-07-failure-recovery.md) | Fully functional |
| 12. Profit, invariants and repeatability | [stage-08-profit-invariants-repeatability.md](stage-08-profit-invariants-repeatability.md) | Not verifiable |

## Cross-cutting documents

- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings with exact symbol fixes and positive/negative regressions.
- [verification.md](verification.md) — gate coverage, symbols opened, and what was not verified.

## Finding counts

Critical 0 · High 0 · Medium 3 · Low 1 (4 total).

## Scope guardrails observed

Scope kept to this one advice source. Crops, markets and paid subscriptions are audited only where a read depends on them. No source, test, catalog, config, `lat.md/` or sibling folder was modified.
