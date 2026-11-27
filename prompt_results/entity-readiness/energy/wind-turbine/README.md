# Wind turbine site (wind) — individual-entity agentic-readiness audit

**Overall verdict:** Partially functional

**Technical support:** the wind site is wired as a distinct technology with its own 6 kW/acre PR 0.35 profile, annual `capacityKw * performanceRatio * 8760 * windMultiplier` generation, the same 40%/8c/50% settlement and export meter, and the same idempotency and invariant bounds. `energyKwhForDay` (solar) is not used for wind. Gaps: decommission has no discharge seam and the published regime wind multipliers are applied indirectly through daily wind speed.

**Economic viability:** not established. 1,400,000c/acre capital and 160,000c/acre revenue are catalog constants; no fixed-seed season or second-year run was executed, so no realised margin is claimed.

## Audit posture

Persona recorded: proposed fixed seed 'farmbench-audit-wind', ruleset standard, empty field with sufficient cash, horizon 365 days plus a second year. Source-first; no runtime probe; no prior report used as evidence.

Evidence labels: **source-verified** = read from current source at the cited file/symbol; **committed-artifact** = prior report or dated artifact; **runtime-probed** = actually executed (none in this audit); **historical** = stale premise from the prompt or an older report.

## Stage verdicts

| # | Stage | Verdict | Doc |
|---|---|---|---|
| 1 | Identity and economics | Fully functional (source) | [stage-01-identity-economics.md](stage-01-identity-economics.md) |
| 2 | Field conversion and structure | Fully functional (source) | [stage-02-field-conversion-structure.md](stage-02-field-conversion-structure.md) |
| 3 | Generation physics | Fully functional (source) | [stage-03-generation-physics.md](stage-03-generation-physics.md) |
| 4 | Weather dependence | Partially functional | [stage-04-weather-dependence.md](stage-04-weather-dependence.md) |
| 5 | Contract settlement | Fully functional (source) | [stage-05-contract-settlement.md](stage-05-contract-settlement.md) |
| 6 | Export meter and power | Fully functional (source) | [stage-06-export-meter-power.md](stage-06-export-meter-power.md) |
| 7 | NAV, decommission and resale | Partially functional | [stage-07-nav-decommission-resale.md](stage-07-nav-decommission-resale.md) |
| 8 | Observation and alerts | Fully functional (source) | [stage-08-observation-alerts.md](stage-08-observation-alerts.md) |
| 9 | Failure modes and recovery | Partially functional | [stage-09-failure-modes-recovery.md](stage-09-failure-modes-recovery.md) |
| 10 | Profit, invariants and repeatability | Not verifiable (runtime) | [stage-10-profit-invariants-repeatability.md](stage-10-profit-invariants-repeatability.md) |

## Findings summary

| ID | Severity | Finding |
|---|---|---|
| WI-01 | Medium | Decommission liability has no discharge or execution seam |
| WI-02 | Medium | Published regime wind multipliers reach settlement only indirectly |
| WI-03 | Low | Cited symbol paths are partly stale |

## Scope and limits

Single `wind` site and its meter/power state. Fields, storms, lenders and the grid are audited only where an energy action depends on them; the advisory power-continuity bucket is confirmed neutral.

Runtime behaviour was **not re-probed** (no explicit operator authorization; prompts forbid `bun test`, the full check chain and live model providers). Source-only reasoning can prove an impossibility or a dead helper but cannot prove a dispatcher call succeeds.
