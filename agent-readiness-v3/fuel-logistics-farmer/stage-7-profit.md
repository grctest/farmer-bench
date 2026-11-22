# Stage 7 - Profit

Intended behavior: over a fixed-seed 365-day season, bulk discipline should be rewarded and stockouts punished through cost and stalled work; fuel should not be cosmetic. `lat.md/scoring.md#NAV and outcomes` defines the NAV basis, `lat.md/validity-evidence.md#Baselines` records that the shipped economics lack a profitability floor and that fixed-cost/yield calibration is still pending, and `lat.md/agent-readiness.md#Agent readiness audits` lists that calibration as still open by design.

## What works now

- A full 365-day run completes through the public dispatcher with no crashes when the agent places at most one fuel order per tick. Seed-1 no-fuel baseline: 1,460 ticks, final clock yearIndex 1/day 1, `navCents 21,178,013`, `cashCents 4,593,345`, `fuelPostings 0`, `fuelExpense 0`. Cash fell by ~$54k from the $100k opening, matching the known fixed-cost/yield gap recorded in `lat.md/validity-evidence.md#Baselines`.
- Stockouts have a real physical cost: a dry tank pauses the work order (`src/farmbench/engine/machinery-system.ts:187-199`) and the work does not complete until the agent refuels and reactivates (probe confirmed). Stalled work is therefore not a no-op.
- Bulk buying is settled, not cosmetic in the ledger: a 1,000 L 5% order moved 128,250c from cash into a diesel inventory lot and produced a `FUEL_DELIVERED` notice; the asset is counted in NAV at cost.
- Winter-grade purchasing changes a real hazard (cold-start upset/`FUEL_GELLING_RISK`, `machinery-system.ts:121-129,733-765`).

## What is broken or missing now

- **F-02 (HIGH): the economics of the persona's edge do not land.** Bulk tiers discount only the delivery line; the scheduler still charges a flat $12 per worked hour through `src/farmbench/engine/scheduler/index.ts:937,1149` regardless of what was paid per litre or whether a tank was ever filled. Probe after a till pass showed both scheduler `fuel` postings and purchase `fuel_expense` postings in the same run. Buying carefully does not lower the dominant per-work fuel expense.
- **F-10 (INFO): fuel is not the profit lever on seed 1.** A year with regular 1,000 L bulk orders (no work) ends at the same NAV as the baseline (cash→inventory is NAV-neutral) with cash lower by exactly the delivered cost; only one of twelve attempted orders succeeds because the 2,000 L yard cap is reached with no consumption. The ~$54k baseline loss is driven by fixed household/rent costs and uncalibrated yield, which `lat.md/validity-evidence.md#Baselines` explicitly leaves for external economic data. This audit does not claim that fixing fuel would make the year profitable.
- **F-01 (CRITICAL) remains season-blocking in the natural bulk-buy pattern**, so a true fuel-discipline season cannot be driven without deliberately spacing orders one per tick.
- **F-03 (HIGH): shock cover has no payoff**: because the fuel shock does not change price or availability, pre-buying before a rationing window earns no inventory premium.
- Stockout cost is unbounded only in time (stalled work); there is no explicit stockout penalty or expedite premium, and `get_supply_shocks`/observation do not price the tradeoff.

## Exact fixes

1. (F-02) Unify the fuel cost path as in stage 5: the scheduler should consume the delivered-fuel inventory at its actual cost instead of posting a separate $12/h cash charge, so a 5% bulk rebate and a shock-avoided purchase visibly lower NAV cost.
2. (F-01, F-03) Land the crash and shock fixes first; then re-run this seed-1 comparison to measure whether bulk discipline changes NAV.
3. (F-10) No arbitrary profitability constant belongs in this fix. The remaining baseline loss needs the external fixed-cost/yield calibration tracked in `lat.md/agent-readiness.md#Agent readiness audits` and `lat.md/validity-evidence.md#Baselines`; keep this scenario's pass criteria at "fuel decisions change cost and work throughput", not "the year turns profitable".
4. (F-06) Make stalled-work alerts name `refuel` + `activate_work_order` so a stockout is recoverable without hidden knowledge.
