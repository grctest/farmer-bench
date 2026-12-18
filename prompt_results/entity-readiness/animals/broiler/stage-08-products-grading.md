# Stage 8 - Products and quality grading

**Verdict: partially functional.** The grade is state-derived and a caller cannot override it, but the FCR leg of the grade is inert and the two processing outlets value the same carcass on different weight bases. Findings: **BR-06 (Medium), BR-10 (High)**.

Run identity as in `README.md`; no run was executed.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | pass | `process_livestock` (animal-care), `send_to_processing` (markets), `sell_product` (livestock product sale), `collect`. |
| Reachable | pass | Products are `meat-chicken` and `manure` (catalog). `process_livestock` requires `animal.products.includes(productId)`; the sale gate requires maturity on the processing outlets. |
| Executed | pass | `src/farmbench/engine/livestock-processing.ts#meatChickenGrade` is called by both the process handler and `send_to_processing`; `#processorDeliveryAcceptance` enforces weight bounds, welfare floor and slot capacity. |
| Effective | partial | Grade inputs are persisted state (weight, health, welfare, disease, quarantine) and the lot carries a `processingQuality` snapshot so a later label cannot upgrade it. But `feedConversionAtWeight` maxes at 2.16 against 2.2/2.6 docks, so the FCR leg never fires (BR-06), and `livestockProductLotAmounts` values live pounds while `send_to_processing` values dressed pounds (BR-10). |
| Observable | pass | Results publish `carcassGrade`, `gradeMultiplier`, `welfareScore`, `payoutBasis`, `feedConversionRatio`, `lateSaleFeedWaste`. |
| Settled | pass | `process_livestock` posts inventory/livestock/livestock_sales; `send_to_processing` books a receivable and collects it on the pickup day through the scheduled `processing` item; `sell_product` settles cash at sale. |
| Repeatable | pass | Each outlet is re-invocable; slots are persisted per processor/day. |

## Trace

| Step | Exact source symbol | Evidence class | Detail |
|---|---|---|---|
| Tool/schema | `process_livestock`; `send_to_processing`; `sell_product` | source-verified | Caller `grade`/`weightKg`/`avgWeightKg` are echoed as ignored. |
| Availability | `process_livestock` prerequisite `livestock`; `sell_product` livestock-only or processed-goods gated. | source-verified | - |
| Handler | `src/farmbench/tools/registry/animal-care.ts#animalCareToolEntries` (`process_livestock`); `src/farmbench/tools/registry/markets.ts#marketsToolEntries` (`send_to_processing`); `src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct` | source-verified | Grade computed in-handler from herd state. |
| Engine mutation | head/value removal; inventory lot creation; receivable/scheduled item; processor slot ledger; reputation | source-verified | `removeHeadAndValue` is the one-writer removal. |
| Scheduler/Night caller | Night `processing` pickup items (`processorPickupOutcome`) | source-verified | A missed truck reschedules 3 days and cuts pay 10-20%.
| Persisted state/invariants | inventory lot provenance/lineage; processor slot ledger; `processingQuality` snapshot | source-verified | - |
| Observation | `cohortStatus`, `get_herd_status`, sale result fields | source-verified | - |
| Ledger/NAV | inventory debit at processing; receivable/cash at delivery; cash at product sale | source-verified | - |

## Findings

- **BR-06 (Medium)** - the FCR leg of `meatChickenGrade` is inert at attainable FCR.
- **BR-10 (High)** - live-lb (live cull, `process_livestock` lot) versus dressed-lb (`send_to_processing`) valuation of the same bird, ~39% apart.

## Notes

- A heat-stressed, diseased or withdrawn batch cannot ship as a premium carcass: disease/quarantine/welfare force `processing` grade, and withdrawal blocks the outlet before head moves.
- `live_sale_only` is descriptive (`enterpriseDailyOutput`), but the daily product accrual really is zero for broilers, so no daily NAV gain is posted from product units. The separate condition-based NAV uplift is BR-21.
- `process_livestock` recognizes the conversion gain (`livestock_sales`) at processing rather than at the product sale; cash is still booked at sale. Noted, not ranked.
- Not re-probed: actual grade outcomes.
