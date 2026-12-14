# Mite seasonality - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/environmental-prompts/39-mite-seasonality-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the engine models seasonal Varroa growth, a health-damage gate, treatment efficacy, a 56-day withdrawal, forced-treatment condemnation and standing loss, and both `get_apiary_quality` and `get_bee_treatment_guard` expose much of it, but the dashboard has no mite board, trend line, treatment planner or lot-state list; a mite problem reaches the player only as an alert string.

## What the prompt asks for

- Mite load per hive as an estimate with its method and the current season band.
- Seasonality felt in the trend: rising in warm brood-rearing months, stalling in the cold, not a flat line.
- Treatment efficacy, duration and post-treatment withdrawal visible before confirm.
- Forced treatment honest: treating with honey on the hive previews the condemned lots and the standing hit.
- Colony impact: uncontrolled mites show as weakening, lower honey gain and higher winter risk.
- Sale protection: condemned lots blocked with the reason, clean honey settled.
- A season recap showing whether timing preserved both colony and crop.
- Screens: mite trend, hive mite card, treatment planner, forced-treatment dialog, withdrawal calendar, honey lot list, sale ticket, empty state.
- Manual: `get_bee_treatment_guard`, `get_apiary_quality`, and the `manage_bees treat` form with hive and treatment pickers.
- AI cockpit: the apiary job view with mite inputs, the treatment call and its deltas, lot states and rejected calls.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Mite board: load, season band, action guide | no | partial | no | `miteLevel` and `varroaSeasonFactor` are projected per colony (`src/farmbench/engine/observe-views.ts:3743,3790-3791`); `get_apiary_quality` also returns `miteDynamics` (`src/farmbench/tools/registry/foundation.ts:860-880`); `desks.apiary` is `unknown` (`src/_elysia/app/src/protocol.ts:936`) |
| Seasonal trend, not a flat line | no | partial | no | `varroaSeasonFactor` is a brood-peak curve around day 190 with a winter floor (`src/farmbench/engine/apiary-quality.ts:54-57,93-105`); only today's factor is projected, no history or line |
| Treatment efficacy, days and withdrawal before confirm | no | partial | no | Catalog efficacy is 83% immediate and 92% cumulative, 42 treatment days plus 14 withdrawal days (`src/farmbench/catalog/data/apiary/apiary.json:20-23`); `get_bee_treatment_guard` reports withdrawal days remaining (`src/farmbench/tools/livestock/bees.ts:73-86`); no planner previews them together |
| Forced treatment: condemned lots and standing hit | no | partial | no | The guard reports `condemns` and `standingHit` (`tools/livestock/bees.ts:57-90`); the action zeroes honey, sets the residue flag and docks standing (`registry-livestock-bees-actions.ts:692-760`); no typed confirm dialog exists |
| Colony impact: weakening, honey, winter risk | partial | partial | no | Mite damage debits health above the 50% gate (`src/farmbench/engine/bees-mite-constants.ts:4`); `winterRisk` includes mites (`src/farmbench/engine/bees.ts:357-370`); only an alert says so (`bees.ts:895-908`) |
| Condemned lots blocked, clean honey settles | partial | partial | partial | `honeyTradeBlocked` refuses inside a withdrawal (`src/farmbench/tools/livestock/registry-apiary-harvest.ts:36-59`); `apiarySaleBlocked` gates every outlet (`src/farmbench/engine/food-safety.ts:1008-1027`); the lot list shows no condemned state (`src/_astro/src/game/lot-quality.ts:389-420`) |
| Withdrawal calendar per hive | no | partial | no | `honeyWithdrawalUntilTick` is in `miteDynamics` (`foundation.ts:875-880`) and the projection (`observe-views.ts:3833`); no calendar exists |
| Honey lot list with clean/condemned/in-withdrawal | no | partial | no | The generic storage desk lists lots with moisture and holding climate (`src/_astro/src/components/game/storage-desk.tsx:88-140`); no honey-specific status or reason |
| Season recap: timing vs colony and sales | no | no | no | No recap aggregates treatment dates or lot outcomes (`src/_astro/src/game/season-recap.ts:146-150`) |
| Empty state and sampling action | no | partial | no | The mite alert points to `manage_bees action:treat` (`bees.ts:895-908`); there is no "sample a hive" verb or empty state |

Legend: yes = dedicated player-facing surface; partial = reachable through a generic form, list or log; no = absent.

## Gaps

