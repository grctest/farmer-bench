# Neglect and omission clock - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/consequences/cross-system/02-neglect-and-omission-clock.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Guided Farm already puts due work, deadlines, care chips, withdrawal clocks, tank temperature, service hours and waste duties on screen, and the "Needs you" queue now carries overdue, paused, auto-cancel, priority-bump and machine-hold reasons for work orders. It still does not show a clock's last-done day, the next consequence in plain words, or the debt a single chore will leave behind, and there is no condition trend, owner chip on the board, or year-carry receipt for missed sessions.

## Since the last report

- **Fixed** - work-order rows in "Needs you" now name overdue days, paused days, auto-cancel countdown, priority bumps against the cap, machine hold and a closed resume window (`src/_astro/src/components/game/farm-desk.tsx:58-77`), and the queue no longer shows only a bare detail string for orders.
- **Fixed** - the care chip now renders the engine's `alternatives` ("or <tool>") beside the enabling tool (`src/_astro/src/components/game/animals-desk.tsx:2278-2282`), which the prior report listed as dropped.
- **Verified** - `blockedCapabilities` is still parsed and still never rendered (`src/_astro/src/game/herd-plan.ts:92,133`; only `alternatives` appears at `src/_astro/src/components/game/animals-desk.tsx:2278`).
- **Verified** - the queue is still capped at six visible rows with the rest folded into a `<details>` (`src/_astro/src/components/game/farm-desk.tsx:474-475,562-581`), and rows still have no last-done or next-consequence columns; overdue days appear only inside the work-order detail text (`src/_astro/src/components/game/farm-desk.tsx:58-77`).
- **Verified** - the condition read is still a band gauge, not a trend (`src/_astro/src/game/herd-plan.ts:599-639`; `src/_astro/src/components/game/animals-desk.tsx:668-693`).
- **Newly found** - the herd page now reads the engine's typed `withdrawalClocks` projection and names each treatment product with days left (`src/_astro/src/game/herd-plan.ts:1705-1727`; `src/_astro/src/components/game/animals-desk.tsx:963-976`), but still shows no earliest legal sale date.
- **Newly found** - the manure waste board explicitly prints "Days left and fine per day: not published for this notice" (`src/_astro/src/components/game/manure-desk.tsx:997`), so the compounding band is still a mystery exactly where a fine accrues.

## What the prompt asks for

- Every clock visible with last done, due, overdue and the next consequence: feed, water, bedding, vet, milking, service, calibration, harvest window, waste pickup and owner rest.
- Compounding made legible: the penalty grows per missed day and is shown as a bound, not a mystery.
- No catch-up illusion: one later chore or a double milking does not erase accumulated health, grade or debt penalty.
- A named deadline and enabling action while the player can still act, with the nearest irreversible deadline always visible.
- Exactly-once: repeating a chore or a fine never double-heals or double-charges.
- Carry across the year: ages, missed sessions, service hours and unpaid fines survive the rollover.
- Kind, not shaming: the board teaches a rhythm; it does not scold.
- A due board with one row per clock (entity chip, task, last done, due day, overdue days, next consequence), clock segments on each entity, reserve cover, milk tank card, service card, window countdown, fine ledger, owner chip and a teaching empty state.
- Confirmations that state the price, the clock reset and the penalty not erased, ending in an in-dialog receipt with "Do another".
- Units and bounds on every quantity, with an unscheduled clock saying "not scheduled", never 0 days.
- Keyboard-complete board-to-confirm flow, icon-plus-text clock state, reduced motion, and a 360 px board that keeps the nearest deadline visible.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Today/due board | partial | no | no | `src/_astro/src/components/game/farm-desk.tsx:45-181,463-583`; journal deadlines `src/_astro/src/components/game/journal-panel.tsx:800-898` |
| Nearest deadline always visible | yes | no | no | Header pin `src/_astro/src/islands/GameScreen.tsx:864-887`; `src/_astro/src/game/deadline-pin.ts:64-81` |
| Care strip per herd | partial | partial | no | `src/_astro/src/components/game/animals-desk.tsx:2243-2285`; projection `src/_astro/src/game/herd-plan.ts:78-138` |
| Milk tank / missed milkings | partial | partial | no | `src/_astro/src/components/game/animals-desk.tsx:1202-1253`; `src/_astro/src/components/game/dairy-desk.tsx:226-257` |
| Service / calibration | partial | partial | no | `src/_astro/src/components/game/equipment-desk.tsx:1612-1726` |
| Waste pickup and fine ledger | partial | no | no | `src/_astro/src/components/game/manure-desk.tsx:860-1017,1171-1232` |
| Owner wellbeing chip on the board | no | no | no | Owner card only `src/_astro/src/components/game/people-desk.tsx:707-780` |
| Compounding penalty as a bounded band | partial | no | no | Stocking `src/_astro/src/components/game/animals-desk.tsx:2547-2553`; fine/day unpublished `src/_astro/src/components/game/manure-desk.tsx:997` |
| "What this chore will not erase" | no | no | no | `src/_astro/src/components/game/animal-care-wizard.tsx:68-92`; `src/_astro/src/components/game/action-dialog.tsx:752-785` |
| Condition trend | no | no | no | Band gauge only `src/_astro/src/components/game/animals-desk.tsx:668-693` |
| Exactly-once chore/fine | partial | partial | no | `src/_astro/src/game/language.ts:391`; dedupe words `src/_astro/src/components/game/outcome-banner.tsx:353-362` |
| Year carry of clocks/debt | partial | no | no | Flattened card `src/_astro/src/components/game/finance-desk.tsx:1467-1569`; absolute due day `src/farmbench/engine/observe.ts:3794-3845` |
| Sleep/boundary receipt | yes | n/a | no | `src/_astro/src/components/game/day-clock.tsx:85-125,128-268` |

