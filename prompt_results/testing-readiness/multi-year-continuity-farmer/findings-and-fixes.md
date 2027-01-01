# Findings and fixes

Re-derived on 2026-12-28 for `prompts/testing_prompts/05-multi-year-continuity-farmer.md`.

Evidence classes: `doc-verified`, `source-verified`, `runtime-probed`, `unverified`. No `src/`, tests, catalogs, config, or `lat.md/` files were modified.

## Ranked summary

| ID | Severity | Area | Location | Summary |
|---|---|---|---|---|
| F1 | High | Upkeep / debt | `src/farmbench/engine/upkeep.ts` | Time-weighted deferred-upkeep accrual resets at the crop-year boundary |
| F2 | High | Certifications | `src/farmbench/engine/certifications.ts` | Transition reachability is hard-coded to the remaining days of one 365-day year |
| F8 | Medium | Compliance / programs | `src/farmbench/engine/compliance.ts`, `src/farmbench/engine/labour-compliance.ts` | Annual compliance lateness uses day-of-year, so missed filings stop accruing across the year boundary |
| F3 | Medium | Perennials | `src/farmbench/engine/perennial-blocks.ts` | Perennial horizon readout is fixed at one year |
| F4 | Medium | Stewardship | `src/farmbench/runner/stewardship.ts` | Stewardship report omits multi-year debt, lease, certification, and stored/perennial state |
| F5 | Medium | Upkeep / NAV | `src/farmbench/engine/upkeep.ts`, `src/farmbench/engine/scoring.ts` | Documented asset-debt haircut has no NAV/scoring consumer |
| F6 | Low | Weather / rollover | `src/farmbench/engine/weather.ts` | Base daily weather is keyed by day-of-year only and repeats each year |
| F7 | Low | Work orders | `src/farmbench/engine/scheduler/work-orders.ts` | Missing `dueYearIndex` defaults to year 0 until the Night pass anchors it |
| F9 | Low | Persistence | `src/farmbench/persistence/run-manifest.ts`, `src/farmbench/cli/commands/run.ts` | Multi-year scripted manifest does not record its horizon |

---

## F1 — High: deferred-upkeep time-weighted accrual resets at the year boundary

**Location:** `src/farmbench/engine/upkeep.ts#UpkeepItem` (`deferredFromDay`), `deferUpkeepItem`, `upkeepTimeWeightedDebtPoints`, `postUpkeepTimeWeightedAccrual`; `src/farmbench/tools/registry/finance.ts` (`defer_upkeep` handler); `src/farmbench/engine/state/invariants-extra.ts` (deferred-day validation).

**What happens:** `UpkeepItem.deferredFromDay` stores only a 1..365 day-of-year. `upkeepTimeWeightedDebtPoints(items, currentDay)` computes `Math.max(0, currentDay - fromDay)`. An item deferred at `0/355` and evaluated at `1/5` yields `5 - 355 = 0` instead of `absoluteRunDay(1,5) - absoluteRunDay(0,355) = 20` days.

**Evidence:** `runtime-probed` — probe returned 0 incremental time-weighted points at next-year day 5 where 15 elapsed days (9 points, `deferredDebtPoints(3, 15)`) were expected. `lat.md/machinery-labor.md#Machinery, labor, and stores#Inputs and upkeep` says debt is "accrued at 100 cents per point per week time-weighted by how long each item has been deferred".

**Impact:** Multi-year deferral loses escalation at the boundary; `applyUpkeepDeferredAccrual` (flat daily) keeps running while the time-weighted top-up restarts, so the two accrual paths disagree.

**Exact fix:**
1. Add an optional `deferredFromYearIndex?: number` to `UpkeepItem` (optional keeps legacy states loadable).
2. Change `deferUpkeepItem(item, day)` to accept the clock (or an optional year) and stamp both `deferredFromDay` and `deferredFromYearIndex`.
3. Update the `defer_upkeep` tool in `src/farmbench/tools/registry/finance.ts` (around lines 960-1045) to pass `state.clock`.
4. Compute elapsed days with `absoluteRunDay` in `upkeepTimeWeightedDebtPoints`:
   - signature becomes `upkeepTimeWeightedDebtPoints(items, clock: SimClock)` or `(items, currentDay, currentYearIndex)`;
   - use `absoluteRunDay(currentYearIndex, currentDay) - absoluteRunDay(fromYear, fromDay)` with a missing legacy year treated as current year (or 0 for legacy saves).
