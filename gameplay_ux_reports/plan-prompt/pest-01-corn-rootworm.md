# Corn rootworm - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/pest-01-corn-rootworm.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - scouting, spraying and a pest desk exist, but the rootworm decision itself (pressure against the economic threshold, $26/acre against a possible 25% loss, resistance and beneficial trade-offs, harvest attribution) is never assembled into one player-facing moment.

## What the prompt asks for

- Notice rootworm from a scout report, a trap count or an Inbox alert on a corn field.
- Inspect current pressure, growth stage, the economic threshold, the stage window and the weather outlook.
- Compare spraying at $26/acre (75% efficacy), releasing beneficials, tank-mixing or waiting, including resistance consequences.
- Confirm a work order with the exact total cost, application window, PHI/REI and a resistance warning.
- See pressure fall, or a weather-washed spray fail honestly, with resistance and the journal recording both.
- Treat the 550 degree-day figure strictly as an advisory forecast, never as settled loss or money.
- Read the grade/bushel delta attributed to rootworm at harvest and the resulting price at every sale outlet.
- Review the season economics: cost paid versus loss avoided, then plan next season.
- Provide a field health card, a pest detail drawer, a treatment compare, a resistance meter, a harvest attribution card and an empty state.
- Provide threshold/stage alerts and automation, a pest encyclopedia and field history.
- Keep every rejection specific and recoverable, and keep treatment cost posted once.
- Let the AI cockpit explain why a treatment was or was not worth it.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Rootworm problem chip on the field card | no | no | no | Field tiles show id, crop and acres only (`farm-board.tsx:176-238`); the selected-entity card prints one crop/stage/acres line (`selected-entity.tsx:13-42`) |
| Scout a corn field | yes | yes | no | `Scout a field` chore (`action-catalog.ts:116-124`); `scout_field` reads components, resistance and epidemiology (`field-work.ts:698-1040`); the AI cockpit cannot act in a session (`AIScreen.tsx`) |
| Rootworm profile: threshold, $26/acre, 75%, 25% max loss | partial | no | no | Profile chips carry only a name and a `title` tooltip (`pest-desk.tsx:531-571`); `PestDeskView` sends actionThreshold and maxYieldLossPct but not cost or efficacy (`protocol.ts:986-998`, `observation.ts:840-873`) |
| Spray with cost/window/PHI/resistance preview | partial | yes | no | `Spray a field` chore (`action-catalog.ts:106-115`); generic form and dry-run (`action-dialog.tsx:84-227`, `249-382`); gates in `sprayThresholdBlock` (`field-work-resistance.ts:118-273`); PHI/REI in `application-constraints.ts:612-646` |
| Beneficial release as a player action | no | yes | no | `release_beneficials` is registered (`field-work.ts:1723-1779`) but absent from the guided action catalog; the pest desk only lists past releases (`pest-desk.tsx:573-623`) |
| Tank-mix +0.05 resistance warning | no | no | no | `tankMixIds` is a raw optional spray input; the increment lives in `resistanceFactorAfterSpray` (`application-constraints.ts:1805-1826`) with no UI message |
| Pressure gauge with threshold notch | partial | no | no | `ThresholdMeter` (`pest-desk.tsx:759-811`) fed by `thresholdStatus` (`pest-plan.ts:145-190`); the threshold sits inside a nested `treatment` object that record projection drops (`records.ts:149-165`) |
| Stage-window strip (emergence/vegetative) | partial | no | no | `StageWindowStrip` prints raw window facts as chips (`pest-desk.tsx:958-987`); no vulnerable-now/closing/too-late state |
| 550 degree-day advisory forecast | partial | no | no | Advisory card exists (`pest-desk.tsx:377-394`) but only when a GDD field is on the record; the harvest explain band for rootworm is unconsumed (`observe-views.ts:2692-2720`) |
| Treatment compare (spray/beneficial/wait) | partial | no | no | `PestTriageWizard` lists three labelled groups of reported values (`pest-triage-wizard.tsx:278-337`) |
| Resistance meter and mode history | partial | no | partial | `ResistanceHistory` (`pest-desk.tsx:717-729`, `859-930`) from flat records (`pest-plan.ts:337-413`); the cockpit only groups a `pest` domain (`decision-trace.ts:14-17`, `54-55`) |
| Harvest attribution and sale | partial | no | no | `Harvest attribution` section (`pest-desk.tsx:396-524`) and `FieldPerformanceCard` (`crop-desk.tsx:562-712`) via `attributeLosses` (`harvest-attribution.ts:236-311`); deliberately "not a final loss number" |
| Threshold or stage alert subscription | no | no | no | Alerts are read-only text (`journal-panel.tsx:346-360`); the only pest suggestion is Scout (`suggestions.ts:155-173`) |
| Journal replay of pest events | partial | partial | no | Journal is local browser storage (`language.ts:106-153`); the Inbox keeps raw tool data (`inbox-card.tsx:20-140`) |
| AI decision trace with cost, efficacy and loss | no | no | partial | `DecisionTracePanel` shows tool names and error codes only (`decision-trace-panel.tsx:163-238`, `decision-trace.ts:96-140`) |

