# Findings and fixes

Severity-ranked. All findings are **source-verified** in the current checkout; each cites a file/symbol pair with its live caller chain. The fixed-seed dispatcher/script probe was **skipped** by operator instruction — no tests, harnesses, CLI runs or live model provider were invoked, and **runtime behavior was not re-probed**.

Counts: **0 HIGH · 4 MEDIUM · 6 LOW**.

## F1 — MEDIUM: documented waterlogging trigger is unreachable through the only public soil-test tool

- **Where:** `src/farmbench/engine/soil-test.ts#assessSoilTestSamplingConditions` (lines 286–299) requires `waterFilledPoreSpace > 0.9` to void `nitrateNitrogenPpm`. Its live callers are `createSoilTestRecord` (line 378, called from `src/farmbench/tools/registry/field-work.ts#soil_test` line 1155) and `soilTestWarningsMatchConditions` (line 1029, called from `assertSoilTestRecord` line 725). The only live producer of the value is `src/farmbench/tools/registry/field-work-advisory.ts#soilTestSamplingConditions` (lines 291–360, called by `soil_test` at line 1148), which sets `waterContentFraction = soil.waterMm / 1000` and `saturationFraction = soil.saturation` (lines 355–356) so `assessSoilTestSamplingConditions` derives WFPS as `waterMm / (1000 * saturation)` (lines 280–289).
- **Why it matters:** `field.soil.waterMm` is clamped to `fieldCapacityMm` (`soil.ts#applySoilWaterFlux` lines 566–569; `soil.ts#assertSoilState` line 258 forbids exceeding it) and `saturation > fieldCapacityMm/1000` (`soil.ts` line 1166). Catalog maxima (`#SOIL_NITROGEN_BASELINES` lines 103–146, `#CAPACITY` lines 159–166) give WFPS ceilings of 0.46–0.58 for every texture, all below 0.9. Pre-drain/ponding WFPS (`soil.ts#preDrainWaterFilledPoreSpace`, lines 374–383) is not passed to the derivation, and caller-supplied `waterFilledPoreSpace` is validated then ignored by `soil_test` (field-work.ts lines 1131–1147, 1355–1357). So one of the three documented sampling-condition checks — and its doubled uncertainty plus nitrate invalidation — can never fire.
- **Fix:** either feed the same transient WFPS that settlement uses (pass `preDrainWaterFilledPoreSpace` or a persisted ponding seam into `soilTestSamplingConditions`), or lower the threshold into the reachable band with a documented calibration, or let a validated caller-supplied `waterFilledPoreSpace` override the derived value when a sampling context is supplied. Keep `SOIL_TEST_CONDITION_UNCERTAINTY_MULTIPLIER` and the preserved invariant check in `assertSoilTestRecord`.

## F2 — MEDIUM: `scout_field_visit` cannot vary sampling conditions; the specified probe is not executable

- **Where:** `src/farmbench/tools/registry/info-economy.ts#scout_field_visit` (lines 625–786) posts cash/owner hours and appends a record via `src/farmbench/tools/registry/info-records.ts#appendFieldScoutingObservation` (lines 92–104). It never mutates `field.soil`, completed work orders or manure records — the inputs read by `field-work-advisory.ts#soilTestSamplingConditions` (lines 318–359), which is the sole producer consumed by `soil_test` (field-work.ts line 1148). Its `focus` argument is not a sampling-condition input.
- **Why it matters:** the prompt requires that at `--seed 1` differing `scout_field_visit` sampling conditions visibly change the reported reading. They cannot: scouting is observation-only, and `soil_test` discards caller-supplied `samplingConditions` (field-work.ts lines 1131–1147, 1355–1357). A reading is changed only by consequential state levers (a completed fertilize order within 28 days, manure within 28 days, or >50 mm rain in 7 days), not by scouting.
- **Fix:** either document explicitly that scouting is not a sampling-condition lever and provide a reachable, state-changing sampling-context action (e.g., a `sample_after_rain`/`sampling_context` flag that books time and derives conditions), or — if caller conditions are meant to be authoritative — stop ignoring `samplingConditions` and persist them with a provenance label plus a `assertSoilTestRecord` consistency check. Do not simply echo caller values while ignoring them.

## F3 — MEDIUM: heavy-rain nitrate invalidation silently skipped for run days 1–7

- **Where:** `src/farmbench/tools/registry/field-work-advisory.ts#soilTestSamplingConditions` (live caller `field-work.ts#soil_test` line 1148) sets `firstHistoryDay = Math.max(0, currentAbsoluteDay - 7)` (line 298), returns `precipitationHistoryDays: currentAbsoluteDay - firstHistoryDay` (line 358), and sums rainfall over that window (lines 299–317). `src/farmbench/engine/soil-test.ts#assessSoilTestSamplingConditions` (live caller `createSoilTestRecord` line 378) applies the >50 mm check only when `precipitationHistoryDays === 7` (lines 301–313).
- **Why it matters:** on days 1–7 the history length is 0–6, so rainfall is accumulated but the nitrate-voiding warning is silently skipped. A test taken in the opening week after heavy rain reports a usable nitrate credit.
- **Fix:** change the guard to `>= 7` (with an explicit `precipitationHistoryDays` contract) or pass a sentinel `precipitationHistoryDays: 7` with the clamped sum so the check is never silently disabled; keep the current `validateSamplingConditions` bound of 0..7 (`soil-test.ts` lines 1005–1012).

