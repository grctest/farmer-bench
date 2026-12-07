# Stage 5 — Volume, energy and stage weights

**Verdict: Fully functional (mechanics), with WI-11 on the stage input.** The conversions and cost change persisted water and cash, not just a notice.

## Evidence matrix

| Element | Formula | Symbol (file:line) | Evidence |
|---|---|---|---|
| Volume | `mm × acres × 4,046.8564224` L | `engine/water-rights.ts:774` | source-verified |
| Capacity | `LPM × 1,440 × cond × (1−0.25·sev) / (acres × 4,046.8564224)` | `engine/water-rights.ts:283` | source-verified |
| Energy | `ML × (kWh/ML ÷ efficiency)` | `engine/water-rights.ts:785` | source-verified |
| Cost | `round(kWh × ¢/kWh)` | `engine/water-rights.ts:800` | source-verified |
| Tariff | stamped catalog, else source-type fallback | `engine/water-rights.ts:1779-1791` | source-verified |
| Stage weight | table + 0.7/0.5 defaults | `engine/water-rights.ts:819`, `:839` | source-verified |
| Stage source | `effectData.growthStage ?? field.cropStand?.stage` | `engine/water-rights.ts:1726` | source-verified |
| Effective | `applied × stage × uniformity × setback` | `engine/water-rights.ts:1748-1763` | source-verified |
| Persisted | right use, event, soil water | `engine/water-rights.ts:1792-1852` | source-verified |
| Bill | debit `utilities`, credit `cash` once | `engine/water-rights.ts:1930-1946` | source-verified |

## Trace

The permit and the energy bill account the pumped mm at the stamped tariff; the soil gains the stage-weighted effective mm (capped at field capacity). A 1.5 weight at flowering therefore produces 1.5× the soil-water gain of an unweighted pass for the same pumped volume, while a 0.7 seedling pass produces 0.7×.

## Findings

- **WI-11 (High):** `growthStage` comes from the caller when supplied.
- **WI-04 (Medium):** the status tariff omits the efficiency divisor.
