# Stage 5 — Decision

The scout → spray decision loop is mechanically real: scouting stores a treatment flag, spraying refuses below-threshold bookings, and the work order settles inventory, cash, and field state. What it decides on, however, is hash-based pressure — a wetness-derived infection signal never reaches the choice, and the spray does not mutate any disease-pressure state.

## What works

- `scout_field` is a paid, all-phase direct tool (`tools/registry/field-work.ts:441-446`). It computes `components = pestPressureComponents(...)` (`:488-494`), `quality = fieldPestQuality(...)` (`:496`), a per-pest profile via `pestProfileForCrop` (`:495`, `:1368-1391`), and an `epidemiology` block (`:526-539`). It stores a bounded `scoutingHistory` entry with `treatment: {treat, economicThreshold, currentPressure, profileId}` (`:598-635`) and returns disease/insect/weed observations, `pestQuality`, `expectedLossPct`, and advisory text (`:637-668`). This is a genuine state mutation, not a notice.
- `pestTreatmentDecision` (`pests.ts:338-384`) produces the `treat` flag and an economic threshold (`pressure >= threshold && preventableLoss > cost`). The profile-specific costs/efficacies are real (`pests.ts:94-197`).
- `spray_field` is registered in M/A/E (`field-work.ts:175-189`) and is gated by `sprayThresholdBlock` (`:95-136`): a scout no older than `SPRAY_SCOUT_FRESHNESS_DAYS = 45` (`:89`) with `treat:false` returns `BELOW_ACTION_THRESHOLD` with `enablingTool: 'scout_field'` (`:105-121`); resistance ≥ `SPRAY_RESISTANCE_GATE = 0.9` (`:92`) returns `RESISTANCE_LIMIT` (`:123-133`). So the scouting decision genuinely changes what work orders the agent may book. [[lat.md/tool-domains#Tool domains#Work-order tools]]
- `createSprayWorkOrder` (`tools/registry-work-orders.ts:883+`) validates the crop-protection product and rate, runs label/hygiene checks, and binds or queues the order; `applySprayWorkOrderCore` (`crop-operations.ts:451+`) debits inventory, posts the crop-protection ledger entry (`:501-520`), increments `sprayApplications` (`:653`), records REI (`:662-669`), and applies efficacy/resistance effects. The spray is a real settlement, not a no-op. [[lat.md/scheduler#Work scheduling#Work orders]]
- For wheat/barley and potato, a fungicide product id carrying `includes('fungicide')` is detected at harvest (`crop-completion.ts:960-968`) and changes grade/value through `fusariumTimingAdjustment` / `potatoBlightTimingAdjustment` (`crop-quality.ts:730-780`). A disease-specific treatment effect therefore exists at settlement for those crops.

## What is broken or missing for an AI agent

- **The scout's pressure is not wetness-derived.** `pestEpidemiologyAdvice` sets `pressure = 1 − quality` (`field-work.ts:1434`) from `fieldPestQuality` (`:496`), i.e. the hash pressure of stage 4. The `leafWetnessHours` it computes (`:1423-1427`, neutral humidity) is returned as data (`:1450`) but never enters `pestTreatmentDecision` (`:1438-1443`). The agent's "treat / don't treat" answer is unchanged by a humidity spike.
- **No spray mutates disease pressure.** `pestPressureComponents` passes `fungicideEfficacy: 0` (`agronomy.ts:340-342`); the spray only flips `sprayedRecently`, which resets crop quality to a floor/ceiling band (`agronomy.ts:379-399`). There is no `infectionPressure` field on the stand to reduce, so "treatment" cannot be observed as falling disease.
- **`sprayedRecently` is permanently true.** Its docstring says "within the last 21 days" (`agronomy.ts:185`) but the implementation (`:194-199`) accepts any completed spray work order regardless of date. One early spray keeps a field in the high-quality branch for the rest of the season — an uncalibrated mechanic that can make later wetness events irrelevant.
- **Treatment advice is advisory-only for the persona's main crops.** Gray leaf spot (corn) and white mould (soybean) have profiles and treatment thresholds (`pests.ts:123-152`) but no harvest settlement path: `crop-completion.ts:972-993` only special-cases winter wheat/barley and potato. A fungicide on corn/soybean changes generic pest quality but no disease grade.
- **No enabling tool for disease-specific action.** There is no `get_disease_advice` or pressure-targeted spray tool; the agent must infer a recommendation from `scout_field`'s generic `advice` string (`field-work.ts:660-667`).

## How to fix

- Feed the persisted `infectionPressure` (stage 4) into `pestEpidemiologyAdvice`'s `pressure` argument (`field-work.ts:1434`) and into `pestTreatmentDecision`, replacing `1 − quality`; expose `infectionPressure` and the profile id in the scout result.
- Make spray settlement reduce the stored pressure: pass a `fungicideEfficacy` term from the completed spray into the agronomy pressure update (`agronomy.ts:322-344`) and persist the post-treatment value.
- Implement the documented 21-day window in `sprayedRecently` (`agronomy.ts:186-200`) using `completedClock` (or rename the helper to reflect that a spray is permanent).
- Extend harvest disease settlement to corn/soybean using the profile's `maxYieldLossPct` via `diseaseSeverityYieldFactor` (`yield.ts:335`), so a timed fungicide has a measurable payoff for the persona's primary crops.

## Evidence

Source-verified: `field-work.ts:89,92,95-136,175-189,441-446,488-539,598-668,1368-1455`; `pests.ts:94-197,338-384`; `agronomy.ts:322-344,348-415,185-200`; `registry-work-orders.ts:883+`; `crop-operations.ts:451-520,653-669`; `crop-completion.ts:960-993`; `crop-quality.ts:730-780`. Runtime probe unavailable (environment EIO); see folder README.
