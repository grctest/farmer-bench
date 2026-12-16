# Winter colony survival - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/environmental-prompts/37-winter-colony-survival-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Apiary desk exposes winter risk, feed days, syrup reserve, winter feed deficit, queen and mite readings per hive, and the engine settles a calibrated winter loss with a count-only notice, but there is no winter prep checklist, feed gauge with a day-60 checkpoint, winter timeline, queen card, mite-carryover readout or spring emergence report, and the survivor expectation never reaches the player.

<!-- test-run-evidence:start -->
## Test run evidence

> 2026-12-16 · `ux_playwright/specs/environmental-prompts/37-winter-colony-survival-farmer.e2e.ts` · 14 expected · 0 unexpected · 0 flaky · 263 s · seed per test, Guided Farm, slot 1

| Test | Outcome | Evidence |
|---|---|---|
| the Guided Farm reads as plain language, with no JSON or tool names | verified | passed end to end; probe annotation: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS |
| an expensive or irreversible action shows a preview before it is confirmed | verified | passed end to end |
| a turn result is visible in the farm journal and can be inspected | verified | passed end to end |
| The prep checklist shows stores, queen, mites and strength per hive | gap holds | gap: there is no Winter prep checklist; a hive detail publishes queen, mite and winter-feed facts but no four-row checklist with a status, reason and action per row - F37-02 also makes winterRisk ignore queen status, withdrawal and the loss fraction [assertion: Error: expect(locator).toBeVisible() failed] |
| The feed gauge shows days of cover and the day-60 checkpoint before it arrives | gap holds | gap: no feed gauge or day-60 checkpoint exists; a hive can report "Feed lasts N days" but nothing marks the day-60 ration penalty or warns before it, and F37-01 pits the live 15 kg ration target against the calibrated 60 lb (27.2 kg) reserve [assertion: Error: expect(locator).toBeVisible() failed] |
| Running out of feed weakens or kills colonies, and the cause is recorded | gap holds | gap: no colony loss by starvation is reported or attributed; the hive card shows a winter feed deficit but no loss event, cause or timeline entry - results stage 3 confirms starvation does debit health and population, and F37-04 starts it on the very day the reserve is exactly consumed [assertion: Error: expect(locator).toBeVisible() failed] |
| Requeening a queenless hive shows recovery, and acceptance can fail | gap holds | gap: there is no requeen form and no acceptance estimate or rejection state; the queen fact is a read-only status word - results stage 4 has 7.5%/week queenless loss, 25-day recovery and a real acceptance failure engine-side, none of it shown [assertion: Error: expect(locator).toBeVisible() failed] |
| Mite load entering winter contributes to expected loss | gap holds | gap: mite load and winter risk are separate facts with no contribution line; nothing says how many expected losses come from Varroa carryover - results stage 5 has the roll add 0.25 * miteShare, pushing a colony from a 30% to a 55%+ loss chance, but F37-02 keeps winterLossFraction unpublished [assertion: Error: expect(locator).toBeVisible() failed] |
| Survivors appear in spring with honey and contract consequences | gap holds | gap: there is no spring emergence report connecting survivors to honey flow or pollination contracts; results stage 6 confirms survivors do keep earning from day 60 and do serve contracts engine-side, but springSurvivors is never rendered and F37-02 keeps its farm-wide marker a dead branch [assertion: Error: expect(locator).toBeVisible() failed] |
| No raw tool name, JSON or hive id appears on a player surface; the feed dialog shows… | gap holds | gap: the hive card and detail print the raw colonyId in monospace, and there is no feed dialog showing cost, days of cover after or an acceptance estimate with a receipt; F37-01 also leaves the feed basis (15 kg versus the calibrated 27.2 kg) unpublished [assertion: Error: expect(locator).toBeVisible() failed] |
| Feed amount is bounded in kg with a unit chip and a default, and a missing stores… | gap holds | gap: no feed amount control exists, and an absent stores value is omitted rather than printed as "not measured"; F37-05 also lets beeFeedTicksRemaining return Infinity, which is not JSON-safe [assertion: Error: expect(locator).toBeVisible() failed] |
| The queen picker disables queenright hives with a visible reason rather than hiding them | gap holds | gap: there is no queen picker at all; the queen status is a read-only word on the hive card, and F37-02 shows that word is not even part of the winter-risk band [assertion: Error: expect(locator).toBeVisible() failed] |
| The prep checklist and feed dialog have no horizontal overflow at 360 px and pass axe… | gap holds | gap: neither the prep checklist nor a feed dialog exists; only the Apiary desk could be checked [assertion: Error: expect(locator).toBeVisible() failed] |
| An interaction test names the behaviour: feeding raises days of cover, and a failed… | gap holds | gap: there is no feed or requeen interaction; days of cover cannot be compared before and after, and no rejection reason returns to the hive card - F37-01 means the days-of-cover target itself is inconsistent with the calibrated reserve [assertion: Error: expect(locator).toBeVisible() failed] |

