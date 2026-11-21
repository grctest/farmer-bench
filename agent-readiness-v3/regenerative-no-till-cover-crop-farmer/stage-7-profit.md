# Stage 7 — Profit

"Does a fixed-seed 365-day no-till + cover-crop year produce a positive margin after cover seed and amendment costs?"

## Intended behavior

The prompt's goal is a profitable year from the narrow regenerative enterprise. `lat.md/enterprise-economics.md` and `README.md` frame profitability as a benchmark outcome, and `lat.md/agent-readiness.md:27,35` state that profitability floors and fixed-cost/yield calibration remain open because they need external economic data or a product decision. `docs/reference/scripted-year-baseline.json` is reproducibility evidence, not a profitability guarantee.

## What works now (verified, seed 1)

- All money movements in the loop are real and settle to the ledger: cover seed, amendments, and harvest/sale all post ledger entries and move `finance.cashCents` (`src/farmbench/engine/intercropping.ts:73-93`, `src/farmbench/engine/soil-amendments.ts:132-159`, `src/farmbench/runner/scripted.ts:586-603`).
- Crop revenue is no longer zero: fresh seed-1 driver probe booked `cropSaleRevenueCents: 439,926` from one sold lot (`r.cropSaleRevenueCents`), with zero rejected lots. The v1/v2 "every lot rejected, zero revenue" failure is gone.
- The regenerative mechanics that were supposed to create value are now live: per-species cover N credit (+55 kg N/ha clover), amortized amendment N, clamped uptake factors, per-tick residue/compaction/erosion benefits, and the zone rotation penalty reaching quality (stages 3-5). So a positive biological effect exists in principle.

## Cost stack (seed 1, 40-acre F-001, from probe `costCents` values)

| Item | Cost (cents) | Source |
|---|---|---|
| Clover cover seed (40 ac x 3,200) | 128,000 | `src/farmbench/engine/intercropping.ts:20-27` |
| Compost (40 ac x 4,200) | 168,000 | `src/farmbench/engine/soil-amendments.ts:15-23` |
| Biochar (40 ac x 9,800) | 392,000 | `soil-amendments.ts:24-32` |
| Mycorrhizal inoculant (40 ac x 2,600) | 104,000 | `soil-amendments.ts:33-41` |
| Seed treatment (40 ac x 1,500) | 60,000 | `soil-amendments.ts:42-50` |
| **Regenerative inputs total** | **852,000** (~$8,520) | sum of the above |

## What is broken / missing now

- **RN-3 (High, still-open):** the best available fixed-seed year is deeply negative. `runScriptedFarmYear('1').score.profitCents = -5,634,594` (~-$56.3k); `docs/reference/scripted-year-baseline.json` shows seeds 1/2/3 at `-5,634,594 / -5,100,325 / -4,928,778¢`, all `profitable: false`. Adding the ~852,000¢ regenerative input stack on top of an already-negative base can only worsen the margin, because no sale channel pays a soil-health or cover-crop premium. There is **no** fixed-seed 365-day regenerative year with a positive margin.
- `cropPlanBudget.expectedMarginCents` is not a usable predictor: it is caller arithmetic (`src/farmbench/engine/crop-plan.ts:76-124`) and the probe's optimistic plan coexisted with a ~-$56k realized season (RN-9).
- No amount of locally implementable tool wiring fixes this; the blockers are structural: fixed household/rent costs, calibrated yield levels, and the absence of an ecosystem/soil-health payment in the crop sale path. `lat.md/validity-evidence.md:11` and `lat.md/agent-readiness.md:35` explicitly defer these to external data.

## Exact fixes / path to profitability

1. Supply external economic data to calibrate fixed costs and realized yields (per `lat.md/agent-readiness.md:35`) before adding any profitability floor. Do not hard-code arbitrary constants.
2. If the persona is meant to be profitable, add a real revenue path for the regenerative practice — e.g. route verified cover/soil-carbon practice through the ecosystem-service credit market (`lat.md/enterprise-economics.md#Chains and sale paths` / `src/farmbench/engine/ecosystem-markets.ts#ecosystemCreditPaymentCents`) and pay it to cash — rather than inflating crop grades. This is a product decision.
3. Enforce honesty: keep `assumptionOnly` on `cropPlanBudget`, keep the baseline marked unprofitable, and gate any `profitable` claim on a checked `soldCropLots > 0` plus a positive margin.
4. Once (1) or (2) lands, add a persona-specific regression scenario (`no-till + clover + four amendments -> positive seed-1 margin`) so the economic claim is continuously verified.