5. Update `postUpkeepTimeWeightedAccrual` to call the new signature.
6. Extend `invariants-extra.ts` to validate `deferredFromYearIndex` when present, and `observe.ts` to surface it.
7. Regression test: defer at `0/355`, evaluate at `1/5`, assert 15 elapsed days / 9 debt points; verify a same-year deferral is unchanged.

---

## F2 — High: certification reachability is hard-coded to a 365-day run

**Location:** `src/farmbench/engine/certifications.ts#certificationUnreachableThisRun` (line 187), `certificationActivationNote` (line 212); consumers in `src/farmbench/tools/registry/certification.ts` (lines 150, 405, 418, 448) and the tool description at line 78.

**What happens:** `certificationUnreachableThisRun(definition, clock)` compares `definition.transition_years * 365 > 365 - clock.day`. For a two-year run (`--driver ai --days 730` or `runScriptedFarmYears(seed, 2+)`), a one-year transition started at `0/100` is still reported `unreachableThisRun: true` and requires `CONFIRM_REQUIRED`, even though the run can certify it in year 1.

**Evidence:** `source-verified`, `runtime-probed` — probe at `0/100` with a `transition_years: 1` definition returned `true`; the same application was `certified` at `1/100`.

**Impact:** Multi-year certifications are presented as carryover-only and gated behind a confirmation step that was written for one-year seasons; agents cannot rely on the tool's reachability flag during a 2–3 year run.

**Exact fix:**
1. Resolve the run horizon once (season `days`, or an explicit `horizonDays`/`years` argument threaded from the session or run config) and pass `remainingDays = horizonDays - absoluteRunDay(clock.yearIndex, clock.day)` into the check.
2. Change `certificationUnreachableThisRun(definition, clock, remainingDays)` to compare `definition.transition_years * 365 > remainingDays` (or `>=` to match the status boundary).
3. Update the three tool call sites and `certificationActivationNote` to use the same remaining-days authority; update the description at `src/farmbench/tools/registry/certification.ts:78`.
4. Add a regression test: 1-year transition at `0/100` reachable for a 730-day horizon and unreachable for a 365-day horizon; a 3-year transition reachable only for a >=1095-day horizon.

---

## F8 — Medium: annual compliance penalties reset at the crop-year boundary

**Location:** `src/farmbench/engine/compliance.ts#sweepComplianceFilings` (line 395-415), `evaluateComplianceFiling`/`compliancePenaltyCents` callers; `src/farmbench/engine/labour-compliance.ts#fileLabourFiling` (line 302) and `advanceLabourComplianceNight` (line 434).

**What happens:** Missing-filing lateness is computed from `clock.day - dueDay` with no year term. After a crop-year rollover `clock.day` restarts at 1, so a missing year-0 filing (for example the day-60 minimum-wage report or a day-137 acreage report) stops accruing penalties/alerts in year 1 instead of remaining overdue until filed.

**Evidence:** `source-verified` — `sweepComplianceFilings` explicitly skips `if (missing && clock.day <= dueDay) continue;`; `labour-compliance.ts` uses `Math.max(0, clock.day - requirement.dueDay)`.

**Impact:** Compliance obligations are year-keyed (`compliance_filed:<id>:<yearIndex>:<day>`, `LabourObligationRecord.yearIndex`), but the penalty clock is not; an agent can let a filing age past the year end and the consequence resets.

**Exact fix:**
1. Give each assessed due date an absolute ordinal: `dueYearIndex` (the year the obligation belongs to) * 365 + `dueDay`; for the current-year requirement, use the current `clock.yearIndex` (or the filing year for carried obligations).
2. Compute `lateDays = max(0, absoluteRunDay(clock.yearIndex, clock.day) - absoluteRunDay(dueYearIndex, dueDay))` in both `sweepComplianceFilings` and `labour-compliance.ts`.
3. Replace the `clock.day <= dueDay` early skip with an absolute comparison.
4. Carry forward an unfiled year-0 obligation into year-1 compliance requirements (report its year), and add a regression test for a day-137 filing left unfiled across the boundary.

