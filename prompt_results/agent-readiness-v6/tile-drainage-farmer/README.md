# Tile-drainage farmer — agent readiness v6 (current-source snapshot)

**Overall verdict: Partially functional.** Technical support is partial (2 Medium); economic viability is not verifiable from source.

The assigned prompt, non-test `lat.md/` design/implementation-map docs, `README.md` and `CHANGELOG.md` were read, then all claims were re-derived from current source. No `bun test`, full check chain, script, CLI, fixed-seed dispatcher probe or live provider was run. Evidence labels are **source-verified**, **committed-artifact** and **historical**; no **runtime-probed** claim.

## Recorded persona context (intent, not executed)

Seed 1 (prompt example), ruleset `standard`, canonical opening with field-work/water/operations domains, 365-day horizon. No run performed.

## Technical support (source-verified)

`install_tile` validates caller design against published `TILE_DESIGN_BOUNDS`, checks frozen ground/cash, posts catalog-derived cost and persists drainage state. `manage_water_ops action=outlet|block|unblock` changes effective drainage and soil water through the live agronomy path; storm blowouts create notices and repair work, and `repair_tile` posts an engine-derived cost. `drainageNightEffects` has a live Night caller. Remaining gaps: the auto-queued blowout repair order is unbound with no activation alias, and no drainage workable-days/profit counterfactual exists.

**Now fixed since the prior deliverable:** L-63-1 — `observe-views.ts#projectFieldBlocks` now populates `tileInstalled`, `tileBlowout`, `tileConditionPct`, `effectiveDrainageMmPerDay`, `outletBlocked` and `outletControl` from `field.drainage`, so `buildObservation` no longer declares empty drainage fields. Prior TD-01 (unbounded design) and TD-03 (dead Night helpers) remain closed.

## Economic viability (not verifiable from source)

No fixed-seed 365-day persona run was executed. Installation/repair cash, workable days, yield, sale gates, capital and NAV were traced but not measured; the published reference baseline is a committed artifact and is unprofitable on seed 1.

## Stage documents

| # | Stage | Document | Verdict |
|---|---|---|---|
| 1 | Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Fully functional |
| 2 | Installation | [stage-2-installation.md](stage-2-installation.md) | Fully functional |
| 3 | Operation | [stage-3-operation.md](stage-3-operation.md) | Fully functional |
| 4 | Failure | [stage-4-failure.md](stage-4-failure.md) | Partially functional |
| 5 | Infrastructure | [stage-5-infrastructure.md](stage-5-infrastructure.md) | Fully functional |
| 6 | Field payoff | [stage-6-field-payoff.md](stage-6-field-payoff.md) | Partially functional |
| 7 | Profit | [stage-7-profit.md](stage-7-profit.md) | Not verifiable |

## Severity counts

Critical 0; High 0; Medium 2; Low 0. Total open findings: 2.

## Top open issues

- **M-63-1 (Medium):** storm repair order is created unbound with no `repair_tile` activation alias; the direct tool is the only actionable path.
- **M-63-2 (Medium):** no drainage workable-days/profit counterfactual; persona economics unmeasured.

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).
