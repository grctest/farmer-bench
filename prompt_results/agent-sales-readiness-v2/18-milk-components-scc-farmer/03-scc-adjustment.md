# 03 — SCC adjustment (`sccPriceAdjustmentCentsPerCwt`)

**Question:** find live callers of `sccPriceAdjustmentCentsPerCwt`; does an SCC tier change cash?

## Verdict

**Live and real — SCC tiers change the settled multiplier and cash; but the ladder has gaps and the loop to reach low SCC is broken over a season (see findings).**

## Live-caller chain (`source-verified`)

`src/farmbench/engine/calibrated-livestock.ts#sccPriceAdjustmentCentsPerCwt` (line 411) is called by
`src/farmbench/engine/dairy-operations.ts#milkSettlementMultiplier` (line 1167), which is called by:
- `dairy-operations.ts#milkComponentPricing` (line 1352) → live from `collectLivestock` (line 1749) and `sellLivestockProduct` (line 1317);
- `dairy-operations.ts#milkSccDiscountFactor` (line 1090);
- `dairy-operations.ts#milkOutletBlock` (line 847) → live from the sale gate in `sellLivestockProduct` (line 1085).

The unit convention is converted once: `milkSettlementMultiplier` passes `somaticCellsPerMl: input.scc * 1000` (`dairy-operations.ts:1165-1170`). `lat.md/livestock.md#Dairy and processing` and `lat.md/enterprise-economics.md` document the single SCC ladder.

## Probe evidence (`runtime-probed`, seed 1)

Pure `milkSettlementMultiplier` (fat 3.8 / protein 3.1):
- scc 50 (50k cells/mL): `sccDiscount 1.022` (premium +40 c/cwt)
- scc 150 (150k): `sccDiscount 1.000`
- scc 400 (400k): `sccDiscount 0.959` (penalty −75 c/cwt)
- scc 800 (800k): `rejected: true`, `netMultiplier: 0`

Live dispatcher (`manage_livestock collect` then `sell_product`):
- herd scc 50 → lot scc 50, net **0.963**, sale **revenue 9542**
- herd scc 400 → lot scc 400, net **0.900**, sale **revenue 8841**
- herd scc 800 → collect **SCC_DUMPED** (no lot, no cash)

So an SCC tier change does move cash (9,542 → 8,841 at 400k; reject at 800k).

## What is broken or missing

1. **The collect gate (400k) hides the settlement ladder's top band and reject.**
   `collectLivestock` passes `sccLimit: 400` to `milkAndBlock` (`registry-livestock.ts:1682`), so a herd above 400k dumps before a lot exists. `sccPriceAdjustmentCentsPerCwt` only penalises at 350–500k and rejects at ≥750k. The 500–750k band and the 750k sale reject are unreachable for freshly collected milk; the only path to `SCC_REJECTED` at sale is a lot collected ≤400k whose frozen scc happens to be ≥750k (impossible from a fresh collect) or the fallback where a herd's live scc is used with no lot.
   *Fix:* use one ladder — pass the calibrated reject (750) into the collect gate (or lower the calibrate ladder to 400k), and add a regression for both boundaries.

2. **The SCC ladder itself has dead zones: 100–350k and 500–750k yield zero adjustment.**
   `sccPriceAdjustmentCentsPerCwt` only returns premium (≤100k), penalty (350–500k) or zero. An agent improving SCC from 300k to 150k sees no cash change, which weakens the "manage SCC" decision signal.
   *Fix:* make the adjustment continuous/monotone on the band table, or extend the published bands, and surface the expected `sccDiscount` in observation.

3. **The withdrawal/mastitis loop keeps SCC above 400k for good** (see [findings-and-fixes.md](findings-and-fixes.md) F-02): treat_mastitis → 16-tick withdrawal → collect blocked → missed=2 Night → `mastitisRiskFromMissedMilking` adds a case (`addedCases:1, sccUplift:380`) → SCC back >400k → repeated. Probe: 11 treatment cycles, 25 `WITHDRAWAL_BLOCKED` sale attempts, 44 withdrawal collection blocks.

## Fixes

- Unify the collect and settlement SCC thresholds (`dairy-operations.ts#MILK_SCC_THRESHOLDS` and `CALIBRATED_DAIRY`).
- Close the 100–350k / 500–750k dead zones.
- See F-02 for the withdrawal/mastitis circuit breaker.

