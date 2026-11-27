# Stage 02 — Meter crediting from an upstream site — power export meter

Gate classification: **Fully functional**.

## Evidence matrix

| Claim (label) | Source |
|---|---|
| source-verified: credit from settlement | `engine/diversified-enterprises.ts#settleEnergyContracts:882` |
| source-verified: sequence-stamped credit | `engine/power-system.ts#creditPowerExportMeter:369` |
| source-verified: once-per-year site guard | `engine/diversified-enterprises.ts#settleEnergyContracts:762` |

## Full implementation trace

**Public tool.** `settle_energy_contracts` takes no kWh or share argument.

**Engine mutation.** `settleEnergyContracts` computes `exportKwh = generated × 0.5` and calls `creditPowerExportMeter` on the settled state (`:882`); the meter increments integer kWh and `exportCreditSequence`, not a caller label.

**Duplicate.** Site `lastSettledYearIndex` is stamped, so a second settlement in the year returns `ALREADY_SETTLED` and cannot re-credit.

**Upstream truth.** Generation comes from catalog capacity, performance ratio, condition factor and state-derived season weather (`ENERGY_SETTLEMENT_DAYS = 365`).

## Conclusion

Meter kWh come from persisted site settlement and cannot be caller-supplied or double-credited. Fully functional.

Evidence class: source-verified (current `src/`). No dispatcher probe, no `bun test`, no live provider. Runtime success is not claimed.
