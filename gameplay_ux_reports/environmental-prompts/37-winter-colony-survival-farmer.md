# Winter colony survival - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/environmental-prompts/37-winter-colony-survival-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the engine settles winter losses per colony from a calibrated band, tracks feed deficit, starvation, queen state and mite carryover, and publishes a risk band and feed ETA, but there is no winter prep checklist, feed gauge, timeline, queen card or spring report on the dashboard; only generic hive records, alerts and Manual forms reach any of it.

## What the prompt asks for

- The pre-winter state per hive: colony strength, feed stores in kg, queen status and mite load.
- The survival curve as a calibrated estimate with uncertainty, never a promise.
- Feed shortfall prevented: the feed-tick countdown and the day-60 ration penalty visible before stores run out.
- Queen failure in plain language: queenless loss per week and requeening recovery days.
- Varroa carryover visibly raising expected winter loss.
- Spring connection: survivors drive honey flow and pollination contracts.
- A winter report explaining each loss by cause.
- Screens: winter prep checklist, winter timeline, feed gauge, queen chip, mite carryover readout, spring emergence report, empty state.
- Manual: `get_apiary_quality`, `get_bee_treatment_guard`, and `manage_bees` feed/requeen/treat forms with hive pickers.
- AI cockpit: the apiary job view with stores, queen, mite and survivor inputs, the winter deltas and rejected calls.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Pre-winter state per hive | partial | partial | no | The apiary projection carries `healthPct`, `population`, `honeyKg`, `syrupReserveKg`, `queenStatus`, `miteLevel` and `winterRisk` (`src/farmbench/engine/observe-views.ts:3738-3794`); `desks.apiary` is `unknown` (`src/_elysia/app/src/protocol.ts:936`) and no component renders it |
| Survival curve as an estimate with uncertainty | no | partial | no | `winterLossFraction` starts from the 25-35% calibrated band and adds feed, mite and queenless terms (`src/farmbench/engine/calibrated-livestock.ts:453-470`); `apiaryWinterSurvivors` gives the midpoint expectation (`calibrated-livestock.ts:405-412`); only the settled count is announced (`src/farmbench/engine/bees.ts:1624-1636`) |
| Feed gauge: kg, draw, days of cover | no | partial | no | The daily ration is consumed per tick (`bees.ts:1446-1469`); `beeFeedTicksRemaining` is projected (`observe-views.ts:3745`); an alert fires below 56 ticks (`bees.ts:935-945`); no gauge exists |
| Day-60 checkpoint before it arrives | no | no | no | No day-60 checkpoint is published; the deficit is assessed at the autumn and spring boundaries (`src/farmbench/engine/bees-winter-storage.ts:59-68`) |
| Queen card: loss per week, recovery days, acceptance | no | partial | no | Queenless mortality is derived from the catalog's 7.5%/week (`bees.ts:1191-1193`; `src/farmbench/catalog/data/apiary/apiary.json:25`), recovery is 25 days (`apiary.json:26`); the chip is only an alert (`bees.ts:926-933`) |
| Mite carryover raises expected loss | no | partial | no | `winterLossFraction` adds `0.25 * miteShare` (`calibrated-livestock.ts:466-468`); `winterRisk` is a low/medium/high band (`bees.ts:357-370`); no UI shows the contribution |
| Spring report: survivors and losses by cause | no | partial | no | A `APIARY_WINTER_LOSS` notice names the lost count and calibrated expectation (`bees.ts:1624-1636`); `springSurvivors` rides the projection (`observe-views.ts:3778-3780`); there is no report screen |
| Survivors feed honey and contracts in spring | no | partial | no | The settlement carries survivors into the new year (`bees.ts:1610-1622`); the contract flow reads colony counts (`src/farmbench/tools/livestock/registry-apiary-contracts.ts:135-150`); no UI connects the two |
| Winter feeding and treatments as work orders | no | partial | no | `manage_bees` exposes feed/requeen/treat/split as actions (`src/farmbench/tools/livestock/registry-livestock-bees.ts:208-216`); they appear only as a generic specialist row (`src/_astro/src/game/action-catalog.ts:1250-1265`) |
| Accessibility: labelled survivors, day 60 as date, no snow by default | no | partial | no | No winter surface exists; the only labels are raw alert strings in a ten-row tab (`journal-panel.tsx:352-358`) |

Legend: yes = dedicated player-facing surface; partial = reachable through a generic form, list or log; no = absent.

## Gaps

