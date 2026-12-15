# Precision-agronomy / data-driven crop farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/08-precision-agronomy-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - information is already a first-class desk (sensors, coverage, subscription shelf, advice inbox, forecast skill and strip trials at `info-desk.tsx:1110-2388`), and the spatial projection is deep (zone table, grid layers, per-zone water factors), but there is no Precision desk, no freshness state on every source, no imagery or prescription preview, no per-zone rate plan, and no season reconciliation that separates information spend from harvest revenue.

## What the prompt asks for

- See what you know: field and zone truth, sensor coverage, the age of every information source, trial confidence and the next enabling tool.
- Buy information deliberately: sensors, subscriptions and consultations with cost, owner hours, expiry and latency visible before purchase.
- Build ground truth: scout, soil-test in composite or precision-grid mode, and turn results into management zones.
- Turn readings into action: order imagery, apply a prescription, and set variable-rate irrigation or fertigation per zone.
- Target interventions: beneficials, wildlife control or a labelled spray with pest thresholds, resistance and re-entry in view.
- Run experiments: strip trials with two registered varieties, 2-6 replicates, 1-3 years, and honest confidence intervals.
- Reconcile spend to outcome: a season view of information costs against harvest revenue and NAV - without claiming that information paid for itself when the engine cannot prove it.
- A Precision desk with Knowledge, Zones, Imagery, Trials and Interventions tabs; a zone overlay on the farm board; suggestion cards ("Zone 3 has not been sampled in 21 days").
- Full keyboard path; no colour-only freshness or risk; units; a list alternative to the zone map; confidence intervals in words; reduced motion; first-use glossary.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Precision header (field, zones, coverage, freshest/stalest source, trial status, spend) | no | n/a | no | No Precision desk exists (`office-dialog.tsx:64-230,252-281`); the Info desk header is record-count chips only (`info-desk.tsx:1240-1251`) |
| Knowledge panel: every source with age and a freshness chip | partial | partial | partial | Sensors table with last read and life left (`info-desk.tsx:1425-1498`), coverage matrix (`:1505-1548`), subscription shelf (`:1549-1618`), active subscriptions with days left (`:1619-1687`), source catalog with accuracy/bias/cost/lag (`:1688-1787`); advice rows carry age (`:1845-1858`); no unified freshness state or "decision it enables" line |
| Zone map with per-zone test, interpolation, confidence and rates | partial | partial | partial | `ZoneBoard` is a zone table with acres, weight, settled quality, strip cells and nutrient quality (`field-desk.tsx:725-...`); grid layers with ranges and units (`grid-telemetry.tsx:236,320`); per-zone water factors (`water-desk.tsx:462`); no map view and no per-zone irrigation/fertilizer rate plan |
| Imagery order, reading date, prescription preview | no | partial | partial | `order_imagery` and `apply_imagery_prescription` are registry tools (`imagery.ts:26,57`) with no catalog verb, so they are specialist rows (`action-catalog.ts:2657-2688`); nothing renders a per-zone rate plan |
| Trials with varieties, replicates, years and a confidence interval | partial | partial | partial | Strip-trial table with interval, confidence and replicates needed (`info-desk.tsx:2120-2171`, rows from `sensor-plan.ts:504-537`); no varieties, years elapsed or "no estimate yet" reason; forecast skill table `:2049-2117` |
| Interventions: threshold, beneficial vs spray vs wildlife, label/re-entry | partial | partial | partial | Threshold meter (`pest-desk.tsx:441`), beneficial releases (`:644-657`), wildlife control action; label and re-entry checks are engine-side and never displayed before confirm |
| Buy sensor or subscription with cost, hours, expiry and latency | partial | partial | partial | Subscription shelf shows cost, term, noise multiplier and coverage (`info-desk.tsx:1549-1618`); `buy_sensor` has no catalog verb (`info-economy.ts:274`); no owner-hours line |
| Scout and soil-test in composite or precision-grid mode | partial | partial | partial | `scout` and `soil-test` are guided actions (`action-catalog.ts:324-331`); sampling-mode choices are not curated in `action-fields.ts`, so the mode is a raw engine argument |
| Variable-rate irrigation or fertigation per zone | partial | partial | partial | Irrigate action plus zone factors on the Water desk (`water-desk.tsx:462`); `variable_rate_apply` is a registry tool (`observability-variable-rate.ts:23`), not a guided chore |
| Stale-source warning before applying | partial | partial | partial | Wildlife observations show fresh/stale plus age (`field-desk.tsx`); subscriptions warn at 14 days left (`info-desk.tsx:1627-1648`); no generic freshness badge on sensors, advice or trials |
| Season reconciliation without an ROI claim | no | no | no | No information-spend vs harvest-revenue card; the recap money rows are farm-wide (`season-recap.ts:152-190`) |
| Suggestion cards ("Zone 3 has not been sampled in 21 days") | no | n/a | no | `buildSuggestions` has no zone, sampling or information-spend entries (`suggestions.ts:100-462`) |
| Glossary for composite, precision grid, prescription and confidence interval | no | no | no | `glossary.ts` has none of these; `Headland` (`:987`) and `Zone strip` (`:995`) exist |

