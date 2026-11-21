# Stage 7 — Profit

Does a fixed-seed 365-day year reward threshold discipline and punish calendar spraying through cost and resistance, or is restraint cosmetic?

## Intended behavior

`lat.md/scoring.md#NAV and outcomes` defines the objective; `lat.md/crops.md#Yield and harvest` says pest pressure feeds quality and harvested lots settle to inventory; `lat.md/validity-evidence.md#Baselines` records that the reference season is reproducibility evidence, not a profitability guarantee. The persona's claim is that restraint should beat calendar spraying because chemistry costs money and selects resistance.

## What works now — seed-1 365-day probe

Three full seasons through the public dispatcher (plant `corn_early` on `F-001`; dry/deliver/sell the harvested lot; fixed seed `1`; `scoreFarmRun` completed basis). Probe: `/tmp/opencode/probe-ipm-profit.ts`.

| Policy | Sprays (orders) | `sprayApplications` | Harvested bu | Profit (¢) | NAV (¢) |
|---|---|---|---|---|---|
| No pest action | 0 | 0 | 891 | −5,450,338 | 21,135,662 |
| Calendar spray (every 21 d, blind) | 8 | 16 | 915 | −7,078,845 | 19,507,155 |
| Threshold spray (scout, treat only when `treat:true`) | 1 | 2 | 933 | −5,590,468 | 20,995,532 |

Derived: `calendarVsNone = −1,628,507¢`; `thresholdVsNone = −140,130¢`; `thresholdVsCalendar = +1,488,377¢`.

- **Restraint is not cosmetic.** Calendar spraying is punished by ~$1.63M relative to doing nothing, and threshold discipline recovers ~$1.49M of that while harvesting the most bushels. The ranking `threshold > none > calendar` is exactly the persona's bet, and it is driven by real state (spray cost, `sprayApplications`, coverage efficacy, seedbank) rather than a notice.
- **Resistance/coverage contributes to the yield ordering, not just cost.** The calendar run sprayed more often yet harvested *fewer* bushels than the single-spray threshold run (915 vs 933). The count-based efficacy drag (`sprayApplications × 0.05`) and the blind-spray `scoutingFactor 0.7` are live settlement effects (`src/farmbench/engine/crop-operations.ts:550-604`, `src/farmbench/engine/agronomy.ts:284-287,817`).
- Harvest, dry, haul and sale all settled (`planted/harvested/sold = true` in all three runs), so the comparison reflects the full loop, not a stranded lot.

## What is broken or missing now

- **Absolute profitability remains broken (IPM-10, STILL OPEN).** Every policy ends between −$5.59M and −$7.08M; threshold discipline is only ~$140k better than doing nothing, not a profit. `README.md:3-7` and `lat.md/validity-evidence.md#Baselines` document the uncalibrated fixed costs/yields and the absence of a profitability floor. This is an external economics task, not an IPM wiring defect, and it applies to all personas.
- **The information edge is free (IPM-2).** The threshold run made 141 `scout_field` calls at zero cash cost; the $25 paid `scout_field_visit` is not needed for the gate. A competitor can obtain the same decisions without paying, so the model does not actually reward *paying* for scouting — only for calling the free read.
- **The resistance edge is not the mechanism (IPM-1).** The threshold run's advantage over calendar comes mostly from buying/using less chemistry (and avoiding under-dose penalties); mode rotation contributed nothing because `standard` has no per-mode resistance state. The persona's "rotate modes so chemistry keeps working" story is untested by the score.
- **The non-chemical alternative is effectively unavailable on seed 1 (IPM-15).** The weed seedbank saturates within ~15 crop-days, so the weeder/hoe ladder is refused `WEED_TOO_LARGE_FOR_MECHANICAL`; the agent cannot substitute cheap mechanical control for chemistry even if it wants to.
- **No multi-season signal exists in the scored horizon (IPM-5).** `projectResistanceTrajectory` is uncalled, so the long-run payoff of restraint versus the resistance treadmill cannot be measured by the benchmark as shipped.

## Exact fixes

1. **IPM-10:** external calibration task — fix household/rent/fixed-cost and yield baselines and add a profitability floor; do not patch with an arbitrary constant. Re-run this probe once economics clear a floor to confirm the ordering survives.
2. **IPM-2 / IPM-1:** charge scouting through the gate and add per-mode resistance (stages 2/4/6) so the profit difference is attributable to paid information and rotation, not just to skipping chemical purchases.
3. **IPM-15:** widen the mechanical-weed window (stage 5) so a restraint strategy has a genuine non-chemical substitute.
4. Add a multi-seed regression asserting `profit(threshold) > profit(calendar)` and that paid information spending can produce a positive ROI when calibration allows.
