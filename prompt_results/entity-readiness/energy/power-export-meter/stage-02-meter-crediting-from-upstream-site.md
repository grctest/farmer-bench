# Stage 2 - Meter crediting from upstream site

**Verdict: Fully functional.**
**Evidence class: source-verified.** No runtime probe was performed.

## Question

Does `settleEnergyContracts` credit the meter with the metered export share, can the same kWh be credited twice, and can a caller supply a kWh or share through the tool?

## Evidence matrix

| Trace item | Evidence |
|---|---|
| Upstream tool | `settle_energy_contracts` (`src/farmbench/tools/registry/diversification.ts:259-296`). |
| Crediting | `settleEnergyContracts` computes `exportKwh = round(kwhGenerated x ENERGY_GRID_EXPORT_SHARE)` and calls `creditPowerExportMeter(settledState, exportKwh)` (`src/farmbench/engine/diversified-enterprises.ts:909`, `:1008-1011`). |
| Other callers | `creditStandalonePowerSurplus` (`power-system.ts:587-593`) also calls it, but is advisory with no public tool caller (documented at `enterprise-economics#Final energy settlement guards`); no other production caller exists. |
| Double-credit guard | The site-year once key on the contract settlement (`energy-settlement:`) means the export share is credited at most once per site-year; the meter sequence increments per credit and the export settlement once key binds (year, sequence) (`power-system.ts:619-624`). |
| Caller input | The tool's handler passes no kWh; `creditPowerExportMeter` is engine-only. The export tool echoes `exportKwh` as ignored (`diversification.ts:106-108`). |
| Persisted state | `exportMeterKwh` and `exportCreditSequence` (`power-system.ts:542`, `:558`). |
| Exact symbols | `creditPowerExportMeter`, `ENERGY_GRID_EXPORT_SHARE`, `energySettlementOnceKey`. |

## Trace

1. The contract settlement is the single production source of metered export kWh.
2. Its once key makes the credit exactly-once per site-year; a replay pays nothing and credits nothing.
3. The meter stores the share, not the full generation; the contracted share never touches the meter.
4. No tool argument reaches `creditPowerExportMeter`.

## What holds

- One authority for the upstream kWh.
- Exactly-once crediting per site-year.
- No caller kWh or share.

## Gaps

None. (The meter's later lifecycle is stage 7/9.)
