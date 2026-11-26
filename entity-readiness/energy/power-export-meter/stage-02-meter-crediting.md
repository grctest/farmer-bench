# Stage 02 — Meter crediting from an upstream site — power export meter

Gate classification: **Pass for auth path; Partial for durability (F-02)**.

## Evidence matrix

| Claim (label) | Source |
|---|---|
| source-verified: 50% of metered kWh credited | `diversified-enterprises.ts#ENERGY_GRID_EXPORT_SHARE:270`, `#settleEnergyContracts:788,810-855` |
| source-verified: only production caller of `creditPowerExportMeter` | `diversified-enterprises.ts:854` (grep) |
| source-verified: integer kWh via `Math.round` | `power-system.ts#creditPowerExportMeter:337` |
| source-verified: no caller kWh/share at tool layer | `diversification.ts#settle_energy_contracts:125-164` |
| source-verified: outage resets all meter fields | `power-system.ts#reportGridOutage:146-163` (F-02) |
| source-verified: unwired surplus helper | `power-system.ts#creditStandalonePowerSurplus:390-396` (F-15) |

## Full implementation trace

Public tool/action: `settle_energy_contracts` (markets, M/A/E, order 132) is the only tool that creates a meter balance.
Schema/registration: single entry; generated closed schema has no kWh/share argument; registry uniqueness asserted.
Availability: M/A/E in all states; with no sites returns `NO_ENERGY_SITES` + `convert_field_to_energy` hint.
Handler → engine mutation: derives seed/weather state-side, calls `settleEnergyContracts`; no caller-supplied kWh or share.
Engine mutation: per due site, `exportKwh = round(kwhGenerated × 0.5)`; after contract cash posts and year stamps are written, `creditPowerExportMeter(settledState, exportKwh)` adds the integer to `power.exportMeterKwh` while preserving other power fields. Settlement once per site-year prevents same-year re-credit through the same site.
Scheduler/Night: `advancePowerNight` preserves meter fields; storm outages via `events.ts` call `reportGridOutage`, which discards them (F-02).
Observation/alert: `get_power_status` shows the credited balance; `buildObservation#energyExport` names `settle_power_export` as next tool; no alert warns that a storm can erase it.
Ledger/NAV/settlement: crediting itself posts no cash; cash arrives only in stage 04; NAV unaffected until then.
Invariants: `assertLeverageState` omits meter fields (F-10).
Evidence class: source-verified; no runtime probe.

## Conclusion

The metered kWh share is derived from persisted site settlement and cannot be caller-forged. Durability fails because any reported outage clears the balance (F-02), and the alternative surplus helper has no live caller (F-15).
