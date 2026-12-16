# Mite seasonality - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/environmental-prompts/39-mite-seasonality-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the engine models seasonal Varroa growth, a health-damage gate, treatment efficacy, a 42-day treatment plus 14-day withdrawal, forced-treatment condemnation and standing loss, and the Apiary desk shows the mite load with its season multiplier and withdrawal chips, but there is no mite board, trend line, treatment planner, forced-treatment confirm, withdrawal calendar or honey lot-status list.

<!-- test-run-evidence:start -->
## Test run evidence

> 2026-12-16 · `ux_playwright/specs/environmental-prompts/39-mite-seasonality-farmer.e2e.ts` · 14 expected · 0 unexpected · 0 flaky · 262 s · seed per test, Guided Farm, slot 1

| Test | Outcome | Evidence |
|---|---|---|
| the Guided Farm reads as plain language, with no JSON or tool names | verified | passed end to end; probe annotation: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS |
| an expensive or irreversible action shows a preview before it is confirmed | verified | passed end to end |
| a turn result is visible in the farm journal and can be inspected | verified | passed end to end |
| The mite board shows load, season band and the action guide | gap holds | gap: there is no mite board; a hive detail can print a mite count with a season multiplier, but no season band, action guide or trend is shown - F39-03 leaves predictedThresholdDay a permanent null, and F39-02 gives the season peak no documented day basis [assertion: Error: expect(locator).toBeVisible() failed] |
| Mite growth visibly varies with the brood-rearing season | gap holds | gap: no mite trend exists; the season multiplier is a one-off number beside the load with no brood-rearing band or curve - results stage 2 confirms growth is genuinely seasonal (Gaussian brood curve, winter floor 0.08, thermal term), but F39-02 finds VARROA_BROOD_PEAK_DAY = 190 consumed as a raw run day (September 6) with no documented basis [assertion: Error: expect(locator).toBeVisible() failed] |
| Treatment reduces mites and starts a withdrawal | gap holds | gap: a withdrawal count is published but there is no treatment form or receipt showing mites before/after and the withdrawal it starts; F39-01 shows growth is not suppressed during the 42-day treatment, so a peak-season treatment can end above its start despite the advertised 83%/92% efficacy [assertion: Error: expect(locator).toBeVisible() failed] |
| Forced treatment previews condemned lots and the standing hit | gap holds | gap: there is no forced-treatment path, so no condemned-lot preview and no standing hit is shown - results stage 4 has the engine condemn the stored honey and dock 5 standing points, but only after the call [assertion: Error: expect(locator).toBeVisible() failed] |
| Condemned lots cannot be sold; clean lots settle | gap holds | gap: there is no honey lot list and no sale action, so a condemned lot can neither be seen nor blocked; results stage 6 confirms apiarySaleBlocked really gates every honey outlet, but the hold is apiary-wide rather than lot-scoped [assertion: Error: expect(locator).toBeVisible() failed] |
| Uncontrolled mites reduce colony strength and honey | gap holds | gap: mite load, colony health and honey are separate facts with no attribution line connecting an untreated load to strength or honey loss - results stage 5 confirms the engine already debits 0.5 health per tick above the 50% gate, multiplies honey by health and adds 0.25 * miteShare to winter loss [assertion: Error: expect(locator).toBeVisible() failed] |
| No raw tool name, JSON or lot id appears on a player surface; the planner shows… | gap holds | gap: the hive card prints the raw colonyId in monospace, and there is no treatment planner showing efficacy, withdrawal and lots at risk with a receipt; F39-01 makes the reported post-treatment level optimistic and F39-05 finds get_bee_treatment_guard does not exist as a read [assertion: Error: expect(locator).toBeVisible() failed] |
| Treatment days and withdrawal days are bounded numbers with dates, the mite load is… | gap holds | gap: the mite figure is a bare number (with a season multiplier) with no "sampled estimate" label, and an unsampled hive omits the row instead of reading "no sample this week"; F39-05 also finds no single pre-flight guard read for treatment days and withdrawal end [assertion: Error: expect(locator).toBeVisible() failed] |
| The forced-treatment dialog requires the typed confirm, cannot be submitted while the… | gap holds | gap: there is no forced-treatment dialog, typed confirm or focus-return behaviour [assertion: Error: expect(locator).toBeVisible() failed] |
| The mite board, planner and lot list have no horizontal overflow at 360 px and pass axe… | gap holds | gap: neither a mite board, a planner nor a lot list exists; only the Apiary desk could be measured [assertion: Error: expect(locator).toBeVisible() failed] |
| A test names the behaviour: treating raises the withdrawal timer and flags the lots,… | gap holds | gap: there is no treat action and no lot sale button, so the withdrawal timer and the condemned-lot block cannot be exercised; F39-01 also means the withdrawal the timer and lot flags belong to can be undone by growth during treatment [assertion: Error: expect(locator).toBeDisabled() failed] |

