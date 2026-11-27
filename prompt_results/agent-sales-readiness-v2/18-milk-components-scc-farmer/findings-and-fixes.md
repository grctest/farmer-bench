# Findings and fixes — milk components, SCC and spoilage

All findings are **source-verified**; no runtime probe was run.

## F18-01 (Medium) — Grade label is not a second price
`milkGrade` (`dairy-operations.ts:432-455`) labels the same `netMultiplier` already paid (`:426-431`); the sale uses only `.grade` for display (`registry-livestock-sales.ts:967-971`). **Fix:** document that `netMultiplier` is the single charge and never apply a grade factor twice.

## F18-02 (Medium) — No payable dairy view before sale
`buildObservation` sales slices (`observe-views.ts:601`) contain no SCC tier/grade/tank status; component fields live only in the herd view (`observability.ts:1445-1447`). **Fix:** add a dairy sale slice with `netMultiplier`, `bulkScc` and cold-chain status.

## F18-03 (Low) — Public tool naming
`sellLivestockProduct` is internal (`registry-livestock-sales.ts:356`, re-exported `registry-livestock.ts:2511`); the dispatcher tool is `sell_product` (`markets.ts:654`). **Fix:** cite `sell_product` in agent docs and report the effective unit price in its result.

## F18-04 (Low) — Three spoilage paths
`tankDumpShare` (`:995-1004`), `milkSpoilageShare` (`:1021-1025`) and nightly `dumpedMilkLossCents` (`dairy-operations.ts:691-718`) are distinct. **Fix:** emit named receipt lines.

## Accepted / not defects
- `sccPriceAdjustmentCentsPerCwt` is live inside `milkSettlementMultiplier` (`dairy-operations.ts:640-654`) and reaches cash.
- Caller quality/tank arguments are ignored (`registry-livestock-sales.ts:363-380`).
- `milkAndBlock` is a real nightly gate (`livestock-cohorts.ts:995-1005`).
