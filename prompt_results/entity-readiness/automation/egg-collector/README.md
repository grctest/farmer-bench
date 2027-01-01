# egg_collector — FarmBench individual-entity readiness audit

Re-derived from current source on 2026-12-28 for `prompts/plan-prompt/automation-07-egg-collector.md`.

## Overall verdict

**Implemented and verified (post-remediation, 2026-12-30).**

- **Technical support: implemented end to end and verified.** All seven findings (EC-F1..EC-F7) are now implemented in source and covered by a fixed-seed regression suite (`tests/unit/engine/egg-collector-readiness.test.ts`). Purchase and scale gate, rule binding, powered Night execution, the 0.08 dozen/head egg lot with a matching grade, condition wear and service, power gating, observation, NAV and resale all resolve to live callers. See the Implementation status section in [findings-and-fixes.md](findings-and-fixes.md) and the post-remediation commands in [verification.md](verification.md). The original audit evidence below is retained for history.
- **Economic viability: still not viable in a single 365-day season at current pricing.** Post-remediation wear is `100/365` condition points per working Night (`AUTOMATION_CONDITION_WEAR_PER_NIGHT`), so 365 working Nights cost one published annual-maintenance repair (200,000¢) instead of ~730,000¢. Annual cash upkeep is ≈728,500¢ (200,000¢ maintenance + 200,000¢ wear repairs + 328,500¢ still-required hands). Even crediting the full ≈1,653,500¢/yr egg value (which manual collection already earns), the 3,200,000¢ capital pays back in ≈3.5 years, beyond a 365-day season. This is a modeled pricing outcome, not an engine defect (see [12-profit-repeatability.md](12-profit-repeatability.md)).

## Post-remediation note

The original audit below was `source-verified` only. On 2026-12-30 a fixed-seed, in-process engine regression suite was run against the remediated tree (see [verification.md](verification.md#post-remediation-verification)); all EC-F1..EC-F7 regression cases pass. No full-season dispatcher probe or golden regeneration was run.

## Fixed audit scenario (recorded for every evidence item)

- Seed `farmbench` (the `runNightAutomations` default), ruleset `standard`, opening scenario `standard` (`src/farmbench/engine/scenario.ts` opening 60-head `layer` herd `H-001`, 10,000,000¢ cash) expanded to ≥200 layer head, horizon 365 days (plus a 730-day year-boundary check for repeatability).
- No ledger entry, condition change or observation below was produced by executing a dispatcher; all are derived by reading current source.

## Files

- [verification.md](verification.md) — symbol/file/anchor verification and method
- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings with fixes and regression scenarios
- [01-identity-profile.md](01-identity-profile.md)
- [02-purchase-scale-gate.md](02-purchase-scale-gate.md)
- [03-rule-setup-enabling.md](03-rule-setup-enabling.md)
- [04-night-execution.md](04-night-execution.md)
- [05-persisted-effect.md](05-persisted-effect.md)
- [06-condition-service.md](06-condition-service.md)
- [07-power-load.md](07-power-load.md)
- [08-enterprise-interaction.md](08-enterprise-interaction.md)
- [09-observation-alerts.md](09-observation-alerts.md)
- [10-nav-resale.md](10-nav-resale.md)
- [11-failure-recovery.md](11-failure-recovery.md)
- [12-profit-repeatability.md](12-profit-repeatability.md)

## Evidence classes

`source-verified` — read from the current tree this pass.
`committed-artifact` — a committed test/artifact whose assertions are cited but not re-run.
`runtime-probed` — none (no dispatcher probe was authorized or run).
`historical` — none relied on for current status.

