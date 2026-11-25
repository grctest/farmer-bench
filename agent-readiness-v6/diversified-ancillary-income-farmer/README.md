# Diversified / ancillary-income farmer — agent readiness v6

One overall verdict: **Partially functional**.

The agritourism, field-to-energy, power-export, biogas/digestate, ancillary-work, and retirement tools reach real engine state and ledger postings. Energy and biogas annual settlements are manual tools rather than live Night callers, and two accounting seams remain partial. No runtime success is claimed.

## Technical support

**Partially functional.** All diversification tools are registered once, provider-visible, and dispatched to live handlers in `src/farmbench/tools/registry/diversification.ts#diversificationToolEntries` and `src/farmbench/tools/registry/finance.ts#financeToolEntries`. `hostAgritourism`, `convertFieldToEnergy`, `settleEnergyContracts`, `buildDigester`, `settleBiogasRevenue`, `applyDigestate`, and `retire_enterprise` all mutate real state. `sell_power_export` and `settle_power_export` are aliases of one canonical, state-metered `settlePowerExport`, whose meter is zeroed after settlement.

## Economic result

**Not verifiable.** No fixed-seed provider or dispatcher run was executed. `ENERGY_ECONOMICS` payback is 7.5 years (solar) and 8.75 years (wind), so annual energy revenue is modest relative to capital; agritourism and ancillary work are season/day capped. `get_enterprise_status` publishes payback, NAV delta, and decommission liability, but no persona-level profitability is established.

## Scope

Agritourism, solar/wind conversion and power export, digester/digestate, capped ancillary/custom work, and retirement only. Crop and herd depth are out of scope except as gates. Seed 1 (header only, not executed), `standard` ruleset, default opening, 365-day horizon.

## Method and evidence labels

Source-first registry → schema → dispatcher → handler → engine → Night → observation → ledger/NAV → invariants tracing. Labels: **source-verified** (current source), **committed-artifact** (README/CHANGELOG), **historical** (prior audits as leads only). Nothing is **runtime-probed**.

## Severity counts

Critical 0, High 0, Medium 2, Low 0.

## Stage documents

| Stage | Document | Verdict |
|---|---|---|
| 1 Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Fully functional |
| 2 Agritourism | [stage-2-agritourism.md](stage-2-agritourism.md) | Fully functional |
| 3 Field-to-energy | [stage-3-field-to-energy.md](stage-3-field-to-energy.md) | Fully functional |
| 4 Biogas | [stage-4-biogas.md](stage-4-biogas.md) | Partially functional |
| 5 Ancillary/custom work | [stage-5-ancillary-and-custom-work.md](stage-5-ancillary-and-custom-work.md) | Fully functional |
| 6 Monetization, exit, NAV | [stage-6-monetization-exit-and-nav.md](stage-6-monetization-exit-and-nav.md) | Partially functional |
| 7 Profit and repeatability | [stage-7-profit-and-repeatability.md](stage-7-profit-and-repeatability.md) | Partially functional |

## Top open issues

- **F18-01 (Medium):** `retire_enterprise` energy clears sites/structures but leaves the state-derived decommission-liability readout stale when cash cannot cover the payable.
- **F18-02 (Medium):** `settleBiogasRevenue` books digestate value as inventory debit plus `other_income` credit at settlement, creating non-cash income/inventory value.

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).
