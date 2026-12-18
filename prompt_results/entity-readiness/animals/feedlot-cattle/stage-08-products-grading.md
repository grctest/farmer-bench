# Stage 8 - Products and quality grading

**Verdict: partial.** Grade is derived from persisted pen truth at both carcass outlets and a better grade really pays more, but the two outlets price different pounds (62% dressed carcass versus live pounds), so the same pen is worth ~1.61x more through the process-then-sell route.

## Evidence matrix

| Gate | Evidence | Class | Verdict |
|---|---|---|---|
| Exposed | `send_to_processing` order 66, markets domain, M/A/E (`src/farmbench/tools/registry/markets.ts:1415-1424`); `process_livestock` order 92.5, livestock domain, M/A/E (`src/farmbench/tools/registry/animal-care.ts:1153-1164`); `sell_product` order 52 (`markets.ts:909-918`). | source-verified | pass |
| Reachable | Both carcass routes need a live herd; `process_livestock` additionally needs the sale gate to clear and the feedlot readiness class to be `ready` (`animal-care.ts:1283-1331`); `send_to_processing` needs a processor slot and delivery acceptance (`markets.ts:1583-1615, 1750-1777`). | source-verified | pass |
| Executed | `beefCarcassGrade` derives prime/choice/select/standard from persisted `avgWeightKg` share of 650 kg, capped by ration completeness, health and disease (`src/farmbench/engine/livestock-processing.ts:296-330`); `beefCarcassGradeForHerd` reads the herd fields (`332-345`). `send_to_processing` computes `weightLb = avgWeightKg * 2.20462`, then `payoutPerHead = round(weightLb * 0.62 * 210 * gradeMultiplier(grade))` (`markets.ts:1650-1695`). `process_livestock` mints a lot with `livestockProductLotAmounts`: for a `lb` product, `quantity = round(head * avgWeightKg / KG_PER_LB)` - live pounds - valued at 210c/lb (`src/farmbench/engine/animal-enterprises.ts:159-195`; `animal-care.ts:1332-1340`). `sell_product` then prices the lot through `settledLotPriceCents` using the persisted lot grade (`registry-livestock-sales.ts:646-701`). | source-verified | pass |
| Effective | Grade moves price through `gradeMultiplier`: prime 1.0, choice 0.98, select 0.9, standard 0.72 (`src/farmbench/engine/grade-discounts.ts:15-22`; `src/farmbench/engine/market-sale-paths.ts:744-748`). Caller grade/weight args are ignored (`markets.ts:1726-1736`; `IGNORED_SALE_PRICE_ARGS`). **But the weight basis differs:** at 650 kg (1,433 lb), `send_to_processing` pays 1,433 x 0.62 = 888.5 lb x 210 = 186,577c/head before grade, while the processed lot carries 1,433 lb x 210 = 300,931c/head before grade. | source-verified | **fail on parity** |
| Observable and recoverable | `payoutBasis` names "graded carcass at 62% dressing per head (grade)" for the processor route (`markets.ts:1695`); the processed lot persists `grade`, `processingQuality` (welfare, weight, health, disease) and herd provenance (`animal-care.ts:1403-1501`). | source-verified | pass |
| Settled and durable | Processor route removes head/value and books a `processing` receivable settled by the Night market pass (`markets.ts:1871-1950`; `src/farmbench/engine/market-system.ts#settleDueProcessing`). Process route mints inventory, then `sell_product` posts cash; both use one balanced ledger and the shared grade table. | source-verified | pass |
| Repeatable and economical | Grade is sticky on the lot: a later label cannot upgrade it (`registry-livestock-sales.ts:653-670`). The welfare multiplier is applied on top at both outlets (`markets.ts:1826-1833`; `registry-livestock-sales.ts:1072-1073`). | source-verified | pass |

## Trace

- **Public tool/action:** `send_to_processing` (`herdId`, `headCount`, `pickupDay`, `transportCondition`), `process_livestock` (`herdId`, `headCount`, `product`), `sell_product` (`product`, `qty`).
- **Registration/availability:** markets group orders 52 and 66; livestock process at 92.5; all M/A/E.
- **Handler:** `markets.ts#send_to_processing`; `animal-care.ts#process_livestock`; `registry-livestock-sales.ts#sellLivestockProduct`.
- **Engine mutation:** herd head/value removal, scheduled receivable, ledger; or inventory lot + processing quality.
- **Scheduler/Night caller:** market system `settleDueProcessing` for the receivable; the feedlot tick for the pen that produced the weight.
- **Persisted state/invariants:** `scheduled[]`, `inventory[]`, herd movements, `processorSlotLedger`; `assertInventorySeams`.
- **Observation/alert:** cull/readiness reason, payout basis, lot provenance.
- **Ledger/NAV settlement:** receivable -> cash; inventory -> cash at sale; NAV counts livestock at 0.85 and inventory at its bucket haircut.

## Grading reality

- **Inputs that move the grade:** live weight (share of 650), ration completeness (grain+hay), health, any active disease. Nothing else.
- **Herd at 650 kg, grain+hay, health 95, no disease:** `prime`.
- **Herd at 650 kg, hay only:** `standard` (ration incomplete cap).
- **Herd at 650 kg, disease active:** `standard`.
- **Herd at 455-552 kg:** `select` by weight.
- **Caller overrides:** none - a `grade` argument is echoed as ignored.

## Findings

- FB-F2: weight-basis disagreement between the two graded-carcass outlets.
