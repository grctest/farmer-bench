# Stage 13 - Profit, invariants and repeatability

**Verdict: Partially functional.** Rotation memory, shared Sclerotinia pressure, residue carry and the year-unique zoned lot ids are durable across seasons in source. Technical support is good; economic viability is **not established** (no fixed-seed run), and the storage/harvest unit defects from stages 9-12 undermine a second season that holds grain. One Low finding on disagreeing seed-cost authorities (SUF-13).

## Claim under test

Reconcile a fixed-seed 365-day sunflower year through seed, N/P/K, lime, protection, planting operations, hive cost, fuel, drying, freight, insurance and custom work, then through the graded 25 c/lb sale, receivables, inventory and NAV. Test that the paid hive boost justifies its cost, that ignoring pollination leaves money on the table, repeat a second season to prove the two-year rotation interval, Sclerotinia pressure and stubble state, and prove guard paths fail safely. Do not infer profitability from the scripted reference or one seed; keep lb/ac and c/lb distinct.

## Evidence matrix

| Gate | Result | Evidence | Class |
|---|---|---|---|
| Fixed-seed 365-day reconciliation | **Not performed** | Source-only audit; no runtime probe, no model provider, no test suite executed | - |
| Opening economics | Committed artifact | `docs/reference/scripted-year-baseline.json` - scripted driver unprofitable on seeds 1-3 (-23,045,970 / -27,508,202 / -16,597,981 c); `profitable` flags checked against recomputed profit | committed-artifact |
| Hive boost cost vs benefit | Source arithmetic | `pollinationFactor` max 1.075 (+7.5%); at 2,200 lb/ac x 25 c = $550/ac the gain is <= $41/ac. 0.5 hives/ac x 40 ac = 20 hives x 25,000 c = $5,000 ($125/ac) at catalog hive value. Sunflower alone does not repay the hive; sharing across fields/honey could | source-verified arithmetic |
| Ignoring pollination leaves money on the table | Bounded | Up to +7.5% value plus the flowering growth term; worth at most ~$41/ac at the ceiling | source-verified |
| Two-year rotation interval durable | Live | `ROTATION_INTERVAL_YEARS.sunflower = 2`; `fieldHistory` kept four seasons; `rotationAcceptance` penalty; Sclerotinia host group persists | source-verified |
| Shared Sclerotinia pressure durable | Live | `ROTATION_PATHOGEN_HOST_GROUPS` dry bean/sunflower/cut flowers; harvest disease branch (whole field) | source-verified |
| Stubble/residue state durable | Live | `stubble_crop` flag; `residueKgHa`, `lastHarvestCropId`, mulch eligibility carried on the field; tillage policy persists | source-verified |
| Second-season inventory safety | Improved | Zone harvest lot id includes `-Y${yearIndex}` (and a cut suffix), so a repeat crop no longer collides with an unsold prior lot; `assertStateInvariants` enforces inventory id uniqueness | source-verified |
| Guard: late planting | Safe | Priced slope + `void_uninsured` 0.7 fitness, not a crash | source-verified |
| Guard: untrafficable field | Safe | Work windows and GDD gate; work queues or degrades with priced mud wear | source-verified |
| Guard: broken combine | Safe | `outOfService`/`readyTick`, repair quote, paused orders resumed by machine id; a "down" combine cannot be bound to more work | source-verified |
| Guard: damp self-heating bin | Safe but unrecoverable | Oilseed heating gate + loss + notice; no drying remedy (SUF-02) | source-verified |
| lb/ac and c/lb kept distinct | Live | Yield unit `lb`, quote unit `lb`, `oilseedLbPerBushel` only for genuine bu conversions | source-verified |
| Seed-cost authorities agree | **No** | `seed-sunflower` 1 c/seed x 22,000 = 22,000 c/ac; engine varieties 6,200-7,400 c/ac; catalog 10%-of-gross floor ~5,500 c/ac (SUF-13) | source-verified |

## Finding

**SUF-13 (Low) - three provisional seed-cost authorities disagree by ~3-4x.** `catalog/data/products/seed.json` prices `seed-sunflower` at 1 c/seed (22,000 c/ac at the 22,000 seeds/ac rate), `engine/varieties.ts` prices the two sunflower rows at 6,200/7,400 c/ac, and `catalog/economics.ts#FLOOR_PRICED_SEED_COST_SHARE` (10% of $550 gross = ~5,500 c/ac) is the fallback used when a seed cost is missing. All are tagged `estimate/low`; the purchase path charges the SKU price, so the variety and floor figures are advisory. The $220/ac seed bill is 40% of gross revenue at the yield ceiling, which materially changes the profitability question. Exact fix and scenarios in `findings-and-fixes.md`.

## Notes

- Economic result: source arithmetic suggests sunflower at the ceiling grosses $550/ac against a $220/ac seed cost plus N/P/K, fuel, insurance and protection - viability is tight and unresolved. No profitability claim is made for the entity. The scripted reference year is unprofitable (committed artifact), and the prompt forbids inferring crop profitability from it.
- Repeatability of the *sale* loop is sound (year-unique ids, idempotent settlement keys, one quote authority); repeatability of the *storage* loop is weakened by the inaccessibility of drying for lb lots.