Legend: yes = present and usable; partial = exists but incomplete, ambiguous or unreachable; no = absent. Guided Farm = `/game`, Manual = `/play`, AI cockpit = `/ai`.

## Gaps

- The "Needs you" queue is a merged list of work orders, deadlines, alerts and notices (`src/_astro/src/components/game/farm-desk.tsx:45-181`), not one row per clock. A herd's feed, water, bedding and vet clocks appear as at most one care chip and one aggregated row.
- Rows carry no last-done day and no next-consequence sentence. Work orders get a due day (`src/_astro/src/components/game/farm-desk.tsx:83-85`); deadlines get "in Xd" plus amount (`:102-112`).
- The care chip shows the due task list and a due day (`src/_astro/src/components/game/animals-desk.tsx:2247-2252`) but not the next consequence; `blockedCapabilities` is never shown (`src/_astro/src/game/herd-plan.ts:133`).
- `HerdCareObservation` publishes due, dueDay, dueYearIndex, enablingTool, blockedCapabilities and alternatives (`src/farmbench/engine/observe.ts:1927-1946`) but no last-done or penalty band, so the UI cannot show "last fed day 210, due day 214, overdue 3".
- No clock states "not scheduled" in words. A clock with nothing due simply has no row; the journal only prints "date not published" when a deadline row already exists (`src/_astro/src/components/game/journal-panel.tsx:849-851`).
- The compounding band is mostly absent: stocking states condition pts/day and mortality per day with no cap (`src/_astro/src/components/game/animals-desk.tsx:2551`), while the waste notice says fine per day is not published (`src/_astro/src/components/game/manure-desk.tsx:997`). The engine has a per-tick liability cap (`src/farmbench/engine/waste-system.ts:256-352`) but the board does not show it.
- The care wizard preview lists herd facts and generic warnings ("Treatment starts a withdrawal window") but never says which penalty the chore leaves behind (`src/_astro/src/components/game/animal-care-wizard.tsx:68-92`; `src/_astro/src/game/season-plan.ts:301-320`). The action dialog's "The deal" block lists only cost lines (`src/_astro/src/components/game/action-dialog.tsx:752-785`).
- The receipt stage says "That is done: <code>" with flavor text (`src/_astro/src/components/game/action-dialog.tsx:1103-1108`) and offers "Do another" (`:1127-1131`), but it does not restate the clock reset or remaining debt.
- No condition trend exists; `herdConditionBand` returns one band and the gauge draws it (`src/_astro/src/game/herd-plan.ts:599-639`; `src/_astro/src/components/game/animals-desk.tsx:668-693`). "Watch the trend turn flat" cannot be taught.
- The owner chip is buried in the People desk (`src/_astro/src/components/game/people-desk.tsx:707-780`); the board never shows fatigue or slipping queued work, and `context.workers` is not surfaced on the Farm desk.
- Missed milkings appear as a count (`src/_astro/src/components/game/animals-desk.tsx:1206`) with no explanation that a double session cannot recover them, even though the engine caps the milk-loss factor at three missed sessions (`src/farmbench/engine/livestock-tick-helpers.ts:549`; `src/farmbench/engine/dairy-operations.ts:168`).
- Fines remain last-eight postings inside the manure desk (`src/_astro/src/components/game/manure-desk.tsx:896-913`); there is no farm-wide fine ledger with due event, day and cap.
- Exactly-once: `ALREADY_CARED` and `ALREADY_SETTLED` are mapped to plain text (`src/_astro/src/game/language.ts:391,419`), but the UI shows only "replayed from cache" (`src/_astro/src/components/game/outcome-banner.tsx:353-362`) with no original receipt.
- Year carry: the year-boundary panel flattens entries by value kind (`src/_astro/src/game/carryover-plan.ts:163-187`; `src/_astro/src/components/game/finance-desk.tsx:1481-1504`) and names no carried missed session or unpaid fine. Absolute run-day ordinals exist engine-side (`src/farmbench/engine/observe.ts:3794-3845`), so the data is there but the player view is not.
- A countdown shows only `daysUntil` (`src/_astro/src/components/game/journal-panel.tsx:840-847`; `src/_astro/src/game/deadline-pin.ts:37-53`), not the exact tick or phase that posts the fine - the prompt's trust risk.

