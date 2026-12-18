# Stage 6 - Lot value cap

- Status: **works as specified** (the cap is real and fail-closed); it is also the mechanism that kills the standing premium (F63-02).
- Fixed seed: `--seed 1` (probe draws no RNG).
- Observed ledger delta: book 650c/unit, channel quote 709c -> settled 650c, cash +5,900c (6,500c gross - 600c labour), inventory -10. Book 325c/unit, quote 709c -> settled 325c, cash +2,650c. With no book value the same lot settles at the 709c quote.
- Source symbols inspected: `market-sale-paths.ts#settledLotPriceCents` (476-718), zero-quote guard (605-623), cap (681-708), `#qualityAdjustedPriceCents` (397-405), `market-channels.ts#sell_direct` call (1204-1222), `flower-enterprise.ts#settleFloristDemand` call (560-569), `markets.ts#spotQuoteForLot` (843-928).

## Probe command

Reuses the stage 4 dispatcher probe with `valueCents` 32,500 (book 325) and 65,000 (book 650) and standing 50:

```sh
cd /workspace/farmer-bench && bun -e "$(cat <<'PROBE'
import { loadCatalogBundle } from './src/farmbench/catalog/loader.ts';
import { buildStartingState } from './src/farmbench/engine/scenario.ts';
import { buildFlowerCoolerStructure } from './src/farmbench/engine/infrastructure-assets.ts';
import { createSession, invokeTool } from './src/farmbench/runner/dispatcher.ts';
const catalog = await loadCatalogBundle();
let base = buildStartingState(catalog);
base = buildFlowerCoolerStructure(base, { clock: base.clock });
const mkLot = (id, valuePerBunch) => ({ id, productId: 'cut_flowers', quantity: 100, unit: 'bunch', grade: 'florist_a',
  valueCents: Math.round(100 * valuePerBunch), storageStructureId: 'flower_cooler',
  storageQuality: { cropId: 'cut_flowers', storedYearIndex: base.clock.yearIndex, storedDay: base.clock.day, handlingClass: 'ornamental',
    flowerQuality: { grade: 'florist_a', turgorPct: 90, stemLengthCm: 55, bloomCount: 5, damagePct: 5, initialVaseLifeDays: 7, remainingVaseLifeDays: 7 } } });
for (const [label, value] of [['book325', 325], ['book650', 650]]) {
  const session = createSession({ state: { ...base, inventory: [...base.inventory, mkLot('FL-'+label, value)] }, catalog });
  const cash0 = session.run.state.finance.cashCents;
  const env = await invokeTool(session, 'sell_direct', { channel:'florist_direct', crop:'cut_flowers', quantity:10, lotId:'FL-'+label });
  console.log(label, 'price', env.data?.priceCentsPerUnit, 'cashDelta', session.run.state.finance.cashCents - cash0);
}
PROBE
)"
```

Observed: `book325 price 325 cashDelta 2650`, `book650 price 650 cashDelta 5900`.

## What works

- `settledLotPriceCents` reads the grade handed in (the callers hand in state-derived grades), applies the canonical haircut, and takes the **lower** of the booked value per unit and the graded quote. A lot's book can only reduce the payable, never raise it above the quote.
- A zero market quote stays zero: the guard returns `priceCentsPerUnit: 0` with an `UNSELLABLE_CROP` refusal even when the lot carries a value or a counterparty floor - no booked value can lift it.
- The only exceptions are explicit and state-owned: `bookValueIsCostBasisOnly` (finished goods, `processed_*` ids) and `stateDerivedValueFactor` (sugar beet's persisted quality factor, capped at 1.2). Neither is reachable from a flower lot.
- Delivery-miss penalties and reputation are applied after the grade floor, once each.

## What is broken for an AI agent

- For ornamental lots the booked harvest value is **always** at or below the graded market quote (book = `base × (1-d) × f`, `f <= 1`; quote = `base × (1 + premium×standing/100) × (1-d)`, premium >= 0). The "cap" is therefore the payable, and the whole direct-channel and standing premium is discarded. The lot value behaves as a price ceiling, not as a cost basis.

## Fix

- `market-channels.ts#sell_direct`: pass `bookValueIsCostBasisOnly: isFlowerLot(lot)` (or an equivalent flag) when the channel quote is engine-derived, so a perishable ornamental's book is a cost basis and the graded bunch quote is payable.
- Alternatively re-book the flower lot at `qualityAdjustedPriceCents(marketPrice, grade)` at harvest, so the cap equals the grade quote rather than the reference price.
