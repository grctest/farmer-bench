# Stage 8 - Settlement and evidence: does the value actually land in cash, receivables, NAV or buyer standing?

**Status: mint defect. Cash and standing move, but the inventory contra-leg is missing on the demand path and the price upside is capped, so NAV does not respond honestly to a pulse (F-02, F-04).**

## Probe

```sh
# from /workspace/farmer-bench
bun run prompt_results/agent-sales-readiness-v2/64-flower-holiday-demand-farmer/probes/probe-64-flower-holiday.ts
```

- Fixed seed: `'1'` primary; `'2'` direction check (demand cap 211 vs 249).
- Observed ledger/state deltas (per 100 bunches, book 650c/bunch):
  - `sell_direct` florist at a 650c close: cash **+59,000c** (65,000c revenue − 6,000c labour), inventory **−100 bunches** and **−65,000c** value, standing **50 → 52**.
  - `settle_florist_demand` 100 bunches at 650c: cash **+65,000c**, inventory **−100 bunches**, inventory value **−0c**, leftover **200 bunches stamped `cull` at 195,000c**.
  - Forged price aliases: ignored; same 65,000c.
  - Same-day repeat: `ALREADY_SETTLED`, **0c** cash and **0** inventory delta.
- Captured output: `probes/probe-64-flower-holiday.seed1.out`.

```
PROBE spike-capture {
  marketPriceCents: 300, directPriceCentsPerUnit: 327, directCashDelta: 26700, demandRevenueCents: 15000,
  marketPriceCents: 650, directPriceCentsPerUnit: 650, directCashDelta: 59000, demandRevenueCents: 32500,
  marketPriceCents: 1000, directPriceCentsPerUnit: 650, directCashDelta: 59000, demandRevenueCents: 32500,
}
PROBE forged-and-repeat {
  forgedCode: "OK", forgedIgnoredArgs: [ "demandCapBunches", "priceCents" ],
  forgedRevenueCents: 65000, forgedCashDelta: 65000,
  leftoverLot: { quantity: 200, valueCents: 195000, grade: "cull" },
  repeatCode: "ALREADY_SETTLED", repeatCashDelta: 0, repeatInventoryDelta: 0,
}
PROBE cooler-gate {
  directCode: "COOLING_REQUIRED", directEnablingTool: "hold_flowers",
  demandCode: "OK", demandRevenueCents: 6500,
}
```

## What works

- `sell_direct` settles end-to-end: `settledLotPriceCents` prices the lot, `sellSpotLot` consumes inventory through `consumeInventoryQuantity` (`src/farmbench/engine/storage-logistics.ts`, lines 873-917, which reduces `valueCents` proportionally), posts a balanced cash/crop-sales entry, charges labour, and moves buyer standing (`market-channels.ts` lines 1258-1375). The counter persists per day.
- `settle_florist_demand` posts real cash: `cash` debit / `crop_sales` credit (`flower-enterprise.ts` lines 614-633) and re-reads cash from the ledger (`accountBalanceCents(ledger, 'cash')`, line 640). The probe's +65,000c is a real ledger effect, not a notice.
- Settlement is idempotent per day and refuses a repeat with a named `ALREADY_SETTLED`.
- Caller price aliases do not move cash (stage 7).

## What is broken or missing

1. **Missing inventory contra-leg (F-02, mint).** `settleFloristDemand`'s inventory rewrite (`flower-enterprise.ts` lines 583-613) changes `quantity` and `grade` but never `valueCents`, and it does not use `consumeInventoryQuantity`. The ledger entry is balanced (cash vs crop_sales), but total assets rise: 65,000c cash is added while the 195,000c inventory asset remains on a 200-bunch cull lot. NAV sums `lot.valueCents` (`scoring.ts` lines 771-774), so the score is overstated by the retained value of the sold/culled bunches.
2. **Price upside is unreachable (F-04).** `settledLotPriceCents` returns `min(settledValueCentsPerUnit, gradeAdjustedMarketPriceCents)` for ordinary lots (`market-sale-paths.ts` lines 694-698). Harvest book value is `base_price × valueFactor × bookedHoursFactor ≤ 650c` (`crop-completion.ts` lines 1592-1601; `valueFactor` for flowers is `1 - GRADE_DISCOUNTS[grade]`, capped at 1, `crop-quality.ts` line 942; `flowerCutHoursValueFactor ≤ 1`, `labor.ts` lines 207-215). Probe: a 1000c close still settled at 650c, and a 300c close settled at 327c. The agent carries all the downside and none of the holiday upside.
3. **Two settlement prices for the same bunch (F-05).** At a 300c close `sell_direct` paid 327c and `settle_florist_demand` paid 300c; at 650c both paid 650c but only `sell_direct` charged 6,000c labour. The demand cap is annual 120-480 bunches versus 2,400/day on the channel.
4. **The demand path bypasses the cold-chain gate (F-13).** `sell_direct` refuses a flower lot without a serviceable cooler (`market-channels.ts` lines 799-814 → `infrastructure-assets.ts#flowerCoolingGate`), but `settleFloristDemand` has no cooler check and settled successfully in a state with no flower cooler.

## A fixed-seed "year" reading

A full 365-day loop cannot be honestly claimed for this lens: the flower cut windows are days 93-204, the holiday peak is day 45 (outside them), and the demand cap is annual. The probe instead walks the full 365-day seeded close vector (stage 2) and settles the reachable sale paths at fixed closes. No 365-day run was executed, and none is needed to establish the defects above because each is a single-call state transition.

## Source symbols inspected

- `src/farmbench/engine/flower-enterprise.ts#settleFloristDemand`
- `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`
- `src/farmbench/engine/storage-logistics.ts#consumeInventoryQuantity`
- `src/farmbench/tools/registry/market-channels.ts#marketChannelsToolEntries` (`sell_direct`)
- `src/farmbench/tools/registry/diversification.ts#diversificationToolEntries` (`settle_florist_demand`)
- `src/farmbench/engine/crop-completion.ts` (flower harvest value)
- `src/farmbench/engine/crop-quality.ts#harvestQualityOverlay`
- `src/farmbench/engine/labor.ts#flowerCutHoursValueFactor`
- `src/farmbench/engine/scoring.ts#computeNav`
- `src/farmbench/engine/infrastructure-assets.ts#flowerCoolingGate`

## Fix

- In `settleFloristDemand`, consume taken bunches through `consumeInventoryQuantity` and write the leftover lot down to its cull basis, posting `losses`/`inventory` for the difference. Never stamp `cull` while keeping `florist_a` value.
- In `settledLotPriceCents`, treat a stored commodity lot's book value as cost basis (the existing `bookValueIsCostBasisOnly` flag) or revalue lots at the evening close, so a price spike can actually be captured.
- Unify the two florist settlement paths, including the cooler gate and the capacity counter.