## F4 — MEDIUM: nitrate credit never changes the actual `fertilise_field` nitrogen rate

- **Where:** `src/farmbench/tools/registry/field-work.ts#fertilise_field` (lines 586–603) delegates to `src/farmbench/tools/registry-work-orders.ts#createFertilizerWorkOrder`. That function derives `rateValue` solely from caller input or a planned prescription (lines 1416–1450) and enforces only `fertilizerMaxRateLbPerAcre` (lines 1472–1488). The available-test credit (lines 1608–1632) is fed to `authoritativeCreditedNRecommendation` (`nutrient-recommendations.ts` lines 463–483) at lines 1652–1660, but the only consequence is the warning string at lines 1662–1666 (surfaced at line 1845) plus `creditedNRecommendation` / `decayedNitrateCreditLbPerAcre` result data (lines 1906–1916). The separate advisory `observe.ts#get_corn_mrtn_n_rate_band` subtracts the credit (lines 759–811, 813) but is a read.
- **Why it matters:** an agent that takes a soil test but never reads the advisory or the warning applies the same N as if no test existed. This is the advisory-only seam the prompt flags as a finding even though `lat.md/precision-agronomy.md#Soil testing` documents it as intentional. The credit does change real soil N via `settleSoilTestNitrateCredits` (`soil-test.ts` lines 557–563), so it is not value-free — but the specific "real fertilise_field nitrogen rate" stage fails.
- **Fix:** default `rateValue` to `creditedNRecommendation.rateLbNPerAcre` when neither an explicit rate nor a planned prescription is supplied (an explicit caller rate still wins), and publish `nitrateCreditAppliedLbPerAcre` in the result as the amount actually deducted. Retain the `RATE_ABOVE_MAX` guard and the existing warning for caller rates below the credited recommendation.

## F5 — LOW: `soilTestNitrateCredit` does not enforce availability itself

- **Where:** `src/farmbench/engine/soil-test.ts#soilTestNitrateCredit` (lines 485–526) never calls `soilTestResultAvailable`. Its five live callers all gate: `settleSoilTestNitrateCredits` (line 542), `field-work.ts#soil_test` (line 1267), `observe.ts#get_corn_mrtn_n_rate_band` (line 760 filter), `observe.ts#get_soil_report` (line 952) and `registry-work-orders.ts#createFertilizerWorkOrder` (line 1609 filter).
- **Why it matters:** the availability guarantee rests entirely on caller discipline; a future caller can credit an unavailable result. No current early credit was found.
- **Fix:** add `if (!soilTestResultAvailable(record, clock)) return null;` at the top of the helper, or split it into a private raw helper plus a public `availableSoilTestNitrateCredit` wrapper that gates.

## F6 — LOW: soil-credit settlement is owned by the strip-trial night pass

- **Where:** `src/farmbench/engine/strip-trials.ts#settleStripTrialsNight` calls `settleSoilTestNitrateCredits(state)` at line 333; the live night caller is `src/farmbench/engine/finance-system.ts#financeSystem` line 189 (import at line 52). The helper itself is `soil-test.ts#settleSoilTestNitrateCredits` (lines 528–578).
- **Why it matters:** the credit's liveness is coupled to a function named and documented for a different domain; reordering or gating strip-trial settlement would silently stop nitrate credits.
- **Fix:** call `settleSoilTestNitrateCredits` from its own Night slot in `finance-system.ts` (or from the agronomy night chain) and remove the call from `settleStripTrialsNight`, leaving strip-trial settlement self-contained.

## F7 — LOW: dead submission-time credit branch in `soil_test`

- **Where:** `src/farmbench/tools/registry/field-work.ts#soil_test` computes `resultsAvailable = soilTestResultAvailable(test, state.clock)` at line 1267 against a record just built by `createSoilTestRecord` (line 1155). `createSoilTestRecord` sets `availableAt = addSoilTestBusinessDays(sampledAt, turnaroundBusinessDays)` with 1–3 business days (soil-test.ts lines 398–402, 326–350), so `availableAt` is always later than `sampledAt` and `soilTestResultAvailable` (lines 441–449) is always `false` at submission. Consequently `soilTestNitrateCredit(...)` at lines 1271–1275 and the `applyNutrientFlux` at lines 1305–1312 are unreachable.
- **Why it matters:** the code implies an immediate credit path that cannot run; it is harmless today (the gate works) but misleading for maintenance and for any future attempt to move credit application earlier.
- **Fix:** remove the dead branch and always return `appliedNitrateCreditKgHa: 0, resultAvailable: false` at submission, with a comment pointing to `settleSoilTestNitrateCredits` as the only credit applier; keep `replay` handling explicit if resubmission semantics matter.

