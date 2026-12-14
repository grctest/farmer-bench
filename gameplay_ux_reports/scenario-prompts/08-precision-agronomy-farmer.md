# Precision-agronomy / data-driven crop farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/08-precision-agronomy-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Info desk already renders sensor coverage, subscription expiry, advice reads labelled as estimates, forecast skill and strip-trial intervals, and the Water/Pest desks show zone factors and thresholds, but there is no Precision card, zone map, imagery prescription flow or information-spend reconciliation, and no guided verb for any of the precision tools except soil test.

## What the prompt asks for

- See what you know: field and zone truth, sensor coverage, the age of every source, trial confidence and the next enabling tool.
- Buy information deliberately: sensors, subscriptions and consultations with cost, owner hours, expiry and latency before purchase.
- Build ground truth: scout, soil-test in composite or precision-grid mode, then turn results into management zones.
- Turn readings into action: order imagery, apply a prescription, and set variable-rate irrigation or fertigation per zone.
- Target interventions: beneficials, wildlife control or a labelled spray with thresholds, resistance and re-entry in view.
- Run experiments: strip trials with two varieties, 2-6 replicates, 1-3 years, and honest confidence intervals.
- Reconcile spend to outcome: a season view of information costs against harvest revenue and NAV, without claiming ROI the engine cannot prove.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Precision header with source ages and spend | partial | partial | partial | `info-desk.tsx:232-245` counts sensors/subscriptions/advice/trials; no freshest/stalest source and no spend figure |
| Knowledge cards with a freshness state | partial | partial | partial | `info-desk.tsx:301` "Information records" plus `HINT_GROUPS` (`:42-98`); no per-source freshness chip, age line or "decision this enables" text |
| Sensor coverage | yes | yes | partial | `sensorRows` (`sensor-plan.ts:69`), `coverageMatrix` (`:114`), rendered at `info-desk.tsx:471` and `water-desk.tsx:1085` |
| Subscriptions with expiry and latency | partial | partial | partial | `subscriptionStatus` (`sensor-plan.ts:155`); `info-desk.tsx:595-626` shows expiry and `enablingTool`; latency is never shown |
| Soil test and management zones | partial | yes | partial | `soil-test` action (`action-catalog.ts:163`); zone build has no guided verb; `zoneFactors` (`water-plan.ts:687`) shows Kc, stress and soil water per field at `water-desk.tsx:1018-1060` |
| Imagery order and prescription | no | partial | partial | `order_imagery` (`imagery.ts:26`), `apply_imagery_prescription` (`:57`), `get_imagery_status` (`:75`); no component reads a reading or prescription |
| Variable-rate irrigation | partial | yes | partial | `set_variable_irrigation` (`crop-animal-expansion.ts:252`), `variable_rate_apply` (`observability-variable-rate.ts:23`); Water desk shows zone factors but no per-zone rate editor |
| Strip trials with intervals | yes | yes | partial | `stripTrial` (`sensor-plan.ts:342`) rendered at `info-desk.tsx:794` with interval and confidence; `run_strip_trial` (`info-economy.ts:832`) has no guided verb |
| Advice reads as labelled estimates | yes | yes | partial | `info-desk.tsx:647-690` shows "estimate", value ± error band, expiry and a conflict-of-interest warning |
| Pest threshold, beneficial, wildlife | partial | partial | partial | `ThresholdMeter` (`pest-desk.tsx:370-371`), `resistanceHistory` (`pest-plan.ts:337`), `beneficialRelease` (`:451`), `wildlifeControls` (`:525`) |
| Season reconciliation of information spend | no | no | no | No component joins information purchase costs to harvest revenue; `finance-desk.tsx` shows NAV and generic records only |

Legend: yes = reachable and complete for the requirement; partial = reachable but missing state, preview or recovery; no = absent from that mode; n/a = the mode does not have that surface.

## Gaps

- `src/_astro/src/components/game/farm-board.tsx` has no Precision card and no zone overlay; fields are single rectangles from `map-layout.ts`.
- `src/_astro/src/components/game/office-dialog.tsx:53-189` has no Precision desk; `InfoDesk` is the closest surface and has no zone, imagery or trial-registration section.
- `src/_astro/src/game/action-catalog.ts` has guided verbs only for `soil_test` (`:163`); `order_imagery`, `apply_imagery_prescription`, `variable_rate_apply`, `run_strip_trial` and `set_variable_irrigation` are specialist rows with raw schema inputs (`:1249-1264`).
- `src/_astro/src/components/game/info-desk.tsx` has no per-source age line, no freshness chip and no decision-enabled text; it lists records and generic hints.
- `src/_astro/src/components/game/water-desk.tsx:1018-1060` reads zone factors but has no zone editor with bounds, no per-zone rate table and no paired fertigation order.
- `src/_astro/src/components/game/crop-desk.tsx:988` reads `desks.crop.fieldHistory` for performance only; no zone map, interpolation confidence note or per-zone rate table.
- `src/_elysia/app/src/protocol.ts:964-966` types `CropDeskView` as `fieldHistory` only; there is no zones, imagery, prescription or trials slice in `DeskViews` (`:931-965`).
- No season reconciliation separates sensor, subscription, imagery, trial, scouting and intervention spend from harvest revenue.
- `src/_astro/src/game/suggestions.ts:97-335` cannot suggest "Zone 3 has not been sampled in 21 days"; it only knows fields, herds, lots and alerts.
- `src/_astro/src/game/glossary.ts:18-423` has no entries for "composite", "precision grid", "prescription" or "confidence interval".