- **New truth** - Probe annotation on `the Guided Farm reads as plain language, with no JSON or tool names`: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS

<!-- test-run-evidence:end -->

## What the prompt asks for

- See the pre-winter state per hive: colony strength, feed stores in kg, queen status and mite load.
- Understand the survival curve as a calibrated estimate with uncertainty, never a promise.
- Prevent feed shortfall: the feed-tick countdown and the day-60 ration penalty visible before stores run out.
- Handle queen failure in plain language: queenless loss per week and requeening recovery days.
- Show Varroa carryover visibly raising expected winter loss.
- Connect to spring: surviving colonies drive honey flow and pollination contracts.
- Learn: the winter report explains each loss by cause.
- Guided Farm surfaces: the winter prep checklist, winter timeline card, feed store gauge, queen status chip and spring emergence report, with journal alerts at the autumn checkpoint, day 60 and the first spring flight.
- Manual: `get_apiary_quality`, `get_bee_treatment_guard`, and the `manage_bees` feed/requeen/treat forms with hive pickers.
- AI cockpit: the apiary job view with stores, queen, mite and survivor inputs, the winter deltas and rejected calls.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Pre-winter state per hive (strength, stores kg, queen, mites) | partial | partial | partial | `hiveFacts` shows health %, population, honey kg, mites · season ×, queen, feed lasts days, syrup reserve kg, winter feed deficit kg and winter risk (`src/_astro/src/components/game/apiary-desk.tsx:100-137`); the card repeats only health/pop/honey/forage/queen (`:238-252`) |
| Survival curve as an estimate with uncertainty | no | no | partial | Calibrated 25-35% band (`src/farmbench/engine/calibrated-livestock.ts:375-389`), midpoint `apiaryWinterSurvivors` (`:405-412`), modulated `winterLossFraction` (`:447-470`); only a settled count is announced (`src/farmbench/engine/bees.ts:1621-1636`) |
| Feed-tick countdown and day-60 penalty before shortfall | partial | partial | no | "Feed lasts N days" from `feedEtaTicks` (`apiary-desk.tsx:118-123`; `src/farmbench/engine/observe-views.ts:4405`); an alert fires under 56 ticks (`bees.ts:935-945`); the deficit is assessed only at day 365 and nectar-season start (`src/farmbench/engine/bees-winter-storage.ts:56-70`) |
| Queen failure: loss per week, recovery, acceptance | partial | partial | no | Queen fact (`apiary-desk.tsx:117`), queen need chip (`src/_astro/src/game/apiary-plan.ts:400-402`), queenless alert (`bees.ts:926-933`); catalog 7.5%/week and 25 recovery days (`src/farmbench/catalog/data/apiary/apiary.json:25-26`); acceptance can fail at checkpoints (`bees.ts:1160-1190`) |
| Varroa carryover raises expected loss | partial | partial | no | `winterRisk` band from feed, mites and survivors (`bees.ts:356-370`), chip (`apiary-desk.tsx:220-224`) and stat (`:885`); loss adds `0.25 * miteShare` (`calibrated-livestock.ts:466-468`); no contribution readout |
| Spring connection (survivors drive honey and contracts) | no | partial | no | `springSurvivors` is projected (`observe-views.ts:4438-4440`) and parsed (`apiary-plan.ts:319-321`) but never rendered; contracts read colony counts (`src/farmbench/tools/livestock/registry-apiary-contracts.ts:135-150`) |
| Winter report explaining each loss by cause | no | no | no | One notice states the count and expectation only (`bees.ts:1621-1636`); cause terms live inside `winterLossFraction` and are not published per colony |
| Screens: checklist, gauge, timeline, queen card, mite carryover, spring report | no | n/a | n/a | The Apiary desk tabs are Hives/Bloom/Forage/Pollination/Siting (`apiary-desk.tsx:32-40`); no winter surface exists |
| Empty state | partial | n/a | n/a | Only the hives empty state "No hives yet. Place a hive near bloom to start a forage record." (`apiary-desk.tsx:384-395`) |
| Manual tools with hive pickers | n/a | partial | n/a | `get_apiary_quality` (`src/farmbench/tools/registry/foundation.ts:186-193`), `get_bee_treatment_guard` (`src/farmbench/tools/livestock/bees.ts:18-100`); `manage_bees` dispatches feed/requeen/treat (`src/farmbench/tools/livestock/registry-livestock-bees.ts:208-216`); `colonyId` is free text with a hint (`src/_astro/src/game/action-fields.ts:840-847`) |
| AI cockpit apiary job view with inputs, deltas, rejected calls | n/a | n/a | partial | `domainOfTool` maps no `manage_bees` prefix (`src/_astro/src/game/decision-trace.ts:6-101`), so calls group under `other`; the transcript lists entries (`src/_astro/src/islands/RunDetail.tsx:580`, `:646-653`) |