Legend: **yes** = the surface exposes the requirement with real state; **partial** = reachable but generic, incomplete or buried; **no** = absent.

## Gaps

- No rootworm chip, pressure bar or threshold marker on the farm map or the selected-entity card, so a student cannot see a rootworm problem without scouting and reading the Inbox.
- The engine already publishes `pestPressure` (profile name, pressure, action threshold, degree-day share, provisional label) on every field observation (`observe.ts:869-885`), but nothing in `src/_astro` consumes it; the only pest hint on the field desk caps at two entries per group (`field-desk.tsx:216-227`), so `profileId`/`profileName` can crowd out the pressure itself.
- `scout_field` returns `epidemiology` with accumulated degree days, the 550 threshold, leaf wetness, the economic threshold, treatment cost, preventable and net-benefit cents, a forecast with confidence, and `advice` (`field-work-advisory.ts:116-288`, `field-work.ts:1012-1022`); the UI flattens it into `details` at depth 4 with a 40-key cap (`preview-details.ts:17-63`) and the outcome banner shows only the code and message (`outcome-banner.tsx:242-258`).
- Two different "thresholds" can face the student: the profile's flat `actionThreshold` (0.2 for rootworm) in the pest desk tooltip, and the dynamic `economicThreshold` the scout decision computes from crop value, max loss, efficacy and cost (`pests.ts:963-1019`). Nothing explains the difference.
- No treatment compare that puts $26 × acres, 75% efficacy, PHI/REI, resistance delta and beneficial harm beside the resistance-safe release and the free wait option.
- Beneficial release is not offered in Guided Farm at all, and the release card cannot name a species, a target or a cost because the release state stores only ids and day windows; the species catalog (lacewing 30%, parasitic wasp 40%, predatory mite 25% against rootworm, `beneficials.ts:36-56`) is never projected.
- No resistance meter that reflects the persisted `sprayResistance` observation (same-mode factor and last spray, `observe.ts:900-918`); `resistanceHistory` reads flat record fields, and the mode lives inside nested `effectData`, which record projection drops (`records.ts:149-165`).
- No stage-window state for rootworm's emergence/vegetative window (`pests.ts:361`); the strip is a row of raw chips.
- The 550-degree-day band is never drawn as progress toward maturity, and the advisory rootworm band in the harvest explain block has no frontend consumer, so the advisory/harvest distinction is invisible.
- Harvest attribution lists lots and factor names but no counterfactual bushel estimate and no settled grade side by side; the copy explicitly disclaims being a loss number (`pest-desk.tsx:398-401`).
- No threshold or stage alert creation, no automation entry, and no rootworm-specific empty state ("No corn fields scouted yet").
- No AI-side pest feed or economics; the decision trace groups tool names into a `pest` domain but shows no arguments, pressure or cost (`decision-trace.ts:166-241`).

## Proposed UX

