# egg_collector — FarmBench individual-entity readiness audit

Re-derived from current source on 2026-12-28 for `prompts/plan-prompt/automation-07-egg-collector.md`.

## Overall verdict

**Partially functional**

- **Technical support: supported.** The single `egg_collector` asset is registered, scale-gated, purchasable, rule-bindable, executes a real Night effect that removes accrued eggs from persisted layer herds and adds a real inventory lot, decays condition, services, is power-gated, is observed, settles once in cash/ledger/NAV, and is invariant-checked. Every stage below traces to live source.
- **Economic viability: not viable in a 365-day season.** A nightly-running collector pays for ~365 condition points of service (≈730,000¢/yr at the published 2,000¢/point), plus 200,000¢/yr annual maintenance and 328,500¢/yr labour upkeep (0.5 h/day at 1,800¢/h) ≈ 1,258,500¢/yr, while the egg value (≈1,654,000¢/yr for 200 layers at 0.85 eggs/head/day × 320¢/dozen) is earned by manually collecting without the asset. The 3,200,000¢ capital does not pay back inside the year.

No runtime probe was performed; every material claim is `source-verified` (or committed-artifact for the committed unit tests cited where needed). The prior pass was an anchor-only checker; this report re-derives the full operational loop.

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

