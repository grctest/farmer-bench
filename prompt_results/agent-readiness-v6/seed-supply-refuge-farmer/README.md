# Seed-supply and refuge farmer — agent readiness v6 (current-source snapshot)

**Overall verdict: Partially functional.** Technical support is partial; economic viability is not verifiable from source.

The assigned prompt, non-test `lat.md/` design/implementation-map docs, `README.md` and `CHANGELOG.md` were read, then all claims were re-derived from current source. No `bun test`, full check chain, script, CLI, fixed-seed dispatcher probe or live provider was run. Evidence labels are **source-verified**, **committed-artifact** and **historical**; no **runtime-probed** claim.

## Recorded persona context (intent, not executed)

Seed 1 (prompt example), ruleset `standard`, canonical opening scenario with the inputs/planting/work-order domains, 365-day horizon. No run was performed.

## Technical support (source-verified)

`order_input`, `cancel_input_order`, supplier/partial-fill pricing, deposits, refunds and next-morning delivery are live. Planting now gates on persisted seed inventory and consumes a lot exactly once when the work order binds; caller-supplied stock overrides are explicitly ignored. Three persona-critical gaps remain: supply shocks are created only under `realism_v1`, no specialty programme publishes a refuge document so the refuge gate cannot activate, and no planting-side refuge verification exists despite a notice that claims one.

## Economic viability (not verifiable from source)

No fixed-seed 365-day persona run was executed. Prepaid totals, deposits, fills, planting completion, harvest, sale gates and NAV were traced but not measured; the published reference baseline is a committed artifact and seed 1 is unprofitable.

## Stage documents

| # | Stage | Document | Verdict |
|---|---|---|---|
| 1 | Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Partially functional |
| 2 | Ordering | [stage-2-ordering.md](stage-2-ordering.md) | Partially functional |
| 3 | Refuge | [stage-3-refuge.md](stage-3-refuge.md) | Not functional (gate unreachable) |
| 4 | Shocks | [stage-4-shocks.md](stage-4-shocks.md) | Not functional in standard ruleset |
| 5 | Caps | [stage-5-caps.md](stage-5-caps.md) | Partially functional |
| 6 | Stewardship | [stage-6-stewardship.md](stage-6-stewardship.md) | Partially functional |
| 7 | Profit | [stage-7-profit.md](stage-7-profit.md) | Not verifiable |

## Severity counts

Critical 0; High 0; Medium 3; Low 1. Prior SS-01 (no planting seed gate) and SS-04 (caller stock override) are **closed** in current source.

## Top open issues

- **M-64-1 (Medium):** `supplyShocks` is created only for `realism_v1`; standard runs see no seed shock/strike/rationing.
- **M-64-2 (Medium):** no `SPECIALTY_PROGRAMME_TERMS` document contains `refuge`, so `refugeRequirementForSeedProduct` always returns no requirement.
- **M-64-3 (Medium):** a shortfall notice claims a "planting-side block" that no planting registration implements.
- **L-64-4 (Low):** no seed-security counterfactual.

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).
