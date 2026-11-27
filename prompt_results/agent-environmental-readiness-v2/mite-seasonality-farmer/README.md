# Mite-seasonality farmer — agentic-readiness audit

**Verdict: Ready on mechanics; profitability unproven.** Varroa growth is genuinely seasonal (runtime probe: season factor 1.0 at day 190 vs 0.082 at day 15), treatment applies catalog immediate/cumulative efficacy and a 56-day withdrawal, forced treatment condemns honey and docks buyer standing, and clean honey settles to cash while held lots are blocked. Gaps are alert fatigue, a perception split, and no published season-level payoff.

**Lens/persona.** Monitor mites, time treatments to warm brood months, respect efficacy/withdrawal, avoid forced treatments. Honey-only apiary, seed 1, public tools, no live provider.

## What works (source-verified)

- `apiary-quality.ts#varroaSeasonFactor:88` (peak day 190, spread 70, winter floor 0.08, thermal term) feeds `bees.ts:1114-1118`: `miteGrowth = daily_mite_growth(0.001) * varroaSeasonFactor(day, wx.tMaxC) * MITE_SEASONAL_GAIN(26)/4`. `updateColony:325-353` applies `MITE_HEALTH_DEBIT_PER_TICK=0.5` above the 0.5 gate (`bees-mite-constants.ts:4`). The older "flat constant year-round" claim is stale.
- `manage_bees action:treat` (`registry-livestock-bees-actions.ts#manageBeesTreat:449`) consumes a catalog `mite-treatment` dose (obtainable via `order_input`; `input-market.ts:262` cap 10,000), sets `honeyWithdrawalUntilTick = ticks + (42+14)*4` (`:561-564`), and `createApiarySystem` applies immediate (0.83) and cumulative (0.92) knockdown (`bees.ts:1202-1236`).
- Forced treatment: `operational-rule-helpers.ts#forcedTreatmentCondemnsLot:94` and `#forcedTreatmentStandingHit:53` (5 points) are applied at `registry-livestock-bees-actions.ts:578-646` — honey zeroed, residue flag set, shrinkage booked, buyer standing docked.
- Sale: `honeyTradeBlocked` (`registry-apiary-harvest.ts:36`) blocks held lots at every sale path; clean graded honey settles via `gradeMultiplier`/`buyerChannelGate`.

## What is broken or missing

1. **High** — No published fixed-seed season rewarding seasonal treatment timing (`scripted-year-baseline.json:16-20`; no mite lens in `lifecycle-drivers-environmental.ts:13-19`).
2. **Medium** — Mite alert in `apiaryAlerts` (`bees.ts:766-775`) fires when `miteLevel > 0.25` **or** `varroaSeasonFactor >= 0.7`, so it warns all summer even at a clean 0.1 mite load — alert fatigue during the exact season the agent needs to act selectively. Fix: warn only on projected threshold crossing (`ApiaryObservation.miteDynamics.predictedThresholdDay`).
3. **Medium** — `get_apiary_quality` (`foundation.ts#apiaryQuality:563`) omits `varroaSeasonFactor` and `miteDynamics` (present in `ApiaryObservation:948`), so the treatment-window calculus is split across tools. Fix: add them.
4. **Low** — Withdrawal is 56 days (`apiary.json:20-21`), longer than a season's peak window, so treating after bloom makes honey unsaleable for the rest of the year — intended, but the UI should show the exact sale-block date; `lotHoldUntilTick` is stamped at harvest (`registry-apiary-harvest.ts:254-260`).

## Stage documents

[1 Orientation](stage-1-orientation.md) · [2 Mite growth](stage-2-mite-growth.md) · [3 Treatment](stage-3-treatment.md) · [4 Forced treatment](stage-4-forced-treatment.md) · [5 Colony impact](stage-5-colony-impact.md) · [6 Sale](stage-6-sale.md) · [7 Profit](stage-7-profit.md) · [Findings and fixes](findings-and-fixes.md)

## Key docs / symbols

`lat.md/livestock.md#Apiary`, `lat.md/precision-agronomy.md`, `lat.md/weather.md#Daily weather`; `apiary-quality.ts#varroaSeasonFactor`, `bees.ts#updateColony/#createApiarySystem`, `registry-livestock-bees-actions.ts#manageBeesTreat`, `operational-rule-helpers.ts#forcedTreatmentCondemnsLot/#forcedTreatmentStandingHit`, `apiary.json#colony`.

## Method / constraints

Source-first; pure-function probes via Node v26 type-stripping; no season run (Bun unavailable), no live provider, no files modified outside the output folder.
