# Compost windrow - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/manure-04-compost-windrow.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported. Windrow cards now render with a stage badge, temperature, feedstock, days since the last turn and a prefilled Turn button, but the yard of twelve slots, the cure clock with a projected ready date, the apply flow, the stop action and the cure-complete inbox card are still absent, so the build-turn-cure-apply loop cannot be completed from the card.

## What the prompt asks for

- Composting as a process, not a button: build, turn three times, cure sixty days, then apply.
- The payoff shown: roughly half the raw mass becomes finished compost and the field nutrients it credits.
- The trade-off taught between quick raw spreading and slow, higher-value compost.
- Up to twelve windrows managed as a small yard, each with its own stage and clock.
- Labour visible: turns and hauling are work orders even when the wage is small.
- The same setback and winter gates on the final application as any manure.
- Yard grid, windrow detail, apply dialog, cure-complete inbox card and an empty state.
- Warnings for turn overdue, cure interrupted, yard full, setback breach and winter closure.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Build a windrow from stored mass with finished-mass and days-to-ready preview | partial | partial | partial | `manage_manure action:pile` (`src/farmbench/tools/registry/manure-storage.ts:216-241`); no Build control on the desk, only the generic quick action (`src/_astro/src/components/game/manure-desk.tsx:252-261`, `517-538`) |
| Yard of up to twelve windrows with stage chips, ring, days remaining and finished kg | partial | no | no | cards exist but no slots, ring, days remaining or finished estimate (`src/_astro/src/components/game/manure-desk.tsx:296-357`; `src/_astro/src/game/manure-plan.ts:154-214`); cap is engine-only (`src/farmbench/engine/manure-storage.ts:111`) |
| Turn when prompted, three turns, cure clock | partial | partial | partial | Turn button only while due, prefilled (`src/_astro/src/components/game/manure-desk.tsx:337-353`); `windrowId` is free text in the form (`src/farmbench/tools/registry/manure-storage.ts:242-257`); no ring and no next-turn countdown (the badge shows only `turn N/3`) |
| Cure sixty days and show days remaining or a ready date | no | no | no | stage stops at `curing` with no age read (`src/_astro/src/game/manure-plan.ts:206-210`); engine cures at build age 60 with three turns (`src/farmbench/engine/manure-storage.ts:645-650`) |
| Apply finished compost with field picker, gates, rate cap, nutrient preview and cost | partial | partial | partial | only `manage_manure action:apply` in the generic form (`src/farmbench/tools/registry/manure-storage.ts:258-279`); engine gates (`src/farmbench/engine/manure-storage.ts:1005-1096`); no compost apply dialog |
| Stop a windrow and explain the mass | no | no | no | no stop case in the tool switch (`src/farmbench/tools/registry/manure-storage.ts:98-282`) |
| Warnings: turn overdue, yard full, gates, winter | partial | partial | partial | engine emits `turn_due` and `cured` (`src/farmbench/engine/manure-storage.ts:1244-1266`); alerts render as text rows (`src/_astro/src/components/game/journal-panel.tsx:376-424`); no yard-full or cure-paused warning |
| Inbox card when curing completes | no | no | no | inbox entries are per tool result only (`src/_elysia/app/src/sessions/manager.ts:168-193`, `869-893`) |
| Empty state for no windrows | no | n/a | n/a | cards block renders nothing (`src/_astro/src/components/game/manure-desk.tsx:296`); the only empty copy is "No manure or nutrient records match" (`manure-desk.tsx:383-386`) |
| Mass and nutrient credit recorded after apply | partial | partial | partial | engine returns nutrients, efficiency, finished and lost kg (`src/farmbench/engine/manure-storage.ts:1143-1150`) but the registry keeps only `id` (`src/farmbench/tools/registry/manure-storage.ts:269-273`) |
| Windrow detail (turns done, cure days, estimate) | no | partial | partial | no detail panel; the records dialog lists windrow ids only (`src/_astro/src/components/game/records-dialog.tsx:76-99`) and the status read exposes five fields (`src/farmbench/tools/registry/manure-storage.ts:154-162`); the desk list excludes `windrow` because `MANURE_KIND` has no windrow term (`src/_astro/src/components/game/manure-desk.tsx:22-23`, `201-208`) |
| Labour visible for turns and cure | no | partial | partial | turn returns `ownerHoursCharged` (`src/farmbench/tools/registry/manure-storage.ts:251-254`); cure labour is charged silently in the Night sweep (`src/farmbench/engine/manure-storage.ts:652-667`); cards read no `labourHours` |

