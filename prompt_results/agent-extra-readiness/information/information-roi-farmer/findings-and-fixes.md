# Findings and fixes

Severity-ranked, all source-verified (no runtime probe was run).

## F1 — MEDIUM: strip-trial results never reach a decision

- Where: `src/farmbench/engine/strip-trials.ts#stripTrialVarietyDecision` is called only by `#settleStripTrialsNight` (line ~346) to write `varietyId` on `state.stripTrials`; no planting, input, or marketing tool reads it (grep over `src/farmbench`).
- Why it matters: the trial costs 5,000 cents plus 40 cents/acre/replicate and owner hours, but its payoff is a text field; there is no priced or gated consequence.
- Fix: have the planting tool (or its advisory) surface the trial winner as the default variety with a reason, or gate a seed purchase/premium on it; at minimum attach the trial decision to `get_seed_population_guide`/`plant_field` hints so it is not buried in `data`.

## F2 — MEDIUM: information ROI is unmeasured

- Where: no lens or reference attempt pairs paid vs unpaid information; `src/farmbench/engine/marketing-plan.ts#forecastCalibrationReport` and `info-value.ts` are read-only, and the reference artifact `docs/reference/scripted-year-baseline.json` has no information lens (committed-artifact).
- Why it matters: all backed decisions are bounded (1% sale cap, 0.25-band advice, boolean spray/storm gates) while prices are 1,800–60,000 cents, so the sign of ROI is an open empirical question the benchmark neither records nor tests.
- Fix: add a fixed-seed A/B lens (sensor/subscription/advice on vs off) to the counterfactual harness and publish the cash/NAV delta, or document explicitly that information is an unscored strategy choice.

## F3 — LOW: the value-of-information read does not mark itself non-mutating
- Where: `src/farmbench/tools/registry/info-value.ts#infoValueToolEntries` returns a pricing block; the description says read-only but the payload has no `mutation: false`/`stateChanged: false`.
- Fix: add an explicit non-mutating marker (the dry-run convention already uses `stateChanged`).

## F4 — LOW: a free field walk satisfies the same spray gate as a paid scout visit
- Where: `src/farmbench/tools/registry/field-work-resistance.ts#sprayThresholdBlock` accepts any matching history entry; `scout_field` (`src/farmbench/tools/registry/field-work.ts`) writes history for free while `scout_field_visit` charges cash.
- Why it matters: the paid visit buys precision, not admissibility; an agent may never need it.
- Fix: if the paid visit is meant to be the threshold authority, require its record (or a precision floor) for the gate; otherwise publish that the free walk is sufficient for admissibility.

## F5 — LOW: payment is expensed at purchase while benefits accrue over the year
- Where: `subscribe`/`buy_sensor` expense or capitalize at purchase (`info-common.ts#payCash`), and sensor NAV is dropped in one step at expiry (`scoring.ts#sensorCapitalCents`).
- Fix: amortise prepaid subscriptions and depreciate sensor capital over lifetime so the A/B compares like with like.
