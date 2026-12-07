# Gate 3 — Progressive and bounded (`oats`)

Gate verdict: **Pass / Partial**

| Trace | Value |
|---|---|
| Public tool/action and schema | Harvest delay, wet harvest, storage holding |
| Registration / availability | Harvest gate `registry-work-order-harvest.ts:266-301`; no dated window for oats (`:326-370`) |
| Handler | `applyHarvestCompletion` (`crop-completion-harvest.ts:357`) |
| Engine mutation | `daysDelayed` (`crop-completion.ts:555-563`); shatter/wet loss (`crop-completion-harvest.ts:576-608`) |
| Scheduler/Night caller | Stored-quality Night; `grainNightShrinkLoss` (`drying.ts:388`) |
| Persisted state / invariants | Lot moisture/grade/wet hours |
| Observation / alert | Mould/wet-bin alerts (partial) |
| Recovery action | Dry/aerate |
| Buyer / disposal gate | `effectiveGradeForLot` (`drying.ts:970`) |
| Ledger / NAV settlement | Inventory via NAV |
| Source symbol | `timing-curves.ts#shatterLossFactor`; `drying.ts#mycotoxinRiskIndex` |
| Evidence class | source-verified |

## Assessment

Losses grow with exposure and are clamped. Oats' low test weight (32) raises the mycotoxin coefficient through `testWeightFactor` (`drying.ts:905-909`), so damp oats carry a higher risk index than corn at the same moisture/temperature/hours.
