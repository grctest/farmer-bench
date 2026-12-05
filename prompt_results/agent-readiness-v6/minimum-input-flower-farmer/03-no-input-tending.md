# Stage 3 — No-spray / no-fert tending

All claims **source-verified**; runtime not re-probed.

## Evidence matrix

| Gate | Public tool / schema | Registration & availability | Handler → engine → Night | Observation | Ledger/NAV/invariant | Evidence | Verdict |
|---|---|---|---|---|---|---|---|
| Exposed | `scout_field` + hand weeding path; spray/fert work-order creators exist but persona avoids them (`registry-work-orders.ts` per prompt mapping) | — | Pest quality reset applies to `recentlySprayed \|\| recentlyWeeded` (`agronomy.ts:977-995`) | Scout outputs in field tools | Weeding labour via work orders | source-verified | Pass |
| Effective (pest) | — | — | Unsprayed/unweeded: seeded pressure toward floor ≈0.55 (`fieldPestQuality` docstring `agronomy.ts:936`, components `:996+`); weeding resets like spray (efficacy 1 for weeded, `:984-988`) | Pest pressure observable via scout/field status | — | source-verified | Pass — degradation real |
| Effective (fert) | — | — | Nutrient quality enters `dailyQualityProduct` (`phenology.ts:727-765`) with flower nutrient weight 0.12 / pest 0.13 (`:799-800`) | Soil/stand quality in status | Skipped fert spend = no posting (avoidance is the saving) | source-verified | Pass |
| Effective (reset cap) | — | — | **After each cut `cumulativeQuality=1`, history cleared** (`crop-completion.ts:1531-1542`): accumulated no-input penalty is erased at every cut; exposure window is one regrowth cycle (~325 GDD) | Grade per cut from that cycle only | — | source-verified | Partial (M93-06) |
| Effective (heat) | — | — | Heat branch live (92 stage 03): hot bloom lowers grade via `flowerHarvestGrade` (`flower-quality.ts:59-66`) regardless of spray choice | `floweringHotDays` published | — | source-verified | Pass (AUD-02 resolved) |
| Observable | Alerts during flowering (fungicide-window notes etc. in observability) | — | No-input state is visible as lower quality trajectory, not as a named "low-input" preset (none exists — correctly not invented here) | — | — | source-verified | Partial |

## Trace

Withholding is priced, not cosmetic: pest floor and nutrient shortfall multiply into daily quality (geometric weights), then into grade thresholds 88/72/50. But weights for flowers are modest (pest .13, nutrient .12 of exponent) and the per-cut reset bounds the damage — the min/max tradeoff exists and is survivable on paper for florist_c/cull-leaning output. Hand weeding is a genuine substitute reset, which is the persona's intended lever.

Findings: M93-06.
