# Gate 8 — Valued and refused correctly (potato)

Verdict: **Partial** [source-verified; no runtime probe].

## Trace tuple

| Field | Record |
|---|---|
| Public tool/action and schema | `sell_spot`, `sell_direct`, `settle_specialty_contract`, `sign_marketing_contract`, `sign_specialty_contract`, `file_specialty_document`, `sample_lot`, `process_harvest_lot`, `donate` |
| Registration / availability predicate | phase-gated |
| Handler | `marketsToolEntries`, `marketChannelsToolEntries`, `specialtyMarketToolEntries`, `cropAnimalExpansionToolEntries` |
| Engine mutation | lot consumption, cash/receivable, specialty premium, graded lot, donation receipt |
| Scheduler/Night caller | market-system Night fills; settlement tools |
| Persisted state | lot grade/bruise/storage quality, contracts, ledger |
| Observation/alert | `cropQualityOutlook` (advisory), `potatoGradeAdvisory`, settlement lines |
| Recovery action | contract, sample, process, donate |
| Buyer/disposal gate | `settledLotPriceCents` + `contractSaleMode`; `potatoOutletGradeDecision` advisory; `specialtyIdentityGates` |
| Ledger/NAV settlement | `postSpecialtySettlement`, `sellSpotLot` |
| Exact source symbol | `market-sale-paths.ts#settledLotPriceCents` (476), `#contractSaleRefusal` (118), `grade-discounts.ts#GRADE_DISCOUNTS` (15), `crop-quality.ts#POTATO_GRADE_OUTLET_ROWS` (2413), `#potatoOutletGradeDecision` (2422), `specialty-contracts.ts#ware_potato` terms (943), `postharvest.ts#postharvestProduceGrade` (107) |
| Evidence class | source-verified |

## What is correct

- One persisted truth reaches every outlet: `settledLotPriceCents` reads lot grade, `bruisePct` (caps at 10 → US No. 2, 25 → sample), `donRiskPct`, germination, moisture and the persisted refusal reason. A caller grade/price label cannot upgrade it. [source-verified]
- `GRADE_DISCOUNTS`: US No. 1 = 0, US No. 2 = 2%, sample = 15%. So a bruised/blighted lot earns less everywhere. [source-verified]
- Without an open marketing contract (`market.contracts`, crop potato, status open) the strict gate refuses every outlet with `NO_CONTRACT`; with one, the full band applies. [source-verified `timing-curves.ts#CONTRACT_SALE_STRICT_CROPS`, `market-sale-paths.ts`]
- Caller price marks are ignored at spot, direct and specialty outlets; the engine quote is authoritative. [source-verified]

## Where refusal is wrong or missing

- **Potato outlet matrix is advisory only.** `POTATO_GRADE_OUTLET_ROWS` says `processor` refuses `sample` and discounts US No. 2, but `potatoOutletGradeDecision` is only attached as `potatoGradeAdvisory` data in `settle_specialty_contract`; no sale path refuses on it. A sample potato settles at a processor for 85% of quote instead of zero. [source-verified; lat.md line 217 states these are disclosure fields only]
- **`ware_potato` has no crop scope and no grade gate.** `specialtyProgrammeAcceptsCrop('ware_potato', <any crop>)` returns true because `allowedCropIds` is absent, and the unit/crop gate at settlement only runs for florist/flower lots. `passedSpec` comes from cleanout/off-type/refuge/audit gates, never from lot grade, so a US No. 2/sample potato with the four documents filed earns the US No. 1 premium (25¢ per unit). [source-verified]
- **Post-harvest grading ignores the source grade.** `postharvestProduceGrade` reads only storage loss, bruise and chilling; a sample potato lot with low storage loss becomes grade `A` and books an 18–22% premium (`processHarvestLot`). [source-verified]
- **`processor` is not a catalog market channel for potato.** The potato channels are `spot_elevator`, `direct_local`, `direct_csa`, `food_hub`; `processor` exists as a receiving key and can be named in specialty `outlet`, so the matrix's processor row is reached only by caller text. [source-verified `markets.json`, `grain-handling/receiving.json`]

## Bypass attempts

| Attempt | Result |
|---|---|
| Caller grade/price relabel | ignored; persisted grade wins |
| Lot split | no split path; partial sale keeps grade on the remainder |
| Another buyer | every outlet shares `settledLotPriceCents` |
| Donation | accepted only as a gift; NAV standing credit is neutralised; no cash |
| Cull/feed diversion | no potato outlet |
| Insurance | `enroll_insurance` rejects potato (`UNSUPPORTED_CROP`; potato is absent from `RMA_CROP_PROFILES`) |
| Forced sale | terminal NAV basis only, not a sale tool |
| Post-harvest grading | **upgrades a sample lot to A** (F5) |
| `ware_potato` on another crop / sample lot | **accepted** (F6) |
