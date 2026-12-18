# Winter colony survival farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/environmental-prompts/37-winter-colony-survival-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported, strongest on the *pre-winter state* and weakest on the *winter story*. The Apiary desk publishes queen status, "Feed lasts N days", syrup reserve, "Winter feed deficit", "Winter risk" and a winter-high-risk counter, and `hiveNeeds` raises danger-needs for starvation, a non-queenright queen and exhausted feed (`src/_astro/src/components/game/apiary-desk.tsx:120-140`; `src/_astro/src/game/apiary-plan.ts:353-402`). What is missing is nearly all of the teaching structure: no four-row prep checklist, no feed gauge with the day-60 checkpoint, no winter timeline, no queen-loss/requeueen-recovery readout, no mite-carryover contribution, no spring emergence report with causes, and no in-dialog receipt for feed/requeen. The player can see that a hive is at risk; they cannot see the calendar or the reasons.

## What the prompt asks for

- Winter prep checklist: stores, queen, mites and strength per hive, each with status, reason and a primary action.
- Feed gauge with kg in stores, daily draw estimate, days of cover and a marked day-60 checkpoint.
- Winter timeline from autumn checkpoint to first flight with day-60 line, loss events and spring date.
- Queen card with status, queenless loss/week, requeening recovery days and acceptance estimate; queenright hives disabled with reason.
- Mite carryover readout with expected contribution to loss, labeled estimate.
- Spring emergence report listing survivors and losses by cause (starvation, queenless, mites, unknown) with a split planner.
- Feed/requeen/treat/merge dialogs with cost, days of cover, acceptance estimate and withdrawal; a bounded kg stepper and in-dialog receipt stage.
- "Not measured" rather than 0 kg for missing stores; Escape with discard guard and focus return.
- Journal alerts at the autumn checkpoint, day 60 and first spring flight.
- Accessible 360 px checklist/dialog, 44 px actions, axe-clean.

## Current UX support

Legend: yes = dedicated player-facing surface; partial = reachable through a generic card/form/list; no = absent.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Stores + feed days per hive | yes | partial | partial | "Feed lasts", syrup reserve and winter feed deficit fact rows (`src/_astro/src/components/game/apiary-desk.tsx:121-136`) |
| Queen status | yes | partial | partial | Queen fact and a danger need when not queenright (`apiary-desk.tsx:120`, `:395-397` in apiary-plan) |
| Mite load entering winter | partial | partial | no | Mite level + season factor fact, no carryover contribution (`apiary-desk.tsx:112-119`) |
| Strength / health | yes | partial | partial | Health and population facts, health-band needs (`apiary-desk.tsx:103-110`; `src/_astro/src/game/apiary-plan.ts:390-394`) |
| Four-row prep checklist | no | no | no | Facts are a 2–3 column grid, not a checklist with primary actions (`apiary-desk.tsx:78-96`) |
| Winter risk summary | yes | partial | partial | "Winter high risk" stat and risk chip (`apiary-desk.tsx:879-888`, `:223-227`) |
| Day-60 checkpoint + feed gauge | no | no | no | No day-60 concept; feed ETA is days only (`apiary-desk.tsx:121-126`) |
| Winter timeline | no | no | no | No timeline card (`apiary-desk.tsx:365-436`) |
| Requeueen with acceptance estimate | no | partial | no | Generic manage-bees action, no requeen dialog (`src/_astro/src/game/action-catalog.ts:1097-1103`) |
| Merge / treat with withdrawal | no | partial | no | Withdrawal need chip exists, no treat/merge dialog (`src/_astro/src/game/apiary-plan.ts:367-380`) |
| Spring emergence report / split planner | partial | no | no | `springSurvivors` and `splitReady`/`splitBlockers` parsed; split-ready chip only (`src/_astro/src/game/apiary-plan.ts:314-317`, `:301-304`; `apiary-desk.tsx:228`) |
| Losses by cause | no | partial | partial | Generic colony-distress copy, no cause list (`src/_astro/src/game/language.ts:491`) |
| In-dialog receipt stage | no | no | no | Generic action dialog acknowledgment only (`src/_astro/src/components/game/action-dialog.tsx:172-219`) |
| Missing stores "not measured" | partial | partial | no | Missing facts are omitted, not labeled (`apiary-desk.tsx:98-198`) |

## Gaps

- **No checklist.** The four survival levers are scattered fact rows, not a checklist with status/reason/action (`apiary-desk.tsx:78-96`, `:98-198`).
- **No day-60 or timeline.** Feed ETA is a day count with no checkpoint or winter band (`apiary-desk.tsx:121-126`).
- **No queen mechanics on screen.** Queen status is a string; no loss-per-week, recovery days or acceptance estimate (`apiary-desk.tsx:120`; `apiary-plan.ts:395-397`).
- **Mite carryover unquantified.** Season factor is a raw multiplier with no expected loss contribution (`apiary-desk.tsx:112-119`).
- **Spring report absent.** `springSurvivors` is parsed but not rendered; only a "split ready" chip appears (`apiary-plan.ts:314-317`; `apiary-desk.tsx:228`).
- **No cause-attributed losses.** Colony distress copy exists but no starvation/queenless/mites/unknown breakdown (`language.ts:491`).
- **No feed/requeen dialog or receipt.** One generic Manage bees action (`action-catalog.ts:1097-1103`; `action-fields.ts:415`) and a generic dialog (`action-dialog.tsx:172-219`).
- **AI trace has no apiary domain.** Winter apiary calls fall to `other` (`src/_astro/src/game/decision-trace.ts:5-103`).

