# Gate 3 — Progressive and bounded (`winter_wheat`)

Gate verdict: **Pass / Partial**

| Trace | Value |
|---|---|
| Public tool/action and schema | Harvest delay, storage holding, winter exposure |
| Registration / availability | Harvest requires mature + inside the single year-1 window (`registry-work-order-harvest.ts:326-370`) [Enhanced: whole-field path only; zoned harvest (`:260-265`) is not window-checked] |
| Handler | `applyHarvestCompletion` (`crop-completion-harvest.ts:357`) |
| Engine mutation | `daysDelayed` from maturity ordinal (`crop-completion.ts:555-563`); shatter/wet loss (`crop-completion-harvest.ts:576-608`) |
| Scheduler/Night caller | Stored-quality Night pass; DON-index read (`drying.ts:918-962`) |
| Persisted state / invariants | Lot moisture/grade/DON risk |
| Observation / alert | Sprout/DON/wet-bin alerts (partial) |
| Recovery action | Dry/aerate; Feekes-timed spray |
| Buyer / disposal gate | `effectiveGradeForLot` |
| Ledger / NAV settlement | Inventory via NAV |
| Source symbol | `timing-curves.ts#shatterLossFactor`; `drying.ts#mycotoxinRiskIndex` |
| Evidence class | source-verified |

## Assessment

Losses progress and clamp. The binding constraint is different from the other crops: the harvest window gate (Gate 1) cuts off the progressive path entirely after year 1.