Legend: `yes` = shipped and legible in that mode; `partial` = data or a control exists but the player cannot see or complete the loop; `no` = nothing in that mode; `n/a` = the mode has no surface for it.

## Gaps

- **No cure clock or ready date.** `WindrowCard` reads no build day and no cure age (`src/_astro/src/game/manure-plan.ts:184-196`), so a `curing` card shows only the word "curing" (`src/_astro/src/components/game/manure-desk.tsx:311-315`) even though the engine's cure is 60 days from build with three turns (`src/farmbench/engine/manure-storage.ts:645-650`). `COMPOST_CURE_DAYS` (60) is not mirrored in `manure-plan.ts`, only turns and the interval (`manure-plan.ts:166-169`).
- **Days since turn is year-blind.** The card computes `today - lastTurnDay` (`src/_astro/src/game/manure-plan.ts:186-189`) from `session.day` alone (`src/_astro/src/components/game/manure-desk.tsx:204`), while `session.yearIndex` is a separate field (`src/_elysia/app/src/protocol.ts:587-588`). Across a year boundary it clamps to 0, hides the Turn button, and disagrees with the ordinal-based engine alert (`src/farmbench/engine/manure-storage.ts:949-953`, `1244-1256`).
- **The turn-due sentence lies about the number.** It always says "7 days since the last turn" whenever `turnDue`, even when `daysSinceTurn` is 12 or undefined (`src/_astro/src/components/game/manure-desk.tsx:331-336`).
- **No next-turn countdown.** When the interval has not elapsed the card shows "3 d since turn" but never "next turn in 4 days" or why the button is absent (`manure-desk.tsx:323-336`).
- **A Ready card is a dead end.** The badge says "ready to apply" but the card has no Apply control (`manure-desk.tsx:302-316`); application is buried in the generic quick action list.
- **No yard occupancy or Build affordance.** Nothing shows `N of 12` slots or a full-yard state; the cap is only enforced by `RECORD_CAP_EXCEEDED` (`src/farmbench/engine/manure-storage.ts:883-885`), whose code is not in the copy table (`src/_astro/src/game/language.ts:3-42`).
- **No apply dialog with gates.** The generic form shows no setback, winter status, rate cap or nutrient preview; the spread wizard is hard-wired to `apply_manure` and never mentions compost (`src/_astro/src/components/game/manure-spread-wizard.tsx:59`, `98-110`).
- **The compost summary line is still dead.** `compostStatus` needs a record kind matching `/compost/i` (`src/_astro/src/game/manure-plan.ts:126-152`), but the walk names windrows `windrow` and facilities `facility` (`src/_elysia/app/src/sessions/records.ts:78-90`), so the line at `manure-desk.tsx:289-295` never renders.
- **Compost-specific error codes are missing from the copy table.** `NOT_READY`, `ALREADY_CONTAINED`, `RECORD_CAP_EXCEEDED`, `PREREQUISITE` and `OWNER_HOURS_EXCEEDED` fall through to the auto-humanised code (`src/_astro/src/game/language.ts:3-42`, `44-50`).
- **No cure-complete inbox card.** The cured alert is a plain text row (`src/_astro/src/components/game/journal-panel.tsx:376-424`); inbox entries only exist for tool results (`src/_elysia/app/src/sessions/manager.ts:168-193`).
- **AI cockpit files compost under "other".** `domainOfTool('manage_manure')` matches no exact domain or prefix and returns `other` (`src/_astro/src/game/decision-trace.ts:3-18`, `20-83`, `85-94`).
- **AI status drops the schedule.** The status read publishes only `id`, feedstock, turn count, temperature and cured (`src/farmbench/tools/registry/manure-storage.ts:154-162`); `lastTurnDay`, stage, cure days and finished kg never reach the cockpit.
- **The tutorial never teaches compost.** Objectives are plant, tend, harvest, sell and day 7 (`src/_astro/src/game/tutorial.ts:70-107`); the glossary entry is the only teaching (`src/_astro/src/game/glossary.ts:414-420`).
- **Cured timestamps are truncated by the record projection.** `fieldsOf` keeps 14 fields (`src/_elysia/app/src/sessions/records.ts:137`, `161-177`); a cured windrow has 16 keys, so `curedOnYearIndex` and `curedOnDay` (`src/farmbench/engine/manure-storage.ts:145-146`, `672-673`) are dropped and a "ready since" line has no data.

