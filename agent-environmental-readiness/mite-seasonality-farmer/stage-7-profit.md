# Stage 7 — Profit: does a fixed-seed 365-day year reward seasonal mite timing?

This stage asks whether a disciplined seasonal Varroa strategy can turn a profit and whether neglect or mistimed treatment is punished. Profit is scored by dual-basis NAV ([[lat.md/scoring#Scoring and benchmark#NAV and outcomes]]), and the committed reference year is the published evidence ([[lat.md/validity-evidence#Validity evidence#Baselines]]).

## Evidence

- `docs/reference/scripted-year-baseline.json` (365 days, `scripted_farm_year`, `standard`, seeds 1/2/3) records `profitCents` −5,634,594 / −5,100,325 / −4,928,778, `profitable: false` on all three, with one harvested crop lot. [[lat.md/validity-evidence#Validity evidence#Baselines]] notes `scripts/check-reference-year.ts` verifies these numbers but does not enforce a profitability floor because the shipped economics do not clear one; the doc's phrase "profitable on one of the three seeds" is stale relative to the committed JSON.
- `README.md:3-7` states plainly that the shipped scripted driver is not reliably profitable and FarmBench is not yet a proven-playable scored benchmark.

## Why mite timing cannot move the score

- **Mites are cosmetic in the production path** (stages 2 and 5). Growth is a flat `0.001/4` per tick with a health multiplier that collapses to zero within days; the mite level never reaches an alert or damage threshold under normal play. Treating changes a number the score does not read (no NAV bucket or yield/health effect at the attained levels) while costing a dose and a 56-day harvest block.
- The calibrated apiary economics that *would* make treatment matter are re-export-only: `CALIBRATED_APIARY.varroaTreatmentCentsPerHive`, `varroaEfficacyPct`, `varroaWithdrawalDays`, `winterLossPct`, and `apiaryWinterSurvivors` have no production callers (`calibrated-livestock.ts:283-291,313-319`; `bees.ts:3-8`). Winter loss is feed-driven (`bees.ts:886-905`). [[lat.md/validity#Validity#Calibration and performance]] expects per-domain calibration bands to bind; for Varroa seasonality they do not.
- Forced treatment's consequences are real but mis-scoped: it destroys on-hive honey and docks standing (stage 4), yet the explicit −5 hit is overwritten next tick and the residual effect comes from a different constant (−18), so the score response is not the one the helper advertises.
- `get_bee_treatment_guard`, the tool that would hypothetically tell the agent when treatment pays, is a stateless echo whose input is rejected by the closed schema (stage 1). The agent has no decision signal to optimise against.

## What would make the lens testable

1. A seasonal mite curve with a warm-brood peak and cold-month stall (F-01), calibrated so an untreated colony crosses the 0.4/0.5 thresholds within a season (F-02).
2. Mite-conditioned colony health/honey and winter loss (F-03), so neglect has a NAV cost and treatment has a NAV benefit.
3. Actionable guard/season projection (F-04/F-05) and correct standing/condemnation accounting (F-07/F-08).
4. A fixed-seed `mite_response` lifecycle driver that publishes a score band, plus a treated-vs-neglected counterfactual proving higher terminal NAV for correct seasonal timing; only then can a profitability floor be discussed (F-09).

## Fix pointer

See F-09 in [findings-and-fixes.md](findings-and-fixes.md): add the counterfactual/driver and rebalance apiary economics before asserting that any mite-aware strategy is rewarded.