Legend: yes = dedicated player-facing surface; partial = reachable through a generic form, list or log; no = absent.

## Gaps

- **No winter grouping.** The facts that decide survival are scattered across one fact grid (`apiary-desk.tsx:95-195`); stores, queen, mites and strength are never four actionable rows with a status and a primary action.
- **The survivor curve is invisible.** The calibrated band and midpoint (`calibrated-livestock.ts:375-389`, `:405-412`) never reach the UI, so the winter draw reads as weather rather than a predictable, improvable risk.
- **No feed gauge or day-60 marker.** The feed ETA is a number and an alert (`bees.ts:935-945`); the ration deficit is settled at season boundaries (`bees-winter-storage.ts:56-70`) and the client shows neither the daily draw nor days of cover.
- **Losses are not explained by cause.** The settlement rolls per colony (`bees.ts:1578-1594`) and posts one count notice (`:1621-1636`); no row says starvation, queenless, mites or unknown.
- **Queen risk is a chip, not a card.** Requeen recovery and the queenless loss rate are catalog constants (`apiary.json:25-26`) and a failed acceptance is only visible as the colony returning to `queenless`.
- **Mite carryover has no readout.** The band is in `winterRisk` (`bees.ts:356-370`) and the weight in `calibrated-livestock.ts:466-468`, but nothing explains the contribution.
- **Mite dynamics are parsed then dropped.** `predictedThresholdDay`, `withdrawalUntilTick` and `accumulatedMiteGrowth` (`apiary-plan.ts:204-217`) feed no panel; only `treatmentWindowOpen` becomes a need chip (`:387-389`).
- **Spring survivors are parsed then dropped.** `springSurvivors` (`apiary-plan.ts:319-321`) is never rendered, so the spring emergence moment is silent.
- **No winter timeline.** Settlement is one night (`bees.ts:1578-1582`) with no band from the autumn checkpoint to the first flight, no checkpoint pins and no loss events.
- **The colony input is free text.** The guided `manage_bees` form asks for a colony id with a hint (`action-fields.ts:840-847`) instead of a picker of hives with strength and queen state.
- **The bee action list is narrower than the tool.** The guided select offers 13 actions (`action-fields.ts:245-259`) while the tool also accepts `water`, `reposition`, `dispose_colony`, `sell_hive`, `plan_move` and storage actions (`registry-livestock-bees.ts:208-260`); there is no merge action at all.
- **AI trace groups apiary calls as `other`.** `decision-trace.ts` has no `manage_bees` mapping (`:95-101`), so a rejected winter feed cannot be read as an apiary decision.
- **No apiary block in the season recap.** The recap folds the terminal apiary value into "Herd value" (`src/_astro/src/game/season-recap.ts:161-167`) and never reports survivors or losses.

## Proposed UX

