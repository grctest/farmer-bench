# generator auto-transfer (`generator_auto_transfer`) - entity readiness audit

**Overall verdict: Partially functional**

| Result | Summary |
|---|---|
| Technical support | Partially functional. The profile, purchase, `installGenerator(20 kW, 200 L)`, `generatorUsable`/`powerAvailable` transfer seam, outage fuel burn, reserve alert, condition/service and resale are source-wired, but the provider schema for `report_grid_outage` hides its required `days` argument, the `security` rule cannot bind through the exported `set_automation` schema, and selling the switch clears the whole shared power record (including an unrelated `generator` infrastructure asset). |
| Economic viability | Not viable on source arithmetic. 2,800,000¢ capital, 160,000¢/yr maintenance (charged on day-1 Night) and 0.1 h/day × 1,800¢ = 65,700¢/yr labour buy 20 kW / 200 L of backup - the same 20 kW and `autoTransfer` the 100,000¢ `generator` infrastructure asset installs - to avoid a few paused automation nights in a ~3-4 outage-night year. Not runtime-probed. |

This pack audits one automation asset: `generator_auto_transfer` (label "Generator with automatic transfer": 2,800,000¢ capital, 160,000¢/yr maintenance, 0 kW automation load, 20 kW generation, 200 L fuel reserve, 0 h/day saved, 0.1 h/day still required, minimum scale 0 acres on an acres basis, rule kind `security`). It is distinct from the `generator` infrastructure asset, which is audited only where the two share `PowerState`.

**No runtime probe was performed.** This is a source-first audit: no `bun test`, no check chain, no live model provider and no dispatcher probe. Runtime behaviour is marked *not re-probed*; a source-only audit can establish a defect or an impossibility but never claims a dispatcher path succeeds.

## Fixed audit scenario (recorded, not executed)

- **Seed:** `gat-audit-2026` (fixed for this audit).
- **Ruleset:** `realism_v1` (`src/farmbench/engine/run-config.ts#resolveRunConfig`).
- **Opening scenario:** standard `buildStartingState(catalog)` - year 0, day 1, morning, cash 10,000,000¢, no power seam and no automation assets.
- **Horizon:** 365 crop days / 1,460 ticks, four phases per day.

## Stage index

| # | Stage document | Stage verdict |
|---|---|---|
| 1 | [Identity and profile](01-identity-profile.md) | Fully functional |
| 2 | [Purchase and scale gate](02-purchase-scale-gate.md) | Partially functional |
| 3 | [Rule setup and enabling tools](03-rule-setup-enabling.md) | Partially functional |
| 4 | [Night execution and the advisory trap](04-night-execution.md) | Partially functional |
| 5 | [Effect on persisted state](05-persisted-effect.md) | Fully functional |
| 6 | [Condition decay and service](06-condition-service.md) | Partially functional |
| 7 | [Power and load](07-power-load.md) | Partially functional |
| 8 | [Interaction with the enterprise it serves](08-enterprise-interaction.md) | Partially functional |
| 9 | [Observation and alerts](09-observation-alerts.md) | Partially functional |
| 10 | [NAV, resale and repeatability](10-nav-resale.md) | Partially functional |
| 11 | [Failure modes and recovery](11-failure-recovery.md) | Partially functional |
| 12 | [Profit, invariants and repeatability](12-profit-repeatability.md) | Partially functional |

## Companion documents

- [findings-and-fixes.md](findings-and-fixes.md) - 17 ranked findings with exact fixes and paired regression scenarios.
- [verification.md](verification.md) - evidence classes, inspected sources, probes and limits.

## Evidence classes

Every material claim is labelled **source-verified** (read from current `src/`), **committed-artifact** (checked-in artifact or catalog), **runtime-probed** (from an executed run - none in this pack) or **historical** (earlier audit or changelog statement).
