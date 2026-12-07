# Stage 5 — Volume, energy and stage weights

**Verdict: Fully functional.** Volume, energy and stage weight all change persisted field water and the posted cash cost, not just a notice.

## Evidence matrix

| Element | Formula | Symbol (file:line) | Evidence |
|---|---|---|---|
| Volume | `mm × acres × 4,046.8564224` L | `engine/water-rights.ts:774` | source-verified |
| Well capacity mm | `capacityLpm × 1,440 × condition/100 × (1 − 0.25·drought) / (acres × 4,046.8564224)` | `engine/water-rights.ts:283` | source-verified |
| Energy kWh | `ML × (kWh/ML ÷ efficiency)` | `engine/water-rights.ts:785` | source-verified |
| Energy cost | `round(kWh × ¢/kWh)` safe integer | `engine/water-rights.ts:800` | source-verified |
| Tariff | right's catalog tariff, else surface 11 / reclaimed 10 / else 12 | `engine/water-rights.ts:1779-1791` | source-verified |
| Stage weights | corn flowering 1.5, grain fill 1.25; soybean grain fill 1.4; planted/emergence 0.7; mature/failed 0.5 | `engine/water-rights.ts:819`, `:839` | source-verified |
| Applied at settlement | `deliveryFactor = stageWeight × uniformity × setback`; permit/energy account pumped mm, soil gains effective mm | `engine/water-rights.ts:1724-1763` | source-verified |
| Persisted water | `usedMl += volumeMl`, `irrigationEvents` appended, `soil.waterMm = targetWater` | `engine/water-rights.ts:1792-1852` | source-verified |
| Ledger | debit `utilities`, credit `cash` by `costCents` once | `engine/water-rights.ts:1930-1946` | source-verified |

## Trace

Tool/action: `irrigate_field` (`field_work`, `M/A/E`) creates a work order; completion routes through `applyIrrigateCompletion` (`engine/crop-completion.ts:1694`). Capacity clamp is disclosed (`IRRIGATION_CAPACITY_CLAMPED`, `:1686-1707`), over-application is disclosed (`IRRIGATION_OVERAPPLICATION`, `:1872-1888`), over-allocation records an `irrigation_allocation` violation (`:1712-1719`). A zero delivered depth posts no cash (`:1720`). Stage weight is effective: 1.5× at flowering raises the soil-water gain (capped at field capacity) for the same pumped mm.

## Findings

- **DW-03 (Medium):** the energy *cost authority* is correct, but the status readout advertises the pre-efficiency catalog cost, so the agent-visible tariff is lower than the settled tariff.