## Proposed UX

- **Precision card (farm board):** per field, zone count, sensor coverage dots, stalest source age, running-trial badge and information spend this season. Enter opens the Precision desk.
- **Precision desk:** tabs Knowledge, Zones, Imagery, Trials, Interventions, Season; the header keeps source ages and spend visible, and each tab discloses only its own detail.
- **Knowledge:** one card per source - kind, field, age ("soil test: 12 days old"), freshness chip (fresh / aging / stale with icon and word), the decision it enables, and a renewal or re-sample verb. A stale card looks different from a fresh one.
- **Zones:** a list-first zone board with a map toggle. Selecting a zone shows the source test, interpolation confidence note, current irrigation and fertilizer rates, and an Apply prescription button.
- **Imagery:** order status (ordered / in progress / ready), reading date, and a prescription preview listing per-zone rate changes before Apply.
- **Trials:** trial cards with two varieties, replicates, years elapsed, an interval bar plus a plain sentence, or an explicit "no estimate yet - 1 of 2 years" with the reason.
- **Interventions:** threshold gauge, recommended action, beneficial vs spray vs wildlife control, and label/re-entry checks before confirm.
- **Season:** a table of spend by category against harvest revenue and NAV, each row labelled "engine value" or "derived", with an "attribution not provable" note where the engine cannot attribute.
- **Primary flow:** map -> Precision card -> Knowledge -> stale soil-test card -> re-sample -> preview cost and owner hours -> confirm -> inbox result -> Zones -> build zones from the new test -> zones appear on the field.

## Data and server needs

- Add a typed `PrecisionDeskView` under `DeskViews` (`protocol.ts:931-965`) with sources (kind, field, observed day, expires day, freshness, enabling decision), zones (field, source test, confidence, rates), imagery orders and prescriptions, trials and a spend summary.
- Project zone state from `crop-zones.ts`, imagery from `imagery.ts`, sensors and subscriptions from `sensor-plan.ts`-read records, and trials from the strip-trial projection already read at `info-desk.tsx:245`.
- Extend `PreviewResult.details` for soil tests, imagery orders, prescription application and VRI with cost, owner hours, per-zone changes and staleness warnings.
- Add guided verbs in `action-catalog.ts` for the registered precision tools, with field and zone pickers.
- Keep `redactSeeds`; sensor ids, reading ages and confidence intervals must survive redaction.

## Accessibility

- Keyboard path: map -> field -> Precision desk -> tablist -> source card -> dialog -> confirm; `useFocusTrap` covers the office (`office-dialog.tsx:305`) and action dialogs (`action-dialog.tsx:64`).
- No colour-only freshness: fresh, aging, stale and expiring each carry an icon and a word.
- Units always: ppm, %, bu/ac, $/ac, days; tabular figures for money and rates.
- The zone map has a list alternative, and every map layer can be read as a table.
- Confidence intervals are stated in words as well as a bar ("likely 4-7 bu/ac better").
- Reduced motion removes map and contour transitions; the numbers are final (`juice.ts:8-14`).
- 8th-grade copy; new glossary entries explain the precision vocabulary on first use.

## Player mental model and learnability

- **Prerequisites:** a test samples rather than measures everything; information has a date; zones are interpolations between points; a trial needs replicates and years before it means anything.
- **Likely misconception:** "More data is always better, and a sensor gives exact truth." Every card must show its noise band and its age, and scouting must stay on the checklist.
- **First success:** a soil test that creates the first management zone, and the zone appearing on the field.
- **Teaching order:** scout -> soil test -> zones -> imagery -> prescription -> VRI -> beneficial or wildlife control -> strip trial.
- **Safe practice:** practice mode; prescriptions preview per-zone rates before applying; trial cost and duration are previewed; irrigation changes are reversible.

## Usability risks

- **Stale information drives a prescription** - prevention: a freshness badge on every source and a warning in the apply dialog; recovery: order fresh imagery and re-apply.
- **A confidence interval is read as a guarantee** - prevention: interval, years elapsed and a plain sentence together; recovery: the trial detail explains what would narrow it.
- **A sensor is assumed to remove all uncertainty** - prevention: noise reduction shown as a range and scouting kept on the checklist; recovery: pair the sensor with a field visit.
- **Trust risk: information spend is shown as if it had already paid for itself** - prevention: no ROI claim, only settled spend and harvest revenue; recovery: the season reconciliation says "attribution not yet provable".

