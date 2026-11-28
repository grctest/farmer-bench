# Findings and fixes — milk components, SCC and spoilage

Evidence tags: S = source-verified, R = runtime-probed, A = committed-artifact.

## Active findings

### F18-01 (Medium) — grade label is not a second price [S]
`milkGrade` (`dairy-operations.ts:432-455`) labels the same `netMultiplier` already paid (`:426-431`); the sale uses only `.grade` for display (`registry-livestock-sales.ts:965-972`). Fix: document `netMultiplier` as the single charge and publish it in the sale result; never apply a grade factor twice.

### F18-02 (Medium) — no payable dairy view before sale [S]
`buildObservation` sales slices (`observe-views.ts:602+`) contain no SCC tier/grade/tank status; components live in the `get_milk_quality` tool (`observability.ts:1379,1445-1456`) and tank/dump in the herd slice (`observe-views.ts:2228-2241`). Fix: add a dairy sale slice with `netMultiplier`, `bulkScc` and cold-chain status.

### F18-03 (Low) — public tool naming [S]
`sellLivestockProduct` is internal (`registry-livestock-sales.ts:356`); the dispatcher tool is `sell_product` (`registry/markets.ts:654`). Fix: cite `sell_product` in agent docs and report effective unit price.

### F18-04 (Low) — three spoilage paths [S]
`tankDumpShare` (`:995-1004`), `milkSpoilageShare` (`:1021-1025`) and nightly `dumpedMilkLossCents` (`dairy-operations.ts:691-718`) are distinct. Fix: emit named receipt lines.

## Resolved / now-fixed
- **"SCC never reaches `milkSettlementMultiplier`" seam: FALSE** — `dairy-operations.ts:640` calls `sccPriceAdjustmentCentsPerCwt` (`calibrated-livestock.ts:204`); the multiplier reaches cash at `registry-livestock-sales.ts:986-990`. [S]
- **Components reach amount paid** — `milkComponentPricing` (`dairy-operations.ts:727-769`) live at `registry-livestock-sales.ts:947` and `registry-livestock.ts:1343`. [S]
- **Cold-chain spoilage reduces settled cash; full break rejects** — `registry-livestock-sales.ts:995-1025`. [S]
- **`milkAndBlock` is a real gate** — `livestock-cohorts.ts:995`, `registry-livestock.ts:1285`, `registry-livestock-sales.ts:763`. [S]
- **Caller quality/tank args ignored** — `registry-livestock-sales.ts:365-380`. [S]

## Evidence boundary
No fresh 365-day `--seed 1` probe; published reference lens uses seed 3 (`deltaCents: 55910, pass: true`).
