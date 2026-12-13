# Stage 5 - Pollination contracts: does heat-scaled pollination reduce settlement?

Verdict: **PARTIAL**. Settlement is weather-sensitive (rain, wind, drought) and
collapses when the crop stand fails, but heat itself is not priced.

## The live path

- Contracts are offered from GDD-projected crop windows or the catalog nectar
  season (`registry-apiary-contracts.ts` 59-208), accepted with a deposit
  (`346-578`), and settled at `endDay` night in `createApiarySystem`
  (`bees.ts` 1665-1839).
- `forageScale = max(0.4, min(1, forageIndex({... blooming: true, smokeIndex,
  droughtSeverity})))` (`bees.ts` 1728-1737) scales the fee factor.
- `feeFactor = (1 - falloutFeeDock) * forageScale * coverage *
  settlementRiskFactor` (`bees.ts` 1745-1749).
- Delivery requires the contracted colony to be live and its field stand to be
  flowering with at least one bloom-overlap day (`bees.ts` 1674-1698). A
  failed stand (`stage === 'failed'`) delivers nothing, so the contract
  settles at the 25% booking fee (`bees.ts` 1762-1771).
- Heavy rain at bloom grounds foragers and drives `forageIndex` to 0
  (`apiary-quality.ts` 419-420), leaving the 0.4 floor.

## What is broken for an agent

1. Heat is not in the settlement. `forageIndex`'s temperature term saturates at
   a 25 C mean and has no upper penalty (`apiary-quality.ts` 421-427), so a
   heat wave with adequate moisture leaves the fee factor unchanged. Heat only
   matters if it kills the stand outright (then delivery is zero). See F34-01.
2. The apiary's drought severity here is the local ladder (`bees.ts`
   1125-1135), not the persisted event severity, so settlement under a light
   drought event is harsher than the state band says (F34-02).
3. Settlement risk labels are advertised from GDD projections
   (`registry-apiary-contracts.ts` 124-129) and checked only for substring
   presence in the delivery basis (`bees.ts` 1803-1837); a mismatch is noted
   but the advertised factor is still used, so the label is not a guarantee.

## Fix

- Fold a bloom-time heat factor into the settlement's forage scale and publish
  it in `deliveryBasis` so the agent can see why a hot contract paid less
  (F34-01).