## Proposed UX

- **Compost yard block** at the top of the Manure desk: a header with `3 / 12 windrows · 1 ready · 2 curing`, a Build button disabled with a reason when the yard is full or feedstock is short, and cards grouped by stage once more than six exist.
- **Card anatomy:** stage chip in words (`Building`, `Turning 2 of 3`, `Curing 18 / 60 d`, `Ready`), a progress ring paired with text, temperature, feedstock kg, finished-kg estimate marked `estimate` until Ready, days to the next allowed turn, and the projected ready day computed from build day plus 60.
- **Turn control:** one primary `Turn windrow` button when due; when not due, a disabled button whose label is the countdown ("Turn in 4 days"), not a hidden button.
- **Apply from the card:** a Ready card opens a compost apply dialog with field picker, setback checklist (ok / warn / unknown), winter assessment, rate cap, nutrient preview marked estimate, efficacy estimate and cost; confirm stays enabled only if the engine truly blocks, otherwise it warns with the predicted penalty.
- **Windrow detail drawer:** built day, each turn with its day, cure start and projected end, finished and lost kg, labour hours booked, and `Stop` once the engine has a mass disposition.
- **Cure-complete inbox card:** "Windrow 4 finished curing - ready to apply." with `Apply` and `View windrow`, plus a plan-queue pin for a due turn.
- **Empty state:** "No windrows yet. Build one from stored manure to start composting." with `Build windrow`.
- Primary flow: notice stored manure and an open slot -> Build with feedstock kg and the finished-mass estimate -> card appears as Building -> turn when the countdown reaches zero -> cure counter runs -> Ready -> apply with gates -> the card empties and the field card rises.

## Data and server needs

- A `ManureDeskView.windrows[]` projection with `id`, `facilityId`, `stage`, `turnCount`, `turnsRequired`, `nextTurnDay`, `daysSinceTurn`, `builtDay`, `cureDaysElapsed`, `cureDaysRequired`, `projectedReadyDay`, `finishedKgEstimate`, `lostKg`, `labourHours`, `temperatureC`, `cured`, `curedOnDay` and `enablingTool`.
- Yard capacity (`12`) and a `yardFull` flag so Build can be disabled with a reason.
- Export the seven-day turn interval from the engine: it is a literal in `turnCompost` and in the alert (`src/farmbench/engine/manure-storage.ts:951`, `1256`), while the UI mirrors its own constant (`src/_astro/src/game/manure-plan.ts:169`).
- Return the apply result's `nutrients`, `efficacyFactor`, `finishedKg` and `lostKg` through the registry instead of only `id` (`src/farmbench/tools/registry/manure-storage.ts:269-273` vs `src/farmbench/engine/manure-storage.ts:1143-1150`).
- Add `lastTurnDay`, `stage`, cure days and finished kg to the status read (`src/farmbench/tools/registry/manure-storage.ts:154-162`).
- Map `manage_manure` to the manure domain in the decision trace (`src/_astro/src/game/decision-trace.ts:3-94`).
- A `stop` action with an explicit mass disposition (returned to storage or lost with a note), a turn cap at `COMPOST_TURNS_REQUIRED`, and a cure clock whose semantics are settled before the UI promises "cure paused".

