# IPM threshold scouting - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/40-ipm-scout-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Pests desk already renders a pressure-versus-threshold meter, mode-of-action resistance history, beneficial-release cards, wildlife controls and a guided triage, but there is no field pest card, no scouting walk sheet with age and noise, no threshold drawer with three drivers, no spray decision dialog and no season comparison.

## What the prompt asks for

- A Pest desk on the farmstead map with a field pest card always showing pressure band, threshold line, scouting age, resistance chips, an active beneficial badge and the one enabling verb.
- A scouting walk sheet: zone rows with counts, a noise range, notes and a record action; a paid focused visit whose fee and sharpening effect are stated.
- A threshold drawer that separates degree-day, leaf-wetness infection pressure, crop stage and crop value, and explains treat-or-wait in one plain sentence.
- A spray decision dialog: labelled product/crop match, rate against the label range, PHI/REI, WPS and applicator state, coverage expectation, resistance warning and a net-benefit line.
- A resistance strip per field and product with modes used, under-dose and tank-mix marks, and a projection labelled as a projection.
- A beneficials release card with target guild, efficacy, persistence remaining, cost and which sprays would end the release.
- A mechanical weed card (weeder or hoe) with labour, fuel, wear and a seedbank effect.
- A season comparison of threshold discipline versus calendar spraying versus no treatment in cash, grade and resistance.
- Suggestion cards and journal/inbox lines for stale scouting, rising pressure, same-mode streaks and label or WPS blocks.
- Full keyboard path, non-color pressure bands, units with tabular figures, chart alternatives, reduced motion and opt-in sound.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Pest desk entry point | yes | yes | no | `office-dialog.tsx:127-132` Pests tab renders `PestDesk` (`:210`); it is an Office modal tab, not a map node |
| Field pest card with pressure, threshold, age | partial | no | no | `PestDesk` is record-centric (`pest-desk.tsx:136-238`); crop pest profiles show name, threshold and max loss in a `title` only (`:531-571`) |
| Pressure versus threshold meter | partial | yes | no | `ThresholdMeter` (`pest-desk.tsx:759-812`) driven by `thresholdStatus` over generic record fields (`pest-plan.ts:145-190`) |
| Scouting age, author and noise range | partial | partial | no | `ScoutingObservationState` carries day, uncertainty and source (`field-state.ts:401-410`); the UI shows only raw record fields |
| Zone-scoped scout counts | no | partial | no | `scout_field` accepts an optional `zoneId` (`field-work.ts:703-726`); no zone table exists |
| Paid focused visit | no | partial | no | `scout_field_visit` (`info-economy.ts:595`) and `get_scouting_history` (`:759`); no guided action or sheet |
| Threshold drawer with separate drivers | no | no | no | `pestPressure` publishes pressure, actionThreshold and degreeDayShare (`observe.ts:869-882`); no leaf-wetness pressure or crop-value driver reaches the UI |
| Spray decision dialog with label, PHI/REI, WPS | partial | partial | no | `spray` opens the generic `ActionDialog` (`action-catalog.ts:106-114`); label facts are a separate Crop desk section (`crop-desk.tsx:508`; `input-plan.ts:559-610`) |
| Resistance strip with projection | partial | partial | no | `ResistanceHistory` (`pest-desk.tsx:859-930`) and `resistanceRisk` (`pest-plan.ts:228-267`) count record kinds; `sprayResistance` (`observe.ts:889-899`) is unprojected; no projection |
| Beneficial release card with cost and conflict | partial | partial | no | `beneficialRelease` (`pest-plan.ts:451-501`) renders release records (`pest-desk.tsx:573-623`); `release_beneficials` is Manual-only (`field-work.ts:1723`) |
| Mechanical weed pass | yes | yes | no | `weed-weeder` and `weed-hoe` catalog actions (`action-catalog.ts:75-96`) open the generic work-order form |
| Season comparison: threshold, calendar, none | no | no | no | No Season desk or comparison component exists in `src/_astro` |
| Suggestion cards for pest risk | partial | no | no | `buildSuggestions` turns a generic pest alert into "Scout the field" (`suggestions.ts:154-193`) but has no threshold or resistance rule |
| Journal/inbox line with the next valid action | partial | no | no | Local journal (`language.ts:132-152`) and inbox entries (`protocol.ts:1179-1189`); no pest-specific next step |
| AI pest view with pressure deltas and rejected codes | no | no | partial | `AIScreen.tsx` streams logs and a timeline; rejected codes are visible in the transcript (`history-desk.tsx:98-100`) |

