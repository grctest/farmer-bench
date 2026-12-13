# Stage 5 - Profit

Stage question: does the sample dockage reach cash once, and does a cool dry bin show a real counterfactual advantage?

## What works

- The grade discount posts exactly once: `settledLotPriceCents` applies `qualityAdjustedPriceCents(base, grade)` (`src/farmbench/engine/market-sale-paths.ts:398-406`, `561-577`), and `sellSpot` posts at that engine quote with no second grade haircut (`src/farmbench/engine/markets.ts:786-830`).
- The lot book value caps payable cash at the grade-adjusted market price (`src/farmbench/engine/market-sale-paths.ts:683-690`).
- The settlement ticket's `mycotoxin_dockage` line is declared and printed (`src/farmbench/engine/elevator.ts:895`, `958`) but no handler supplies it (grep finds only the interface and the line), so the mycotoxin penalty reaches cash once through the grade, not twice through the ticket - today.
- NAV reads lot book value (`src/farmbench/engine/scoring.ts:800-810`, `1063-1069`), and the forced-liquidation view applies the published 0.85 inventory haircut (`src/farmbench/engine/scoring.ts:1084-1093`).
- A cool dry bin genuinely lowers the index: the equilibrium moisture can only lower effective moisture (`src/farmbench/engine/drying.ts:1348-1356`), and `aerationEquilibriumTargetPct` is persisted by an aeration run (`src/farmbench/engine/storage-logistics.ts:93-113`) and read by the shared context builder (`src/farmbench/engine/drying.ts:1274-1298`).

## What is broken or missing for an AI agent

- **The counterfactual was not run** - runtime not re-probed. Direction is source-implied (cooler temperature and lower equilibrium both lower the index, and hours are monotone), magnitude is unmeasured. Existing paired lenses vary grade labels, not the composition (`src/farmbench/runner/lifecycle-drivers-environmental.ts:1193-1210`).
- **The counterfactual is confounded by the unrecorded temperature.** Since both arms of a "cool bin vs warm bin" test would default to the same 20 C unless the agent aerates, a paired lens would measure the aeration action, not the weather (F63-2).
- **NAV does not mark down a sample/refused lot.** `computeNav` sums `lot.valueCents`, which the sale-time sample cap never rewrites, so a barley lot refused at every outlet (DON >= 50) still carries full book value in NAV while its realizable cash is zero plus a disposal cost (F63-9).
- **The readout that a sale decision rests on can be inconsistent** with the executed quote (F63-1), so an agent optimizing the displayed number can be surprised by the settled cash.

## Verdict

Cash settlement is real and single-counted; the counterfactual is unmeasured and confounded, and NAV overstates condemned lots.