- **New truth** - Probe annotation on `the Guided Farm reads as plain language, with no JSON or tool names`: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS

<!-- test-run-evidence:end -->

## What the prompt asks for

- Mite load per hive as an estimate with its method and the current season band.
- Seasonality felt in the trend: rising in warm brood-rearing months, stalling in the cold, never a flat line.
- Treatment efficacy, duration and post-treatment withdrawal visible before confirm.
- Forced treatment honest: treating with honey on the hive previews the condemned lots and the standing hit.
- Colony impact: uncontrolled mites show as weakening, lower honey gain and higher winter risk.
- Sale protection: condemned lots blocked with the reason; clean honey settles.
- A season recap showing whether timing preserved both colony and crop.
- Screens: mite trend, hive mite card, treatment planner, forced-treatment dialog, withdrawal calendar, honey lot list, sale ticket, empty state.
- Manual: `get_bee_treatment_guard`, `get_apiary_quality`, and the `manage_bees treat` form with hive and treatment pickers.
- AI cockpit: the apiary job view with mite inputs, the treatment call and its deltas, lot states and rejected calls.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Mite board: load, season band, action guide | partial | partial | no | The hive fact line reads `mites 0.31 · season ×0.9` (`src/_astro/src/components/game/apiary-desk.tsx:109-116`); the alert names load, brood season and the damage gate (`src/farmbench/engine/bees.ts:895-908`); `get_apiary_quality` returns the quality readout (`src/farmbench/tools/registry/foundation.ts:1123-1133`) |
| Seasonal trend, not a flat line | no | partial | no | `varroaSeasonFactor` is a brood-peak curve with a winter floor (`src/farmbench/engine/apiary-quality.ts:53-105`); only today's factor is projected (`src/farmbench/engine/observe-views.ts:4450-4451`); no history or line |
| Treatment efficacy, days and withdrawal before confirm | partial | partial | no | Catalog 83% immediate / 92% cumulative, 42 treatment days plus 14 withdrawal (`src/farmbench/catalog/data/apiary/apiary.json:20-23`); the guard reports `withdrawalDaysRemaining` (`src/farmbench/tools/livestock/bees.ts:73-89`); the need chip shows days left (`src/_astro/src/game/apiary-plan.ts:377-385`); the form is generic (`src/_astro/src/game/action-fields.ts:245-259`) |
| Forced treatment: condemned lots and standing hit | no | partial | no | The guard reports `condemns` and `standingHit` (`tools/livestock/bees.ts:62-90`); the action condemns honey, sets residue and docks standing (`src/farmbench/tools/livestock/registry-livestock-bees-actions.ts:693-760`, `:780-833`); `manage_bees` is risk `spend`, so no irreversible acknowledgement appears (`src/_astro/src/game/action-catalog.ts:2475-2495`) |
| Colony impact: weakening, honey, winter risk | partial | partial | no | Mite damage debits health above the gate (`src/farmbench/engine/bees-mite-constants.ts:4`); `winterRisk` includes mites (`bees.ts:356-370`); the hive card shows health and the winter chip (`apiary-desk.tsx:238-252`) without the cause |
| Condemned lots blocked, clean honey settles | partial | partial | partial | Harvest is refused inside a withdrawal (`src/farmbench/tools/livestock/registry-apiary-harvest.ts:36-59`); `apiarySaleBlocked` gates every outlet (`src/farmbench/engine/food-safety.ts:1008-1027`); the copy exists (`src/_astro/src/game/language.ts:32`); the lot list has no condemned state (`src/_astro/src/game/lot-quality.ts:768-772`) |
| Withdrawal calendar per hive | no | partial | no | `withdrawalUntilTick` is in `miteDynamics` (`observe-views.ts:4486-4494`) and parsed (`apiary-plan.ts:204-217`); only a days-left chip is rendered (`:377-385`); no calendar or end date |
| Honey lot list with clean/condemned/in-withdrawal | no | partial | no | The storage desk lists lots generically (`src/_astro/src/components/game/storage-desk.tsx:88-140`); no honey status, reason or treatment link |
| Season recap: timing versus colony and sales | no | no | no | The recap has no apiary block (`src/_astro/src/game/season-recap.ts:161-167`) |
| Empty state and sampling action | partial | partial | no | The hives empty state exists (`apiary-desk.tsx:384-395`); there is no "sample a hive" verb - sampling is folded into inspect (`registry-livestock-bees.ts:172-200`) |

