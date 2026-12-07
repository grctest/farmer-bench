# Causal-chain matrix — `corn`

Columns are exactly the required order. Evidence class in the last column; all rows are
source-derived (not runtime-probed).

| Scenario | Omission or trigger | Immediate effect | Delayed effect | Spread path | Persistence | Recovery and cost | Observation | Sale/disposal result | Settlement and invariants | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|
| Baseline | Optimum-window plant (Apr 25–May 20), timely harvest, clean storage | Stand created, `plantingFitness` high | Normal GDD progression, low shatter | Rotation quality to next crop | `cropStand` advances; harvest writes `fieldHistory` | None needed | Field status | Graded lot sold via ticket | Ledger + NAV once | source-verified (`crop-completion.ts:760`, `:1223-1239`) |
| Neglected | Never harvest a mature stand | Stand stays `mature`, field occupied | Harvest-delay shatter/wet loss grows on eventual harvest | Blocks replant until terminated | Stand survives year boundary (`crop-completion.ts:1773-1852`) | Free `terminate_crop` (`:1703-1713`) or late harvest | No corn unharvested alert (`observe-alerts.ts:1063-1066`) | Can still be harvested next year; no window gate for corn (`registry-work-order-harvest.ts:326-370`) | No writedown on terminate | source-verified |
| Delayed | Harvest late after maturity | `daysDelayed` > 0 | Shatter/wet losses (`crop-completion-harvest.ts:576-608`) | Lower grade to buyer | Lot moisture/grade persisted | Dry/aerate | Wet-bin alert | Discounted ticket | NAV via inventory | source-verified |
| Severe/repeated | Continuous corn | `consecutiveCornSeasons` rises | 5/10/15% ceiling penalty (`yield.ts:332-355`) | Pathogen/weed pressure | `fieldHistory` (4 seasons) | Rotate away | Rotation warnings | Lower yield in lot | Harvest yield reduced | source-verified |
| Cross-entity | Frost after late planting | Kill gate may mark stand failed (`agronomy.ts:1842-1856`) | `cumulativeQuality` ≤0.02 | Residue/seedbank | Failed stand persists | Replant with new seed | `FROST_RISK` at booking | Near-zero lot if harvested | Seed cost posted | source-verified |
| Year-boundary | Unharvested stand across day 365 | No reset | None from marker path | n/a | Stand persists; no marker/penalty | Free terminate | None for corn | Late harvest possible | No phantom cash proven; no penalty proven | source-verified |
| Recovery | Replant failed stand | New stand, seed charge | Residual compaction/seedbank | n/a | New stand | Paid seed | `REPLANT_REQUIRED` | Normal lot | Ledger once | source-verified |
| Bypass | Skip harvest, terminate, replant different crop | Removes stand | No rotation row for skipped corn | Avoids continuous-corn count | No history row | Free | n/a | n/a | No penalty posted | source-verified (`yield.ts:46-58`) |
