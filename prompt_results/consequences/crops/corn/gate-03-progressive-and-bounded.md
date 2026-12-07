# Gate 3 — Progressive and bounded (`corn`)

Gate verdict: **Pass (modelled loss paths) / Partial (unharvested years)**

| Trace | Value |
|---|---|
| Public tool/action and schema | Harvest delay, storage holding, pest exposure |
| Registration / availability | Harvest any time after maturity for corn (`registry-work-order-harvest.ts:326-370` gates only dry_bean, sugar_beet, year-offset crops) |
| Handler | `applyHarvestCompletion` (`crop-completion-harvest.ts:357`) |
| Engine mutation | `daysDelayed = harvestDelayDays(stand, clock)` (`crop-completion.ts:555-563`); shatter and wet-loss factors (`crop-completion-harvest.ts:576-608`) |
| Scheduler/Night caller | `advanceStoredCropQuality` (`agronomy.ts:2139`); `grainNightShrinkLoss` (`drying.ts:388`) |
| Persisted state / invariants | Lot `moisturePct`, `grade`, `wetHoldingHours`, `grainTemperatureC` |
| Observation / alert | Wet-bin / heating alerts (not exhaustively traced) |
| Recovery action | Dry / aerate / isolate (`drying.ts:1437`) |
| Buyer / disposal gate | `effectiveGradeForLot` (`drying.ts:970`) |
| Ledger / NAV settlement | Inventory writedown through `computeNav` |
| Source symbol | `timing-curves.ts#shatterLossFactor`; `drying.ts#grainNightShrinkLoss` |
| Evidence class | source-verified |

## Assessment

Loss grows with elapsed exposure and is clamped: `shatterLossFactor` is floored at 0
(`timing-curves.ts:720-734`), `grainNightShrinkLoss` caps cumulative loss and drops zero lots, and
mycotoxin risk is bounded 0–100 (`drying.ts:918-962`). No instant reset was found. The caveat is that
a corn stand left standing is not itself degraded by the calendar once mature except through the
eventual harvest delay factor; it can persist into later years.