## Proposed UX

- **Due board as a clock table:** one row per clock with Entity, Task, Last done, Due, Overdue, Next consequence, Action. Amber for due today, red for overdue, muted "not scheduled". Group by entity and rank by nearest irreversible deadline; keep the six-row cap only after grouping.
- **Deadline floor:** a sticky row at the top of the board and in the HUD pin with the exact posting phase ("posts at tonight's Night tick").
- **Clock strip on each entity:** labelled segments for feed, water, bedding, vet, milk, service and calibration, each with state words plus day counts.
- **Chore confirm sheet:** "Feed herd H-2 - $40, 2 h. Resets: feed clock to day 214. Does NOT erase: 3 days of condition loss, the $120 accrued fine." Then a receipt: "Clock reset to day 214 · condition penalty still -2 pts · fine $120 remains" with "Do another".
- **Penalty band:** "condition -2 pts/day, capped at -15" or "fine $30/day until the $300 cap" as a bounded estimate with the cap labelled, linked to the ledger rows.
- **Condition trend:** a small sparkline on the herd card with a band and the words "falling / flat / rising", so recovery is visible after care.
- **Owner chip on the board:** fatigue band, sleep debt and "queued work slipping", with a Rest verb opening the sleep dialog.
- **Milk card:** sessions due/done/missed, "a missed session stays missed", tank temperature against safe max, grade hold and dump notice.
- **Farm-wide fine ledger:** every accrued fine with due event, day, amount and cap, never one lump sum.
- **Year-boundary card:** carried ages, missed sessions, service hours and unpaid fines, each under its source entity, with the cap applied.
- **Empty state:** "Nothing is due yet. Clocks start when you own an animal, machine, field or contract."

## Data and server needs

- Per-clock last-done, due, overdue and next-consequence fields in `HerdCareObservation` (`src/farmbench/engine/observe.ts:1927-1946`), which already publishes dueDay/dueYearIndex but no last-done.
- A bounded penalty band per clock (per-day rate plus cap) from the engine, not a UI computation; the waste cap exists at `src/farmbench/engine/waste-system.ts:256-352` but is not projected per notice.
- Owner fatigue and slip risk in the top-level context, not only the People desk slice (`src/_astro/src/components/game/people-desk.tsx:707-780`).
- Milk hold days in the dairy projection (`src/_astro/src/game/dairy-plan.ts:294-341`); the engine caps the missed-session milk factor at three (`src/farmbench/engine/livestock-tick-helpers.ts:549`).
- Farm-wide fine postings with due event and cap (today filtered inside `src/_astro/src/components/game/manure-desk.tsx:896-913` from `desks.ledger.postings`).
- Carryover entries keyed to their source consequence (`src/_astro/src/game/carryover-plan.ts:163-187`; payload is untyped at `src/_elysia/app/src/protocol.ts:2813`).
- The exact posting tick or phase for each deadline in `deadlines`, so a countdown cannot promise more time than the engine gives (`src/_astro/src/components/game/journal-panel.tsx:840-847`).

