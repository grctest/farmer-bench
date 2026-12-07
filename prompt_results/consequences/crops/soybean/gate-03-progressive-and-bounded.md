# Gate 3 — Progressive and bounded (`soybean`)

Gate verdict: **Pass / Partial**

| Trace | Value |
|---|---|
| Public tool/action and schema | Harvest delay, fast combine, storage holding |
| Registration / availability | Harvest gate `registry-work-order-harvest.ts:266-301`; no dated window for soybean (`:326-370`) |
| Handler | `applyHarvestCompletion` (`crop-completion-harvest.ts:357`) |
| Engine mutation | `daysDelayed` (`crop-completion.ts:555-563`); wet loss (`crop-completion-harvest.ts:576-587`); calibrated soybean shatter (`:588-601`) |
| Scheduler/Night caller | Stored-quality Night pass; `grainNightShrinkLoss` (`drying.ts:388`) |
| Persisted state / invariants | Lot moisture/grade/wet hours |
| Observation / alert | Wet-bin/cracked-seed alerts (partial) |
| Recovery action | Dry/aerate; slow combine setting |
| Buyer / disposal gate | `effectiveGradeForLot` (`drying.ts:970`) |
| Ledger / NAV settlement | Inventory via NAV |
| Source symbol | `crop-completion-harvest.ts#soybeanShatterBushelsPerAcre`; `timing-curves.ts#shatterLossFactor` |
| Evidence class | source-verified |

## Assessment

Losses progress with delay and are clamped. Soybean has a dedicated calibrated shatter curve based
on harvest moisture, plus the generic wet/delay loss term that does read `daysDelayed`.
