# Seed-supply and refuge farmer — agent readiness v6 (current-source snapshot)

**Overall verdict: Partially functional.** Technical support is partial (3 Medium, 1 Low); economic viability is not verifiable from source.

The assigned prompt, non-test `lat.md/` design/implementation-map docs, `README.md` and `CHANGELOG.md` were read, then all claims were re-derived from current source. No `bun test`, full check chain, script, CLI, fixed-seed dispatcher probe or live provider was run. Evidence labels are **source-verified**, **committed-artifact** and **historical**; no **runtime-probed** claim.

## Recorded persona context (intent, not executed)

Seed 1 (prompt example), ruleset `standard`, canonical opening with inputs/planting/work-order domains, 365-day horizon. No run performed.

## Technical support (source-verified)

`order_input`, `cancel_input_order`, supplier/partial-fill pricing, deposits, refunds and next-morning delivery are live. Planting gates on persisted seed inventory and consumes a lot exactly once when the work order binds; caller-supplied stock overrides are ignored. Three persona-critical gaps remain: supply shocks are created only under `realism_v1`, no specialty programme document publishes a refuge requirement so the refuge gate cannot activate, and a shortfall notice claims a planting-side block no planting registration implements. Prior SS-01 (no planting seed gate) and SS-04 (caller stock override) remain closed.

## Economic viability (not verifiable from source)

No fixed-seed 365-day persona run was executed. Prepaid totals, deposits, fills, planting completion, harvest, sale gates and NAV were traced but not measured; the reference baseline is a committed artifact and seed 1 is unprofitable.

## Stage documents

| # | Stage | Document | Verdict |
|---|---|---|---|
| 1 | Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Partially functional |
| 2 | Ordering | [stage-2-ordering.md](stage-2-ordering.md) | Fully functional |
| 3 | Refuge | [stage-3-refuge.md](stage-3-refuge.md) | Not functional (gate unreachable) |
| 4 | Shocks | [stage-4-shocks.md](stage-4-shocks.md) | Not functional in standard ruleset |
| 5 | Caps | [stage-5-caps.md](stage-5-caps.md) | Fully functional |
| 6 | Stewardship | [stage-6-stewardship.md](stage-6-stewardship.md) | Partially functional |
| 7 | Profit | [stage-7-profit.md](stage-7-profit.md) | Not verifiable |

## Severity counts

Critical 0; High 0; Medium 3; Low 1. Total open findings: 4.

## Top open issues

- **M-64-1 (Medium):** `supplyShocks` created only for `realism_v1`; standard runs see no seed shock/strike/rationing.
- **M-64-2 (Medium):** no programme document carries `refuge`, so `refugeRequirementForSeedProduct` always returns undefined.
- **M-64-3 (Medium):** shortfall notice claims a "planting-side block" no planting registration implements.
- **L-64-4 (Low):** no seed-security counterfactual.

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).
