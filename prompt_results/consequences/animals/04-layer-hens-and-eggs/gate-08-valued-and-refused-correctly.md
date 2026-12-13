# Gate 8 - Valued and refused correctly

**Verdict: Pass.** Egg and spent-hen outlets consume the same persisted shell quality, housing, withdrawal, quarantine and safety truth; caller premium/grade labels cannot upgrade a lot.

## Trace tuple

| Element | Evidence |
|---|---|
| Public tool/action and schema | `sell_product product=eggs`; `sell_product product=spent-hens`; `cull_livestock`; `send_to_processing`; `donate` |
| Registration/availability predicate | Traceable egg lot; mapped spent-hen product; live head for cull |
| Handler | `sellLivestockProduct` (`registry-livestock-sales.ts:477`), `eggShellQualityMultiplier` (`:253`), `eggHousingPremiumMultiplier` (`:310`), `eggLotShellMultiplier`, `liveHeadSaleGateBlock` |
| Engine mutation | Lot consumption; head/value removal for spent hens |
| Scheduler/Night caller | Processor pickup settlement on Night |
| Persisted state | Egg lot `grade`, `origin`, `storageQuality`, `quarantined`, `hazardAssay`; flock `poultryCycle.batches[].shellQualityPct`, `housingId/housing`, `treatments`, `disease` |
| Observation/alert | Sale refusal with reason and enabling tool |
| Recovery action | Collect clean eggs, treat, wait out withdrawal, disposal of contaminated lot |
| Buyer/disposal gate | `lotConsumptionBlock` -> grade/hold/quarantine -> traceability -> residue; `livestockSaleGate` for live head |
| Ledger/NAV settlement | Egg revenue `cash`/`livestock_sales`; inventory book value released; spent-hen sale revenue plus book value; contaminated lot disposal at `lotDisposalCostCents` |
| Exact source symbol | `eggShellQualityMultiplier` (`registry-livestock-sales.ts:253-297`), `eggHousingPremiumMultiplier` (`:310`), `UNSOUND_LOT_GRADES` (`food-safety.ts:486`), `estate` (`livestock-sale-gate.ts#livestockSaleGate`) |
| Evidence class | source-verified |

## Valuation and refusal

- Egg price is `min(flock shell average, worst lot grade multiplier)` times the contamination floor, bounded to `[0.25, 1]` (`eggShellQualityMultiplier:253-297`), then the persisted range-housing premium (`eggHousingPremiumMultiplier`). A caller `eggPremium`/`eggPremiumPct`/grade is echoed as ignored (`sellLivestockProduct:483-522`).
- A lot stamped `contaminated` is quarantined at creation (`species-husbandry.ts:426-432`) and refused by `lotConsumptionBlock` (`UNSOUND_LOT_GRADES` includes `contaminated`); the only lawful cure is the zero-value egg disposal path.
- A flock under withdrawal cannot book eggs through `collect_eggs` (`WITHDRAWAL_BLOCKED`, `species-husbandry.ts:361-374`) and the product sale gate applies the same treatment truth.
- Spent hens route through the same live-head gate (quarantine, withdrawal, clinical sick) before head or cash moves.
- Donation consumes `lotConsumptionBlock` (grade/hold/traceability/residue), though without the herd withdrawal probe (shared finding L-03 in the dairy report).

## Gap

- Because no egg-lot writer stamps `holdingTempC`, a warm-stored lot is not downgraded at sale by the cold-chain rule (finding M-02); the aging path (21 days cold) still applies.
