# Stage 02 — Meter crediting from an upstream site — power export meter

Gate classification: **Fully functional**.

## Evidence matrix

| Claim (label) | Source |
|---|---|
| source-verified: `settleEnergyContracts` credits metered export share | `engine/diversified-enterprises.ts:795-883` |
| source-verified: 50% share from persisted settlement, no caller share | `engine/diversified-enterprises.ts:816,838-842` |
| source-verified: `creditPowerExportMeter` rounds kWh and increments sequence | `engine/power-system.ts:369-410` |
| source-verified: no kWh argument on settlement tools | `tools/registry/diversification.ts:251,316` |

## Full implementation trace

**Public tool/action.** `settle_energy_contracts` is the enabling tool (`diversification.ts` settlement entries near `:220`); it is the only producer of metered kWh for export.

**Registration/availability.** Reachable when an energy site exists and a full 365-day weather horizon is supplied; the tool layer sums the same number of days.

**Handler → engine mutation.** `settleEnergyContracts` derives `kwhGenerated` from solar radiation or wind multiplier times capacity and condition, computes `exportKwh = round(kwhGenerated × 0.5)`, posts site revenue, and calls `creditPowerExportMeter(settledState, exportKwh)`. The meter helper rounds kWh, adds to `exportMeterKwh`, and increments `exportCreditSequence`; it rejects non-finite/non-positive values by returning state unchanged.

**Scheduler/Night.** Settlement is synchronous; no separate Night credit path claims the same kWh.

**Persisted state/invariants.** Meter balance and sequence persist; the same settlement cannot be credited twice through a different outlet because no tool accepts a kWh label.

**Observation/alert.** `energySiteStatus` publishes `contractedFloorShare`, `gridExportShare`, `lastSettledSolarMjTotal`/wind multiplier and `settlementDueDay` (`diversification.ts:558-562`).

**Ledger/NAV/settlement.** Site revenue posts once; meter credit is a state field, not cash, until export settlement.

## Conclusion

Meter crediting is state-derived from a real site settlement with no caller kWh/share authority. Fully functional. Evidence class: **source-verified**; no dispatcher probe.