Legend: yes = the requirement is fully available in that surface; partial = a named piece is available but the core of the requirement is missing; no = nothing in that surface supports it.

## Gaps

- `PestDeskView` carries only `fieldPests` with profileId, name, kind, actionThreshold, maxYieldLossPct and provisional (`protocol.ts:986-992`; `observation.ts:841`, `:1223`); live `pressure`, `degreeDayShare` and `sprayResistance` from `FieldObservation` never reach it.
- `PestDesk` never reads `context.fields` for pest data - it only calls `plantBackWindow(context.fields)` (`pest-desk.tsx:148`) - so the field card, threshold line and scouting age cannot be rendered from engine truth.
- Crop pest profiles are shown through a `title` tooltip (`pest-desk.tsx:553-557`), so a keyboard or touch player cannot read threshold or yield-loss context.
- No scouting walk sheet: `ScoutingObservationState` is reduced to generic records, and nothing renders "observed 4 days ago", the author or the uncertainty band.
- No threshold drawer and no spray dialog: `PestTriageWizard` ends by opening a generic form (`pest-triage-wizard.tsx:210-233`) and states "Values come from reported records only; nothing is projected" (`:306`).
- The triage preview's treatment comparison reads cost, efficacy and max loss from the selected record, not from the product or rate the player is about to apply (`pest-triage-wizard.tsx:138-159`).
- `thresholdStatus` treats any field matching `/pressure|infestation|level|severity/` as pressure (`pest-plan.ts:140-157`), so an unrelated "severity" or "level" field can pose as pest pressure.
- Resistance is inferred by matching record kinds (`pest-plan.ts:285-301`); spray passes persist as work orders, so the history can miss exactly the sprays the player made, and there is no same-mode streak warning before the next spray.
- No spray-versus-beneficial conflict check exists in the desk or the dialog.
- No beneficials catalog in the UI, so guild, efficacy, persistence and crop fit cannot be compared before buying.
- No season comparison and no "what this teaches" summary of threshold versus calendar versus untreated.
- No pest-specific AI view; the cockpit is a raw log and timeline.

## Proposed UX

- **Pest desk, field-first layout**: the left column lists fields with a compact pest card (pressure band, threshold notch, "scouted 6 d ago", resistance chip, beneficial badge); the right column is the selected field's workspace with tabs Scout, Threshold, Spray, Beneficials, Weeds and Resistance.
- **Field pest card**: band name plus number plus icon, a threshold line on the same scale, a stale badge after the freshness window, and one primary verb ("Scout this field") when stale.
- **Scouting walk sheet**: zone rows with count inputs, the reported noise range beside each count, a notes field and a footer ("X counts, noise ±Y, confidence low/medium/high"). The paid-visit button states its fee and "narrows the range" before it is pressed.
- **Threshold drawer**: a treat-or-wait verdict sentence, then driver rows - degree-days, leaf-wetness infection pressure, crop stage susceptibility, crop value - each with value, source, and an honest "not published" where the engine has none. The advice is labelled "advice from current counts, not a forecast".
- **Spray decision dialog**: product picker filtered to labelled crops, rate bounded by the label range, PHI/REI chips, WPS and applicator readiness with a link to People, coverage expectation, a resistance warning from the strip, and a net-benefit line that labels which side is an estimate.
- **Resistance strip**: one row per mode of action with sprays used, under-dose and tank-mix marks, an observed section and a separate projection section with its assumptions and a `projection` tag.
- **Beneficials card**: catalog rows with target guild, efficacy, persistence, cost and crop fit; an active-release strip with days remaining; the release dialog shows the match check and names any spray that would end it.
- **Weeds tab**: weeder and hoe cards with labour, fuel, wear and a seedbank before/after preview labelled as a projection.
- **Season comparison**: three columns (threshold discipline, calendar spray, no treatment) with cost, grade, cash and resistance, each row labelled with what it teaches; the text summary is the default view.
- **Primary flow**: open Pests -> pick a field -> Scout -> read the threshold drawer -> choose Spray or Wait -> review the dialog preview -> confirm -> the field card, resistance strip and journal update, and the plan tray offers "scout again in N days".