## Accessibility

- Stage chips are already words, not colours (`src/_astro/src/components/game/manure-desk.tsx:302-316`); the card must keep that when a ring is added, with the ring text as the accessible name.
- Each card is a plain `div` with a mono id and a button (`manure-desk.tsx:298-354`); give it a heading or `aria-label` including stage and id, and make the grid a list with one focus stop per card.
- Within a card, temperature is the only `tabular-nums` value (`manure-desk.tsx:317-321`); apply tabular figures and thousands separators to feedstock kg, finished kg and day counters.
- Announce stage changes and cure completion with `aria-live="polite"` on the yard, never assertively for routine turns.
- Reduced motion: no steam or ring animation is required for meaning; the chip, counters and inbox card update statically.
- The Turn dialog inherits the focus trap of `ActionDialog` (`src/_astro/src/components/game/action-dialog.tsx:64`); keep the windrow id visible in the dialog title so focus return is unambiguous.

## Player mental model and learnability

- **Prerequisites:** the student has hauled manure once and knows compost is a slow, processed form of it; the glossary is the only current explanation (`src/_astro/src/game/glossary.ts:414-420`).
- **Likely misconception:** turning is optional maintenance. The card should show three required turns and a cure age, so the sequence is visibly the process; today the badge only says `turn 1/3` while the cure counter is invisible.
- **First success:** build one windrow, turn it once, and see the chip move from `Building` to `Turning 1 of 3`; today no `Building` stage exists (`src/_astro/src/game/manure-plan.ts:206-210`) and no Build control sits next to the cards.
- **Teaching order:** build, turn three times, cure sixty days, apply, then juggling several windrows; the tutorial chain stops at plant-tend-harvest-sell (`src/_astro/src/game/tutorial.ts:70-107`).
- **Safe practice:** a stopped windrow explains what happens to the mass and the yard accepts only twelve; neither is visible in the UI today.

## Usability risks

- **Letting a windrow stall unnoticed** - prevention: the card shows the next-turn countdown and a `needs a turn` line; recovery: `Turn now` from the card. Today the button simply disappears between turns (`src/_astro/src/components/game/manure-desk.tsx:337-353`).
- **Overbuilding the yard** - prevention: show `12 of 12` slots and disable Build before the cap; recovery: `Apply or stop one`. Today the failure arrives as `RECORD_CAP_EXCEEDED` with generic copy.
- **Applying compost without checking the gates** - prevention: the compost apply dialog shows setbacks, winter status and rate cap like a manure spread; recovery: choose another field with the windrow kept. Today the generic form shows none of it.
- **Trusting a stale turn signal** - prevention: compute days since turn with the year ordinal, matching the engine alert; recovery: the card and alert never disagree across a year boundary. Today they can (`src/_astro/src/game/manure-plan.ts:186-189` vs `src/farmbench/engine/manure-storage.ts:1244-1256`).
- **Trusting the finished-mass estimate as final** - prevention: label the estimate until Ready; recovery: the apply receipt posts the actual credited nutrients. Today neither the estimate nor the credit is shown (`src/farmbench/tools/registry/manure-storage.ts:269-273`).

## Emotional experience and pacing

- **Before:** curiosity about turning waste into something the field wants; currently the only entry is a generic "Manage manure" form, so the curiosity has no home.
- **During:** a patient craft rhythm - turn, wait, turn, watch the cure counter. Today there is no counter and no beat, only a temperature and a days-since-turn figure.
- **After:** satisfaction when a Ready card empties into a field and the journal records the credit; today the Ready card does nothing and the receipt shows only an id.
- **Peak and ending:** applying the first finished compost is the peak; a full yard of Ready windrows is the ending. Neither moment is staged, and the `ready to apply` badge without an Apply action is the opposite of a peak.

