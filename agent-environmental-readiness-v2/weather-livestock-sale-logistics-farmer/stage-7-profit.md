# Stage 7 — Profit

**Design intent.** `lat.md/scoring.md#NAV and outcomes` makes NAV the single source of truth; `README.md:3-5` publishes the reference year and its profitability flags.

**What reaches cash.** Missed pickups and discounts are not cosmetic: `livestock.ts:615-634` cuts the scheduled receivable by 10–20 % and delays it three days, and `adjustReputation` docks processor standing (`:652-659`). `processorTransportSettlement` (`livestock-processing.ts:599+`) multiplies payouts by welfare/transport scores. So a well-timed sale genuinely collects more cash in a fixed-seed year.

**What breaks the profit proof.** (1) No `sale_logistics` driver exists in `lifecycle-drivers.ts`; `ENVIRONMENTAL_LENSES` (`lifecycle-drivers-environmental.ts:6-12`) has no logistics lens, so no published counterfactual shows timing pays. (2) The processor standing penalty is economically cosmetic for livestock sales: `reputationPriceMultiplier` is imported by `market-sale-paths.ts:2,130` and `observe-views.ts:318,696` (elevator/crop), but not by `registry-livestock-sales.ts`, so repeated misses do not worsen future sale prices. (3) Heat-forced misses are unreachable on seed 1 (probe: max 32.8 °C vs 38 °C trigger), so the heat side of the strategy cannot earn anything. (4) Reference profitCents seed 1 = −470,673, seeds 2/3 = +883,993/+1,511,275; the scripted driver is crop-and-layer only and never calls `sell_product` with `schedulePickup` or `send_to_processing`.

**Fix.** Add a `sale_logistics` careful/control driver with a published NAV delta; wire processor reputation into livestock sale pricing; recalibrate the heat trigger; have the scenario driver exercise timed pickups.
