# 03 — Dockage at sale

Confirm the bruise dockage reduces the price actually paid for root crops.

**Verdict: PASS (engine-priced, no caller override).** The dockage reaches cash through the
lot's booked value, which `settledLotPriceCents` caps against the engine quote.

## Source trace

- `src/farmbench/engine/markets.ts#spotQuoteForLot` (markets.ts:860-940) builds the one
  pre-sale quote from market state + `effectiveGradeForLot(lot)` + buyer standing and passes the
  lot's booked value into `settledLotPriceCents`.
- `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` (line 645-900) computes
  `payable = min(settledValueCentsPerUnit, gradeAdjustedMarketPriceCents)`; the lot's
  stone-docked `valueCentsPerUnit` is therefore a cap that can only reduce the payable.
- `src/farmbench/engine/markets.ts#sellSpotLot` (line 951+) re-derives the authoritative
  `spotQuoteForLot` and ignores any caller price unless `priceIsStateDerived`; a caller mark is
  rejected with `CALLER_PRICING_IGNORED` in the `sell_spot` handler
  (`src/farmbench/tools/registry/markets-tool-sell-spot.ts`).
- `lat.md/enterprise-economics.md` ("Chains and sale paths") and `lat.md/crops.md`
  ("Engine-authoritative settlement") state this single-authority rule.

## Runtime evidence (seed 1, zoned potato)

- `get_spot_quote` returned `priceCentsPerUnit: 917`, `marketPriceCentsPerUnit: 1200`,
  `gradeAdjustedMarketPriceCents: 1176`, `grade: "US No. 2"`, `source: "lot-value"`.
  `917 = 4,226,453 / 4,609` — the lot's stone-docked book value is the payable cap, below the
  grade-adjusted market quote.
- `sell_spot` without a price settled `code: "OK"`, `cashDelta: +4,215,887` for the first lot
  (4,609 cwt × 917 less the elevator handling/freight lines).
- `sell_spot` with `priceCentsPerUnit: 999999` returned
  `INVALID_SALE { rejectionCode: "CALLER_PRICING_IGNORED", ignoredArgs: ["priceCentsPerUnit"] }`
  and moved no cash — the engine quote is used regardless of caller price.
- CLEAN arm: `sell_spot` settled `cashDelta: +4,791,238` for the same grade and the same per-cwt
  quote (917), i.e. the stony arm paid **575,351c less per lot** purely from the stone quantity
  dockage (and the extra repair bill, see stage 04).

## Pre-sale surface (observation / quote)

- `get_observation` (`buildObservation` → `observe-views.ts#buildSalesObservationSlices`) publishes the
  saleable lot row: grade, `netQuoteCentsPerUnit`, `buyerStandingMultiplier`, `sellable` +
  `blockedTool`, and the stone block (`stoneLoad`, `stoneDockageShare`, `stoneDockagePct`).
- `get_spot_quote` returns the same authoritative per-unit quote with the refusal and
  `enablingTool` when the lot cannot be sold (`NO_CONTRACT` → predicts contract requirement).
- `tools/input-schema-fallbacks.json` exposes the query keys for these reads (`lotId`,
  `quantity`, `crop`), and no caller price key is accepted on `sell_spot`;
  `buyerStandingMultiplier` and `gradeAdjustedMarketPriceCents` surface the buyer terms before
  the sale is committed.
- **Gap:** on a zoned lot the observation's `stoneDockagePct` is null because the zoned lot
  carries no `harvestReport.stoneLoad` (finding F8) — the agent cannot see the dockage on the
  saleable-lot row even though it was settled.

## What is broken or missing for an AI agent

- Nothing blocks the agent path: the sale is priced by engine state and a caller price is refused.
- However, because the zoned path never applies the stone price factor (stage 02), the "price
  actually paid per cwt" is identical between stony and clean zoned lots (917 both): the dockage
  is felt only through lower tonnage.
- A potato lot cannot be sold at spot until an open contract exists (`NO_CONTRACT`), and that
  refusal arrives as an unregistered result code → `HARNESS_ERROR` (see findings #7).

## Fixes

- Inherit the stage-02 fix: once `soilGradingQualityFactor` is folded into `settleZonedHarvest`,
  the stone price drag will appear on the zoned lot value and therefore on the payable price.
- Register `NO_CONTRACT` in `src/farmbench/tools/tool-codes.ts#DOMAIN_REJECTION_CODES` and emit
  `enablingTool: 'sign_marketing_contract'` from `market-sale-paths.ts#noContractRefusal` so a
  spot attempt on an unsigned root crop reports a rejection, not a harness fault.
