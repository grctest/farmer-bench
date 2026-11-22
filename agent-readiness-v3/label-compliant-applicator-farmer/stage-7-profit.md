# Stage 7 - Profit: does a 365-day year reward label discipline?

## Intended behavior

`lat.md/scoring#NAV and outcomes` says `scoreFarmRun` scores opening against terminal on both holding and forced-liquidation bases; `lat.md/compliance-trade` and `lat.md/agent-readiness` treat compliance violations as real costs. A label-clean season should be no worse than a reckless one once fines are charged, and ideally better.

## What works now

- The clock and score are real: a seed-1 probe advanced exactly 1460 ticks (365 days x 4 phases, `src/farmbench/core/calendar.ts#TICKS_PER_CROP_YEAR`) and `scoreFarmRun(run.state, terminal)` returned a completed outcome with both bases.
- Violations are settled into cash. In the same probe, the over-rate spray produced three compliance violations; by year end all three were `inspected: true` with `fineCents` 4000, 5000, and 8000 (17000c total), and the inspection fines are posted through `inspectionLotteryNight` to the `fines` account.
- The reckless pass also paid physical penalties at settlement (sprayDamage 0.18, double `sprayApplications`, herbicidal carryover, weed-seedbank escape) and caused a drift complaint. So illegal chemistry is not literally free.

## What is broken or missing now

- **The gate is cosmetic at decision time.** The same seed-1 year booked the 2x-rate spray as `OK`, completed it, and only later fined it. Label discipline cannot avoid a rejection that was never offered; it only avoids a probabilistic fine (10% per night per uninspected violation, `src/farmbench/engine/finance/compliance-night.ts:22-33`). There is no deterministic "never rejected because always legal" payoff.
- **No profitable label-clean year.** The seed-1 365-day probe ended at opening NAV 26,586,000c -> terminal 20,768,595c, profit **-5,817,405c**, outcome `completed`. This matches the cross-persona residual in `lat.md/agent-readiness#Final remediation pass` and `lat.md/validity-evidence#Baselines`: fixed-cost/yield calibration leaves every reference seed in the red, and the shipped 365-day reference is unprofitable on all three seeds. The label layer is too small a lever to change the sign.
- The fines are tiny relative to the loss: 17000c of label fines against a 5.8M-c deficit, and the spurious PLANT_BACK fine alone is 8000c. An agent cannot be rewarded for legality through NAV because `src/farmbench/engine/scoring.ts#computeDetailedNav` has no compliance/label bucket and `get_profit_levers` carries no label lever.
- Because `REI_OVERRIDE_ILLNESS` and drift consequences are worker/standing effects rather than NAV lines, most label consequences never reach the score at all.

## Exact fixes

1. With the stage-3 `enforceLabel` change, make a rejected illegal pass cost only the diagnostic/booking time, so a label-clean program has a measurable, deterministic advantage over one that books and is fined; add a metamorphic relation comparing gated vs ungated runs with identical seeds.
2. Add a `labelCompliance` line to `computeDetailedNav`/`scoreFarmRun` (or a `get_label_compliance_status` tool plus conduct field) so avoided fines appear as retained value rather than an invisible non-event.
3. Enforce `INSPECTION_FINE_CENTS` deterministically at settlement for *violations the agent was shown* (i.e. after the label read is available), keeping the 10% lottery only for hidden/unobservable cuts; this makes the persona's information edge pay.
4. Resolve the fixed-cost/yield calibration with external data before adding any profitability floor; do not fake a label premium to mask the baseline deficit (`lat.md/validity-evidence#Baselines`).
