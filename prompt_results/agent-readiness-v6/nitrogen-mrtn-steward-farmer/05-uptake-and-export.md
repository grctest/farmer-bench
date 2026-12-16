# Stage 5 - Uptake and export

Config: seed 1 (no run), `realism_v1`, `standard`, 365 days.

## Gates

| Gate | Result |
|---|---|
| Exposed | Pass - engine tick + `harvest_field` |
| Reachable | Pass |
| Executed | Pass (source) |
| Effective | Pass (source) - demand draws pools, harvest exports capped by pool |
| Observable/recoverable | Pass - mass-balance reads |
| Settled/durable | Pass (source) |
| Repeatable/economical | Not established |

## Evidence matrix

| Claim | Source symbol | Class |
|---|---|---|
| Beta uptake shapes per crop/nutrient | `src/farmbench/engine/nutrient-demand.ts#cropUptakeShapes`, `#cumulativeBetaUptake`, `#betaUptakePeak` | SV |
| Uptake is Liebig-limited and burns above thresholds | `src/farmbench/engine/crop-nutrients.ts#applyCropNutrientUptake` | SV |
| Harvest export is capped by available soil pool | `#settleCropNutrientsAtHarvest` | SV |
| Harvest completion drives export | `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion` | SV |
| Legume fixation reduces demand | `src/farmbench/engine/nutrient-demand.ts#cropNitrogenFixationFraction` | SV |
| Unknown profile throws rather than exporting zero | `applyCropNutrientUptake` (documented in `lat.md/crop-operations.md#Nutrient uptake and settlement`) | SV |

## Trace

- Tool: `harvest_field` completion plus agronomy tick.
- Availability: mature stand.
- Handler mutation: soil pools, residue returns.
- Night: agronomy.
- Persisted state: soil N/P/K.
- Observation: mass balance.
- Ledger/NAV: yield value.
- Rejection/recovery: n/a.

## Notes

Uptake and export share the same soil truth that observations read, so a displayed pool is the settled pool.
