# Stage 09 — Harvest execution, stem/bunch units and quality (`sunflower_flowers`)

## Stage question
Does a real cut mint an integer stem/bunch lot with a unique id, a persisted florist grade, nutrient removal debited, and no bushel or lb/ac conversion? Does rejected work roll back, and can a caller claim grade A for a storm-damaged stem?

## Gate verdicts

| Gate | Verdict | Evidence class | Basis |
|------|---------|----------------|-------|
| Exposed | Pass | source-verified | `harvest_field` + flower branch |
| Reachable | Pass | source-verified | flower cutter + crew |
| Executed | Pass | source-verified | `applyFlowerHarvestCompletion` |
| Effective | Pass | source-verified | bunch lot with grade |
| Observable & recoverable | Pass | source-verified | queues on cooling/crew |
| Settled & durable | Pass | source-verified | inventory persists |
| Repeatable & economical | Pass | source-verified | unique per order |

## Evidence matrix

| Claim | Exact location | Class | Verdict |
|-------|----------------|-------|---------|
| Flower branch routed | `src/farmbench/engine/crop-completion-harvest.ts:405-413` | source-verified | true |
| Bunch lot with grade | `src/farmbench/engine/crop-completion.ts:1537-1558` | source-verified | true |
| Unique lot id | `crop-completion.ts:1538` (`FL-${order.id}`) | source-verified | true |
| Moisture/test weight null | `crop-completion.ts:1544-1545` | source-verified | true |
| Rejected work mints no lot | `crop-completion.ts:1390-1400,1446-1478,1487-1498` | source-verified | true |
| Nutrient removal per cut | `crop-completion.ts:1508-1515` | source-verified | true |
| Caller cannot claim grade | grade from `flower-quality.ts:55`; no grade arg in harness | source-verified | true |
| Bushel gate blocks the bunch | `src/farmbench/engine/market-sale-paths.ts:289-300` | source-verified | true |

## End-to-end trace
`harvest_field` → activation (flower cutter, crew) → completion → checks → `harvestToInventory({unit:'bunch', grade})` → inventory → labour posting → ledger.

## Source-verified specifics
- The lot is count-based (`bunch`) and never carries grain moisture/test weight.
- Grade is state-derived (hail/frost/water/disease/delay), so a storm-damaged stem cannot be sold as grade A by label. Heat is **not** currently part of it: `floweringHotDays` is never passed into `evaluateFlowerQuality` (NEW-01, shared with CF-NEW-01).

## Gaps
- None material in the mint path; cold-chain link is stage 11.
