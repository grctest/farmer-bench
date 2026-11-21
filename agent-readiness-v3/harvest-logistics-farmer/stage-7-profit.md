# Stage 7 — Profit

Does a fixed-seed 365-day year reward coordinated harvests and punish starved combines and late cancellations, or is logistics cosmetic?

## Intended behavior

The persona's stated goal is to turn a profit through coordination. `lat.md/scoring.md#NAV and outcomes` says `scoreFarmRun` is the single source of truth and `lat.md/agent-readiness.md` records that the reference scripted year is unprofitable (~$50k loss) on every seed because of open fixed-cost/yield calibration. The question for this audit is whether harvest logistics changes that outcome in the direction the strategy claims.

## What works now

- A 365-day dispatcher run completes and scores cleanly when the two crashing inputs are avoided. Probe 4 advanced 365 days via `advance_one_day` from seed 1 and called `scoreFarmRun(opening, terminal)` with outcome `completed`.
- The real contractor path does settle money: `hire_contractor` charges a quoted rate × acres and, on a mature crop, harvests into inventory through `applyCropWorkOrderCompletion` (`src/farmbench/tools/registry/machinery.ts:1125-1193`); `cancel_contractor_booking` charges the 25% penalty (`...machinery.ts:1359`). So late cancellations are genuinely punished on that path.

## What is broken or missing now

**Measured result (seed 1, 365 days, `scoreFarmRun`):**

| Run | Opening NAV | Terminal NAV | Change |
|-----|------------|--------------|--------|
| No-op control | 26,586,000¢ | 22,090,360¢ | −4,495,640¢ (~−$45k) |
| Cart + straw + one 2-day crew booking (90,000¢) | 26,586,000¢ | 22,000,360¢ | −4,585,640¢ (~−$45.9k) |

- **Coordination buys nothing.** Adding a grain-cart assignment (250 bu, starvation risk 0.722) and a `bale` straw-fate call changed terminal NAV by exactly zero. The crew booking changed it by exactly its 90,000¢ cost — a pure loss, because the "crew" does no harvest work. There is no yield, throughput, timeliness, or residue payoff anywhere in the loop.
- **Starved combines are not punished.** `starvationRisk` has no consumer in `src/farmbench/engine/scheduler/index.ts` or `src/farmbench/engine/yield.ts` (see stage 2). A small cart produces only a medium alert; harvest yield and duration are identical to a well-fed combine.
- **Late cancellations are only partially covered.** The `cancel_contractor_booking` path charges 25%, but `manage_harvest crew` has no cancel action, so the persona's own crew tool cannot be cancelled late or punished (stage 3).
- **The year remains unprofitable.** The ~$45k control loss is the known fixed-cost/yield calibration gap documented in `lat.md/agent-readiness.md#Post-v2 remediation pass` and `agent-readiness-v3/custom-hire-operator-farmer/README.md`; no local logistics change closes it. This item requires external economic data or a product decision, not an arbitrary constant.

## Exact fixes

1. Make coordination economically material by implementing the stage 2 and stage 5 fixes: feed `starvationRisk` into harvest throughput/yield settlement, and make `strawFate` change residue/nutrient state. Re-run the probe above; the coordinated run should beat the no-op control on a mature-crop year, not merely match it.
2. Route crew bookings through the priced contractor market and attach a real harvest work order (stage 3/6 fix), so the 90,000¢ buys harvest work rather than a calendar entry. Then compare "own-combine harvest" vs "booked crew harvest" NAV to verify the strategy pays.
3. Do **not** paper over the ~$45k reference loss with a logistics bonus constant. The profitability floor and fixed-cost/yield calibration are explicitly deferred to external data/product decision; any bonus here would be an unjustified physics change and would break golden comparability.
4. Publish a `harvest_logistics_year` reference artifact (analogous to `docs/reference/scripted-year-baseline.json`) that exercises cart/crew/straw tools through the dispatcher and records NAV, so "coordination pays" becomes a regression assertion rather than a claim.
