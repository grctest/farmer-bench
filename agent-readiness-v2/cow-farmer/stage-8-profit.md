# Stage 8 — Profit over 365 days

## Intended behavior (design docs)

`lat.md/livestock.md#Dairy and processing` promises a 305-day lactation with 60-day dry-off and calibrated Class III/component economics. `lat.md/scoring.md#NAV and outcomes` defines NAV and bankruptcy (`scoreFarmRun`, `computeNav`, `forcedLiquidationNav`). Root `README.md:3-5` is candid that the shipped scripted driver "is not reliably profitable across fixed seeds" and the reference year is evidence, not a profitability claim. `implementation-status.md#Remaining work` confirms no profitability floor was added because the seeds do not clear one.

## Runtime evidence (seed 1, public dispatcher, no provider)

**Probe A — financed parlor, 20 dairy cows, correct arguments, full season.**
- Setup: 200,000 kg hay ordered (lot `L-PO-000009`, delivered day 2), 20 cows (4,000,000c), parlor `financed:true` (no cash charge, equipment loan due year 1/day 1). Opening NAV `27,486,000c`, opening cash `10,000,000c`, opening herd 60 layers.
- Daily feed (500 kg for 8 days, then 400 kg), water (2,000 L then 1,600 L), collect and sell milk ran through day 365.
- **No invariant crash** — `FINAL day=365 crashed=NO cash=4,881,749 nav=26,518,576 head=10 lact=363 dsb=1452`. v1's winter forage blocker (F1) is gone.
- **Result: loss.** NAV fell from 27,486,000c to 26,518,576c, about **-$9,674** for the year. The reference scripted driver loses ~$50k/yr on all seeds (`implementation-status.md`), so the strategy is not proven profitable even when the season completes.
- Herd attrition: 20 cows -> 19 by day 3 -> 10 by day 365 despite daily feed/water and hay remaining (55,000+ kg in the shorter growth probe; hay still present in the year probe). Cause not isolated (N2).
- Breeding never succeeded (`REBREEDING_TOO_SOON` at day 3), no calving, no second lactation; `lactationDay` nevertheless read 363 at year end (N3).

**Probe B — feedlot / carcass path.**
- 6 feedlot cattle bought for 720,000c; `process_livestock -> graded-carcass -> sell_product` settled one head for 181,963c (catalog, welfare-adjusted); `send_to_processing {headCount:2}` booked a 225,569c 14-day receivable, not cash.
- Fed feedlot weight rose 380 -> 382.57 kg in 25 days (gain now real but slow). At these weights the carcass payout is far below purchase price; calf-to-finish does not pay back in one season (F6).

**Probe C — sales aliases.** All three of `graded-carcass`, `cull-cow`, `beef-calf` now mint and settle real lots (F4 FIXED), with residue tests, welfare multipliers and catalog prices.

## What works now

- Milk revenue is real, settles daily, and a financed parlor plus a large herd can carry operating costs through the year — the season no longer aborts.
- Dry-off is enforced in production (milk output stops at 305), and cold-chain dumping is a real state effect.
- `process_livestock` + `sell_product` close the cull/carcass sale loop; `send_to_processing` books a graded receivable.

## What is broken / missing now

1. **No profitability floor / uncalibrated fixed costs.** Household draw $3,000/month, $225/acre rent and feed exceed cattle revenue; no defensible replacement calibration exists and no gate enforces a floor (`implementation-status.md` Remaining work 1).
2. **No calving/rebreeding inside 365 days** from purchased stock (F3), so a 305-day lactation cannot roll into a second one.
3. **Herd attrition halves production** in the fed/watered run (N2).
4. **Beef gain and carcass payout uncalibrated** (F6); `send_to_processing` pays a 14-day receivable with no capacity/fee settlement (F7).
5. **Calibrated dairy economics dead** and the SCC multiplier applied twice (F5, F18) — reported profitability is not representative of the documented 85 lb / Class III / SCC model.
6. **`realism_v1` tick cost** makes per-head growth/genetics impractical for a 365-day agent loop (F22, not re-benchmarked).
7. **Automation/sensor capital has no NAV bucket** for scoring (`scoring.ts`), so parlor/robot purchases are scored as pure loss (cross-cutting open item).

## Exact fixes

- F3 (mature/bred stock, once-per-day age, correct due date, colostrum) to enable a second lactation; N2 investigation to stop attrition.
- F5 + F18 (live calibrated dairy, single multiplier) to make revenue representative; then recalibrate fixed costs with external data and add a profitability floor to `scripts/check-reference-year.ts` only if the seeds clear one.
- F6 + F7 (cattle growth curves, processor capacity/fee settlement) for the beef cycle.
- Surface `financed:true` in `buy_machine`'s schema/description and as a `get_profit_levers` entry; add an automation/sensor NAV bucket if automation is meant to pay back.
- Optimize or document a coarser `realism_v1` cellM default for long-horizon runs.

## Verdict

| Strategy | Full 365-day loop? | Profitable on seed 1? |
|---|---|---|
| Dairy, financed parlor, correct args | **Yes** (no crash, F1 fixed) | **No** — NAV 26.52M vs 27.49M opening (~-$9.7k), herd halved |
| Dairy, naive advertised args | Likely yes mechanically | No — feed/water keys were wrong in v1; current schemas expose them |
| Feedlot / carcass | Yes mechanically | No — payout well below purchase price at realistic weights |

The cattle season is now **playable end to end but not profitable or fully agent-discoverable**. The remaining blockers are biological/economic calibration and observability, not a hard runtime crash.
