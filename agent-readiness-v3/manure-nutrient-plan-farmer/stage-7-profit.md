# Stage 7 - Profit

## Intended behavior

Over a fixed-seed 365-day year, compliant manure use should pay through nutrient value and avoided fines, while overflow, winter/setback breaches, and late filings should cost money ([scoring#NAV and outcomes](../../lat.md/scoring.md), [enterprise-economics#Enterprise economics](../../lat.md/enterprise-economics.md)). NAV is the single scoring truth via `scoreFarmRun`.

## What works now

- Real ledger settlement exists for every manure cost/benefit path: overflow fines (`fines`/`cash`), haul freight (`storage`/`cash`), export revenue (`other_income`/`cash`), compost amendment cost (`fertilizer`/`cash`), MMP filing fees (`professional_fees`/`cash`), and MMP late penalties (`fines`/`cash`). All flow through `postLedgerEntry` and update `finance.cashCents`, so they reach NAV.
- Nutrient value is real but small: probe deltas were `+0.0186 kg/ha` N from 400 kg dairy manure via `apply_manure` and `+0.0424 kg/ha` N from a finished compost application, plus a capped amendment uptake factor up to 1.2 (`soil-amendments.ts:59-60,162-176`). These reach crop quality/yield settlement.
- Avoiding overflow is genuinely rewarded relative to overflowing: a probe with a 100 kg pit posted two 12,000c fines over two nights, a real cash debit.

## What is broken / missing now

**Manure is economically cosmetic, and the compliance edge cannot exist (F1/F7).** Because MMP is never required on the opening, none of the initial/annual fees, construction permit, or late penalties can ever fire in a seed-1 season. The only live money effects are tiny nutrient gains, small overflow fines, and largely negative export economics (freight dominates a 1.2 c/kg flat revenue). Against a $100k opening cash base, a season's total manure-driven cash movement is on the order of a few hundred to a few thousand cents - immaterial to NAV relative to baseline fixed-cost/yield losses. Per the post-v2 context in [agent-readiness#Final remediation pass](../../lat.md/agent-readiness.md), fixed-cost/yield calibration still leaves every reference seed roughly $50k in the red with no profitability floor; this audit did not re-derive that global figure, but nothing in the manure tree changes it.

**Application cost is unmodeled.** `apply_manure` returns `laborMachineryAndSpreadingCost: 'not_modeled'` and `futureOrganicNitrogenRelease: 'not_modeled'` (`manure.ts:605-606`), so spreading is effectively free. That removes the main economic tradeoff (cost of application vs nutrient return) the persona should optimize.

**Large-herd strategy is blocked (F2).** The herd needed to make manure volumes - and the MMP threshold - material is exactly the herd that crashes the Night tick when bought adult at scale. With no feeding management in scope, herd output collapses over a season anyway.

## Exact fixes

1. F1: open at CFO scale so compliance fees/penalties become a live, avoidable cost and the persona's edge exists.
2. F7: calibrate export price/freight so surplus hauling has a defensible economic sign; surface projected net in status.
3. Model spreading labor/machinery cost in `apply_manure` (replace `'not_modeled'`) so nutrient return is weighed against application cost.
4. F2: fix the large-herd genetics crash so a viable herd can persist for the season.
5. Keep all manure ledger postings balanced (already true) so any future calibration change flows straight into NAV without extra plumbing.