## Juice and feedback moments

- **Turn** (level 1): the ring advances and the countdown resets, with the days-curing text refreshing; reduced motion: static text update; sound: pitchfork scrape, opt-in. Today the click only opens a form (`src/_astro/src/components/game/manure-desk.tsx:344-349`).
- **Cure complete** (level 2): the chip flips to Ready and the inbox card arrives; reduced motion: instant chip change; sound: soft chime, opt-in. Today only an alert row appears (`src/_astro/src/components/game/journal-panel.tsx:376-424`).
- **Apply finished compost** (level 2): the card empties and the field nutrient card fills; reduced motion: both update at once; sound: none. Today the receipt cannot show the nutrients (`src/farmbench/tools/registry/manure-storage.ts:269-273`).

## Open questions

- Twelve windrows: is that a comprehensible yard at a glance, or does it need grouping by stage once more than six are active?
- Should the cure clock run from build (as the engine does) or from the third turn (as the fantasy implies), and which one should the card teach?
- Does a turn reminder need to be automatic, or is a plan-queue pin enough?
- How should the game explain that compost is worth more per field than raw spreading without hiding the sixty-day time cost?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can build, turn, cure and apply a windrow without reading JSON or a tool name.
- [ ] The three turns and the cure days are visible and must complete before applying.
- [ ] The finished mass and nutrient credit are previewed and then posted.
- [ ] The yard is bounded and a full yard says so.
- [ ] Application obeys the same setbacks and winter gate as raw manure.
- [ ] A stopped or interrupted windrow is explained without losing the player's place.

## Core dependencies (out of scope)

- Turns required, cure days, finished share and the windrow cap are engine constants (`src/farmbench/engine/manure-storage.ts:101-111`).
- The cure clock runs from build day, not from the last turn (`manure-storage.ts:645-650`), so "the cure clock is paused" cannot be promised until the engine changes.
- `turnCompost` has no cap at three (`manure-storage.ts:955-958`); the UI's `0/3` is only true if the engine enforces it.
- Setback and winter breaches halve efficacy and record a violation rather than refusing the application (`manure-storage.ts:1057-1096`); the apply dialog must reflect the engine's actual block-versus-penalty policy.
- A stop-windrow action and its mass disposition do not exist yet (`src/farmbench/tools/registry/manure-storage.ts:98-282`).
- Whether turn and cure labour is charged and capacity-gated is engine behaviour (`manure-storage.ts:652-667`, `src/farmbench/tools/registry/manure-storage.ts:37-78`); the UI shows only the labour it is told about.

## Progress (2026-12-13)

- **Ledger:** Partially supported · open (`LEDGER.json`).
- **Delivered since the report** (relevant wave highlights, `_rerun/partials/partial_plan_of_attack-12-processing-manure-and-logistics.md`):
  - stable record kinds
