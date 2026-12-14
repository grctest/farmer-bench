# Manure lagoon - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/manure-02-manure-lagoon.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported. Lagoon records flow through the generic Manure desk and spread wizard, and the engine computes level, days-to-full and a $180 overflow fine, but there is no lagoon card, no spill forecast, and no construction-review notice in any mode.

## What the prompt asks for

- A lagoon that feels large but not infinite: capacity, inflow, level and a spill forecast.
- Its overflow fine framed as the largest of any storage, stated once and plainly.
- The pump-and-haul rhythm taught, with the land needed to take the volume.
- Construction review as a real gate at 1,000 animal units, with a notice that maps to a filing action.
- Spreading gated by setbacks and the winter ban.
- Compliance kept visible: MMP status, fees, deadlines and the next action.
- A lagoon card, a seven-day spill strip, a spread dialog, a construction-review card, a compliance card and a real empty state.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Register a lagoon with capacity and condition | no | partial | partial | `manage_manure action:register` accepts `kind: lagoon` (`manure-storage.ts:98-126`); generic form only |
| Level gauge, percent full, days to full, fine at stake | no | no | partial | `daysToFull` and `fillFraction` are returned by `manage_manure action:status` (`manure-storage.ts:133-160`, `703-722`); no UI consumes them |
| Spill forecast strip with a pump action beside it | no | no | no | no seven-day projection exists; only the single `daysToFull` number |
| Pump / haul / spread the volume | no | partial | partial | haul and apply tools exist (`manure-storage.ts:171-253`, `src/farmbench/tools/registry/manure.ts:844-851`); no pump verb |
| Construction-review notice at 1,000 AU with filing action | no | partial | partial | `get_mmp_status` returns `constructionPermitReviewRequired` and fee quote (`manure-management.ts:216-330`); `file_report report_type:construction_review` records it (`compliance.ts:490-520`); no notice card |
| Setbacks and winter gate before spreading | partial | partial | partial | `manure-spread-wizard.tsx:85-87`; field distances are not in the projection (`entity-choices.ts:52-77`); warnings do not disable confirm (`manure-spread-wizard.tsx:89-92`) |
| MMP status, fee and deadline visible | no | partial | partial | `get_mmp_status` exists (`compliance.ts:783-799`); the desk's MMP badge never resolves (`manure-desk.tsx:269-278`, `manure-plan.ts:96-100`) |
| "A lagoon overflow is the largest manure fine" stated once | no | no | no | the $180 figure is an engine constant (`manure-storage.ts:89-94`); no copy anywhere |
| After-action: level drops, field nutrients rise, cost posts | no | partial | partial | journal receipt lists tool codes (`journal-panel.tsx:158-190`); no level or nutrient line |
| Refusal leaves the lagoon unchanged and names the next action | no | partial | partial | tool error codes are explained generically (`language.ts:3-38`); enabling actions are not named in the UI |

Legend: `yes` = shipped and legible in that mode; `partial` = data or a control exists but the player cannot see or complete the loop; `no` = nothing in that mode.

## Gaps

- **No lagoon card and no forecast.** `storageGauges` already extracts `fillPct`, `used`, `capacity`, `daysToFull`, `overflowFineCents` and `spillDays` from records (`manure-plan.ts:45-81`), but it is used only by the spread wizard's storage select, and that select is empty because facility records are kind `facility`, not `lagoon` (`manure-desk.tsx:16-18`, `src/_elysia/app/src/sessions/records.ts:77-92`).
- **The observation is not wired.** `manureReadiness.storage[]` carries exactly `fillPct` and `daysToFull` per facility (`observe.ts:3078-3100`, `3228-3265`) yet `TurnContext` has no manure projection (`protocol.ts:1191-1219`).
- **The largest-fine message is absent.** The lagoon's 18,000-cent fine versus the pit's 12,000 and stockpile's 8,000 (`manure-storage.ts:89-94`) is never stated to the player, so the "big liquid store" fantasy has no number behind it.
- **No construction-review surface.** The threshold is 1,000 AU in the calibrated framework (`manure-management.ts:70-84`), capacity from storage feeds the AU count (`manure-management.ts:38-60`), and an overdue review posts a one-time penalty (`compliance.ts:571-595`, `623-720`). The player sees none of this until the penalty lands.
- **The empty state is generic and wrong for the feature.** The desk says "No manure or nutrient records match" (`manure-desk.tsx:311-314`) instead of teaching what a lagoon is for.
- **No pump framing.** The only verbs are haul/sell and the field-application form; there is no "pump to field" step with the volume, rate or land needed.
- **Spill is a notification, not a scene.** On overflow the engine posts the fine and a `MANURE_OVERFLOW` notice (`manure-storage.ts:588-620`); the UI has no spill report, no pinned gauge and no `Pump now`.
- **Winter rules are invisible.** The split snow/frozen windows for liquid manure above 500 AU (`manure-application.ts:118-163`) are not shown before the player commits a lagoon spread.