## Accessibility

- Keyboard: Farm desk -> "Needs you" row -> action -> confirm; row order is sorted by urgency and stable between visits (`src/_astro/src/components/game/farm-desk.tsx:177-180`), but the six-row cap and `<details>` mean the path changes when the queue grows.
- Clock state is icon plus text plus day count; the board uses text badges (`src/_astro/src/components/game/farm-desk.tsx:519`), and colour is not the only carrier.
- Numbers carry units in words ("d", "day(s)", "kg", "L") and use tabular figures on the journal (`src/_astro/src/components/game/journal-panel.tsx:841-847`), but the board's `due` string is free text ("due day 214").
- Reduced motion: no pulsing overdue badge exists today; a clock ring would need a text fallback. The sleep dialog is plain text (`src/_astro/src/components/game/day-clock.tsx:128-268`).
- 44 px targets: the queue's action button is `h-6` (24 px) plus the shared Button sizes of `h-6`-`h-9` (`src/_astro/src/components/game/farm-desk.tsx:546-556`; `src/_astro/src/components/ui/button.tsx:26-31`), below the 44 px requirement.
- 360 px: rows are `flex-wrap` lists rather than a table (`src/_astro/src/components/game/farm-desk.tsx:514-559`), which should stack; axe and no-horizontal-overflow cannot be verified by reading code and are unchecked.

## Player mental model and learnability

- **Prerequisites:** living things and machines need recurring care, and a missed task has a consequence that can grow.
- **Likely misconception:** "I can catch up with a double chore tomorrow." The correction: a double milking does not recover a skipped session (`src/farmbench/engine/livestock-tick-helpers.ts:549`), and one feed does not erase days of neglect debt.
- **First success:** clearing a herd's due board in one day and watching the condition trend turn flat.
- **Teaching order:** feed and water -> bedding -> milking -> service -> window -> waste -> owner rest -> year carryover.
- **Safe practice:** practice mode with accelerated clocks; every chore previewed and every penalty bounded.

## Usability risks

- **The due board becomes a wall of red** - prevention: group by entity and rank by nearest irreversible deadline; recovery: desk and severity filters keep one decision at a time.
- **A chore is assumed to clear the penalty** - prevention: the confirm names what will not be erased; recovery: the entity record shows the remaining debt.
- **A missed milking is thought recoverable by a double session** - prevention: "sessions missed", not "milk owed"; recovery: the tank card explains the grade hold.
- **Trust risk: the countdown says one day but the fine posts tonight** - prevention: show the exact tick and phase of the next posting; recovery: the fine ledger shows the posted day.
- **A clock with no due day is read as on time** - prevention: "not scheduled" in words, never blank or 0; recovery: the entity card names what starts the schedule.
- **Disabled chore with no visible reason** - the action keeps its `title` only (`src/_astro/src/components/game/farm-desk.tsx:550`; `src/_astro/src/components/game/animals-desk.tsx:2327`; `src/_astro/src/components/game/dairy-desk.tsx:292`); prevention: write "trough frozen - thaw first" or "already fed today" under the button; recovery: the message names the enabling action.
- **The overdue penalty is shown as a flat number** - prevention: label it as a band with the per-day growth and cap; recovery: itemise each accrual in the ledger.

## Emotional experience and pacing

- **Before:** calm routine, with a glance at the board.
- **During:** rising tension as one row turns amber and then red while other work demands attention.
- **After:** relief when the board clears; honest weight when a window is already lost.
- **Peak and ending:** the peak is bringing a neglected herd back to a flat condition trend; the ending is a carried debt the player chose to accept. The current board cannot show the trend flip, so the peak is muted.

## Juice and feedback moments

