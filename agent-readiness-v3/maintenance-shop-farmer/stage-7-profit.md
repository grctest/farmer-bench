# Stage 7 — Profit

## Intended behavior

A fixed-seed 365-day year should reward preventive spend and punish deferred repair through uptime and cost; the shop should not be cosmetic. `lat.md/scoring#NAV and outcomes` fixes the score as opening vs terminal NAV on the policy basis; `lat.md/validity-evidence#Baselines` records that the reference year is reproducibility evidence, not a profitability guarantee, and that no profitability floor is enforced because fixed costs/yields need external calibration; `lat.md/agent-readiness#Final remediation pass (current implemented state)` lists that calibration gap as one of the few still-open items; `README.md` states the shipped scripted driver is not reliably profitable across fixed seeds.

## What works now

- Seed-1 dispatcher runs complete a full horizon without crashing and produce a scored outcome. Probe: 401 day-advances (the 365-day crop year plus ~36 spillover days) returned `outcome: 'completed'` with `opening 26,586,000c` and `terminal 20,733,521c`, i.e. `profit −5,852,479c` (−$58.5k) for a no-maintenance baseline.
- The shop adds real cash/ledger and state effects to that year: a second seed-1 run that ordered one `shear_pin`, opened a job, and completed it finished at `terminal 20,814,378c`, `profit −5,771,622c` — **+80,857c better than baseline**.
- The +80,857c gap decomposes almost exactly into the machine's resale change and the cash spent: `utility_tractor_75` ended at resale 1,530,000c in the shop run vs 1,170,000c in the baseline (+360,000c), while cash ended 3,419,710c vs 3,698,853c (−279,143c). So the "reward" comes from buying condition with an underpriced quote, not from avoiding downtime.
- Machine condition still collapses in both runs: `utility_tractor_75` ended at condition 0 in both (seed-1 event damage, `src/farmbench/engine/events.ts:211-216`), and the shop repair did not prevent it. Deferred repairs are not punished through the shop path because the shop never grounds a machine.
- Upkeep settlement is live: probe `complete_upkeep` posted 9,700c of real labour/materials, so the broader maintenance ledger has cash consequences even though its debt signal is hidden in `standard`.

## What is broken or missing now

1. **The shop is not an uptime engine (MSH-02, MSH-03).** No shop path sets `outOfService`, resets `lastServiceEngineHours`, or changes `breakdownHazard` beyond the raw condition gain. A no-op year has no work orders, so there is no wear to prevent; a working year's hazards are driven by `applyMachineWear` and `machineryNeglectUpliftPct` in `src/farmbench/engine/machinery-system.ts:91-157`, which the shop job does not clear.
2. **Profit improves only through mispricing (MSH-01, MSH-04).** The +80,857c advantage is the NAV mint from quoting 20% of current resale (234,000c) for a gain worth 360,000c on the stable basis. `schedule_maintenance` creates a second mint (42,600c for +270,000c at condition 85). Neither is an economic return to uptime.
3. **No profitability floor (MSH-10, still-open).** Both runs lose roughly $58k; the shop shifts the margin by <$1k. `docs/reference/scripted-year-baseline.json` and `scripts/check-reference-year.ts` deliberately do not enforce a floor (`lat.md/validity-evidence#Baselines`), so this is an external economic-data/product decision, not a local constant to invent.
4. **Deferred repair has no shop-side penalty.** A manager who never opens a job saves the quote outright; the only downside is lower condition (higher hazard, lower work-rate below 70, lower resale). Since `machineWorkRateFactor` floors at 0.8 for condition ≥40 (`src/farmbench/engine/machinery.ts:77-85`) and the shop offers no grounding, deferral is often cheaper than repair in a short season.
5. **No shop-aware scoring view.** `scoreFarmRun` sums machine resale (`src/farmbench/engine/scoring.ts:172-174`) but attributes no separate bucket to shop parts, bay upgrades, or repair spend; `navFor` returns holding/forced totals only (`src/farmbench/engine/state/nav.ts:29-35`). An agent cannot see whether a repair "paid for itself" in uptime terms from the public surface.

## Exact fixes

- Land the stage 4-6 fixes (grounding during downtime, service-hours reset, full-basis quotes and service pricing) first. Then re-run the seed-1 comparison: the +80,857c arbitrage should disappear and be replaced by a measurable uptime effect only if work orders actually bind machines and avoid breakdowns.
- Add a scored `shopSpendCents`/`downtimeAvoidedDays` telemetry bucket to the detailed NAV/result record so a "preventive spend vs deferred repair" counterfactual is auditable rather than inferred from resale and cash deltas.
- Add a dedicated seed-1 driver scenario that runs real work orders (plant/harvest) with and without the shop discipline, then compare breakdown counts, paused orders, and completed work. A no-op year cannot demonstrate uptime value.
- Enforce the profitability floor only after external fixed-cost/yield calibration lands, as recorded in `lat.md/agent-readiness#Final remediation pass (current implemented state)` and `lat.md/validity-evidence#Baselines`. Do not paper over the −$58k gap with a shop constant.
