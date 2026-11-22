# Stage 7 — Profit: does quality pay over a fixed-seed 365-day season?

## Intended behavior (lat.md)

`lat.md/scoring#NAV and outcomes`: `scoreFarmRun` scores opening against terminal NAV on a policy-selected basis with both holding and forced-liquidation marks; bankruptcy forces liquidation. `lat.md/agent-readiness.md` records that no profitability floor exists because fixed-cost/yield calibration needs external data. `lat.md/validity-evidence.md#Baselines` notes the reference script is unprofitable on all three seeds. The persona expects component quality to pay and high SCC/warm tanks to be punished through price and dumps.

## What works now

- Quality is genuinely priced in cash, not cosmetic: the seed-1 settlement moved `revenueCents` below book value when components were below the calibrated gates (`netPriceMultiplier 0.917`), and the multiplier rose from 0.917 (day 2) to 0.963 (day 101) as lactation-stage components improved.
- The 365-day loop is reachable without a crash on the lb path: buy a used parlor and 10 cows, feed and water daily, `collect` + `sell_product` milk each day. Probe: **305 collects / 305 sells**, **~$66.4k milk revenue**, no invariant failure, `lactationDay` advanced to 305.
- SCC pricing is live at settlement (`sccDiscount 1.022` at `scc=80`); the dump gate and spoilage haircuts are wired into state, so quality failures have a price when they occur.
- Score plumbing is intact: `snapshot((session as any).run).navCents` reported a live NAV trajectory (opening 26.586M, ~24.7M on day 2, ~25.8M by day 294, 23.61M at year end).

## What is broken or missing now

**M10 — Quality pays at the margin but the season does not.** The fed lb-path season earned 6,642,929 cents of milk revenue yet terminal NAV was **23,607,514 cents** against an opening **26,586,000 cents** — a ~$29.8k loss. Cash grew from ~2.6M to 15.6M cents, but fixed costs, feed, parlor capital, loan servicing and herd attrition dominate. Component quality changed per-load revenue by a few percent, which cannot close the structural gap. This is the same cross-persona profitability finding recorded in `lat.md/agent-readiness.md#Final remediation pass`; no quality-specific profitability floor exists.

**M8 — Herd attrition undermines the edge.** The probe lost 1 of 10 head on day 2 despite immediate feed and water, then held at 9 for the rest of the year. A quality specialist with fewer milkers has less volume to price; no tool isolates the death cause (disease, age, health drift) to let the agent prevent it.

**M5/M7 — The punitive half of the strategy never triggered on seed 1.** SCC stayed in `[80,100]` (min 80, max 100) and tank temperature stayed at 3 C for all 365 days. No mastitis case, no cooler-failure event, no dump and no rejection was drawn. So the "punish high SCC and warm tanks" side of the loop is verified by code only, not by the fixed-seed outcome; the agent cannot force those states to test or train against.

**M6 — The year is effectively 305 milking days, not a managed 305-day lactation plus 60-day dry period.** Because `dairyDryOffDue` is dead, milk stops at day 305 with no compensated dry period; the last ~60 days of the horizon produce no revenue while feed and fixed costs continue.

**M9 — The higher-value quality branch (processing) is capital-blocked**, so the agent cannot capture a component premium beyond the commodity milk price.

## Exact fixes

1. Do not add an arbitrary profitability floor. Per `lat.md/agent-readiness.md`, calibrate fixed household/rent costs, feed cost per kg and milk price per kg against external data, then add a quality-sensitive floor test that rewards a low-SCC/high-component herd over a high-SCC/herd baseline on the same seed.
2. Instrument attrition: include the cause on `HERD_ATTRITION` notices and expose it in `get_herd_status`, so the agent can feed/treat/house against it; assert a stable head count in a fed-dairy regression probe.
3. Stage a `cooler_failure` and a mastitis case in a seed-1 scenario pack (or add a deterministic probe hook) so the SCC-dump and warm-tank haircut paths are exercised in a 365-day regression, not just by unit tests.
4. Wire `dairyDryOffDue` into the tick (stage 2 fix 1) and re-run the baseline to measure the effect of the 60-day dry period on annual milk and feed cost.
5. Add a NAV bucket / opportunity signal for milk-quality capital (parlor, cooler service, processing line) so the score acknowledges the quality investment instead of treating it as a pure loss.
