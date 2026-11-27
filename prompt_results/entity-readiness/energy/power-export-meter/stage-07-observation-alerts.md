# Stage 07 — Observation and alerts — power export meter

Gate classification: **Partially functional (F-PE-01, F-PE-02)**.

## Evidence matrix

| Claim (label) | Source |
|---|---|
| source-verified: power status | `tools/registry/operations.ts#get_power_status:996` |
| source-verified: enterprise status | `tools/registry/diversification.ts#get_enterprise_status:540` |
| source-verified: observation slice | `engine/observe-views.ts:1052` |

## Full implementation trace

**Meter read.** `get_power_status` returns `power` with `exportMeterKwh`, `exportedKwh`, `exportCreditCents`, `lastExportYearIndex`/`lastExportDay` and a generator reserve alert.

**Share/price.** `get_enterprise_status.energySiteStatus` publishes `gridExportShare` 0.5 and `contractedFloorShare` 0.4; `get_observation.energyExport` publishes tariff and credit but mislabels the digester NAV delta (F-PE-01).

**Gap.** `get_power_status` itself has no tariff/share/due-day readout (F-PE-02).

**Recovery.** No-meter and grid-down failures name `settle_energy_contracts` and `get_power_status`.

## Conclusion

Balance is observable across tools; two observation defects keep this stage partial. Partially functional.

Evidence class: source-verified (current `src/`). No dispatcher probe, no `bun test`, no live provider. Runtime success is not claimed.
