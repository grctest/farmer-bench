# Stage 5 — Volume, energy and stage weights

**Verdict: Fully functional (with the stage-4 caveat on capacity).** Volume, energy, tariff and stage weight change persisted water and posted cash.

## Evidence matrix

| Element | Detail | Symbol (file:line) | Evidence |
|---|---|---|---|
| Volume | `mm × acres × 4,046.8564224` L | `engine/water-rights.ts:774` | source-verified |
| Capacity mm | `capacityLpm × 1,440 × condition/100 × (1 − 0.25·drought) / (acres × 4,046.8564224)` | `engine/water-rights.ts:283` | source-verified |
| Energy kWh | `ML × (0.9 ÷ efficiency)` | `engine/water-rights.ts:785` | source-verified |
| Tariff | right's catalog 11¢; legacy surface 11¢ fallback | `engine/water-rights.ts:1779-1791` | source-verified |
| Stage weights | corn 1.5/1.25, soybean 1.4, seedlings 0.7, mature 0.5 | `engine/water-rights.ts:819`, `:839` | source-verified |
| Effective mm | applied × stage × uniformity × setback | `engine/water-rights.ts:1724-1763` | source-verified |
| Persisted | `usedMl += volumeMl`, event, `soil.waterMm` | `engine/water-rights.ts:1792-1852` | source-verified |
| Ledger | debit `utilities`, credit `cash` once | `engine/water-rights.ts:1930-1946` | source-verified |

## Trace

`irrigate_field` → work order → `applyIrrigateCompletion` at completion. Stage weight raises effective soil water at flowering, energy accounts the pumped mm at 11¢ through the stamped tariff, and the ledger posts the integer cents. Capacity is the shared `wellCapacityMm`, which for a surface right uses the well cut (RS-01).

## Findings

- **RS-04 (Medium):** status advertises 10¢/ML while settlement charges 15¢/ML.