- **No apiary desk and no mite board.** The desk registry has no apiary entry (`office-dialog.tsx:191-213`); no component reads the mite fields.
- **No trend history.** The projection carries only today's factor (`observe-views.ts:3790-3791`); the engine's seasonal curve (`apiary-quality.ts:93-105`) is never drawn, so the player cannot see the brood season.
- **The season band is unlabelled.** A factor of 0.93 means nothing without "brood season 93%" and the action guide line.
- **No treatment planner.** The `manage_bees treat` form is a generic schema form built from the live tool list (`action-catalog.ts:1250-1265`); efficacy, days, withdrawal and at-risk lots are not in one preview.
- **The forced path is easy to enter without understanding.** The dialog is the generic form, and the standing hit and condemned kg are only returned after the call (`registry-livestock-bees-actions.ts:692-760`).
- **Withdrawal blocks a sale with no visible countdown.** The refusal is a tool code (`registry-apiary-harvest.ts:36-59`) and the lot list has no in-withdrawal state (`lot-quality.ts:389-420`).
- **The AI trace maps bees to `other`.** `domainOfTool` has no `manage_bees` mapping (`decision-trace.ts:24-93`), so the treatment call is not grouped as apiary.
- **No season recap or empty state.**

## Proposed UX

- **Apiary desk > Mites tab.** A trend line over the year with the brood-rearing band shaded behind it, the action-guide line, treatment dates as markers and the current point labelled "sampled estimate".
- **Hive mite card.** Load estimate with its method and variance, the season band in words, a trend arrow, the next check date and the winter-risk band.
- **Treatment planner.** Treatment name, efficacy estimate, treatment days, withdrawal days, cost and a conflict row listing honey lots at risk with their kg and value. Confirm shows the post-treatment estimate and the withdrawal end date.
- **Forced-treatment dialog.** The condemned lots listed by weight, the standing hit, and an explicit typed confirm; the primary button is "Harvest honey first" when that is possible.
- **Withdrawal calendar.** Per hive: the end date, the cleared lots and the next saleable day.
- **Honey lot list.** Lot, kg, grade, status (clean / condemned / in withdrawal) and the reason, with a link to the treatment that caused it.
- **Sale ticket.** A residue-block line with the treatment and end date when it applies.
- **Primary flow.** (1) The mite alert or board shows a load above the guide. (2) The player opens the hive card, reads the season band and the estimate. (3) The planner previews efficacy, withdrawal and at-risk lots. (4) They treat, and the trend marker and withdrawal chip appear. (5) The withdrawal ends, the lot clears and the sale settles.
- **Empty state**: "No mite checks yet. Sample a hive to start the trend."

## Data and server needs

- A typed apiary desk view (replacing `protocol.ts:936`) with per-hive mite level, season factor, season band, action guide, treatment state, withdrawal end and lot states.
- Publish a mite sample history or at least the last point per hive; only today's factor is projected (`observe-views.ts:3790-3791`).
- Publish the action-guide threshold alongside `MITE_HEALTH_DEBIT_THRESHOLD` (`bees-mite-constants.ts:4`) and the winter-risk threshold (`bees.ts:337`).
- Expose treatment efficacy, treatment days, withdrawal days and cost in the treatment preview, drawn from the catalog (`apiary.json:20-23`) and calibration (`calibrated-livestock.ts:380-382`).
- Return condemned lots, their kg and value, and the standing hit in the forced-treatment preview (`registry-livestock-bees-actions.ts:692-760`).
- Add a per-lot honey status with the blocking reason and end date (`food-safety.ts:1008-1027`).
- Map `manage_bees`, `get_bee_treatment_guard` and `get_apiary_quality` to an apiary domain (`decision-trace.ts:24-93`).

## Accessibility

- The trend line has a table alternative and a text summary.
- Season bands are labelled, not only shaded.
- Mite load carries its unit and estimate label; kg and money use tabular figures.
- Treatment and withdrawal days are shown as numbers plus dates.
- Reduced motion: the trend appears complete and never draws itself.
- Forced treatment requires an explicit confirm that is keyboard reachable, with the consequence read by screen readers.

## Player mental model and learnability

