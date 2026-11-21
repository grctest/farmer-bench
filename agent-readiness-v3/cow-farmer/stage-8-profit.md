# Stage 8 — Profit

## Intended behavior (design docs)

`lat.md/livestock.md#Dairy and processing` promises a calibrated 305-day lactation with a 60-day dry-off and Class III/component economics. `lat.md/scoring.md#NAV and outcomes` defines `scoreFarmRun`, `computeNav` and bankruptcy. Root `README.md:3-5` states plainly that the shipped scripted driver is not reliably profitable and the reference year is evidence, not a profitability claim. `lat.md/agent-readiness.md#Final remediation pass` records that profitability floors, fixed-cost/yield calibration and the perennial horizon were deliberately left open because they need external data or a product decision.

## Runtime evidence (seed 1, public dispatcher, no provider)

**Probe — fed, parlor-financed 20-cow dairy, full season.**
- Setup: `buy_livestock {speciesId:'dairy_cow', head:20, housing:'range'}` (4,000,000c), `buy_machine {equipmentId:'milking_parlor', financed:true}`, `order_input {product:'hay', quantity:200000}` (delivered on the morning tick), then daily feed (400 kg), water (1,600 L), collect and sell milk through the year.
- Opening NAV: `26,586,000c`.
- Day 91: head 16, hay 164,400 kg, cash 1,607,656c, NAV 28,086,600c, milk revenue 521,062c.
- Day 181: head 16, hay 128,400 kg, cash 1,180,106c, NAV 29,996,681c, milk revenue 1,317,609c.
- Day 271: head 16, hay 92,400 kg, cash 347,520c, NAV 31,154,584c, milk revenue 2,159,270c.
- Day 361: head 10, hay 56,309 kg, cash 0, NAV 30,120,143c, milk revenue 2,500,334c; `lactationDay` 305 (dry-off).
- No invariant crash. NAV finished ~3.53M cents (~$35k) above opening, but cash was exhausted and the herd had halved. This is one setup on one seed, not a profitability guarantee.

**Probe — bred-purchase calving (stage 3).** A cow bought `bred:true, daysBred:270` calved on day 14 with a 2 L colostrum reserve; rebreeding was blocked by the 60-day voluntary wait. A second in-year calving is theoretically possible (~day 357) only if the herd survives.

**Probe — adult purchase (stage 2).** `adult:true` produced a genetics invariant crash on the next tick (N4), so the mature-stock path cannot be used for a profitable in-year cow-calf restart until fixed.

## What works now

- A full cattle season completes without the v1 winter-forage crash (F1 fixed) and with calibrated milk yield/pricing live (F5/F18 fixed).
- Milk revenue, cull/carcass sales and processed lots all settle real cash/receivables; a financed parlor plus correct feed can carry operating costs through the year in this probe.
- Dry-off stops production at 305 days; cold-chain dumping is a real state effect.
- The season is now *playable end to end* through the public dispatcher on seed 1 with correct arguments.

## What is broken / missing now

1. **No profitability floor or fixed-cost/yield calibration.** The probe's +$35k NAV is setup-sensitive; cash hits zero and there is no gate enforcing a floor in `scripts/check-reference-year.ts`. The reference scripted driver still loses money on fixed seeds (root README, `lat.md/validity-evidence#Baselines`).
2. **Herd attrition (N2).** Head fell 20 -> 16 by day 31 and 16 -> 10 by day 361 even with hay on hand; milk revenue and NAV are materially below a stable 20-cow projection.
3. **No second lactation in practice.** `adult:true` is broken (N4) and the colostrum window is 1 day, so a reliable 305-day -> dry-off -> rebreed -> second-lactation cycle is not demonstrated inside 365 days.
4. **Beef payback still fails.** Feedlot gain is real but slow (~2.6 kg in 25 days in v2; unchanged mechanics), `send_to_processing` pays a 14-day receivable, and beef-cow growth is absent (F6); calf-to-finish does not pay back at realistic weights.
5. **Processor/compliance drag not settled on the primary path.** Commission/fees, standstill and movement certificates are bypassed (F7/F19), and MMP fees cannot fire within cattle head caps (F17), so reported profit omits costs the design says should apply.
6. **`realism_v1` per-head detail cost (F22)** was not re-benchmarked; it remains impractical for a 365-day agent loop at `cellM:10` per v1.
7. **Automation/sensor capital NAV bucket** was added in a prior pass (CHANGELOG line 14), so the v2 "parlor scored as pure loss" item no longer applies to automation capital; the financed parlor still requires cash-flow management.

## Exact fixes

- Fix N4 (mature-stock purchase) and the one-day colostrum window so a second lactation is reachable; instrument attrition causes (N2) with death notices and a head-trajectory regression test.
- Move calibrated dry-off timing (day 245) into the live tick (F5) and calibrate feed purchase price, household draw and rent with external data before adding any profitability floor to `scripts/check-reference-year.ts`.
- Settle processor fees/commission, standstill and movement certificates on `send_to_processing`/`sell_product` (F7/F19) so profit reflects documented costs.
- Add cattle growth curves and calibrate feeder purchase vs carcass price (F6); document the 14-day receivable.
- Re-benchmark `realism_v1` tick cost or document a coarser default for long runs (F22).

## Verdict

| Strategy | Full 365-day loop? | Profitability on seed 1 (this probe) |
|---|---|---|
| Dairy, financed parlor, correct feed args | Yes, no crash | NAV +~$35k but cash -> 0, herd halved; not robust, no floor |
| Dairy, adult/bred purchase | No — crashes on next tick (N4) | Blocked |
| Bred purchase -> calving -> colostrum | Yes for one calving | Single calf, not a full enterprise |
| Feedlot / carcass | Yes mechanically | No — payout below purchase price, receivable, no cow growth |

The cattle season is now **playable end to end but only conditionally profitable and still not fully agent-discoverable**. The remaining blockers are a new invariant crash on mature-stock purchase, biological/economic calibration, and observability/compliance residuals rather than the v1 hard runtime crash.
