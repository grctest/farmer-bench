# Stage 4 – Nutrient hand-off

**Stage question:** Does `settleCropNutrientsAtHarvest` debit corn N/P/K and `cropNitrogenFixationFraction` credit soybean nitrogen so the pool reconciles across seasons without a minted credit?

## Gate verdicts

| Gate | Verdict | Evidence class |
|------|---------|----------------|
| Exposed | Pass – internal settlement | source-verified |
| Reachable | Pass – reached at harvest | source-verified |
| Executed | Pass – live harvest caller | source-verified |
| Effective | **Partial** – corn debit real; soybean credit is a separate bank, not settlement fixation | source-verified |
| Observable & recoverable | Pass – exported/returned amounts returned | source-verified |
| Settled & durable | Pass – soil state persists | source-verified |
| Repeatable & economical | Pass – no obvious mint; reconciliation unproven | source-verified |

## Evidence matrix

| Claim | Location | Class | Verdict |
|-------|----------|-------|---------|
| Corn removal debit | `crop-nutrients.ts:331-421` (`settleCropNutrientsAtHarvest`); call `crop-completion-harvest.ts:609` | SV | live |
| Fixation applied only for alfalfa | `crop-nutrients.ts:347` | SV | **soybean not included** |
| `cropNitrogenFixationFraction` | `nutrient-demand.ts:522-550` | SV | soybean 0.6 baseline |
| Fixation reduces daily soil uptake | `crop-nutrients.ts:247` | SV | live during growth |
| Soybean 40 lb/ac credit banked | `crop-completion-harvest.ts:617-640`; `soybean.json:63` (`nitrogen_credit_lb_ac: 40`) | SV | added to soil |
| Credit not stacked consecutively | `crop-completion-harvest.ts:621` (last history crop check) | SV | guard |
| Unexported uptake returns to organic pool | `crop-nutrients.ts:395-415` | SV | returned |

## Trace

Harvest → `settleCropNutrientsAtHarvest` → `cropNutrientRemovalKgHa` from harvested yield → fixation (alfalfa only) → `extraExport = max(0, removal − soilUptake)` bounded by soil → debit soil, return surplus uptake to organic N → then `legumeCreditLbAc` for soybean adds 40 lb/ac (half nitrate/half ammonium) to soil → next corn season reads the enriched pool.

## Source-verified specifics

- Soybean fixation already reduces soil N depletion during growth (`crop-nutrients.ts:247`), and a separate 40 lb/ac residue credit is banked at harvest. These are two distinct mechanisms.
- The prompt's statement that `settleCropNutrientsAtHarvest` itself credits soybean via `cropNitrogenFixationFraction` is **not** what the code does. The mechanism works, the description is inaccurate.

## Gaps

- Whether growth-time fixation plus harvest residue credit double-counts N is not proven either way; a soil-N reconciliation test across a corn→soy→corn sequence is the right check (SEAM-01). No runtime run.