Legend: yes = dedicated player-facing surface; partial = reachable through a generic form, list or log; no = absent.

## Gaps

- **No mite board.** The load and season factor sit on one fact line (`apiary-desk.tsx:109-116`); there is no board with the brood band, the action guide and treatment markers.
- **No trend history.** Only today's factor is projected (`observe-views.ts:4450-4451`); the seasonal curve (`apiary-quality.ts:93-105`) is never drawn, so the brood season is invisible.
- **The season band is unlabelled.** `season ×0.93` means nothing without "brood season 93%" and a shaded band.
- **No treatment planner.** The treat form is the generic schema form (`action-fields.ts:245-259`); efficacy, days, withdrawal and at-risk lots are never shown together.
- **The forced path is easy to enter blind.** The honey-on refusal (`registry-livestock-bees-actions.ts:596-609`) can be overridden by `force: true`, and the standing hit and condemned kg are only returned after the call (`:693-760`).
- **Withdrawal blocks a sale without a countdown.** The refusal is a code (`registry-apiary-harvest.ts:36-59`) and the lot list carries no in-withdrawal state (`lot-quality.ts:768-772`); only an apiary storage alert mentions the hold (`src/farmbench/engine/observe-alerts.ts:2729-2775`).
- **Mite dynamics are parsed then dropped.** `accumulatedMiteGrowth`, `predictedThresholdDay` and `withdrawalUntilTick` (`apiary-plan.ts:204-217`) feed no panel; only `treatmentWindowOpen` becomes a chip (`:387-389`).
- **The hive sort ignores mites.** The Hives tab sorts by attention or honey (`apiary-desk.tsx:373-382`), and mite severity ranks only through the window need.
- **AI trace groups bees as `other`.** `domainOfTool` has no `manage_bees` mapping (`src/_astro/src/game/decision-trace.ts:6-101`).
- **No season recap or hives-level empty state for mites.**

## Proposed UX

- **Apiary desk > Mites tab.** A year trend line with the brood-rearing band shaded behind it, the action-guide line, treatment dates as markers and the current point labelled "sampled estimate".
- **Hive mite card.** Load estimate with its method and variance, the season band in words ("brood season 93%"), a trend arrow, the next check date and the winter-risk band.
- **Treatment planner.** Treatment name, efficacy estimate, treatment days, withdrawal days, cost, and a conflict row listing honey lots at risk with kg and value. Confirm shows the post-treatment estimate and the withdrawal end date.
- **Forced-treatment dialog.** The condemned lots by weight, the standing hit, and a typed confirm (the word shown beside the field, Confirm disabled until it matches, mismatch stated inline). The primary button is "Harvest honey first" when that is possible.
- **Withdrawal calendar.** Per hive: the end date, cleared lots and the next saleable day.
- **Honey lot list.** Lot, kg, grade, status (clean / condemned / in withdrawal) and the reason, with a link to the treatment that caused it.
- **Sale ticket.** A residue-block line with the treatment and end date when it applies.
- **Primary flow.** (1) The mite alert or board shows a load above the guide. (2) The player opens the hive card and reads the band and estimate. (3) The planner previews efficacy, withdrawal and at-risk lots. (4) They treat; the marker and withdrawal chip appear. (5) Withdrawal ends, the lot clears, the sale settles.
- **Empty state.** "No mite checks yet. Sample a hive to start the trend." with a Sample action.

