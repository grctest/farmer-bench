# Seed-supply and refuge farmer — agent readiness v6 (current-source re-audit)

Re-audited 2026-11-29 against current `src/` and `lat.md/`. Every claimed gap was re-derived from source; no source, test, config, prompt, golden artifact or `lat.md/` file was modified.

**Overall verdict: Partially functional.** Technical support is partial (3 Medium, 1 Low); economic viability is not verifiable from source.

## Recorded persona context (intent, not executed)

Seed 1 (prompt example), ruleset `standard`, canonical opening with inputs/planting/work-order domains, 365-day horizon. No fixed-seed dispatcher probe was authorized, so runtime behavior is **not re-probed**. The committed scripted-year baseline is dated **committed-artifact** evidence and seed 1 is unprofitable.

## Technical support (source-verified)

`order_input`, `cancel_input_order`, supplier/partial-fill pricing, deposits, refunds and next-morning delivery are live. Planting gates on persisted seed inventory and consumes a lot exactly once when the work order binds (`registry-work-order-planting.ts:1254-1265`), and caller-supplied stock overrides are ignored (SS-01/SS-04 closed). Three persona-critical gaps remain: supply shocks are created only for `realism_v1` (`systems.ts:87-101`) so standard runs never see seed shock/strike/rationing; no `SPECIALTY_PROGRAMME_TERMS.documents` list carries a `refuge` document so `refugeRequirementForSeedProduct` always returns undefined and the order-time gate cannot activate; and the `SEED_REFUGE_SHORTFALL` notice claims a planting-side block that no planting registration implements.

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

## Now-fixed items (verified closed in current source)

- **SS-01:** planting calls `requireSeedInventoryForPlantOrder` and `consumeSeedInventoryForPlantOrder` (`registry-work-order-planting.ts:1254-1265`).
- **SS-04:** `supplierOrderFill` ignores caller-supplied stock positions.

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).

## Renewal (current source, 2026-11-30)

**Current verdict: Partially functional.** Re-audited against current `src/farmbench` (post-remediation working tree); earlier dates/commit metadata above are **historical** and prior status was never inherited.

**Core gaps (current):** Open findings: Medium 2, Low 1. Resolved since prior audit: M-64-1.

Runtime behavior was not re-probed; economic viability is not verifiable from source alone. Resolved findings and their exact closing symbols are listed in `findings-and-fixes.md`; the stage verdicts in the index above were renewed against current `src/`.