- **Still open** (this report's own Gaps):
  - **No cure clock or ready date.** `WindrowCard` reads no build day and no cure age (`src/_astro/src/game/manure-plan.ts:184-196`), so a `curing` card shows only the word "curing" (`src/_astro/src/components/game/manure-desk.tsx:311-315`) even though the engine's cure is 60 days from build with three turns (`src/farmbench/engine/manure-storage.ts:645-650`). `COMPOST_CURE_DAYS` (60) is not mirrored in `manure-plan.ts`, only turns and the interval (`manure-plan.ts:166-169`). - still open
  - **Days since turn is year-blind.** The card computes `today - lastTurnDay` (`src/_astro/src/game/manure-plan.ts:186-189`) from `session.day` alone (`src/_astro/src/components/game/manure-desk.tsx:204`), while `session.yearIndex` is a separate field (`src/_elysia/app/src/protocol.ts:587-588`). Across a year boundary it clamps to 0, hides the Turn button, and disagrees with the ordinal-based engine alert (`src/farmbench/engine/manure-storage.ts:949-953`, `1244-1256`). - still open
  - **The turn-due sentence lies about the number.** It always says "7 days since the last turn" whenever `turnDue`, even when `daysSinceTurn` is 12 or undefined (`src/_astro/src/components/game/manure-desk.tsx:331-336`). - still open
  - **No next-turn countdown.** When the interval has not elapsed the card shows "3 d since turn" but never "next turn in 4 days" or why the button is absent (`manure-desk.tsx:323-336`). - still open
  - **A Ready card is a dead end.** The badge says "ready to apply" but the card has no Apply control (`manure-desk.tsx:302-316`); application is buried in the generic quick action list. - still open
  - **No yard occupancy or Build affordance.** Nothing shows `N of 12` slots or a full-yard state; the cap is only enforced by `RECORD_CAP_EXCEEDED` (`src/farmbench/engine/manure-storage.ts:883-885`), whose code is not in the copy table (`src/_astro/src/game/language.ts:3-42`). - still open
  - **No apply dialog with gates.** The generic form shows no setback, winter status, rate cap or nutrient preview; the spread wizard is hard-wired to `apply_manure` and never mentions compost (`src/_astro/src/components/game/manure-spread-wizard.tsx:59`, `98-110`). - still open
  - **The compost summary line is still dead.** `compostStatus` needs a record kind matching `/compost/i` (`src/_astro/src/game/manure-plan.ts:126-152`), but the walk names windrows `windrow` and facilities `facility` (`src/_elysia/app/src/sessions/records.ts:78-90`), so the line at `manure-desk.tsx:289-295` never renders. - _likely addressed - verify_ (wave: "stable record kinds")
  - **Compost-specific error codes are missing from the copy table.** `NOT_READY`, `ALREADY_CONTAINED`, `RECORD_CAP_EXCEEDED`, `PREREQUISITE` and `OWNER_HOURS_EXCEEDED` fall through to the auto-humanised code (`src/_astro/src/game/language.ts:3-42`, `44-50`). - still open
  - **No cure-complete inbox card.** The cured alert is a plain text row (`src/_astro/src/components/game/journal-panel.tsx:376-424`); inbox entries only exist for tool results (`src/_elysia/app/src/sessions/manager.ts:168-193`). - still open
  - **AI cockpit files compost under "other".** `domainOfTool('manage_manure')` matches no exact domain or prefix and returns `other` (`src/_astro/src/game/decision-trace.ts:3-18`, `20-83`, `85-94`). - still open
  - **AI status drops the schedule.** The status read publishes only `id`, feedstock, turn count, temperature and cured (`src/farmbench/tools/registry/manure-storage.ts:154-162`); `lastTurnDay`, stage, cure days and finished kg never reach the cockpit. - still open
  - **The tutorial never teaches compost.** Objectives are plant, tend, harvest, sell and day 7 (`src/_astro/src/game/tutorial.ts:70-107`); the glossary entry is the only teaching (`src/_astro/src/game/glossary.ts:414-420`). - still open
  - **Cured timestamps are truncated by the record projection.** `fieldsOf` keeps 14 fields (`src/_elysia/app/src/sessions/records.ts:137`, `161-177`); a cured windrow has 16 keys, so `curedOnYearIndex` and `curedOnDay` (`src/farmbench/engine/manure-storage.ts:145-146`, `672-673`) are dropped and a "ready since" line has no data. - still open
- **Verification:** 2026-12-13 wave audit; spot-checked in source: the Manure hub renders the storage/facility comparison from the view (`manure-desk.tsx:325-389`); the windrow cure clock, year-aware days-since-turn, Apply button and yard occupancy described in the gaps were not found addressed in `manure-plan.ts`.