- Add a **Rootworm watch** strip to the selected field card (`selected-entity.tsx`): one problem chip with a bug glyph, status word (Low / Watch / Treat / Outbreak), a mini pressure bar with the threshold notch, and a one-line "what this means" sentence. A clean field reads "No rootworm problems - scout to check".
- One **Crop protection drawer** (shared shell for all pests, rootworm content here) opens from the chip. Header: field, corn variety, stage, acres, and a ModeBadge with the autonomy label. Three collapsible zones, defaulting to the first: **Decide**, **Compare**, **Review**.
- **Decide:** a 0-100 pressure gauge with the threshold notch and status word; a stage strip reading "vulnerable now" / "closing in N days" / "too late" from the susceptible stages; a weather line (leaf-wetness hours, degree days today, forecast confidence); and a dashed **Advisory forecast** panel showing accumulated degree days against 550 with a text summary and "not a loss estimate".
- **Compare:** three cards side by side, each showing a projected pressure bar and a resistance segment preview. **Spray** - "$26/ac × 40 ac = $1,040", 75% efficacy, PHI/REI, "also reduces beneficials". **Beneficial release** - a short species list (lacewing, parasitic wasp, predatory mite) with efficacy, $/acre and persistence days, tagged "no resistance cost". **Wait** - no cost, "up to 25% loss at full pressure", re-scout reminder. A "Why" expander shows preventable-loss cents, the treatment cost and net benefit as an estimate band, never a promise.
- **Review:** the resistance meter (Fresh / Watch / Reduced / Resistant with the mode sequence), active beneficial releases with days remaining, and a harvest-attribution card that separates "Estimated loss vs untreated: X bu" from "Settled grade / yield: Y".
- The **Treat** button in the compare opens the existing `ActionDialog` prefilled with field and product, with a rootworm header; the confirm preview repeats cost, window, PHI and resistance before "Do it".
- Add a **beneficials tray** to the drawer and a `Release beneficials` guided action (catalog entry) so the resistance-safe choice is as reachable as spraying.
- Add an **alert bell** in the drawer for "threshold crossed" and "stage window closing", producing an Inbox letter with Scout and Treat buttons.
- Post one journal sentence after each treatment: "Sprayed 40 ac for rootworm - $1,040, pressure 62 -> 18, resistance +1 mode".
- Primary flow: map tile -> field card chip -> drawer -> compare -> Treat or Release -> confirm -> journal -> harvest attribution -> sale.

## Data and server needs

- `TurnContext` projection `PestProblemView` per field, assembled from the existing `pestPressure` observation plus persisted state: profile id/name/kind, pressure, economic threshold, stage and stage window, degree days and share, leaf-wetness hours, resistance factor and band, last spray mode/day, active beneficial releases with species and days, and the treatment economics (cost/acre, efficacy, max loss, preventable cents, net benefit).
- `PestProfileView` from `PEST_PROFILES` for the drawer and encyclopedia: hosts, stage window, degree-day threshold, wetness threshold, action threshold, cost/acre, efficacy, max loss.
- `BeneficialOptionView` from `BENEFICIAL_PROFILES`: id, name, target pest ids, efficacy, cost/acre, persistence days, compatibility for the standing crop.
- `HarvestAttributionView` per lot: estimated loss in bu and cents against a labelled counterfactual, the settled grade/quantity, and the outlet prices.
- Protocol: add the views to `TurnContext.desks.pest` (`protocol.ts:986-998`) and a `SprayPreviewView` section so a preview can return nested economics rather than primitives only (`preview-details.ts`).
- Routes: `GET /api/sessions/:id/pests`, `GET /api/sessions/:id/fields/:fieldId/pests`, `GET /api/sessions/:id/lots/:lotId/attribution`; previews stay on `POST /api/sessions/:id/preview`.
- Do not rebuild this from `records`: the walk skips `ledger`, `events`, `evidence` and caps fields at 14 (`records.ts:17-30`, `125`), and nested `treatment`/`effectData` never survive.

## Accessibility

- Keyboard path: map tile (already Enter/Space, `farm-board.tsx:196-205`) -> problem chip -> drawer -> compare cards -> Treat -> confirm, with focus trapped in the drawer and returned to the chip on close.
- The gauge is a progressbar with `aria-valuetext` such as "Pressure 42 of 100, economic threshold 55, below threshold"; the resistance meter exposes every segment as text like the existing `ModeMeter` (`pest-desk.tsx:826-857`).
- Status is icon + word + colour, never colour alone; the stage strip is an ordered list, not a coloured bar.
- The degree-day panel has a text table summary and honours reduced motion; no chart motion is required to read it.
- Units are labelled everywhere ($/acre, total $, bu, %, days); bushels and dollars use tabular figures and never raw cents.