## F8 — LOW: no committed counterfactual prices the soil-test nitrate credit

- **Where:** committed artifact `docs/reference/scripted-year-baseline.json` holds 120 `lensCounterfactuals`; soil-related ids include `soil-erosion-runoff-farmer`, `wet-soil-nitrogen-loss-farmer`, `flood-waterlogging-farmer`, `soil-texture-water-physics-farmer`, `soil-class-ceiling-stones-farmer`, `nutrient-sufficiency-uptake-farmer`, but none for soil-test nitrate credit/turnaround/sampling conditions. The declared registry is `src/farmbench/runner/lifecycle-drivers-environmental.ts#COUNTERFACTUAL_LENS_IDS` (documented at `lat.md/scoring.md#NAV and counterfactual evidence`).
- **Why it matters:** the delayed, noisy value chain is code-verified but not measured as a priced careful-versus-control delta, so a regression in the credit's economic value would not be caught by the published evidence lane.
- **Fix:** add a declarative lens whose careful arm submits `soil_test` (and uses its credit in the N rate) while the control arm does not, run through `runLensCounterfactual` on a shared seed, and publish the paired NAV/cash delta in the reference artifact.

## F9 — LOW: field-level status can read `pending` while an earlier test is complete

- **Where:** `src/farmbench/tools/registry/observe.ts#get_soil_report` sets `hasCompletedTest` via `tests.some(status === 'complete')` (lines 1076–1078) but sets the field `status` from `tests[tests.length - 1]?.status` (lines 1084–1087). `get_soil_status` delegates to this exact tool (`observability.ts#getSoilStatus`, lines 2292–2309), so it inherits the mismatch.
- **Why it matters:** after a newer test is submitted while an older one is still pending, the field reads `pending` even though a completed result is available; a text-only agent may skip decision-relevant completed data. Per-test `status` values remain correct.
- **Fix:** derive the field status as `'complete' | 'pending' | 'untested'` from `hasCompletedTest` first (e.g., `tests.length === 0 ? 'untested' : hasCompletedTest ? 'complete' : 'pending'`), and keep per-test statuses unchanged.

## F10 — LOW: the settlement stamp is never surfaced to the agent

- **Where:** `src/farmbench/engine/soil-test.ts#SoilTestRecord.nitrateCreditSettlement` (type lines 171–174) is written by `settleSoilTestNitrateCredits` (lines 565–571) and validated by `assertSoilTestRecord` (lines 661–668). A repository-wide search shows **no** consumer outside `soil-test.ts`: `observe.ts#get_soil_report` (lines 946–1074) maps test metadata, warnings, credit and IDW but omits `nitrateCreditSettlement`, and `get_soil_status` delegates to the same tool (`observability.ts` lines 2292–2309).
- **Why it matters:** the agent can see a recomputed `nitrateCredit` and `soilTestAgeDays`, but cannot observe **whether or when** the once-only credit actually settled into soil N. The "observable and correct" part of the lens is only half satisfied; the agent cannot distinguish "credit pending settlement" from "credit already stamped and applied".
- **Fix:** include `nitrateCreditSettlement: test.nitrateCreditSettlement === undefined ? null : { ...test.nitrateCreditSettlement }` in the `get_soil_report` per-test payload (gated like the other completed-test fields at lines 1031–1064), and expose `settlementApplied: boolean` in `get_soil_status`'s field view. Keep the stamp immutable — read-only publication only.

## Resolved since prior audit

The earlier report in this folder was used only as a lead. Verified against current source:

- **Prior F5 (freshness mode not explicit) — resolved.** `SoilTestNitrateCredit` readouts now publish `activeGrowingConditions` beside `freshnessFactor` in both `observe.ts#get_corn_mrtn_n_rate_band` (line 860) and `observe.ts#get_soil_report` (lines 1058–1059), so the agent can tell whether decay was applied.
- **Prior F1 (helper does not self-gate) — still present** as F5 above; all live callers gate, so no early credit observed.
- **Prior F2 (strip-trial ownership) — still present** as F6 above.
- **Prior F3 (opening-week rain skip) — still present** as F3 above.
- **Prior F4 (advisory-only rate) — still present** as F4 above.
- **New since prior audit:** F1 (waterlogging trigger unreachable), F2 (scouting cannot vary conditions), F7 (dead submission branch), F9 (field status mismatch), F10 (settlement stamp never published).

## Suspected seam verdict

The prompt's suspected dead/advisory seam is **not confirmed in its early-credit form**: no live caller applies a nitrate credit before `soilTestResultAvailable`, and the night settlement is additionally protected by `assertSoilTestRecord`. It is **partially confirmed in the advisory form**: sampling-condition coverage is incomplete (F1, F2, F3) and the settled credit does not bind the applied N rate (F4). Runtime behavior was not re-probed; this verdict rests on the file/symbol chains cited above.