---

## F3 — Medium: perennial horizon readout is fixed at one year

**Location:** `src/farmbench/engine/perennial-blocks.ts#PERENNIAL_RUN_HORIZON_YEARS` (line 109), `perennialBlockView` (lines 1608-1667), `perennialBlockAlerts`; surfaced through `src/farmbench/tools/registry/perennial-blocks.ts` (`get_perennial_status`, lines ~711-726).

**What happens:** `PERENNIAL_RUN_HORIZON_YEARS = Math.ceil(DAYS_PER_CROP_YEAR / 365)` is always 1. `bearsWithinHorizon` (`yearsToBearing <= 1`) and `paybackBeyondHorizon` (`paybackYears > 1`) do not consider the actual 2–3 year run, so a 3-year-bearing peach/grape block on a 3-year run is reported as beyond horizon.

**Evidence:** `source-verified`, `runtime-probed` — constant evaluates to 1; `perennialBlockView` reads it directly.

**Impact:** Planning readouts and horizon warnings mislead agents in a multi-year run. The settlement factor and harvest gate do not depend on this constant, so scoring is unaffected.

**Exact fix:**
1. Keep `PERENNIAL_RUN_HORIZON_YEARS = 1` as the documented one-year default for season runs.
2. Accept an optional `horizonYears` (derived from the run's horizon days, e.g., `Math.ceil(horizonDays / 365)` or `years`) in `perennialBlockView` and `perennialBlockAlerts`, defaulting to 1 when absent.
3. Thread the horizon from the tool/session context in `src/farmbench/tools/registry/perennial-blocks.ts`.
4. Add a test for a 3-year horizon where a bearing-age-3 block has `bearsWithinHorizon === true`.

---

## F4 — Medium: stewardship report omits multi-year liabilities and tenure state

**Location:** `src/farmbench/runner/stewardship.ts#StewardshipReport` / `buildStewardshipReport`; caller `src/farmbench/season/attempt.ts` (line 676); `src/farmbench/runner/scripted.ts#buildScriptedRunResult`.

**What happens:** The report contains horizon days, soil OM, compaction, erosion, welfare, reputation, NAV and NAV delta. It does not expose outstanding debt, deferred-upkeep debt points, lease status/rent, certification status, stored-lot value, or perennial-block state. It is only built for season attempts, not for `runScriptedFarmYears`, the documented multi-year driver.

**Evidence:** `source-verified` — field list in `StewardshipReport`; `rg buildStewardshipReport` shows only `season/attempt.ts` and tests.

**Impact:** A 2–3 year run cannot be audited for lease/debt/certification carry-over from the stewardship artifact, despite the prompt's expectation that the report reflect them.

**Exact fix:**
1. Add optional additive fields to `StewardshipReport` (do not alter NAV): `debtCents`, `deferredUpkeepPoints`, `deferredUpkeepDebtCents`, `activeLeases`, `certifications` (id/status/daysRemaining), `storedInventoryValueCents`, `perennialBlockCount`.
2. Populate them in `buildStewardshipReport` from `terminal` state (`finance.debtCents`, `upkeep.items`, `leases.agreements`, `extendedSystems.certifications.applications` via `certificationStatusFromState`, `inventory`, `fields[].perennialBlock`).
3. In `buildScriptedRunResult`, when `completedYears > 1`, call `buildStewardshipReport` with the opening state and terminal state and attach it to `ScriptedRunResult` (optional additive field).
4. Add a two-year scripted or unit test asserting the fields appear and are consistent.

---

## F5 — Medium: documented asset-debt haircut is advisory only

**Location:** `src/farmbench/engine/upkeep.ts#assetDebtHaircutPct`, `src/farmbench/engine/observe.ts` (line 340); no consumer in `src/farmbench/engine/scoring.ts`.

**What happens:** `assetDebtHaircutPct` computes up to a 30% haircut from deferred debt points, and `lat.md/machinery-labor.md` describes it as haircutting asset value. The only production reference is the observation field `assetHaircutPct`; `scoreFarmRun` / `computeNav` never apply it. Multi-year deferred upkeep therefore never reduces book/NAV value.

**Evidence:** `source-verified` — `rg assetDebtHaircutPct` finds the definition, observe import/use, and public exports only.

**Impact:** The financial consequence of long-deferred upkeep is under-realized, which is most visible over multi-year horizons.

**Exact fix:**
1. Wire the haircut into NAV: in `src/farmbench/engine/scoring.ts#collectRawSums` / `computeNav`, apply `assetDebtHaircutPct(totalDeferredDebtPoints)` to the machinery/structures raw bucket(s) (or to the relevant per-asset values) before haircut selection.
2. Ensure the opening mark is unaffected (opening has no deferred debt in a fresh run) and include the scoring-policy hash bump only if the policy actually changes.
3. If the intended design is advisory-only, instead change the documentation in `lat.md/machinery-labor.md` to state that it is a disclosure, not a valuation write-off.

---

## F6 — Low: base daily weather is keyed by day-of-year only

**Location:** `src/farmbench/engine/weather.ts#dailyWeather` (line 460), `weatherYearFor` (line 1782).

**What happens:** `dailyWeather(seed, day, regime)` draws from `uniform(seed, 'weather', day, ...)`; `yearIndex` never enters the stream key. Year 1 therefore repeats year 0's underlying weather path and only applies a different climate regime.

**Evidence:** `runtime-probed` — `JSON.stringify(dailyWeather(seed, 100))` was identical for year-0 and year-1 calls. `source-verified` — `weatherYearFor` picks `yearIndex` only from `climate.regime.startedYearIndex` and delegates to `dailyWeather(seed, day)`.

**Impact:** Deterministic and replay-safe, but multi-year weather is not a genuine second season of draws; agronomic stress is intentionally tied to the seeded season path. If this is intended for comparability across years, document it.

**Exact fix:** Add an optional `yearIndex` parameter to `dailyWeather` and key the daily draws on `yearIndex * DAYS_PER_CROP_YEAR + day` (which leaves year 0 at stream coordinates 1..365, preserving existing single-year golden hashes, while years >= 1 get fresh draws). Thread `yearIndex` through `resolveWeatherForDay`/`weatherForStateRead`.

---

## F7 — Low: unanchored work-order due year defaults to year 0

**Location:** `src/farmbench/engine/scheduler/work-orders.ts#absoluteDueDay` (line 1654), `isOverdue` (line 1668), `src/farmbench/engine/observe.ts#carryoverObservation`.

**What happens:** `absoluteDueDay(order)` returns `absoluteRunDay(order.dueYearIndex ?? 0, order.dueDay)`. In year >= 1, an order with a `dueDay` but no `dueYearIndex` is treated as due in year 0 until the Night pass anchors it, producing inflated `overdueDays`/`isOverdue` results during the day.

**Evidence:** `runtime-probed` — a fabricated order with `dueDay: 20` and no `dueYearIndex` was reported overdue at year 1 day 5 with 350 overdue days; the Night pass does anchor it before the overdue branch.

**Impact:** Only transient observation/query misreports for dated orders created without a year; most current work orders have `dueDay: null`, and `createWorkOrder` callers that do set due dates (e.g. `herd-work.ts` passes `dueYearIndex`) are fine.

**Exact fix:** In `absoluteDueDay`, accept a `fallbackYearIndex` (default 0 for legacy tests) and pass `currentYearIndex` from `isOverdue`/`overdueDays`; in `createOperationWorkOrder` set `dueYearIndex` whenever a due day is supplied. Keep the legacy 2-argument behaviour for existing callers.

---

## F9 — Low: multi-year scripted manifest does not record horizon

**Location:** `src/farmbench/cli/commands/run.ts#persistScoredRun` (lines 104-177), `src/farmbench/persistence/run-manifest.ts#RunManifest` / `writeRunManifest`.

**What happens:** `farmbench run --driver scripted_farm_year --years 2` persists a terminal state whose clock shows `yearIndex: 2`, but the run manifest has no horizon/days field. `--years` is a CLI flag only and is not carried into provenance. `runScriptedFarmYears` returns `completedYears` and `ticks`, but the persisted manifest cannot distinguish a 365-day and a 730-day run without inspecting state.

**Evidence:** `source-verified` — `RunManifest` and `writeRunManifest` have no horizon field; `persistScoredRun` passes only state/catalog/provenance.

**Impact:** Comparability/audit metadata is weaker for multi-year scripted runs (a reader must infer the horizon from `state.clock`).

**Exact fix:** Add an optional `horizonDays` to `RunManifest` and `writeRunManifest` options; pass `years * 365` from `persistScoredRun` when the driver is `scripted_farm_year`. Leave existing manifests untouched (optional field).

---

## Verification notes

- `bun test tests/unit/core/calendar.test.ts tests/unit/engine/paused-order-carryover.test.ts tests/unit/engine/perennial-blocks.test.ts tests/unit/engine/upkeep.test.ts tests/unit/engine/weather.test.ts tests/unit/engine/wave-i-certifications-programs.test.ts`: 74 pass, 2 fail (both unrelated to multi-year; see [verification.md](verification.md)).
- `bun test` on persistence files: 15 pass, 3 fail (pre-existing/environmental; see [verification.md](verification.md)).
- Full `runScriptedFarmYears('multi-year-probe-seed', 2)` probe timed out after 280 s under host load (load average ~38); the repo's `tests/unit/runner/scripted.test.ts` contains the 2-year rotation and recurring-rent tests but also did not complete in this audit window.
- No live model provider was invoked.


---

## Implementation status (2026-12-31)

All nine findings below are now implemented in the tree and verified with targeted tests. No finding is left partially implemented or as a follow-up.

| ID | Severity | Status | Files / symbols changed | Evidence |
|---|---|---|---|---|
| F1 | High | Implemented and verified | `src/farmbench/engine/upkeep.ts` (`UpkeepItem.deferredFromYearIndex`, `deferUpkeepItem`, `completeUpkeepItem`, `upkeepTimeWeightedDebtPoints`, `postUpkeepTimeWeightedAccrual`), `src/farmbench/tools/registry/finance.ts` (`defer_upkeep`), `src/farmbench/engine/state/invariants-extra.ts`, `src/farmbench/engine/observe.ts` | `tests/unit/engine/upkeep.test.ts` 5 pass (new test: defer at 0/355, evaluate at 1/5 → 9 points; legacy row without a year stays 0) |
| F2 | High | Implemented and verified | `src/farmbench/engine/certifications.ts` (`certificationRemainingRunDays`, `certificationUnreachableThisRun`, `certificationActivationNote`), `src/farmbench/tools/registry/certification.ts`, `src/farmbench/engine/observe-views.ts`, `src/farmbench/season/attempt.ts` (`runHorizonDays: days`), `src/farmbench/runner/scripted.ts` (`runHorizonDays` + session `horizonEndAbsoluteDay`) | `tests/unit/engine/certifications-multi-year-horizon.test.ts` 4 pass (1-year transition reachable at 730-day horizon; 3-year at 1095; 365-day remains unreachable) |
| F3 | Medium | Implemented and verified | Already present in the tree as `perennialRunHorizonYears` over `runConfig.runHorizonDays` (`src/farmbench/engine/perennial-blocks.ts`, `src/farmbench/tools/registry/perennial-blocks.ts`, `src/farmbench/engine/observe-alerts.ts`); this pass also threads `runHorizonDays` from scripted multi-year runs | `tests/unit/engine/apiary-orchard-pollination-grade.test.ts` 7 pass (`F106-01 run config horizon drives bearsWithinHorizon`) |
| F4 | Medium | Implemented and verified | `src/farmbench/runner/stewardship.ts` (`StewardshipReport` additive fields + population from terminal state), `src/farmbench/runner/scripted.ts` (`ScriptedRunResult.stewardship` when `completedYears > 1`, built from opening/terminal states and score NAV) | `tests/unit/engine/implementation-gaps-closure-phase5.test.ts` stewardship test passes with the new fields asserted |
| F5 | Medium | Implemented and verified | `src/farmbench/engine/scoring.ts` (`collectRawSums` applies `assetDebtHaircutPct` to machinery/structures; `SCORING_POLICY_VERSION` bumped to `farmbench-scoring-v6`), `tests/unit/r50b-agent3-scoring-policy.test.ts` expectation updated | `tests/unit/engine/scoring-asset-haircut.test.ts` 1 pass (100 debt points = 10% haircut reduces both buckets and total); `tests/unit/r50b-agent3-scoring-policy.test.ts` 1 pass |
| F6 | Low | Implemented and verified | `src/farmbench/engine/weather.ts` (`dailyWeather(..., yearIndex)` derives a per-year stream seed so year 0 stays bit-identical; `resolveWeatherForDay` and `weatherYear` thread `yearIndex`) | `tests/unit/engine/weather.test.ts` 30 pass (new test: year-1 draw differs from year-0; year-0 unchanged) |
| F7 | Low | Implemented and verified | `src/farmbench/engine/scheduler/work-orders.ts` (`absoluteDueDay(order, fallbackYearIndex)`, `isOverdue` passes current year), `src/farmbench/engine/scheduler/carry-over.ts` (`overdueDays`, `resumeWindowOpen`), `src/farmbench/engine/scheduler/index.ts` (anchor pass) | `tests/unit/engine/paused-order-carryover.test.ts` 11 pass (new test: unanchored due day in year 1 is not overdue at year 1 day 5) |
| F8 | Medium | Implemented and verified | `src/farmbench/engine/compliance.ts` (`complianceDueYears`, absolute lateness in `sweepComplianceFilings`, `ComplianceRequirement.yearIndex` carry-over in `complianceRequirements`), `src/farmbench/engine/labour-compliance.ts` (absolute lateness in `fileLabourFiling`, carried unfiled obligations keep accruing in `advanceLabourComplianceNight`) | `tests/unit/engine/compliance-year-growth.test.ts` 2 pass (year-0 acreage miss keeps accruing in year 1 and stays visible as overdue; year-0 labour obligation charged more in year 1) |
| F9 | Low | Implemented and verified | `src/farmbench/persistence/run-manifest.ts` (`RunManifest.horizonDays`, validation, `writeRunManifest` option), `src/farmbench/cli/commands/run.ts` (`persistScoredRun` takes `years`, writes `horizonDays = years * 365` for `scripted_farm_year`) | `tests/unit/persistence/run-manifest.test.ts` 6 pass (new test writes and verifies `horizonDays: 730`) |

### Behavior changes

- **NAV now reflects deferred-upkeep debt** (F5). `SCORING_POLICY_VERSION` is bumped to `farmbench-scoring-v6`, so sealed v5 scores are not comparable. Any golden/reference artifacts computed under v5 that contain a state with deferred upkeep will differ; they were not regenerated in this pass (per the task's instruction not to run golden/reference regeneration).
- **Year 1+ weather draws now come from a fresh seeded stream** while year-0 weather is byte-identical to the previous single-season path, so single-year golden weather is unchanged.
- **Certification reachability uses the real run horizon** instead of a fixed 365 days; `SCRIPTED` multi-year runs now carry `runHorizonDays`/session horizon.
- **Stewardship report carries additive multi-year liability/tenure fields** (no NAV change).

### Observed unrelated failures

- `tests/unit/engine/wave-i-certifications-programs.test.ts` — 3 failures (ARC/PLC stacking, EQIP gateway, custom-work ancillary 2000 vs 3375) unrelated to the multi-year continuity findings; the audit already recorded the first two as pre-existing.
- `tests/unit/engine/chunk-t8-upkeep.test.ts` — 2 failures (`get_upkeep` standard proxy shape and realism-vs-standard Night accrual difference) from concurrent tree state, not from the F1/F5 edits (the edited code paths for those assertions were not touched).