## Data and server needs

- A typed apiary desk view (still `readonly apiary?: unknown`, `src/_elysia/app/src/protocol.ts:2359`) with per-hive mite level, season factor and band, action guide, treatment state, withdrawal end tick and lot states.
- Publish a mite sample history, or at least the last point per hive; only today's factor is projected (`observe-views.ts:4450-4451`).
- Publish the action-guide threshold beside `MITE_HEALTH_DEBIT_THRESHOLD` (`bees-mite-constants.ts:4`) and the winter threshold (`bees.ts:337`).
- Expose efficacy, treatment days, withdrawal days and cost in the treatment preview from the catalog (`apiary.json:20-23`) and calibration (`calibrated-livestock.ts:375-389`).
- Return condemned lots with kg and value, and the standing hit, in the forced-treatment preview (`registry-livestock-bees-actions.ts:693-760`).
- Add a per-lot honey status with blocking reason and end date (`food-safety.ts:1008-1027`).
- Map `manage_bees`, `get_bee_treatment_guard` and `get_apiary_quality` to an apiary domain (`decision-trace.ts:6-101`).

## Accessibility

- The trend line has a table alternative and a text summary.
- Season bands are labelled, not only shaded.
- Mite load carries its unit and estimate label; kg and money use tabular figures.
- Treatment and withdrawal days appear as numbers plus dates.
- Reduced motion: the trend appears complete and never draws itself.
- The typed confirm is a labelled text field with the required word in its description; Enter in it does not submit, Escape cancels with a discard guard, and focus returns to the hive card.
- At 360 px the trend's table alternative matches the visible summary with no horizontal overflow, and the board passes axe with no serious/critical violations.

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
- **A lot in withdrawal reads as clean because its status column is cut off** - prevention: the status word leads the row and sale is disabled with "in withdrawal until <date>"; recovery: the withdrawal calendar lists the end date.
- **The forced-treatment confirm is bypassed by Enter** - prevention: Enter in the confirm field does not submit, only the enabled Confirm button does; recovery: the receipt is itemized if it was submitted.

## Emotional experience and pacing

- **Before:** vigilance at the first check.
- **During:** tension while reading the curve and choosing the date.
- **After:** satisfaction when the load drops and the honey stays clean; a sober cost when a lot is condemned.
- **Peak and ending:** the peak is a clean post-treatment harvest; the ending is the year recap. Remove: the feeling that mites are random.

## Juice and feedback moments

- **Mite sample posts** (level 1): the point lands on the trend and the estimate range shades; reduced motion: point only; sound: none.
- **Treatment applied** (level 2): the load line drops to the new estimate and the withdrawal chip starts; reduced motion: final line; sound: one soft hive tick, opt-in.
- **Withdrawal ends / clean sale** (level 3, milestone): the lot clears and the sale ticket settles; reduced motion: final states; sound: a soft chime, opt-in.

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
- [ ] No raw tool name, JSON or lot id appears on a player surface; the planner shows efficacy, withdrawal and lots at risk before commitment and treatment ends in a receipt.
- [ ] Treatment and withdrawal days are bounded numbers with dates, the mite load is labelled a sampled estimate, and a hive without a sample reads "no sample this week", never zero mites.
- [ ] The forced-treatment dialog requires the typed confirm, cannot be submitted while the text mismatches, and returns focus on cancel.
- [ ] The mite board, planner and lot list have no horizontal overflow at 360 px and pass axe with no serious/critical violations.
- [ ] A test names the behaviour: treating raises the withdrawal timer and flags the lots, and a condemned lot's sale button is disabled with its reason.

## Core dependencies (out of scope)

- Seasonal mite growth, treatment efficacy, withdrawal, lot condemnation and standing are engine-owned (`apiary-quality.ts:53-105`; `registry-livestock-bees-actions.ts:560-833`).
- The mite alert's seasonality and the quality tool's seasonality readout are engine publication; the UI shows the season band only from engine data (`bees.ts:895-908`; `foundation.ts:1123-1133`).
- Mite sample history and a per-lot honey status require engine state that does not exist yet.
- Honey grade and settlement remain engine authority (`apiary-quality.ts:128-180`).