## Player mental model and learnability

- **Prerequisites:** the student can read a corn field card (crop, stage, acres), knows a pest can cost yield, and has seen a cost line settle in the ledger.
- **Likely misconception:** "bugs mean spray now" and "the degree-day number is this year's loss". The compare puts $26/acre × acres, 75% efficacy and up to 25% loss beside the free wait and the resistance-safe release, and the degree-day panel is stamped Advisory, so "treat because it pays" replaces "treat because bugs".
- **First success:** scout one corn field, see pressure against the economic threshold, and make one call - release or spray - with cost, stage window and PHI shown before confirm.
- **Teaching order:** Scout and the pressure bar, the economic threshold, spray cost/window/PHI, beneficial release, resistance, and only at harvest the attribution.
- **Safe practice:** practice sessions; a refused spray leaves the field and cash untouched; a weather-washed spray is reported with a re-spray option instead of silently losing the money.

## Usability risks

- **Reading the advisory degree-day band as a dollar loss** - prevention: hatched styling, the words "Advisory forecast - not a loss estimate", and no currency anywhere in the panel; recovery: only the harvest attribution shows bushels and dollars, split into estimate and settled values.
- **Spraying outside the stage window** - prevention: the stage strip reads vulnerable-now / closing / too late and the drawer warns before confirm; recovery: "Set a stage alert" keeps the plan alive and the field unchanged.
- **Trust risk: two thresholds and an estimate read as settled** - prevention: label the dynamic economic threshold as "today's break-even" and the profile value as "published action threshold", and keep "Estimated loss" visibly apart from "Settled grade"; recovery: a tooltip shows the formula inputs (crop value, efficacy, cost) and the sale panel shows the enforced price.
- **Harming beneficials or breeding resistance without noticing** - prevention: the pre-commit list shows the resistance delta, the tank-mix increment and "this spray ends active beneficial releases" (`beneficials.ts:128-131`); recovery: the review zone shows the mode history and release remains available as the resistance-safe option.
- **Losing the scout result after the dialog closes** - prevention: the drawer keeps the latest scout read with its day stamp; recovery: the Inbox entry retains the raw data expander.

## Emotional experience and pacing

- **Before:** alertness - a trap count or Inbox letter and a field that needs a look; the chip is up on the card.
- **During:** a real scouting call - read pressure, threshold, stage and weather, then weigh $1,040 for 40 acres against a possible quarter of the crop. The compare stays calm at juice level 1 while the student thinks.
- **After:** justified confidence when the spray paid, or an honest lesson when it did not; never shame.
- **Peak and ending:** the compare decision is the peak; the harvest attribution card beside the settled grade is the ending. Remove the "sad trombone" feeling after an outbreak: neutral-warm copy and a next-season note.

## Juice and feedback moments

- **Pressure bar response after treatment** (level 1): the bar eases from 62 to 18 with the delta printed as text; reduced motion: static delta; sound: none.
- **Spray work order** (level 2): the ledger line posts once, the journal sentence rises, and a spray-window badge settles; reduced motion: instant ledger line and badge; sound: sprayer hiss, opt-in.
- **Beneficial release** (level 2): the suppression meter rises and the pressure dips; reduced motion: static delta; sound: soft chime, opt-in.
- **Resistance tick** (level 1): one segment advances with the sentence "Two same-mode sprays tripled your resistance factor"; reduced motion: same; sound: none.
- **Harvest attribution** (level 3, milestone): the estimated bushel loss counts up beside the settled grade, ending exactly on the engine value; reduced motion: final numbers with a highlight; sound: none.

## Open questions

- Does a student understand an economic threshold from one season, or does it need a worked example with the $1,040 cost and the avoided-loss range side by side?
- Is the degree-day advisory useful in a single run, or only as flavour?
- How much resistance growth should one bad decision cause before the penalty is felt at harvest?
- Do students average the estimated loss and the settled grade when both appear on one card?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can scout a corn field, read rootworm pressure against the threshold and choose a treatment without opening the raw payload.
- [ ] The preview shows $26/acre × acres, the application window, PHI and resistance risk before confirmation.
- [ ] The degree-day forecast is visibly advisory and never shown as money lost.
- [ ] A beneficial release visibly suppresses the same pressure and does not raise resistance.
- [ ] Repeated same-mode sprays raise a visible resistance penalty.
- [ ] An untreated outbreak lowers grade or bushels, and the lot's sale price reflects it at every outlet.
- [ ] Every rejection is specific, non-destructive and suggests the next valid action.
- [ ] The season journal and Inbox record every rootworm event and can be replayed.
- [ ] The AI cockpit can explain why a treatment was or was not worth it.