- **Prerequisites:** Varroa mites reproduce in brood, so warm brood months grow the population, and treatments have withdrawal periods.
- **Likely misconception:** "Mites are a constant background problem - treat once and forget." The trend's brood band shows why timing matters and the guide shows when to act.
- **First success:** a well-timed treatment that drops the load with no honey condemned.
- **Teaching order:** load estimate -> season band -> treatment -> withdrawal -> lot states -> forced treatment.
- **Safe practice:** Practice mode; treatment is previewed, and the first hive has no honey on.

## Usability risks

- **Trust risk: the mite count reads as exact** - prevention: "sampled estimate" with the method and variance; recovery: repeated samples show the range.
- **Treating with honey on without noticing** - prevention: the planner lists the lots and requires an explicit override; recovery: the condemned receipt is itemized.
- **Withdrawal forgotten at sale** - prevention: the lot list and sale ticket carry the block; recovery: the countdown is visible.
- **Missing the seasonal window** - prevention: the board shows the brood band and a "window closing" chip.

## Emotional experience and pacing

- **Before:** vigilance at the first check.
- **During:** tension while reading the curve and choosing the date.
- **After:** satisfaction when the load drops and the honey stays clean; a sober cost when a lot is condemned.
- **Peak and ending:** the peak is a clean post-treatment harvest; the ending is the year recap. Remove: the feeling that mites are random.

## Juice and feedback moments

- **Mite sample posts** (level 1): the point lands on the trend and the estimate range shades; reduced motion: point only; sound: none.
- **Treatment applied** (level 2): the load line drops to the new estimate and the withdrawal chip starts; reduced motion: final line; sound: one soft hive tick, opt-in.
- **Withdrawal ends / clean sale** (level 3, milestone): the lot clears and the ticket settles; reduced motion: final states; sound: a soft chime, opt-in.

## Open questions

- How often should mite samples be allowed, and does that become a chore?
- Should the game show the brood band to a beginner, or let it be discovered through the trend?
- How harsh should forced treatment be before it stops being an interesting choice?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The mite board shows load, season band and the action guide.
- [ ] Mite growth visibly varies with the brood-rearing season.
- [ ] Treatment reduces mites and starts a withdrawal.
- [ ] Forced treatment previews condemned lots and the standing hit.
- [ ] Condemned lots cannot be sold; clean lots settle.
- [ ] Uncontrolled mites reduce colony strength and honey.

## Core dependencies (out of scope)

- Seasonal mite growth, treatment efficacy, withdrawal, lot condemnation and standing are engine-owned (`apiary-quality.ts:54-105`, `registry-livestock-bees-actions.ts:660-760`).
- The mite alert's seasonality and the quality tool's seasonality readout are engine publication; the UI shows the season band only from engine data (`bees.ts:895-908`, `foundation.ts:860-880`).
- Honey grade and settlement remain engine authority (`apiary-quality.ts:128-396`).

## Progress (2026-12-13)

- **Ledger:** Partially supported - status: open.
- **Partial plan:** `_rerun/partials/partial_plan_of_attack-02-weather-water-environment.md`.
- **Delivered since the report:** regime-aware 7-day weather strip; band gauge; field environment board; storage threshold honesty; weather recap. These are area-level wave highlights from the partial plan, not a per-report re-verdict.
- **Still open:**
  - **No apiary desk and no mite board.** The desk registry has no apiary entry (`office-dialog.tsx:191-213`); no component reads the mite fields.
  - **No trend history.** The projection carries only today's factor (`observe-views.ts:3790-3791`); the engine's seasonal curve (`apiary-quality.ts:93-105`) is never drawn, so the player cannot see the brood season.
  - **The season band is unlabelled.** A factor of 0.93 means nothing without "brood season 93%" and the action guide line.
  - **No treatment planner.** The `manage_bees treat` form is a generic schema form built from the live tool list (`action-catalog.ts:1250-1265`); efficacy, days, withdrawal and at-risk lots are not in one preview.
  - **The forced path is easy to enter without understanding.** The dialog is the generic form, and the standing hit and condemned kg are only returned after the call (`registry-livestock-bees-actions.ts:692-760`).
  - **Withdrawal blocks a sale with no visible countdown.** The refusal is a tool code (`registry-apiary-harvest.ts:36-59`) and the lot list has no in-withdrawal state (`lot-quality.ts:389-420`).
  - **The AI trace maps bees to `other`.** `domainOfTool` has no `manage_bees` mapping (`decision-trace.ts:24-93`), so the treatment call is not grouped as apiary.
  - **No season recap or empty state.**
- **Verification:** Wave audit 2026-12-13; no source spot-check in this pass.