## Emotional experience and pacing

- **Before:** curiosity - the farm as a map still being learned.
- **During:** puzzle satisfaction as a reading becomes a zone, a zone a rate, a rate a better pass.
- **After:** evidence-based pride, or humility when the trial is inconclusive.
- **Peak and ending:** applying the first prescription drawn from your own imagery is the peak; the season reconciliation is the ending. False certainty should be removed; an honest "we do not know yet" should feel like competence.

## Juice and feedback moments

- **Zone map resolves** (level 2): zones fade in from the sample points with a soft contour; reduced motion: final zones at once; sound: none.
- **Prescription applied** (level 2): per-zone rate chips update together and the field card shows the new plan; reduced motion: static chips; sound: one soft click, opt-in.
- **Trial year completes** (level 1): the interval bar narrows and the text updates; reduced motion: text only; sound: none.
- **First reconciled harvest** (level 3): the reconciliation line settles against the sale net; reduced motion: final numbers; sound: a coin settle, opt-in.

## Open questions

- How should the game show "no estimate yet" for a one-year trial without making trials feel pointless?
- Do students read a confidence interval better as a bar, a range in bushels, or a plain sentence?
- Should sensors be a one-time purchase or a recurring subscription, and which teaches the cost of information better?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Every information source shows its age and a freshness state.
- [ ] The no-management-zones refusal names the soil test and the precision-grid sampling mode.
- [ ] A prescription lists per-zone rate changes and the source reading date before it is applied.
- [ ] A strip trial shows varieties, replicates, years elapsed and a confidence interval - or an explicit no-estimate-yet state.
- [ ] Sensor and subscription cards show cost, owner hours, expiry and latency.
- [ ] Beneficial and wildlife control show a live effect, and a label or re-entry rejection is non-destructive with a retry path.
- [ ] The season reconciliation shows information spend and harvest revenue without claiming ROI.

## Core dependencies (out of scope)

- Sensor noise, subscription latency, soil-test interpolation and zone building are engine models (`sensor-plan.ts` reads them; `crop-zones.ts` owns zones).
- Imagery freshness, prescription application and per-zone irrigation settlement are engine authority (`imagery.ts`, variable-rate tooling).
- Pest pressure, beneficial and wildlife factors, and label or re-entry checks are engine rules (`pest-plan.ts` reads the outputs).
- Strip-trial estimates and confidence intervals are engine statistics; the UI must render "no estimate yet" honestly.
- Whether information spending is profitable is unproven; the UX must not assert it.

## Progress (2026-12-13)

- **Ledger:** Partially supported - open (`gameplay_ux_reports/LEDGER.json`).
- **Delivered since the report** (from `gameplay_ux_reports/_rerun/partials/partial_plan_of_attack-14-scenario-personas-enterprises.md`): unified sale-gate banner across livestock/milk/flower/grain; field-card primitive; workspace tabs; ~75 code sentences.
- **Still open:**
  - `src/_astro/src/components/game/farm-board.tsx` has no Precision card and no zone overlay; fields are single rectangles from `map-layout.ts`.
  - `src/_astro/src/components/game/office-dialog.tsx:53-189` has no Precision desk; `InfoDesk` is the closest surface and has no zone, imagery or trial-registration section.
  - `src/_astro/src/game/action-catalog.ts` has guided verbs only for `soil_test` (`:163`); `order_imagery`, `apply_imagery_prescription`, `variable_rate_apply`, `run_strip_trial` and `set_variable_irrigation` are specialist rows with raw schema inputs (`:1249-1264`).
  - `src/_astro/src/components/game/info-desk.tsx` has no per-source age line, no freshness chip and no decision-enabled text; it lists records and generic hints.
  - `src/_astro/src/components/game/water-desk.tsx:1018-1060` reads zone factors but has no zone editor with bounds, no per-zone rate table and no paired fertigation order.
  - `src/_astro/src/components/game/crop-desk.tsx:988` reads `desks.crop.fieldHistory` for performance only; no zone map, interpolation confidence note or per-zone rate table.
  - `src/_elysia/app/src/protocol.ts:964-966` types `CropDeskView` as `fieldHistory` only; there is no zones, imagery, prescription or trials slice in `DeskViews` (`:931-965`).
  - No season reconciliation separates sensor, subscription, imagery, trial, scouting and intervention spend from harvest revenue.
  - `src/_astro/src/game/suggestions.ts:97-335` cannot suggest "Zone 3 has not been sampled in 21 days"; it only knows fields, herds, lots and alerts.
  - `src/_astro/src/game/glossary.ts:18-423` has no entries for "composite", "precision grid", "prescription" or "confidence interval".
- **Verification:** wave audit only; this doc was not re-checked against source in this pass.