## Core dependencies (out of scope)

- Rootworm pressure math, degree-day accumulation and the 550-degree-day band (advisory-only today).
- The economic-threshold formula and how it feeds vertebrate pressure floors.
- Resistance constants and beneficial/wildlife suppression values.
- Whether the loss reaches lot grade and every sale outlet; the frontend must show the settled number, not assume it.
- Whether the advisory rootworm degree-day band in the field explain block should ever be promoted to settlement input (currently advisory only, `observe-views.ts:2692-2720`).
- Season scoring and the price simulation behind the final sale.

## Progress (2026-12-13)

- **Ledger:** Partially supported · in-progress (`LEDGER.json`).
- **Delivered since the report** (relevant wave highlights, `_rerun/partials/partial_plan_of_attack-06-crops-pests-and-perennials.md`):
  - crop-protection drawer
- **Still open** (this report's own Gaps):
  - No rootworm chip, pressure bar or threshold marker on the farm map or the selected-entity card, so a student cannot see a rootworm problem without scouting and reading the Inbox. - still open
  - The engine already publishes `pestPressure` (profile name, pressure, action threshold, degree-day share, provisional label) on every field observation (`observe.ts:869-885`), but nothing in `src/_astro` consumes it; the only pest hint on the field desk caps at two entries per group (`field-desk.tsx:216-227`), so `profileId`/`profileName` can crowd out the pressure itself. - still open
  - `scout_field` returns `epidemiology` with accumulated degree days, the 550 threshold, leaf wetness, the economic threshold, treatment cost, preventable and net-benefit cents, a forecast with confidence, and `advice` (`field-work-advisory.ts:116-288`, `field-work.ts:1012-1022`); the UI flattens it into `details` at depth 4 with a 40-key cap (`preview-details.ts:17-63`) and the outcome banner shows only the code and message (`outcome-banner.tsx:242-258`). - still open
  - Two different "thresholds" can face the student: the profile's flat `actionThreshold` (0.2 for rootworm) in the pest desk tooltip, and the dynamic `economicThreshold` the scout decision computes from crop value, max loss, efficacy and cost (`pests.ts:963-1019`). Nothing explains the difference. - still open
  - No treatment compare that puts $26 × acres, 75% efficacy, PHI/REI, resistance delta and beneficial harm beside the resistance-safe release and the free wait option. - still open
  - Beneficial release is not offered in Guided Farm at all, and the release card cannot name a species, a target or a cost because the release state stores only ids and day windows; the species catalog (lacewing 30%, parasitic wasp 40%, predatory mite 25% against rootworm, `beneficials.ts:36-56`) is never projected. - still open
  - No resistance meter that reflects the persisted `sprayResistance` observation (same-mode factor and last spray, `observe.ts:900-918`); `resistanceHistory` reads flat record fields, and the mode lives inside nested `effectData`, which record projection drops (`records.ts:149-165`). - still open
  - No stage-window state for rootworm's emergence/vegetative window (`pests.ts:361`); the strip is a row of raw chips. - still open
  - The 550-degree-day band is never drawn as progress toward maturity, and the advisory rootworm band in the harvest explain block has no frontend consumer, so the advisory/harvest distinction is invisible. - still open
  - Harvest attribution lists lots and factor names but no counterfactual bushel estimate and no settled grade side by side; the copy explicitly disclaims being a loss number (`pest-desk.tsx:398-401`). - still open
  - No threshold or stage alert creation, no automation entry, and no rootworm-specific empty state ("No corn fields scouted yet"). - still open
  - No AI-side pest feed or economics; the decision trace groups tool names into a `pest` domain but shows no arguments, pressure or cost (`decision-trace.ts:166-241`). - still open
- **Verification:** 2026-12-13 wave audit; not spot-checked in source.