Legend: yes = reachable and complete for the requirement; partial = reachable but missing state, preview or recovery; no = absent from that mode; n/a = the mode does not have that surface.

## Gaps

- `office-dialog.tsx:64-230` has no Precision desk; knowledge lives in Info, zones in Fields and rates in Water, so one decision is spread across three desks and two dialogs.
- Freshness is ad hoc: sensors show `lastRead`/`daysLeft` (`info-desk.tsx:1481-1492`), subscriptions show a 14-day warning (`:1627-1648`), advice rows show age (`:1845-1858`), but trials and imagery have no age or freshness state at all.
- `ZoneBoard` is honest but flat (`field-desk.tsx:725-...`): no map, no zone selection, no interpolation or confidence note, and no link from a zone to the rate it would receive.
- No imagery surface exists: `order_imagery` and `apply_imagery_prescription` are specialist forms only (`imagery.ts:26,57`), and the prescription rate chips the prompt asks for have no renderer.
- Strip trials are one table row each (`info-desk.tsx:2120-2171`) with no varieties, years elapsed, interval bar or plain-language sentence, and no explicit "no estimate yet" state with its reason.
- `variable_rate_apply` and `buy_sensor` are specialist tools, so the precision loop's two core verbs sit outside the guided chore vocabulary (`action-catalog.ts:2657-2688`).
- Label and re-entry checks are invisible: the dialog can show a hint, but no catalog hint covers re-entry, and a rejection appears only after submit.
- No season reconciliation and no suggestion for sampling or stale sources; `buildSuggestions` covers fields, herds, weather, apiary and deadlines only (`suggestions.ts:100-462`).
- `desks.information` is `unknown` (`protocol.ts:2405`) and only bounded (`observation.ts:3060-3074`), so `sensor-plan.ts` re-parses every field by name.

## Proposed UX

- **Precision desk:** one Office tab beside Fields and Info, with a persistent header: field picker, zone count, sensor coverage %, freshest and stalest source with days, trial count and information spend this season. Tabs Knowledge, Zones, Imagery, Trials, Interventions.
- **Knowledge tab:** one card per source (sensor, subscription, advice, scouting visit, soil test) with field, "12 days old", a freshness chip (Fresh / Aging / Stale with icon and word), the decision it enables and the next tool. A stale card is outlined and sorts first; a source with no age published says so.
- **Zones tab:** the existing `ZoneBoard` table plus a small field sketch (acre-weighted rectangles) that selects a row; selecting a zone shows source test, interpolation note, confidence note, current irrigation and fertilizer rates and a "Set rates" verb.
- **Imagery tab:** order status (ordered, in progress, ready), reading date and age, and a prescription preview table of per-zone before -> after rates with the source reading date in the caption; Apply opens the specialist form prefilled, never silently.
- **Trials tab:** trial cards with the two varieties, replicates, years elapsed, an interval bar with the words "likely 4-7 bu/ac better", and an explicit "No estimate yet - 1 of 2 years" state; a "what would narrow it" line.
- **Interventions tab:** threshold gauge, recommended action, three distinct cards (beneficial, spray, wildlife control) and a label/re-entry strip before confirm; a rejection keeps the form open with the reason.
- **Primary flow:** Precision desk -> stale source card -> open the enabling tool -> preview cost and hours -> confirm -> journal "Soil test results: nitrate 14 ppm in zone 3; 3 zones rebuilt" -> Zones tab highlights the rebuilt zones -> set per-zone rates -> preview -> confirm.
- **Empty state:** "No precision data yet. Scout a field, then take your first soil sample." with one Scout button and one Soil-test button.

## Data and server needs

- Type `desks.information` (`protocol.ts:2405`) or add a `PrecisionDeskView` carrying per-source age, freshness, enabling tool and decision, plus trial rows with varieties, years elapsed and interval; today it is a bounded unknown (`observation.ts:3060-3074`).
- Expose per-zone prescriptions and rate fields through `SpatialFieldView` so the Zones tab reads engine data rather than re-deriving it from `zoneFactors` (`water-desk.tsx:462`).
- Add imagery order and reading records with a date and a per-zone prescription block, so the Imagery tab reads engine data instead of recomputing.
- Type information records so `buy_sensor` cost, owner hours, expiry and latency arrive together (`info-economy.ts:274`).
- Add catalog verbs and curated fields for `buy_sensor`, `order_imagery`, `apply_imagery_prescription` and `variable_rate_apply` (`action-catalog.ts:2657-2688`), with entity pickers for field and zone.
- Add label and re-entry facts to the spray action's hints (`hints.ts`) so the dialog can show them before confirm.
- Keep `redactSeeds`; zone ids, sample dates, interval bounds and cents must survive redaction.

## Accessibility