- **No apiary desk.** The Farm Office registry has no apiary desk (`office-dialog.tsx:191-213`); hive records fall into the Animals kind regex (`animals-desk.tsx:45-48`) but get no live metrics because `record-context.ts:17-34` maps no apiary array.
- **No prep checklist.** Stores, queen, mites and strength are all projected per colony (`observe-views.ts:3738-3794`) and none is grouped into four actionable rows.
- **No feed gauge or day-60 marker.** The feed ETA exists as a number and an alert threshold (`bees.ts:935-945`), not as a gauge with days of cover or a checkpoint.
- **No winter timeline.** The settlement happens on day 365 night (`bees.ts:1574-1582`) with no band from the autumn checkpoint to the first flight.
- **The survivor curve is invisible.** The calibrated band (`CALIBRATED_APIARY.winterLossPct`, `calibrated-livestock.ts:383`) and the midpoint expectation (`apiaryWinterSurvivors`, `calibrated-livestock.ts:405-412`) never reach the player, so the loss reads as random.
- **Losses are not explained by cause.** The settlement rolls per colony but the notice reports only a count (`bees.ts:1624-1636`); no row says starvation, queenless, mites or unknown.
- **No queen card.** Acceptance can fail (`bees.ts:1168-1190`) and recovery has a rate (`apiary.json:27`), but the player sees only a queenless alert.
- **Mite carryover has no readout.** The band exists in `winterRisk` (`bees.ts:357-370`) and in the loss formula (`calibrated-livestock.ts:466-468`) with no explanation of its contribution.
- **The AI trace maps bees to `other`.** `domainOfTool` has no `manage_bees` prefix (`decision-trace.ts:24-93`), so the winter calls cannot be grouped.

## Proposed UX

- **Apiary desk > Winter tab**, opening each autumn with a four-row prep checklist: Stores, Queen, Mites, Strength. Each row shows a status word, the reason, the value in its unit and one primary action that opens a prefilled `manage_bees` dialog.
- **Feed gauge.** kg in stores, kg per day drawn as an estimate, days of cover, and the winter checkpoints marked on the timeline. A warning band appears at 14 days of cover, with the day-60 risk explained before it lands.
- **Winter timeline.** A band from the autumn checkpoint to the first flight with the day-60 line, loss events as pins, and the spring date. Text milestones accompany the bar.
- **Queen card.** Status chip, queenless loss per week, requeening recovery days and the acceptance estimate; a failed requeen says so and offers Requeen again or Merge.
- **Mite carryover readout.** Mite load entering winter, the expected loss contribution as a labelled estimate with a range, and Treat or Accept.
- **Spring emergence report.** Survivors, losses by cause with one row each, and the split planner with timing.
- **Primary flow.** (1) The autumn alert opens the checklist. (2) The player fixes the worst row - feed, requeen, treat or merge - with the cost and days of cover in the dialog. (3) The winter timeline advances and each event posts to the journal. (4) The spring report reconciles the estimate and the actual losses. (5) Survivors show their first flow and the contracts they can now serve.
- **Empty state**: "No colonies yet. Establish a hive before the first winter."

## Data and server needs

- A typed apiary desk view (replacing `protocol.ts:936`) with per-colony stores, feed ETA, queen status and ticks, mite level, winter risk, survivors and loss history.
- Publish the calibrated survivor expectation and band per colony count (`calibrated-livestock.ts:383,405-412`), labelled advisory.
- Publish the per-colony loss cause at settlement; today only a count is announced (`bees.ts:1624-1636`).
- Publish the day-60 checkpoint as a day and date if the simulation keeps it; otherwise expose the actual ration-deficit and starvation fields (`bees-winter-storage.ts:72-87`) and say the day-60 penalty is not modelled.
- Expose queen acceptance estimate, requeening recovery end tick and queenless mortality per week from the catalog (`apiary.json:24-27`).
- Add hive pickers to the `manage_bees` inputs and a winter-specific preview (stores after feeding, days of cover).
- Map `manage_bees` to an apiary domain in the AI trace (`decision-trace.ts:24-93`).

## Accessibility

- The winter timeline is text milestones plus a bar, never only a bar.
- Stores in kg, temperature in °C and money with currency, all tabular.
- Surviving and lost colonies are labelled with words and icons, not only colour.
- Day 60 is shown as both "day 60" and a date, and the feed gauge repeats the number of days.
- Reduced motion: no falling-snow animation by default; the timeline updates statically.
- Keyboard path from a checklist row to its action dialog and back, with focus preserved.

## Player mental model and learnability

- **Prerequisites:** bees cluster in winter, eat stored honey and need a queen; mites feed on bees.
- **Likely misconception:** "Bees hibernate, so winter needs nothing." The checklist shows the four things that decide survival: stores, queen, mites, strength.
- **First success:** bringing one colony through winter and watching it fly on the first warm day.
- **Teaching order:** stores -> day-60 risk -> queen -> mites -> spring build.
- **Safe practice:** Practice mode with a mild winter and a starter colony; feeding and requeening are reversible.

