# Precision-agronomy farmer — agent readiness v6

## Overall verdict: Partially functional

Technical support is partial: sensors, subscriptions, soil tests, management zones, prescriptions, imagery, VRI, beneficials, wildlife control and label checks all reach real handlers and state mutations with single registrations and specific rejection codes. The persona's economic thesis is not demonstrated: information purchases tighten only read-tool noise, no settlement consumes observation precision, and strip trials return no estimate inside a 365-day horizon. Economic viability is not verifiable from source alone; no fixed-seed season was run.

## Scope

One narrow strategy over a 365-day horizon: scout, soil-test, buy sensors/subscriptions, build management zones and prescriptions, order imagery, apply VRI prescriptions, run strip trials, release beneficials, install wildlife control, consult specialists, harvest and sell the crop. Livestock, bees, processing and land expansion are out of scope.

## Method and evidence

- Source-only audit of current `src/farmbench`, non-test `lat.md/` docs, root `README.md` and `CHANGELOG.md`; traced registry → schemas → availability → dispatcher → handlers → engine → Night → observation → ledger/NAV → invariants.
- Seed/ruleset/opening/horizon: none committed for a run; no `bun test`, check chain, CLI, dispatcher probe or live model. Runtime behaviour is **not re-probed**.
- Evidence labels: **source-verified**, **committed-artifact** (design docs), **historical** (prior audits, not authority). No **runtime-probed** claim.

## Severity counts

| Severity | Count |
|---|---|
| Critical | 0 |
| High | 1 |
| Medium | 1 |
| Low | 1 |

## Stage documents

| # | Stage | Verdict | Document |
|---|---|---|---|
| 1 | Orientation | Fully supported by source | [stage-1-orientation.md](stage-1-orientation.md) |
| 2 | Invest in information | Partially functional | [stage-2-invest-in-information.md](stage-2-invest-in-information.md) |
| 3 | Ground truth | Fully supported by source | [stage-3-ground-truth.md](stage-3-ground-truth.md) |
| 4 | Imagery and prescriptions | Fully supported by source | [stage-4-imagery-and-prescriptions.md](stage-4-imagery-and-prescriptions.md) |
| 5 | Targeted intervention | Fully supported by source | [stage-5-targeted-intervention.md](stage-5-targeted-intervention.md) |
| 6 | Experiments | Partially functional | [stage-6-experiments.md](stage-6-experiments.md) |
| 7 | Sale and profit | Not verifiable | [stage-7-sale-and-profit.md](stage-7-sale-and-profit.md) |

## Top open issues

1. **F08-01 (High)** — `src/farmbench/engine/strip-trials.ts#stripTrialEstimate` skips a trial year when `clock.yearIndex <= yearIndex`, so a 1-year trial begun in year 0 returns `completedYears: 0` for the entire 365-day run; no estimate is usable inside the horizon.
2. **F08-02 (Medium)** — sensor/subscription noise multipliers (`info-sensors#sensorNoiseMultiplier`, `info-subscriptions#subscriptionNoiseMultiplier`) are consumed only by read tools; `get_value_of_information` is documented "descriptive only" and no ledger/settlement path reads observation precision, so information spending cannot be shown to change yield or NAV from source.
3. **F08-03 (Low)** — no strip-trial alert is published: `observe-alerts.ts` has no trial seam, and when no result exists `stripTrialEstimate` sets `nextResultYearIndex` to the start year (already elapsed), so the agent gets no actionable next-result deadline.

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).
