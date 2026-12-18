# auto scraper (auto_scraper) - entity readiness audit

**Overall verdict: Partially functional**

| Result | Summary |
|---|---|
| Technical support | Partially functional. The one-scraper loop is source-wired end to end: profile, scale- and cash-gated purchase, rule binding, powered Night execution, a real manure transfer from the herd pool into storage with a balanced mass ledger, condition wear, service, power gating, observation, NAV and resale. Two High defects sit on the public surface: `set_automation` does not export `assetId` (the engine's own exact-binding recovery) and `report_grid_outage` does not export its required `days` argument. No runtime probe was performed. |
| Economic viability | Not established. No fixed-seed season was run. Source-derived arithmetic on published constants gives about 1,280,250c/yr of recurring cash cost (annual maintenance 240,000 + still-required hands 164,250 + wear-driven service 876,000) against at most 492,750c/yr of capacity value at the published 1,800c/h direct-labour rate, after 4,000,000c of capital. |

One automation asset: `auto_scraper` (Auto scraper): 4,000,000c capital, 240,000c/yr maintenance, 2 kW, 1 h/day saved, 0.25 h/day still required, 60-head minimum, rule `overnight_work_continuation`. Manure storage is in scope only because it is where the scraper moves manure.

## Audit basis

- **Source-first.** Every claim below is re-derived from current `src/` and the current design docs before any earlier audit pack was consulted. The earlier pack in this folder is treated as **historical** evidence only.
- **Fixed context recorded for a future replay:** seed `auto-scraper-audit-01`, ruleset `realism_v1` (the only ruleset), opening scenario `standard` (canonical opening), horizon 365 days / 1,460 ticks.
- **No runtime probe.** No `bun test`, no full check chain, no live model provider and no fixed-seed 365-day run were executed. Runtime success is never claimed. The fixed context above was declared, not run.
- Evidence classes used: **source-verified**, **committed-artifact**, **runtime-probed** (none in this pack), **historical**.

## Stage index

| # | Stage document | Stage verdict |
|---|---|---|
| 1 | [Identity and profile](01-identity-profile.md) | Fully functional |
| 2 | [Purchase and scale gate](02-purchase-scale-gate.md) | Partially functional |
| 3 | [Rule setup and enabling tools](03-rule-setup-enabling.md) | Partially functional |
| 4 | [Night execution and the advisory trap](04-night-execution.md) | Partially functional |
| 5 | [Effect on persisted state](05-persisted-effect.md) | Fully functional |
| 6 | [Condition decay and service](06-condition-service.md) | Fully functional |
| 7 | [Power and load](07-power-load.md) | Partially functional |
| 8 | [Interaction with the enterprise it serves](08-enterprise-interaction.md) | Partially functional |
| 9 | [Observation and alerts](09-observation-alerts.md) | Partially functional |
| 10 | [NAV, resale and repeatability](10-nav-resale.md) | Partially functional |
| 11 | [Failure modes and recovery](11-failure-recovery.md) | Partially functional |
| 12 | [Profit, invariants and repeatability](12-profit-repeatability.md) | Not verifiable |

## Companion documents

- [findings-and-fixes.md](findings-and-fixes.md) - ranked findings (AS-F01..AS-F16) with exact fixes and paired positive/negative regression scenarios.
- [verification.md](verification.md) - evidence classes, declared seed/ruleset/opening/horizon, sources inspected, probes and limits.
