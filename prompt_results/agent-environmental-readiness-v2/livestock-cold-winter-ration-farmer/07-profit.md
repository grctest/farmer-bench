# Stage 7 - Profit

## Assessment

- **Winter preparation has real costs.** Stored hay/silage is debited from
  inventory at its lot value and only consumed stored feed is charged
  (`src/farmbench/engine/livestock-nutrition.ts#topUpWinterReserve`:
  1046-1086; `src/farmbench/engine/livestock-tick.ts`:1621-1623); winter
  bedding consumes and charges straw (`src/farmbench/engine/livestock.ts`:
  487-518); shelter upgrades cost 8,000/22,000/60,000 cents
  (`src/farmbench/tools/livestock/registry-livestock-followups.ts`:1021-1027);
  a trough heater costs 3,500 cents
  (`src/farmbench/engine/water-operations.ts`:73-75, 544-576); a thaw costs
  1,800 (`src/farmbench/engine/livestock-constants.ts`:37-38) and a
  stock-water round up to 600 (`water-operations.ts`:75, 579-651).
- **Winter failures have real consequences.** Cold raises feed demand, frozen
  water and feed shortfalls cut condition, milk/egg output and can kill, and
  the lost book value is written down through the ledger
  (`src/farmbench/engine/livestock.ts`:671-681; 
  `src/farmbench/engine/livestock-tick-helpers.ts#settleMortality`).
- **The signal is distorted in both directions.** Housing has no operating
  cost and its published feed multiplier is not applied (N5), water heating
  can be made permanent for free (N1) or paid for without effect (N2), and
  reserve cover days are computed at summer need (N4). A winter-hardy agent
  is therefore under-charged for confinement and over-charged for some water
  protection, while its feed-planning readout is optimistic.
- **Committed reference (not this run):** the scripted-year baseline in
  `docs/reference/scripted-year-baseline.json` shows all three reference seeds
  unprofitable with zero harvested crop lots (terminal NAV 7.6M-18.5M cents
  against a 35.1M opening) - **committed-artifact**. It is not evidence about a
  winter-livestock strategy.
- **No fixed-seed 365-day run was executed in this audit** (operator compute
  limit), so no runtime profit number is claimed here.

## Assessment of the edge

The mechanics support a real edge - stock feed and bedding, house stock, keep
water open - and the loss channels are live. But the housing cost and the
water-heating seams currently price that edge wrongly, so a fixed-seed run
would reward winter preparation partly for the wrong reasons. Fixing N1, N2,
N4 and N5 is the prerequisite for calling the winter tech tree economically
honest.
