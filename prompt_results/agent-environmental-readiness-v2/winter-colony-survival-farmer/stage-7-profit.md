# Stage 7 — Profit (winter-colony-survival)

**Intent.** A fixed-seed year should reward overwintering strong colonies and punish neglect.

**Source-verified.** `docs/reference/scripted-year-baseline.json:16-20`: seeds 1–3 `profitCents` −20,105,289 / −26,548,381 / −13,077,812, all `profitable:false`; `mechanicScenarios:47+` has no apiary/winter scenario. `runner/lifecycle-drivers-environmental.ts#ENVIRONMENTAL_LENSES:13-19` has no winter-colony lens. No careful/control season (feed+treated+requeened vs neglected) is published.

**Runtime probe.** Only pure functions (survivors, winter-loss curve, varroa season). No 365-day season was executed: Bun runtime unavailable in this shell; no provider invoked.

**Finding (High).** No fixed-seed evidence that overwintering management pays at NAV/profit level. **Fix:** add a `winter_survival` careful/control driver (feed, treat before day 365, requeen) and publish terminal NAV, survivor counts, honey revenue and profit deltas.

**Verdict:** per-colony effects are live and consequential; season-level profitability unproven.
