# Stage 03 — Quote and price authority — power export meter

Gate classification: **Fully functional**.

## Evidence matrix

| Claim (label) | Source |
|---|---|
| source-verified: engine quote | `engine/power-system.ts#powerExportQuoteCents:441` |
| source-verified: state price resolution | `engine/power-system.ts#catalogPowerPrices:60` |
| source-verified: caller args ignored | `tools/registry/diversification.ts:254-258, :318-322` |

## Full implementation trace

**Public tool.** `sell_power_export` / `settle_power_export` accept no price or kWh in their closed schemas; extra keys are echoed in `ignoredArgs`.

**Engine quote.** `powerExportQuoteCents` reads `exportMeterKwh` (rounded, floored at 0) and multiplies by the state/catalog export tariff (8¢/kWh fallback), returning integer cents.

**Counterfactual.** Because `settleEnergyContracts` derives kWh from weather, a below-floor season quotes less and an above-floor season more; the 40% contracted floor applies only to generation revenue, not to export credit.

**Observation.** Quote is returned in tool data and in `get_observation.energyExport` (tariff, kWh, credit).

## Conclusion

Price and quantity are state-derived and caller-proof. Fully functional.

Evidence class: source-verified (current `src/`). No dispatcher probe, no `bun test`, no live provider. Runtime success is not claimed.