- Keyboard path: map -> Field desk -> Zones table -> zone row -> rate dialog -> confirm, and Info desk -> source card -> tool; focus is trapped in dialogs (`action-dialog.tsx:137`) and returns to the invoking row.
- Freshness and risk are never colour-only: chip, icon and word together.
- Units everywhere with tabular figures: ppm, %, bu/ac, $/ac, days; the layer list already appends units (`grid-telemetry.tsx:223`).
- The zone sketch has the table as its text alternative; every layer can be read as a table (`grid-telemetry.tsx:320`).
- Confidence intervals are stated in words as well as a bar ("likely 4-7 bu/ac better").
- Reduced motion removes map and contour transitions; numbers end on the settled value (`juice.ts:8-12`).
- 8th-grade copy; "composite", "precision grid", "prescription" and "confidence interval" get glossary entries.

## Player mental model and learnability

- **Prerequisites:** a test samples rather than measures everything; information has a date; zones are interpolations between points; a trial needs replicates and years before it means anything.
- **Likely misconception:** "More data is always better, and a sensor gives exact truth." Each source card must show its noise band and freshness so a sensor reads as a tighter estimate, not a truth oracle.
- **First success:** a soil test that creates the first management zone, and the zone appearing in the Zones table with its rates.
- **Teaching order:** scout, soil test, zones, imagery, prescription, variable-rate irrigation, beneficial or wildlife control, then a strip trial.
- **Safe practice:** practice mode; prescriptions preview per-zone rates before applying; trial cost and duration are previewed; irrigation changes are reversible.

## Usability risks

- **Stale information drives a prescription** - prevention: a freshness badge on every source and a warning in the apply preview; recovery: order fresh imagery and re-apply.
- **A confidence interval is read as a guarantee** - prevention: interval, years elapsed and a plain sentence; recovery: the trial detail explains what would narrow it.
- **A sensor is assumed to remove all uncertainty** - prevention: noise reduction shown as a range and scouting kept on the checklist; recovery: pair the sensor with a field visit.
- **Trust risk: information spend is shown as if it had paid for itself** - prevention: no ROI claim, only settled spend and harvest revenue; recovery: the reconciliation says "attribution not yet provable".
- **A trial with no estimate yet renders as a zero-effect bar** - prevention: an explicit "no estimate yet" state with years elapsed and the reason, never 0 ± 0; recovery: the card says what next year will add.
- **The soil-test depth is free text** - prevention: a depth picker in inches with the allowed range and a default; recovery: an invalid depth is rejected inline, not at dispatch.

## Emotional experience and pacing

- **Before:** curiosity - the farm as a map still being learned.
- **During:** puzzle-solving satisfaction as a reading becomes a zone, a zone a rate, and a rate a better pass.
- **After:** evidence-based pride, or humility when the trial is inconclusive.
- **Peak and ending:** applying the first prescription drawn from your own imagery is the peak; the season reconciliation is the ending. Remove false certainty: an honest "we do not know yet" should feel like competence, not failure.

## Juice and feedback moments

- **Zone map resolves** (level 2): zones fade in from the sample points with a soft contour; reduced motion: the final zones appear at once; sound: none.
- **Prescription applied** (level 2): per-zone rate chips update together and the field card shows the new plan; reduced motion: static chips; sound: one soft click, opt-in.
- **Trial year completes** (level 1): the interval bar narrows and the text updates to the new estimate; reduced motion: text only; sound: none.
- **First reconciled harvest** (level 3): the reconciliation line settles against the sale net; reduced motion: final numbers; sound: a coin settle, opt-in.

## Open questions

- How should the game show "no estimate yet" for a one-year trial without making trials feel pointless?
- Do students read a confidence interval better as a bar, a range in bushels, or a plain sentence?
- Should sensors be a one-time purchase or a recurring subscription in the economy, and which teaches the cost of information better?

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
- [ ] No raw tool name, JSON or id appears on the Precision desk; fields, zones and sources are pickers labelled by crop, zone and date.
- [ ] Every number (ppm, %, bu/ac, $/ac, replicates, years, days of age) is bounded, unit-labelled and defaulted where safe; a confidence interval is always rendered as a range, never a point.
- [ ] The trial and prescription dialogs show the deal - cost, hours, duration, per-zone rates, source age - before confirm, and end in an in-dialog receipt (`action-dialog.tsx:695,883`).
- [ ] With the prescription dialog open: axe is clean for serious/critical violations, the zone map has a keyboard-reachable table alternative, and 360 px has no horizontal overflow.
- [ ] A test names the honesty rule: a one-year trial shows "no estimate yet", and a stale reading warns before a prescription is applied.

## Core dependencies (out of scope)

- Sensor noise, subscription latency, soil-test interpolation and zone building are engine models (`info-sensors.ts`, `strip-trials.ts`); the UI displays their outputs.
- Imagery freshness, prescription application and per-zone irrigation settlement are engine authority (`imagery.ts`).
- Pest pressure, beneficial and wildlife factors, and label or re-entry checks are engine rules.
- Strip-trial estimates and confidence intervals are engine statistics; the UI must render "no estimate yet" honestly.
- Whether information spending is profitable is unproven; the UX must not assert it.