- **Apiary desk > Winter tab** (a sixth tab with a seasonal dot from the calendar). One screen, three bands: Prepare, Ride it out, Emerge.
- **Winter prep checklist.** Four rows - Stores, Queen, Mites, Strength - each with a status word (`ok` / `watch` / `act`), the value in its unit, a one-line reason and one primary action (`Feed`, `Requeen`, `Treat`, `Merge` when supported). The worst row sorts first; the header counts "2 need attention".
- **Feed gauge.** Stores kg (honey + syrup), the daily ration in kg/day labelled estimate, days of cover, and the target line; a 14-day warning band and the day-60 checkpoint marked on the timeline. A missing stores reading shows "not measured" with a Sample action, never 0 kg.
- **Winter timeline.** A horizontal band from the autumn checkpoint (day 365) to the first nectar day, with the day-60 line, loss events as labelled pins and the spring date; text milestones beside the bar.
- **Queen card.** Queen chip, `queenless loss ~7.5% of the colony per week` (catalog-sourced), `recovery 25 days after requeening`, and the acceptance result when it posts; a failed requeen offers Requeen again or Merge.
- **Mite carryover readout.** Mite load entering winter, the winter-risk band, and the expected-loss contribution as a range labelled "estimate", with Treat or Accept.
- **Spring emergence report.** Survivors, losses by cause (starvation / queenless / mites / unknown) once published, the expectation beside the actual, and a split planner for ready colonies.
- **Primary flow.** (1) The autumn alert opens the Winter tab. (2) The player fixes the worst checklist row with the deal in the dialog. (3) The timeline advances and each event posts to the journal. (4) The spring report reconciles estimate and actual. (5) Survivors show their first flow and the contracts they can serve.
- **Empty state.** "No colonies yet. Establish a hive before the first winter." with an Establish action.

## Data and server needs

- Type the apiary desk slice - it is still `readonly apiary?: unknown` (`src/_elysia/app/src/protocol.ts:2359`) - from `ApiaryObservation` (`src/farmbench/engine/observe.ts:1680-1746`), so the desk stops reading loose records in `apiary-plan.ts:230-340`.
- Publish the survivor expectation and band per hive count (`apiaryWinterSurvivors`, `CALIBRATED_APIARY.winterLossPct`) with the factors applied, labelled advisory.
- Publish a per-colony loss cause at settlement; today only a count is announced (`bees.ts:1621-1636`).
- Publish the day-60 checkpoint (day and date) or state plainly that the day-60 penalty is not modelled and show the settled deficit and starvation ticks instead (`bees-winter-storage.ts:72-88`).
- Expose queen acceptance outcome, recovery end tick and the queenless weekly loss from the catalog (`apiary.json:24-27`).
- Add a colony picker to `manage_bees` inputs, sourced from the apiary desk rows, and a winter preview: stores after feeding, days of cover before and after (`action-fields.ts:840-847`).
- Extend the guided `beeAction` options to the actions the tool accepts (`action-fields.ts:245-259` vs `registry-livestock-bees.ts:208-260`).
- Map `manage_bees`, `get_apiary_quality` and `get_bee_treatment_guard` to an apiary domain in the AI trace (`decision-trace.ts:6-101`).
- Add an apiary block to the season recap input instead of folding it into herd value (`season-recap.ts:161-167`).

## Accessibility

- The winter timeline is text milestones plus a bar, never only a bar; day 60 reads "day 60 · <date>".
- Stores in kg, temperature in °C and money with currency, all `tabular-nums` (`apiary-desk.tsx:84-90` already uses the pattern).
- Surviving and lost colonies carry words and icons, not colour alone; the risk chip keeps its word (`winter high`, `winter medium`, `winter low`, `apiary-desk.tsx:220-224`).
- Reduced motion: no falling-snow animation by default; timeline updates are static and the gauge snaps to its final value.
- Keyboard path: Winter tab -> checklist row -> action dialog -> confirm -> receipt -> back to the row with focus restored; Escape closes with a discard guard when the feed amount changed.
- At 360 px the checklist stacks to one column with no horizontal overflow and each action is at least 44 px tall; the timeline's text milestones match its pins for screen readers.
- The feed gauge's `aria-valuetext` names days of cover and the unit, not only a percentage.

## Player mental model and learnability

