# Stage 7 — Profit: does a 365-day year reward balanced minerals?

## Intended behavior (from lat.md / README)

"NAV is the single source of truth for farm value"; `scoreFarmRun` scores opening against terminal (`lat.md/scoring.md#NAV and outcomes`). The scenario asks whether a fixed-seed 365-day year rewards balanced minerals and punishes deficiency and copper excess, or whether dosing is cosmetic. The root README is candid that the shipped reference result is not reliably profitable and the benchmark is "not yet a complete, proven-playable scored benchmark."

## What works now (seed-1 probe)

- The full operational loop completes: buy herd → order mineral/feed lots → dose/sheer/sell → end phases → Night settlement → `snapshot().navCents`. Probe loops of 9–38 days ran without crashes; all 3043 tests pass per the brief, so what landed is wired.
- Copper excess is **punished** through real channels: dose-dependent deaths/health crash, a vet bill, and a 28-day sale block (Stages 3–4). This half of the persona's premise holds.
- Seed-1 noop NAV baseline: 26,586,000 → 22,090,360 c (−$44,956) over a year (from the sibling v3 audit and the published reference baseline context).

## What is broken or missing now

- **Deficiency is not punished and balancing is not rewarded.** Mechanism: `deficiencyFlags` are read only by the nutrition tick (to clear themselves) and observation; no mortality, condition, growth, milk/egg, or price function consults them (`grep deficiencyFlags` across `src/farmbench/engine` yields only `livestock-nutrition.ts`, `livestock-tick.ts`, and invariants). Empirical 20-day A/B (Stage 6) showed identical head/health/condition and a lower NAV for the balanced run. Over a full year the persona's precision dosing is, at best, a small negative cost with no upside; the only way it changes NAV is by *avoiding* copper mistakes, which any agent can do by picking `sheep-mineral` without a tech tree. (MC-01/MC-02 — Critical)
- **No profitability floor for this strategy.** Even flawless mineral discipline does not move NAV materially because the simulated economy has no deficiency penalty to remove; the year-level loss is driven by unrelated fixed costs/price calibration, which the brief identifies as still open by design. (MC-08 — Medium, by design)
- **Feed-path copper lets a mistake dodge the penalty**, so even the downside can be partly avoided (Stage 5 / MC-06).

## Exact fixes

1. Introduce a calibrated deficiency penalty: in `dailyMortality`/`conditionDrift` and production multipliers, scale outcomes by `mineralBalanceReport.deficiencyFlags` severity (e.g. high severity raises mortality and cuts gain), and give `COPPER_TOXICITY`/deficiency resolution a measurable NAV-positive effect. Re-run the 20-day A/B as a regression gate: balanced NAV must exceed deficient NAV.
2. Wire a profitability floor for the reference season using external economic calibration (feed/mineral prices, output prices, fixed costs) — this is an engine-wide gap noted in the brief, not a mineral-only fix; record it as an explicit open item rather than claiming the scenario is winnable.
3. Close the feed-path copper loophole (Stage 5 fix 2) so every copper mistake carries the same withdrawal/vet penalty regardless of tool route.
4. If copper constants stay provisional, publish them in the tool result (`provisional: true`) so agents and evaluators know the risk score is an estimate, not calibrated truth.