## Usability risks

- **Trust risk: the survivor curve reads as a guarantee** - prevention: show it as a range with the calibrated label; recovery: the spring report compares estimate and actual.
- **Starvation is mistaken for weather** - prevention: each loss names its cause; recovery: the report links to the stores chart.
- **Requeening a hive with a healthy queen** - prevention: the queen chip shows status and the confirm explains; recovery: the card says no change was made.
- **The day-60 checkpoint arrives unseen** - prevention: mark it on the timeline and warn 14 days ahead; recovery: the gauge explains the penalty after the fact.

## Emotional experience and pacing

- **Before:** a productive urgency in autumn.
- **During:** quiet monitoring with spikes when a hive events.
- **After:** pride at the spring flights; a grave, clear-eyed acceptance of losses.
- **Peak and ending:** the peak is the first flight after winter; the ending is the spring report. Remove: mystery about why a colony died.

## Juice and feedback moments

- **First hard frost** (level 2): the apiary scene cools and the timeline advances; reduced motion: static scene; sound: low wind, opt-in.
- **First spring flight** (level 3, milestone): the hive entrance warms and bee dots leave; reduced motion: a static "flying" badge; sound: one bee hum, opt-in.
- **Winter report** (level 2): survivor rows settle in order with their causes; reduced motion: final rows; sound: none.

## Open questions

- Should winter run at real day speed or as a compressed timeline?
- How much of the survivor math should a student see versus feel?
- Is queen failure better taught by an early scripted event or left to chance?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The prep checklist shows stores, queen, mites and strength per hive.
- [ ] The feed gauge shows days of cover and the day-60 checkpoint before it arrives.
- [ ] Running out of feed weakens or kills colonies, and the cause is recorded.
- [ ] Requeening a queenless hive shows recovery, and acceptance can fail.
- [ ] Mite load entering winter contributes to expected loss.
- [ ] Survivors appear in spring with honey and contract consequences.

## Core dependencies (out of scope)

- The calibrated winter-survivor curve, ration penalty, feed ticks, queen failure fields and mite carryover are engine-owned (`calibrated-livestock.ts:375-470`, `bees.ts:1446-1640`).
- The day-60 penalty and the starvation debit belong to the apiary simulation (`bees-winter-storage.ts:59-87`).
- Honey grade and settlement remain engine authority (`apiary-quality.ts:128-396`).

## Progress (2026-12-13)

- **Ledger:** Partially supported - status: open.
- **Partial plan:** `_rerun/partials/partial_plan_of_attack-02-weather-water-environment.md`.
- **Delivered since the report:** regime-aware 7-day weather strip; band gauge; field environment board; storage threshold honesty; weather recap. These are area-level wave highlights from the partial plan, not a per-report re-verdict.
- **Still open:**
  - **No apiary desk.** The Farm Office registry has no apiary desk (`office-dialog.tsx:191-213`); hive records fall into the Animals kind regex (`animals-desk.tsx:45-48`) but get no live metrics because `record-context.ts:17-34` maps no apiary array.
  - **No prep checklist.** Stores, queen, mites and strength are all projected per colony (`observe-views.ts:3738-3794`) and none is grouped into four actionable rows.
  - **No feed gauge or day-60 marker.** The feed ETA exists as a number and an alert threshold (`bees.ts:935-945`), not as a gauge with days of cover or a checkpoint.
  - **No winter timeline.** The settlement happens on day 365 night (`bees.ts:1574-1582`) with no band from the autumn checkpoint to the first flight.
  - **The survivor curve is invisible.** The calibrated band (`CALIBRATED_APIARY.winterLossPct`, `calibrated-livestock.ts:383`) and the midpoint expectation (`apiaryWinterSurvivors`, `calibrated-livestock.ts:405-412`) never reach the player, so the loss reads as random.
  - **Losses are not explained by cause.** The settlement rolls per colony but the notice reports only a count (`bees.ts:1624-1636`); no row says starvation, queenless, mites or unknown.
  - **No queen card.** Acceptance can fail (`bees.ts:1168-1190`) and recovery has a rate (`apiary.json:27`), but the player sees only a queenless alert.
  - **Mite carryover has no readout.** The band exists in `winterRisk` (`bees.ts:357-370`) and in the loss formula (`calibrated-livestock.ts:466-468`) with no explanation of its contribution.
  - **The AI trace maps bees to `other`.** `domainOfTool` has no `manage_bees` prefix (`decision-trace.ts:24-93`), so the winter calls cannot be grouped.
- **Verification:** Wave audit 2026-12-13; no source spot-check in this pass.