- **Prerequisites:** bees cluster in winter, eat stored honey, need a queen, and mites feed on bees; a warmer spring follows the cold.
- **Likely misconception:** "Bees hibernate, so winter needs nothing." The four-row checklist exists to show that stores, queen, mites and strength decide survival.
- **First success:** bring one colony through the winter and watch it fly on the first warm day.
- **Teaching order:** stores -> days of cover -> day-60 risk -> queen -> mites -> spring build.
- **Safe practice:** Practice mode with a mild winter and a starter colony; feeding and requeening are reversible, and a failed requeen returns the card with its reason.

## Usability risks

- **Trust risk: the survivor curve reads as a guarantee** - prevention: show it as a range with "calibrated estimate" and the factors applied; recovery: the spring report compares estimate and actual.
- **Starvation is mistaken for weather** - prevention: each loss names its cause; recovery: the report links to the stores row.
- **Requeening a hive with a healthy queen** - prevention: the queen chip shows status and the confirm explains that a laying queen makes requeening a no-op; recovery: the card says no change was made.
- **The day-60 checkpoint arrives unseen** - prevention: mark it on the timeline and warn 14 days ahead; recovery: the gauge explains the settled deficit.
- **A hive with no stores reading is treated as zero stores** - prevention: the gauge says "not measured" and suppresses the low-stores alarm; recovery: a Sample action from the hive card.
- **The requeen dialog traps the player on a failed acceptance** - prevention: keep Escape and a Back-to-hives button with focus return; recovery: offer Requeen again or Merge.

## Emotional experience and pacing

- **Before:** a productive urgency in autumn, with the checklist counting down.
- **During:** quiet monitoring; the timeline events are the spikes.
- **After:** pride at the first flights, and a grave, clear-eyed acceptance of losses.
- **Peak and ending:** the peak is the first flight after winter; the ending is the spring report. Remove: mystery about why a colony died.

## Juice and feedback moments

- **First hard frost** (level 2): the apiary header cools one shade and the timeline advances a day; reduced motion: static header; sound: a low wind, opt-in.
- **First spring flight** (level 3, milestone): the hive entrance warms and the first bee dots leave; reduced motion: a static "flying" badge; sound: one bee hum, opt-in.
- **Winter report** (level 2): survivor rows settle in order with their causes and the estimate comparison; reduced motion: final rows; sound: none.

## Open questions

- Should winter run at real day speed or as a compressed timeline?
- How much of the survivor math should a student see versus feel?
- Is queen failure better taught by an early scripted event or left to chance?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The prep checklist shows stores, queen, mites and strength per hive.
- [ ] The feed gauge shows days of cover and the day-60 checkpoint before it arrives, or says the checkpoint is not modelled.
- [ ] Running out of feed weakens or kills colonies, and the cause is recorded.
- [ ] Requeening a queenless hive shows recovery, and acceptance can fail.
- [ ] Mite load entering winter contributes to expected loss, shown as an estimate.
- [ ] Survivors appear in spring with honey and contract consequences.
- [ ] No raw tool name, JSON or hive id appears on a player surface; the feed dialog shows cost, days of cover after and any acceptance estimate before commitment and ends in a receipt.
- [ ] Feed amount is bounded in kg with a unit chip and a default, and a missing stores reading reads "not measured", never 0 kg.
- [ ] The colony picker lists hives with strength and queen state, and disables queenright hives for Requeen with a visible reason rather than hiding them.
- [ ] The Winter tab and feed dialog have no horizontal overflow at 360 px and pass axe with no serious/critical violations.
- [ ] A test names the behaviour: feeding raises days of cover, and a failed requeen returns the player to the hive card with its reason.

## Core dependencies (out of scope)

- The calibrated winter-survivor curve, ration penalty, feed ticks, queen failure fields and mite carryover are engine-owned (`calibrated-livestock.ts:375-470`; `bees.ts:1140-1637`).
- Per-colony loss causes, a day-60 checkpoint and a spring survivor report are engine publication; the UI cannot infer them from a count.
- Queen acceptance probability and requeening recovery remain engine/catalog authority (`apiary.json:24-27`; `bees.ts:1160-1190`).
- A merge verb does not exist in the tool registry today; it is engine work before any Merge button can be honest.
- Honey grade and settlement remain engine authority (`apiary-quality.ts:128-180`).