## Data and server needs

- Extend `PestDeskView` (`protocol.ts:986-992`) with per-field pressure, threshold, degreeDayShare, provisional, scoutedDay, noiseRange and sprayResistance from `FieldObservation` (`observe.ts:869-899`), so the UI never re-derives pressure.
- Add a scouting-record projection (zone counts, noise, author, day) from `ScoutingObservationState` instead of relying on the 800-record walker (`sessions/records.ts:12`).
- Publish leaf-wetness infection pressure and crop-value inputs for the drawer, or return `null` with a reason so the drawer shows an unavailable row.
- Add a resistance projection (mode history, same-mode streak, assumptions) from work orders and persisted field resistance.
- Extend `PreviewResult.details` for spray previews with label range, PHI/REI, WPS state, resistance increment and expected suppression.
- Surface the beneficial catalog and active releases with suppression and days remaining in a typed slice.
- Add a season-comparison read for threshold, calendar and untreated programmes; if the engine cannot publish one, the UI shows an unavailable state.

## Accessibility

- Keyboard path: Office -> Pests -> field list -> tablist -> dialog; `useFocusTrap` already traps `ActionDialog` and restores focus (`use-focus-trap`).
- Pressure band, stale badge and resistance chip each carry icon plus word plus number, never colour alone; the threshold notch is labelled in text.
- Units everywhere with tabular figures: counts per zone, degree-days, %, $/acre; counts are integers and money uses `money()`.
- Every chart (pressure history, resistance projection) needs a text summary and a data-table toggle; the season comparison starts as a table.
- Reduced motion skips the pressure-marker transition, not just the keyframes (`global.css:216-219`).
- 8th-grade copy with first-use glossary entries for degree-day, leaf wetness, mode of action, PHI and WPS.

## Player mental model and learnability

- **Prerequisites:** the student knows insects feed on plants, some insects help, and a spray costs money and carries a label.
- **Likely misconception:** any bug justifies a spray, and a treated field is safe. The threshold drawer must show a below-threshold count with the money saved, and the resistance strip must show chemistry getting weaker after repeats.
- **First success:** scouting a field and getting "below threshold - no spray needed" with the saved cost shown on the field card.
- **Teaching order:** scout -> read the threshold -> make one justified spray -> rotate a mode -> release a beneficial -> compare the season.
- **Safe practice:** practice mode with a forgiving field; the first spray is previewed with cost and residue; a paid visit sits beside the free walk with both outcomes explained before spending.

## Usability risks

- **A noisy count is read as exact pressure** - prevention: every scouting row shows its noise range and a confidence word beside the count; recovery: a fresh visit narrows the range and marks the old row superseded.
- **The threshold meter is trusted as a promise** - prevention: label it "advice from current counts" and show its drivers; recovery: the season comparison shows a year where treating still lost.
- **Resistance is ignored because the spray worked** - prevention: the strip updates after every pass and warns on a same-mode streak; recovery: the warning names a rotation option and the beneficial alternative.
- **A beneficial release is killed by the next spray** - prevention: the spray dialog names the release it would end before confirm; recovery: postpone or confirm the trade-off knowingly.
- **Trust risk: a quote is trusted but the posting differs** - prevention: the spray preview shows cost lines before confirm; recovery: the journal receipt reconciles them.

## Emotional experience and pacing

- **Before:** alert, curious, a little anxious after a windy week; the field card should feel like a clipboard, not a verdict.
- **During:** the focus of a diagnosis - counting, comparing, deciding; forms stay calm with no celebration.
- **After:** quiet pride when restraint is vindicated; resolve when a treatment was justified.
- **Peak and ending:** the peak is the saved crop at harvest after a season of restraint; the ending is the comparison card with a low resistance profile. Remove any feeling that a bug count is a scolding.

## Juice and feedback moments