## Proposed UX

- **Winter prep checklist** on the Apiary desk: four rows — stores, queen, mites, strength — each with a status word, the reason and a primary action (Feed / Requeen / Treat / Inspect). Reuse `StatusCard` and the existing need chips.
- **Feed gauge.** kg in stores, kg/day draw estimate, days of cover and the day-60 line marked on a winter timeline band; warn 14 days ahead. Show "not measured" rather than 0 kg when no reading exists.
- **Queen card.** Status, queenless loss/week, requeening recovery days and acceptance estimate as a range. The queen picker lists hives with strength and queen state, grouping queenright hives as disabled with "has a laying queen".
- **Mite carryover readout.** Mite load entering winter and its expected contribution to loss, labeled estimate; link to the existing mite need.
- **Winter timeline** with text milestones plus a bar, day-60 as "day 60" and a date, loss events and spring date.
- **Spring emergence report.** Survivors, losses by cause with links to the stores/queen/mite history, and a split planner using `splitReady`/`splitBlockers` already parsed.
- **Dialogs and receipts.** Reuse the **action dialog** with a bounded kg stepper (arrow keys), unit chip and default shortfall; Escape with a discard guard, focus returned to the checklist row. The same dialog shows a receipt stage: stores after, cost posted, acceptance/rejection with reason and next check date.
- **Journal alerts** at the autumn checkpoint, day 60 and first spring flight.
- **Empty state.** "No colonies yet. Establish a hive before the first winter."

## Data and server needs

- Typed apiary desk slice (`src/_elysia/app/src/protocol.ts:2742` types it `unknown`) with stores kg, daily draw estimate, day-60 checkpoint, queen state, mite carryover and strength.
- Requeen/treat preview: cost, acceptance estimate as a range, recovery days, withdrawal days and product.
- Spring report with survivors and losses by cause, and split candidates.
- A "not measured" state distinct from zero for stores.
- Redaction: treatment product ids and neighbour contacts stay behind the desk; show product name and withdrawal days.

## Accessibility

- Timeline is text milestones plus a bar; surviving/lost colonies labeled, not only colored; day 60 as "day 60" and a date.
- Stores kg, temperatures °C and money with tabular figures.
- Reduced motion: no falling-snow animation by default; timeline updates statically.
- Feed/requeen dialogs fully keyboard reachable: stepper arrow keys, Escape with discard guard, focus return to checklist row.
- 360 px stacked rows, no horizontal overflow, ≥44 px actions, labels match visible text, axe serious/critical clean.

## Player mental model and learnability

- **Prerequisites:** bees cluster in winter, eat stored honey and need a queen; mites feed on bees.
- **Likely misconception:** "bees hibernate, so winter needs nothing." The checklist shows the four things that decide survival.
- **First success:** bringing one colony through and watching it fly on the first warm day.
- **Teaching order:** stores → day-60 risk → queen → mites → spring build.
- **Safe practice:** Practice mode with a mild winter; feed/requeen reversible.

## Usability risks

- **Survivor curve read as guarantee** - prevention: range with calibrated label; recovery: spring report compares estimate and actual.
- **Starvation mistaken for weather** - prevention: each loss names cause; recovery: report links to stores chart.
- **Requeening a queenright hive** - prevention: queen chip shows status and confirm explains; recovery: card says no change made.
- **Day-60 arrives unseen** - prevention: marked on timeline and warned 14 days ahead.
- **No stores read as zero** - prevention: "not measured"; recovery: Sample action from hive card.
- **Dialog traps on failed acceptance** - prevention: rejection state keeps Escape and Back-to-hives with focus return; recovery: requeen again or merge.

## Emotional experience and pacing

- **Before:** productive urgency in autumn.
- **During:** quiet monitoring, spikes when a hive events.
- **After:** pride at spring flights; grave, clear-eyed acceptance of losses.
- **Peak and ending:** first flight after winter; the spring report. Remove mystery about why a colony died.

## Juice and feedback moments

- **First hard frost** (level 2): scene cools, timeline advances; reduced motion: static scene; sound: low wind, opt-in.
- **First spring flight** (level 3, milestone): entrance warms, first bee dots leave; reduced motion: static "flying" badge; sound: bee hum, opt-in.
- **Winter report** (level 2): survivor rows settle with causes; reduced motion: final rows; sound: none.

## Open questions

- Real day speed or compressed timeline for winter?
- How much survivor math should a student see versus feel?
- Scripted early queen failure or left to chance?

## Acceptance criteria

- [ ] A student can complete the core task without JSON or tool names.
- [ ] Every expensive/irreversible action has a preview and confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Checklist shows stores, queen, mites and strength per hive.
- [ ] Feed gauge shows days of cover and day-60 before it arrives.
- [ ] Running out of feed weakens/kills with cause recorded.
- [ ] Requeening shows recovery and acceptance can fail.
- [ ] Mite load contributes to expected loss; survivors appear in spring.
- [ ] Feed dialog shows deal before commitment and ends in a receipt.
- [ ] 360 px, no overflow, axe clean; a test names feeding/cover and failed requeen behaviour.

## Core dependencies (out of scope)

- Calibrated winter-survivor curve, ration penalty, feed ticks, queen failure fields and mite carryover are engine-owned.
- Day-60 penalty and starvation debit belong to the apiary simulation.
- Honey grade and settlement remain engine authority.