## Proposed UX

- **Lagoon card** in the Manure hub's Storage tab: a wide gauge with a red band at the top, `"14,200 / 18,000 t · 79%"`, `"full in 9 days at this inflow"`, the $180 fine line, condition, and a `Pump` primary action. The card states once, in plain text, "A lagoon overflow is the largest manure fine in the game."
- **Spill forecast strip** under the gauge: a seven-day row of day chips with projected percent, labelled `projection`, plus `Pump to field` beside it. Chips turn amber; nothing flashes.
- **Construction-review card** in the Compliance tab when the AU meter crosses 1,000: "1,000 animal units reached - construction review required", the deadline, and `Prepare report` that opens the filing form with the year pre-filled.
- **Compliance card:** MMP required or exempt with the reason, the AU meter toward 500, filing status, annual fee with minimum and cap, late-penalty percentage, next deadline with days remaining.
- **Spread dialog:** field picker, setback checklist (water/well/house, each pass/fail/unknown with the required distance), winter status sentence, agronomic rate cap, nutrient preview marked estimate, cost. Confirm disabled with a reason until the gates pass.
- **Empty state:** "No manure storage yet. A lagoon suits a large herd that can pump and has land for the volume." with `Register a lagoon`.
- Primary flow: read the gauge → read the forecast → pump to a field with passing gates → watch the level fall and the field card rise → file the review or annual report when the calendar says so.

## Data and server needs

- A `ManureDeskView` carrying facility `kind`, `levelKg`, `capacityKg`, `fillPct`, `daysToFull`, `freeboardKg`, `overflowFineCents`, `conditionPct`, plus `alerts[]` with `enablingTool`.
- A short-horizon level projection (seven days) from daily generation and booked drawdown; `daysToFull` alone cannot draw the strip.
- The full `get_mmp_status` payload projected into the desk: `effectiveAnimalUnits`, `thresholdAu`, `mmpRequired`, `classification`, `initialFilingStatus`, fee quotes, `annualFeeDueYearIndices`, `constructionPermitReviewRequired`, `constructionPermitFeeQuoteCents`.
- Construction-review markers and deadline from `state.programsState.applications` (`construction_review:<year>:passed`) so the notice can show filed/pending.
- The spill event's fine and notice surfaced as a typed alert rather than a ledger line the player must find.
- Field setback distances (`distanceToWaterM`, `distanceToWellM`, `distanceToHouseM`) and `waterClass` in the field projection so the gates have real inputs.

## Accessibility

- The level gauge carries a number and a word, never colour alone; the red band is also a labelled threshold.
- The spill forecast has both a text sentence and a table for screen readers.
- Setback results are a labelled list as well as any map ring.
- Units are kg and tonnes, labelled, with a gallons-equivalent on demand; all figures tabular.
- Reduced motion stops the liquid animation and the forecast chips update statically.
- The construction-review card is announced politely when it appears, not by focus theft.

## Player mental model and learnability

- **Prerequisites:** the student has run a manure pit or read the haul tutorial, and understands a storage fills from the herd every day.
- **Likely misconception:** a big lagoon is a big safety margin. The card states once that a lagoon overflow is the largest manure fine in the game, beside the level gauge.
- **First success:** read the forecast, pump one field, and watch the level and the field nutrient card move together.
- **Teaching order:** the level gauge and forecast, pumping and spreading, the construction-review threshold, then the MMP.
- **Safe practice:** every refusal leaves the lagoon unchanged and names the next valid action.

## Usability risks

- **Waiting for the gauge to look full instead of reading the forecast** - prevention: the strip says "at this inflow you spill in 9 days" with the pump action beside it; recovery: the spill report explains what happened.
- **Missing the construction-review threshold** - prevention: the notice appears at 1,000 AU with a deadline and `Prepare report`; recovery: filing late shows the specific rejection and penalty.
- **Spreading into the winter ban or a setback** - prevention: gates are listed in the dialog and disable confirm; recovery: `Store until spring` or another field.
- **Treating the forecast as exact** - prevention: the strip is labelled a projection; recovery: the level gauge is the settled number.