- **Clock turns amber** (level 1): a single segment fills with a quiet tone; reduced motion: static segment and day count; sound: none.
- **Chore completes** (level 2): the clock resets and the due row leaves the board with a small check; reduced motion: instant row removal; sound: one soft farm chime, opt-in.
- **Herd recovers** (level 3): the condition trend flips to rising after a run of care; reduced motion: final trend arrow; sound: a warm low note, opt-in. Needs the trend first.
- **Tank dump** (level 2): the milk card settles on the dump result with the lost litres shown; reduced motion: static result; sound: one muted pour, opt-in.

## Open questions

- How many clocks can a student track before the board should switch to a calendar?
- Should overdue penalties be shown as an exact number or as a bounded band?
- Does the player learn faster when the consequence appears before the first miss or after it?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name. - Raw enabling tool strings still render (`src/_astro/src/components/game/animals-desk.tsx:2273-2277`; `src/_astro/src/components/game/journal-panel.tsx:872-885`).
- [ ] Every expensive or irreversible action has a preview and a confirmation. - Action dialog preview and irreversible acknowledgement exist (`src/_astro/src/components/game/action-dialog.tsx:752-797`).
- [ ] The result is visible in the journal/inbox and inspectable. - Journal tabs and receipt exist (`src/_astro/src/components/game/journal-panel.tsx:130-176`; `src/_astro/src/components/game/action-dialog.tsx:1043-1132`).
- [ ] Every clock shows last done, due, overdue and the next consequence. - No last-done or next-consequence field exists (`src/farmbench/engine/observe.ts:1927-1946`).
- [ ] A single later chore does not erase accumulated neglect debt. - The model keeps the debt, but no row states it (`src/_astro/src/components/game/animal-care-wizard.tsx:68-92`).
- [ ] Repeating a chore or a fine is exactly-once and says so. - Plain text exists (`src/_astro/src/game/language.ts:391`), but the UI shows dedupe words only (`src/_astro/src/components/game/outcome-banner.tsx:353-362`).
- [ ] The nearest irreversible deadline stays visible on a busy day. - The HUD pin shows the nearest dated deadline with late/urgent state (`src/_astro/src/islands/GameScreen.tsx:864-887`; `src/_astro/src/game/deadline-pin.ts:64-91`), but nothing ranks deadlines by irreversibility, so a later irreversible one can be hidden behind "+N urgent".
- [ ] Clocks and debt survive the year boundary. - Engine keeps absolute ordinals (`src/farmbench/engine/observe.ts:3794-3845`), but the player view flattens carryover (`src/_astro/src/game/carryover-plan.ts:163-187`).
- [ ] No countdown promises more time than the engine will give. - Only `daysUntil` is shown (`src/_astro/src/components/game/journal-panel.tsx:840-847`).
- [ ] No raw tool name, JSON or id appears as a label; entity ids stay in a title. - Raw tool names render (`src/_astro/src/components/game/journal-panel.tsx:872-885`; `src/_astro/src/components/game/animals-desk.tsx:2273-2277`).
- [ ] Quantities are bounded with unit chips and sensible defaults; every day count is tabular, and an unscheduled clock says so. - No "not scheduled" state; units are words only.
- [ ] The confirm states the price, the clock it resets and the penalty it will not erase, and ends in an in-dialog receipt. - Deal lists cost only (`src/_astro/src/components/game/action-dialog.tsx:752-785`); receipt restates no clock (`:1103-1131`).
- [ ] A disabled chore states its reason in text; a test names that the reason is visible and the next action offered. - Reasons are `title` attributes (`src/_astro/src/components/game/farm-desk.tsx:550`).
- [ ] At 360 px the board has no horizontal overflow and keeps the nearest deadline visible; axe reports no serious or critical violations with the confirm open. - Layout should stack; axe and 44 px targets are unverified, and the shared button heights are 24-36 px (`src/_astro/src/components/ui/button.tsx:26-31`).

## Core dependencies (out of scope)

- Care cadences, service intervals, tank limits, mortality and fine caps are engine constants and models; the UI reads them.
- Crew and machine capacity are scheduler truth; the board displays the slots and the blockers.
- Window coverage and void factors are engine calculations; the UI shows them as labelled estimates until harvest settles.
- The owner fatigue model is engine calibration; the chip displays it without inventing a recovery rate.
