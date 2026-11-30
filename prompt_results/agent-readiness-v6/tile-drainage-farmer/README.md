# Tile-drainage farmer — agent readiness v6 (current-source re-audit)

Re-audited 2026-11-29 against current `src/` and `lat.md/`. Every claimed gap was re-derived from source; no source, test, config, prompt, golden artifact or `lat.md/` file was modified.

**Overall verdict: Partially functional.** Technical support is partial (2 Medium); economic viability is not verifiable from source.

## Recorded persona context (intent, not executed)

Seed 1 (prompt example), ruleset `standard`, canonical opening with field-work/water/infrastructure/observability domains, 365-day horizon. No fixed-seed dispatcher probe was authorized, so runtime behavior is **not re-probed**. The committed scripted-year baseline is dated **committed-artifact** evidence and seed 1 is unprofitable; it is not this persona's margin.

## Technical support (source-verified)

`install_tile` validates caller design against published `TILE_DESIGN_BOUNDS`, checks frozen ground/cash, posts catalog-derived cost and persists drainage state. `manage_water_ops action=outlet|block|unblock` changes effective drainage and soil water through the live agronomy path; storm blowouts create notices and a repair work order, and `repair_tile` posts an engine-derived cost. `drainageNightEffects` has a live Night caller, and `observe-views.ts#projectFieldBlocks` populates drainage fields so `buildObservation` no longer declares them empty (prior L-63-1 closed). Two gaps remain: the auto-queued blowout repair work order is created unbound (agent must supply machine+operator via `activate_work_order`, or call `repair_tile` directly) and suppresses further blowout rolls while drainage stays throttled; and no drainage workable-days/profit counterfactual exists.

## Economic viability (not verifiable from source)

No fixed-seed 365-day persona run was executed. Installation/repair cash, workable days, yield, sale gates, capital and NAV were traced but not measured; the published reference baseline is a committed artifact.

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

- **M-63-1 (Medium):** storm blowout auto-creates an unbound repair work order with no `repair_tile` activation alias; the pending order suppresses further rolls while drainage is throttled.
- **M-63-2 (Medium):** no drainage workable-days/profit counterfactual; persona economics unmeasured.

## Now-fixed items (verified closed in current source)

- **L-63-1:** `observe-views.ts#projectFieldBlocks` (lines 1586-1602) populates `tileInstalled`, `tileBlowout`, `tileConditionPct`, `effectiveDrainageMmPerDay`, `outletBlocked` and `outletControl` from `field.drainage`.
- **TD-01:** `install_tile` validates against `TILE_DESIGN_BOUNDS`.
- **TD-03:** `drainageNightEffects` is called from `automation.ts#runNightAutomations`.

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).

## Renewal (current source, 2026-11-30)

**Current verdict: Partially functional.** Re-audited against current `src/farmbench` (post-remediation working tree); earlier dates/commit metadata above are **historical** and prior status was never inherited.

**Core gaps (current):** Open findings: Medium 1. Resolved since prior audit: M-63-1.

Runtime behavior was not re-probed; economic viability is not verifiable from source alone. Resolved findings and their exact closing symbols are listed in `findings-and-fixes.md`; the stage verdicts in the index above were renewed against current `src/`.