## Emotional experience and pacing

- **Before:** confidence from the lagoon's size, tinged with the knowledge it can spill.
- **During:** steady management - watch, pump, spread, keep the file tidy.
- **After:** security when the level is low and the compliance card is calm; honesty when a spill costs real money.
- **Peak and ending:** stopping a forecast spill with one pump is the peak; filing the annual report is the ending.

## Juice and feedback moments

- **Pump confirm** (level 2): the level gauge falls and the field nutrient card rises in the same beat; reduced motion: both numbers update together; sound: pump motor, opt-in.
- **Spill forecast turns red** (level 1): the strip changes to a warning sentence with the pump button, never a flashing alarm; reduced motion: same; sound: none.
- **Construction-review notice** (level 1): the card slides into the inbox with the deadline and the filing action; reduced motion: static card; sound: none.
- **Spill** (level 2): the gauge settles at the spill line and the fine posts; reduced motion: static fine line; sound: none.

## Open questions

- At what level should the pump suggestion first appear, and does an early suggestion train the player to ignore it?
- Is the construction-review threshold understood without an animal-unit primer on the card?
- Does the lagoon's size make a student complacent in the tutorial, and should the tutorial start with a near-spill?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can register a lagoon, pump, spread and file without reading JSON or a tool name.
- [ ] The level, days to full and overflow fine are visible before a spill.
- [ ] The construction-review threshold produces a notice with a filing action.
- [ ] Setbacks and the winter gate are shown before every spread.
- [ ] Pumping reconciles the lagoon level with the field nutrients.
- [ ] A spill posts one fine and stays visible in the journal.
- [ ] A refused action changes nothing.

## Core dependencies (out of scope)

- Capacity, per-kg cost, overflow fine, inflow and compost shares are engine constants.
- Construction-review thresholds, MMP fees and penalty rules are server-side compliance.
- Setback distances, winter dates and nutrient effects are engine rules.
- A field-scout facility read is not exposed today; the UI shows the barn card until it is.

## Progress (2026-12-13)

- **Ledger:** Partially supported · in-progress (`LEDGER.json`).
- **Delivered since the report** (relevant wave highlights, `_rerun/partials/partial_plan_of_attack-12-processing-manure-and-logistics.md`):
  - typed manure/value-added/postharvest slices
  - Manure hub
- **Still open** (this report's own Gaps):
  - **No lagoon card and no forecast.** `storageGauges` already extracts `fillPct`, `used`, `capacity`, `daysToFull`, `overflowFineCents` and `spillDays` from records (`manure-plan.ts:45-81`), but it is used only by the spread wizard's storage select, and that select is empty because facility records are kind `facility`, not `lagoon` (`manure-desk.tsx:16-18`, `src/_elysia/app/src/sessions/records.ts:77-92`). - still open
  - **The observation is not wired.** `manureReadiness.storage[]` carries exactly `fillPct` and `daysToFull` per facility (`observe.ts:3078-3100`, `3228-3265`) yet `TurnContext` has no manure projection (`protocol.ts:1191-1219`). - still open
  - **The largest-fine message is absent.** The lagoon's 18,000-cent fine versus the pit's 12,000 and stockpile's 8,000 (`manure-storage.ts:89-94`) is never stated to the player, so the "big liquid store" fantasy has no number behind it. - still open
  - **No construction-review surface.** The threshold is 1,000 AU in the calibrated framework (`manure-management.ts:70-84`), capacity from storage feeds the AU count (`manure-management.ts:38-60`), and an overdue review posts a one-time penalty (`compliance.ts:571-595`, `623-720`). The player sees none of this until the penalty lands. - still open
  - **The empty state is generic and wrong for the feature.** The desk says "No manure or nutrient records match" (`manure-desk.tsx:311-314`) instead of teaching what a lagoon is for. - still open
  - **No pump framing.** The only verbs are haul/sell and the field-application form; there is no "pump to field" step with the volume, rate or land needed. - still open
  - **Spill is a notification, not a scene.** On overflow the engine posts the fine and a `MANURE_OVERFLOW` notice (`manure-storage.ts:588-620`); the UI has no spill report, no pinned gauge and no `Pump now`. - still open
  - **Winter rules are invisible.** The split snow/frozen windows for liquid manure above 500 AU (`manure-application.ts:118-163`) are not shown before the player commits a lagoon spread. - still open
- **Verification:** 2026-12-13 wave audit; not spot-checked in source.
