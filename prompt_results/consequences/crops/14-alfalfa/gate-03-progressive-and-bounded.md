# Gate 3 — Progressive and bounded (alfalfa)

Stand-age decay, thinning, rain damage, bale rot and grade decay worsen under explicit clamps and integer tonnes.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Repeated cutting pressure and wet-bale holds are reachable through public orders. | `src/farmbench/tools/registry.ts#TOOL_REGISTRY` |
| Registration/availability predicate | No predicate interrupts the decay path once the stand or lot exists. | `src/farmbench/tools/registry.ts#availableToolsForState` |
| Handler | Cut/bale completion stamps grade and moisture; nightly pass advances them. | `src/farmbench/engine/crop-completion-harvest.ts#harvestToInventory` |
| Engine mutation | Age factor `1 - max(0, age-1) * 0.08` clamped to 0.65; stored-loss cap 0.95; moisture discounts via `moistureDiscountCents`. | `src/farmbench/engine/crop-quality.ts#alfalfaStandAgeFactor`, `src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality`, `src/farmbench/engine/harvest.ts#moistureDiscountCents` |
| Scheduler/Night caller | `advanceStoredCropQuality` is the single nightly shrink writer; zero-quantity lots are dropped. | `src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality` |
| Persisted state | Stand age advances season over season to the floor; bale lots stay integer tonnes. | `src/farmbench/engine/crop-quality.ts#alfalfaStandAgeFactor` |
| Observation/alert | Stand-age and bale-moisture alerts track the decay before the floor or hazard. | `src/farmbench/engine/observe.ts#buildObservation` |
| Recovery action | Re-seed resets establishment for a charge; residuals (lost seasons, stand value) stay lost. | `src/farmbench/engine/timing-curves.ts#replantEconomics` |
| Buyer/disposal gate | Decayed grade flows into `settledLotPriceCents` through the same discount table. | `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`, `src/farmbench/engine/market-sale-paths.ts#GRADE_DISCOUNTS` |
| Ledger/NAV settlement | `perennialStandValueCents` falls with age; shrink posts through the single writer. | `src/farmbench/engine/crop-valuation.ts#perennialStandValueCents` |

Progression notes: the 8%/yr decay to the 0.65 floor in `alfalfaStandAgeFactor` matches the prompt exactly (source-verified). The prompt's 20,000¢/t price does not match the catalog's 15,000¢/t spot basis; source is authority here.

Verdict: Fully functional
Evidence class: source-verified
