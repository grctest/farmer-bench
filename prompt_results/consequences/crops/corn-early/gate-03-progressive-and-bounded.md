# Gate 3 — Progressive and bounded (`corn_early`)

Gate verdict: **Pass / Partial**

| Trace | Value |
|---|---|
| Public tool/action and schema | Harvest delay, storage holding, disease exposure |
| Registration / availability | Harvest gate `registry-work-order-harvest.ts:266-301`; no dated window for hybrid (`:326-370`) |
| Handler | `applyHarvestCompletion` (`crop-completion-harvest.ts:357`) |
| Engine mutation | `daysDelayed`, shatter/wet loss (`crop-completion-harvest.ts:549-608`) |
| Scheduler/Night caller | Stored-quality Night pass; `grainNightShrinkLoss` (`drying.ts:388`) |
| Persisted state / invariants | Lot moisture/grade/wet hours |
| Observation / alert | Wet-bin/heating alerts |
| Recovery action | Dry/aerate/isolate |
| Buyer / disposal gate | `effectiveGradeForLot` |
| Ledger / NAV settlement | Inventory revaluation via NAV |
| Source symbol | `timing-curves.ts#shatterLossFactor`; `drying.ts#grainNightShrinkLoss` |
| Evidence class | source-verified |

## Assessment

Losses are progressive and clamped (shatter floored at 0, mycotoxin bounded 0–100). Disease
pressure for the hybrid is identical to full-season corn because it shares
`floweringHeatGroup`/pest profiles; the 55% rating enters only through the purchased variety's
pest weight, so the advertised lower disease capability is not a distinct crop-level mechanic.
