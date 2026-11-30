# Input bulk-buyer farmer — agent readiness v6 (current-source re-audit)

Re-audited 2026-11-29 against current `src/` and `lat.md/`. Every claimed gap was re-derived from source; no source, test, config, prompt, golden artifact or `lat.md/` file was modified.

**Overall verdict: Partially functional.** Technical support is partial (2 High, 3 Medium, 1 Low); economic viability is not verifiable from source.

## Recorded persona context (intent, not executed)

Seed 1 (prompt example), ruleset `standard`, canonical opening with inputs/machinery/markets domains, 365-day horizon. No fixed-seed dispatcher probe was authorized, so runtime behavior is **not re-probed**. The committed scripted-year baseline is dated **committed-artifact** evidence and seed 1 is unprofitable.

## Technical support (source-verified)

`refuel` (including yard restock without `machineId`) and `order_input` settle real cash and inventory through catalog-derived, macro-aware quotes with bulk tiers, stock caps, delivery scheduling and a live payable-wall read. Fuel tiers, 2,000 L yard capacity and reserve floor are live. The persona's core "buy low through shocks" edge is not supported in standard play: supply shocks are `realism_v1`-only (IB-01), the energy beta has no caller passing `energyMovePct` (IB-04), no per-lot inventory carrying cost exists (IB-02), `chemical_dealer`/`fuel_terminal` publish empty `bulk_discounts` (IB-03), and prepaid input deliveries are excluded from the payable wall (IB-05). All six prior findings were re-verified and remain open.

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

## Now-fixed items

None. All six prior v6 findings were re-verified and remain open in current source.

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).

## Renewal (current source, 2026-11-30)

**Current verdict: Partially functional.** Re-audited against current `src/farmbench` (post-remediation working tree); earlier dates/commit metadata above are **historical** and prior status was never inherited.

**Core gaps (current):** Open findings: High 2, Medium 3, Low 1. Resolved since prior audit: none confirmed.

Runtime behavior was not re-probed; economic viability is not verifiable from source alone. Resolved findings and their exact closing symbols are listed in `findings-and-fixes.md`; the stage verdicts in the index above were renewed against current `src/`.
