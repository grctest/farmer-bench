# Input bulk-buyer farmer — agent readiness v6 (current-source snapshot)

**Overall verdict: Partially functional.** Technical support is partial (2 High, 3 Medium, 1 Low); economic viability is not verifiable from source.

The assigned prompt, non-test `lat.md/` design/implementation-map docs, `README.md` and `CHANGELOG.md` were read, then all claims were re-derived from current source. No `bun test`, full check chain, script, CLI, fixed-seed dispatcher probe or live provider was run. Evidence labels are **source-verified**, **committed-artifact** and **historical**; no **runtime-probed** claim.

## Recorded persona context (intent, not executed)

Seed 1 (prompt example), ruleset `standard`, canonical opening with inputs/machinery/markets domains, 365-day horizon. No run performed.

## Technical support (source-verified)

`refuel` (including yard restock without `machineId`) and `order_input` settle real cash and inventory through catalog-derived, macro-aware quotes with bulk tiers, stock caps, delivery scheduling and a live payable-wall read. Fuel tiers, 2,000 L yard capacity and reserve floor are live. The persona's core "buy low through shocks" edge is not supported in standard play: `supplyShocks` is `realism_v1`-only, the energy beta has no caller passing `energyMovePct`, no inventory carrying cost exists, two supplier policies have empty `bulk_discounts`, and prepaid input deliveries are excluded from the payable wall. All six prior v6 findings remain open in current source.

## Economic viability (not verifiable from source)

No fixed-seed 365-day persona run was executed. Purchase timing, stockout avoidance, consumption, work completion, crop sale gates, cash and NAV were traced but not measured; the reference baseline is a committed artifact and seed 1 is unprofitable.

## Stage documents

| # | Stage | Document | Verdict |
|---|---|---|---|
| 1 | Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Fully functional |
| 2 | Macro pricing | [stage-2-macro-pricing.md](stage-2-macro-pricing.md) | Partially functional |
| 3 | Bulk fuel | [stage-3-bulk-fuel.md](stage-3-bulk-fuel.md) | Fully functional |
| 4 | Bulk inputs | [stage-4-bulk-inputs.md](stage-4-bulk-inputs.md) | Partially functional |
| 5 | Shocks | [stage-5-shocks.md](stage-5-shocks.md) | Not functional in standard ruleset |
| 6 | Cash interplay | [stage-6-cash-interplay.md](stage-6-cash-interplay.md) | Partially functional |
| 7 | Profit | [stage-7-profit.md](stage-7-profit.md) | Not verifiable |

## Severity counts

Critical 0; High 2; Medium 3; Low 1. Total open findings: 6.

## Top open issues

- **IB-01 (High):** `supplyShocks` created only under `realism_v1`.
- **IB-02 (High):** no inventory carrying cost; holding stock is free apart from terminal haircuts.
- **IB-03 (Medium):** `chemical_dealer` and `fuel_terminal` have empty `bulk_discounts`.
- **IB-04 (Medium):** `MACRO_COUPLING_BETAS.energy` has no caller passing `energyMovePct`.
- **IB-05 (Medium):** `input_delivery` excluded from `PAYABLE_SCHEDULED_KINDS`.
- **IB-06 (Low):** no purchase-timing counterfactual.

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).
