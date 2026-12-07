# Stage 5 — Volume, energy and stage weights

**Verdict: Fully functional.** Volume, energy and stage weight change persisted water and the posted bill.

## Evidence matrix

| Element | Detail | Symbol (file:line) | Evidence |
|---|---|---|---|
| Volume | `mm × acres × 4,046.8564224` | `engine/water-rights.ts:774` | source-verified |
| Capacity | `LPM × 1,440 × cond × (1−0.25·sev) / (acres × 4,046.8564224)` | `engine/water-rights.ts:283` | source-verified |
| Energy | `ML × kWh/ML ÷ efficiency` | `engine/water-rights.ts:785` | source-verified |
| Cost | `round(kWh × ¢/kWh)` | `engine/water-rights.ts:800` | source-verified |
| Tariff | stamped catalog tariff, else source-type fallback | `engine/water-rights.ts:1779-1791` | source-verified |
| Stage weight | peak table + 0.7 seedlings + 0.5 mature | `engine/water-rights.ts:819`, `:839` | source-verified |
| Settlement | permit/energy on pumped mm; soil on weighted effective mm | `engine/water-rights.ts:1724-1763` | source-verified |
| Persisted | right use, event, soil water | `engine/water-rights.ts:1792-1852` | source-verified |

## Trace

At completion the permit's `usedMl` and the cash cost both move by the pumped volume at the stamped tariff; the soil gains `applied × stageWeight × uniformity × setback`, capped at field capacity. Stage weight is effective (flowering 1.5 vs seedling 0.7), energy is integer cents, and a zero delivered depth posts nothing.

## Findings

- **WA-03 (Medium):** the status readout's advertised tariff omits the efficiency divisor.