- **Threshold band settles** (level 1): the pressure marker steps to its band with the band name and a one-line reason; reduced motion: static marker with the same text; sound: none.
- **Scouting record saved** (level 1): the history row appears and the age chip resets to zero; reduced motion: row appears; sound: a soft pencil tick, opt-in.
- **Justified spray completes** (level 2): pressure falls to the settled value while the cost posts and the resistance chip advances; reduced motion: final values; sound: a short spray hiss, opt-in.
- **Season comparison opens** (level 3): the three columns settle in order and the resistance profile draws; reduced motion: final columns; sound: a quiet harvest swell, opt-in.

## Open questions

- Does the student need raw counts, or is a band plus a noise word enough to teach thresholds?
- Is a paid focused visit a meaningful choice, or will players always walk for free?
- How early should resistance appear - within one season or across several - before it feels like a slow lesson?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Each scouting record shows its age, author and noise range, and stale records are marked.
- [ ] The threshold drawer shows degree-day, leaf-wetness and crop-value drivers separately, with an honest unavailable row for any unpublished driver.
- [ ] A spray preview shows label limits, rate, PHI/REI, WPS state and the resistance increment.
- [ ] A beneficial release shows its target guild, persistence remaining and which sprays end it.
- [ ] The resistance strip distinguishes observed history from a projection.
- [ ] The season comparison shows threshold, calendar and no-treatment outcomes on the same axes.
- [ ] Pressure, threshold and resistance are read from engine values; unpublished values show an unavailable state.

## Core dependencies (out of scope)

- Degree-day accumulation, infection pressure, economic-threshold arithmetic, pest damage and resistance modelling are engine models; the UI displays their outputs.
- Label constraints, WPS rules, coverage efficacy and product economics are engine rule sets.
- Beneficial suppression, weed seedbank effects, yield and grade loss, and cash settlement are engine authority.
- If the engine does not publish a confidence interval, a per-zone loss estimate or a resistance projection, the UI says it is unavailable rather than computing one.

## Progress (2026-12-13)

- **Ledger:** Partially supported - open (`gameplay_ux_reports/LEDGER.json`).
- **Delivered since the report** (from `gameplay_ux_reports/_rerun/partials/partial_plan_of_attack-14-scenario-personas-enterprises.md`): field-card primitive; workspace tabs; ~75 code sentences.
- **Still open:**
  - `PestDeskView` carries only `fieldPests` with profileId, name, kind, actionThreshold, maxYieldLossPct and provisional (`protocol.ts:986-992`; `observation.ts:841`, `:1223`); live `pressure`, `degreeDayShare` and `sprayResistance` from `FieldObservation` never reach it.
  - `PestDesk` never reads `context.fields` for pest data - it only calls `plantBackWindow(context.fields)` (`pest-desk.tsx:148`) - so the field card, threshold line and scouting age cannot be rendered from engine truth. - likely addressed - verify
  - Crop pest profiles are shown through a `title` tooltip (`pest-desk.tsx:553-557`), so a keyboard or touch player cannot read threshold or yield-loss context.
  - No scouting walk sheet: `ScoutingObservationState` is reduced to generic records, and nothing renders "observed 4 days ago", the author or the uncertainty band.
  - No threshold drawer and no spray dialog: `PestTriageWizard` ends by opening a generic form (`pest-triage-wizard.tsx:210-233`) and states "Values come from reported records only; nothing is projected" (`:306`).
  - The triage preview's treatment comparison reads cost, efficacy and max loss from the selected record, not from the product or rate the player is about to apply (`pest-triage-wizard.tsx:138-159`).
  - `thresholdStatus` treats any field matching `/pressure|infestation|level|severity/` as pressure (`pest-plan.ts:140-157`), so an unrelated "severity" or "level" field can pose as pest pressure.
  - Resistance is inferred by matching record kinds (`pest-plan.ts:285-301`); spray passes persist as work orders, so the history can miss exactly the sprays the player made, and there is no same-mode streak warning before the next spray.
  - No spray-versus-beneficial conflict check exists in the desk or the dialog.
  - No beneficials catalog in the UI, so guild, efficacy, persistence and crop fit cannot be compared before buying.
  - No season comparison and no "what this teaches" summary of threshold versus calendar versus untreated.
  - No pest-specific AI view; the cockpit is a raw log and timeline.
- **Verification:** wave audit only; this doc was not re-checked against source in this pass.
