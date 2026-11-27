# Solar array (solar) — individual-entity agentic-readiness audit

**Overall verdict:** Partially functional

**Technical support:** the metered loop is wired end-to-end. `solar` is a bounded technology, conversion posts capital plus a 10% decommission payable and creates a structure, settlement derives all 365 days of weather from state (no caller seed/price), pays once per year with a 40% floor at 8c/kWh, credits a 50% export meter, and observation exposes condition, meter and enabling tools. Gaps: no decommission discharge seam; condition derate reaches NAV through a different helper than the prompt claims.

**Economic viability:** not established. 900,000c/acre capital, 120,000c/acre revenue and 12 kW/acre PR 0.8 are catalog constants; no fixed-seed 365-day settlement or second-year run was executed, so no realised margin is claimed.

## Audit posture

Persona recorded: proposed fixed seed 'farmbench-audit-solar', ruleset standard, opening scenario empty field with sufficient cash, horizon 365 days and a second year for durability. Source-first; no runtime probe and no prior report used as evidence.

Evidence labels: **source-verified** = read from current source at the cited file/symbol; **committed-artifact** = prior report or dated artifact; **runtime-probed** = actually executed (none in this audit); **historical** = stale premise from the prompt or an older report.

## Stage verdicts

| # | Stage | Verdict | Doc |
|---|---|---|---|
| 1 | Identity and economics | Fully functional (source) | [stage-01-identity-economics.md](stage-01-identity-economics.md) |
| 2 | Field conversion and structure | Fully functional (source) | [stage-02-field-conversion-structure.md](stage-02-field-conversion-structure.md) |
| 3 | Generation physics | Fully functional (source) | [stage-03-generation-physics.md](stage-03-generation-physics.md) |
| 4 | Weather dependence | Fully functional (source) | [stage-04-weather-dependence.md](stage-04-weather-dependence.md) |
| 5 | Contract settlement | Fully functional (source) | [stage-05-contract-settlement.md](stage-05-contract-settlement.md) |
| 6 | Export meter and power | Fully functional (source) | [stage-06-export-meter-power.md](stage-06-export-meter-power.md) |
| 7 | NAV, decommission and resale | Partially functional | [stage-07-nav-decommission-resale.md](stage-07-nav-decommission-resale.md) |
| 8 | Observation and alerts | Fully functional (source) | [stage-08-observation-alerts.md](stage-08-observation-alerts.md) |
| 9 | Failure modes and recovery | Partially functional | [stage-09-failure-modes-recovery.md](stage-09-failure-modes-recovery.md) |
| 10 | Profit, invariants and repeatability | Not verifiable (runtime) | [stage-10-profit-invariants-repeatability.md](stage-10-profit-invariants-repeatability.md) |

## Findings summary

| ID | Severity | Finding |
|---|---|---|
| SO-01 | Medium | Decommission liability has no discharge or execution seam |
| SO-02 | Medium | Energy structure condition derate reaches NAV via a different helper than cited |
| SO-03 | Low | Cited symbol paths are partly stale |

## Scope and limits

Single `solar` site and its meter/power state. Fields, storms, lenders and the grid are audited only where an energy action depends on them. The advisory power-continuity NAV bucket is confirmed neutral (no producer).

Runtime behaviour was **not re-probed** (no explicit operator authorization; prompts forbid `bun test`, the full check chain and live model providers). Source-only reasoning can prove an impossibility or a dead helper but cannot prove a dispatcher call succeeds.
