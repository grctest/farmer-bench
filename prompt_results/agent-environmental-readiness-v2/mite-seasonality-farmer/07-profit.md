# Stage 7 - Profit

Question: does a fixed-seed 365-day year reward seasonal mite timing and punish
neglect or mistimed treatment? Source-verified and committed-artifact only; no
fixed-seed 365-day run was executed in this audit.

## Assessment

- Mite management is economically load-bearing in the code: treatment costs a
  dose (800 cents catalog, capped by the calibrated 800,
  `registry-livestock-bees-actions.ts` 651-674), the withdrawal forfeits 56 days
  of honey sales, forced treatment destroys colony honey worth the catalog
  price and docks standing (`operational-rule-helpers.ts` 38-55,
  `registry-livestock-bees-actions.ts` 695-799), mite load raises winter loss
  (`calibrated-livestock.ts#winterLossFraction` 584-601) and health loss cuts
  honey and hive value (`bees.ts#updateColony` 418-438). All of these settle in
  the apiary/ledger paths documented in stages 2-6.
- Timing is mechanically meaningful: growth is concentrated around day 190
  (`apiary-quality.ts#varroaSeasonFactor` 93-105), and a running treatment
  zeroes growth for its window (`#varroaTreatmentGrowthFactor` 111-124), so a
  treatment that overlaps the brood peak suppresses the most growth, while a
  winter treatment suppresses almost none and still forfeits honey sales.
- **Committed artifact caveat.** The `mite-seasonality-farmer` lens entry in
  `docs/reference/scripted-year-baseline.json` (`lensCounterfactuals[33]`,
  `deltaCents: 70000`, `pass: true`) comes from a `lotLens` that patches a
  synthetic honey lot from `{100000, 'A'}` to `{30000, 'processing'}`
  (`src/farmbench/runner/lifecycle-drivers-environmental.ts` 983-990, 372-391)
  with no `horizonDays`, so `runLensCounterfactual` runs one day
  (`src/farmbench/runner/scenario-library.ts` 896-935). The 70,000 delta is
  exactly the patch difference: it evidences honey grade -> NAV, not mite
  growth or treatment timing (Medium, M4).
- The same artifact records all three reference-year attempts as unprofitable
  (seeds 1/2/3, `profitable: false`), so the committed evidence does not show a
  profitable year for the general farm. `lat.md/scoring.md` line 101 describes
  these lens results as relative steward deltas, which matches the code.
- `predictedThresholdDay` being null (M2) means the agent cannot plan treatment
  timing from a projection; it must infer from mite level and calendar.

## Assessment of the edge

Seasonal mite dynamics are live and consequential, and the treatment/withdrawal
trade-off is priced. Whether a full 365-day honey-focused year rewards timing is
not established by the current artifacts: the only committed mite-lens evidence
is a one-day grade proxy. A fixed-seed season run with paired treat-at-peak /
treat-off-season / no-treatment arms would be the needed evidence.
