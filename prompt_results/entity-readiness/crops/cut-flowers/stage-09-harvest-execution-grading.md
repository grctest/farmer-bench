# Stage 09 — Harvest execution, bunch units and quality grading (`cut_flowers`)

## Stage question
Does a real cut mint an integer bunch lot with a unique id and a persisted florist grade, debit nutrient export per cut, avoid bushel/test-weight logic, and roll back rejected work?

## Gate verdicts

| Gate | Verdict | Evidence class | Basis |
|------|---------|----------------|-------|
| Exposed | Pass | source-verified | `harvest_field` + flower branch |
| Reachable | Pass | source-verified | requires flower cutter + crew |
| Executed | Pass | source-verified | `applyFlowerHarvestCompletion` |
| Effective | Pass | source-verified | lot minted with unit `bunch`, grade |
| Observable & recoverable | Pass | source-verified | queued on cooling/crew; no lot minted |
| Settled & durable | Pass | source-verified | lot persists in inventory |
| Repeatable & economical | Pass | source-verified | unique per cut via order id |

## Evidence matrix

| Claim | Exact location | Class | Verdict |
|-------|----------------|-------|---------|
| Flower branch routed | `src/farmbench/engine/crop-completion-harvest.ts:405-413` | source-verified | true |
| Lot minted as bunch unit with grade | `src/farmbench/engine/crop-completion.ts:1537-1558` (`harvestToInventory({unit:FLOWER_SALE_UNIT, grade:quality.grade, ...})`) | source-verified | true |
| Unique lot id per order/cut | `crop-completion.ts:1538` (`id: FL-${order.id}`) | source-verified | true |
| Moisture/test weight explicitly null | `crop-completion.ts:1544-1545` | source-verified | true |
| Rejected work does not mint a lot | `crop-completion.ts:1390-1400`, `:1446-1478`, `:1487-1498` (throws/queues before `harvestToInventory`) | source-verified | true |
| Nutrient export debited per cut | `crop-completion.ts:1508-1515` | source-verified | true |
| No bushel conversion of a bunch | `src/farmbench/engine/market-sale-paths.ts:289-300` (`bushelOnlyLotBlock`) | source-verified | true |
| Grade is state-derived, not caller | `flower-quality.ts:55-79`; harness passes no grade arg | source-verified | true |

## End-to-end trace
`harvest_field` → order activation (flower-scoped machine, crew) → `applyCropWorkOrderCompletion` → `applyFlowerHarvestCompletion` → readiness + cooling + overlay checks → `harvestToInventory` → inventory lot `{productId:cut_flowers, unit:'bunch', grade:'florist_*', storageQuality.flowerQuality}` → `postFlowerCutLabour` → ledger.

## Source-verified specifics
- The lot is genuinely bunch-denominated; `moisturePct` and `testWeight` are `null` by construction.
- Grade comes from `evaluateFlowerQuality`/`flowerHarvestGrade` on persisted stand health, so a caller cannot claim grade A.

## Gaps
- None material in the mint path. (Cooling capacity/physical link is stage 11.)
