# Neglect and omission clock - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/consequences/cross-system/02-neglect-and-omission-clock.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - herd reserve meters, withdrawal clocks, the dairy tank gauge, the equipment service marker and the engine deadline list each show a piece of a clock, but there is no due board with last-done/due/overdue per clock, no compounding-debt display, no owner chip, and no copy that says what a chore will not erase.

## What the prompt asks for

- Every clock visible: last done, due, overdue and the next consequence for feed, water, bedding, vet, milking, service, calibration, harvest window, waste pickup and owner rest.
- Compounding is legible: the penalty grows with each missed day and is shown as a bound, not a mystery.
- No catch-up illusion: one later chore or a double milking session does not erase the accumulated health, grade or debt penalty.
- Deadline before loss: a named deadline and an enabling action appear while the player can still act.
- Exactly once: repeating a chore or a fine does not double-heal or double-charge.
- Carry across the year: ages, missed sessions, service hours and unpaid fines survive the rollover.
- Kind, not shaming: the board teaches the rhythm; it does not scold the student for one bad day.

## Current UX support

Legend: yes = a dedicated surface exists today; partial = reachable through a generic form, record dump or single-value gauge; no = nothing in the dashboard reads it.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Due board: one row per clock with last done, due, overdue, next consequence | partial | partial | no | "Today at the farm" `suggestions-panel.tsx:28-30`; alert and deadline hints `suggestions.ts:291-320`; no per-clock rows |
| Clock strip per entity (feed, water, bedding, vet, milk, service, calibration) | partial | partial | no | Herd reserves `animals-desk.tsx:315-370`; service marker `equipment-desk.tsx:933-970`; water overdue `water-desk.tsx:800` |
| Reserve cover with falling-condition trend | partial | partial | no | Reserve meters from herd records `herd-plan.ts`; condition gauge `animals-desk.tsx` Home tab |
| Milk tank card: temperature, missed pickups, grade, dump notice | partial | partial | no | Tank gauge and teaching bands `dairy-desk.tsx:143-162`; dump share `53-58,164-168`; missed sessions unrendered |
| Service card: hours, hours to service, overdue flag, hazard band | partial | partial | no | Service marker `equipment-desk.tsx:933-970`; service queue table `1569-1606`; overdue text `921` |
| Window countdown with void-coverage estimate | partial | partial | no | Perennial window alerts `perennial-desk.tsx:441-464`; no coverage factor |
| Fine ledger, one line per fine with day and cap | partial | partial | no | Overflow fine fields `manure-plan.ts:41-65`; deadline amounts `journal-panel.tsx:377-382`; no ledger |
| Owner chip: fatigue, sleep debt, slip risk | no | no | no | `extendedSystems.wellbeing` is not read anywhere in `_astro`; only worker fatigue exists `people-desk.tsx:68,225` |
| Compounding penalty shown as a bound | no | no | no | No UI reads a penalty trend; `perennialQualityFactor` is one scalar `tools/registry/observability.ts:575-589` |
| Confirm copy: what the action resets and what it will not erase | partial | partial | no | Generic preview `action-dialog.tsx:130-200`; outcome banner `outcome-banner.tsx:197-238`; no "will not erase" line |
| Deadline before loss with the enabling action | partial | partial | no | Deadlines tab `journal-panel.tsx:364-390`; enabling tool only after submit `outcome-banner.tsx:221-231` |
| Exactly-once chore or fine | partial | partial | no | Engine codes `ALREADY_*` `tools/registry/finance.ts:934`; generic `explainCode` `language.ts:35-43` |
| Year carryover of ages, sessions, hours and fines | partial | partial | no | Carryover desk `finance-desk.tsx:259-263,809-908`; season recap `season-recap.tsx` |
| Nearest irreversible deadline always visible | no | no | no | Deadlines are a Journal tab and a capped alert list `journal-panel.tsx:50-60,364-390` |

## Gaps

- The Today board is a suggestion list, not a due board: `buildSuggestions` emits at most eight heuristic items sorted by priority (`suggestions.ts:19-25,97-101,332-340`), so clocks compete with market events and the final "Finish the phase" entry, and nothing shows last-done or overdue days.
- Alert and deadline records are typed `unknown[]` (`protocol.ts:1197-1198`) and the Journal Alerts tab prints only `summaryOf(alert)` (`journal-panel.tsx:346-362`). Severity, `expectedWindow`, `daysUntil`, `amountCents` and `enablingTool` are dropped; the Deadlines tab shows kind, days and amount but no entity or action (`364-390`).
- Care clocks are scattered by desk: herd reserves and withdrawal clocks (`animals-desk.tsx:315-370,711-720`), tank temperature (`dairy-desk.tsx:143-162`), machine service (`equipment-desk.tsx:933-970`), water systems (`water-desk.tsx:800`), manure duties (`manure-desk.tsx:209,268`). No one surface answers "what is due today across the farm?"
- Compounding debt has no representation. The penalty terms exist inside engine factors (`perennial-blocks.ts:1487-1509`; herd condition models) but the UI shows a single current value with no trend, no bound and no "this is the cost of waiting one more day".
- The no-catch-up rule is never stated at the moment of action. The action dialog previews the immediate effect but not what a missed session already cost; the dairy card does not show missed milking sessions at all, so a warm tank reads as a cooler problem only.
- Owner wellbeing has no chip. `workedHoursToday` is charged by perennial tools (`tools/registry/perennial-blocks.ts:31-87`) and the gate can refuse with `OWNER_HOURS_EXCEEDED`, but the player never sees hours used, the cap, or fatigue.
- Fine lines are not itemized: a manure overflow fine appears as a record field (`manure-plan.ts:41-65`) and a deadline amount as a number in the Journal; there is no per-fine ledger with due event, day and cap.
- The nearest irreversible deadline is not pinned. It lives in a tab and in a capped list (`journal-panel.tsx:50-60`; `observe-views.ts:4448-4490`), not on the farm HUD.
- Repeated chores are protected only by engine codes; the UI has no "already claimed today" phrasing, and the outcome banner falls back to the code words (`language.ts:35-43`).

## Proposed UX

- **Today board (right rail):** replace the flat suggestion list with a compact due board grouped by entity. Each row: entity chip, task icon plus word, last done, due day, overdue days, next consequence in plain words, and one action button. Rank by nearest irreversible deadline, not by a priority constant.
- **Clock strip on each entity drawer:** small segments for feed, water, bedding, vet, milk, service, calibration and window, each with its own state icon plus text. The strip is the same component on the herd, dairy, machine and field cards.
- **Compounding line:** under each overdue row, "Waiting one more day: -2% condition (bounded at -20%)" with the bound and the source. The number is an engine estimate, labelled `Estimate`, and never a UI invention.
- **No-catch-up disclosure in the confirm dialog:** "This feed resets the feed clock. It does not restore condition lost since day 204." A second line names what the action will *not* erase.
- **Deadline pin:** the nearest irreversible deadline stays at the top of the right rail with its enabling action, even when the board is busy.
- **Fine ledger:** a Money-desk section listing each fine with its due event, day, amount and cap, plus the total.
- **Owner chip:** fatigue, sleep debt, hours used of the cap, and the slip risk it adds, with `Rest` and the cap in words.
- **Milking card:** sessions due, sessions missed, tank temperature, grade hold and the dump notice, with the loss preview before dumping.
- **Primary flow:** scan the due board -> open the most urgent row -> confirm with the reset and the non-erased lines -> see the clock reset and the journal line -> review the remaining debt.
- **Empty state:** "Nothing is due yet. Clocks start when you own an animal, machine, field or contract."

## Data and server needs

- Type `alerts` and `deadlines` in `TurnContext` (`protocol.ts:1197-1198`) with `id`, `severity`, `message`, `daysUntil`, `dueDay`, `expectedWindow`, `nextOpenDay`, `enablingTool`, `amountCents` and a basis.
- Publish per-entity clock views (last done, due, overdue, penalty bound) for feed, water, bedding, vet, milk, service, calibration and windows, rather than leaving them inside separate desks.
- Publish `workedHoursToday`, `maxHoursPerDay`, fatigue and sleep debt from `extendedSystems.wellbeing` to the game context.
- Publish a fine ledger projection with one line per accrued fine and its cap.
- Publish the missed-milking count and tank grade hold beside the existing tank temperature.
- Keep cadences, service intervals, tank limits and fine caps engine-owned; the UI reads and labels them.

## Accessibility

- Keyboard path: Today board -> row -> action -> confirm, with a stable row order between visits.
- Clock state is icon plus text plus day count; colour is redundant.
- Numbers carry units (days, hours, kg, L, dollars) in `tabular-nums`.
- Reduced motion: the clock ring becomes a text countdown and the overdue badge does not pulse; `fb-pulse-dot` already falls back under `prefers-reduced-motion` (`global.css:216-219`).
- Plain copy for withdrawal, SCC, calibration and coverage with a first-use glossary link (`glossary.ts:145-192`).

## Player mental model and learnability

- **Prerequisites:** living things and machines need recurring care, and a missed task has a consequence that can grow.
- **Likely misconception:** "I can catch up with a double chore tomorrow." The correction: a double milking does not recover a skipped session, and one feed does not erase days of neglect debt.
- **First success:** clearing the whole due board for one herd in a single day and watching the condition trend turn flat.
- **Teaching order:** feed and water -> bedding -> milking -> service -> window -> waste -> owner rest -> year carryover.
- **Safe practice:** practice mode with accelerated clocks; every chore is previewed and every penalty is bounded.

## Usability risks

- **The due board becomes a wall of red** - prevention: group by entity and rank by nearest irreversible deadline; recovery: filters for desk and severity keep one decision at a time.
- **A chore is assumed to clear the penalty** - prevention: the confirm dialog states what will not be erased; recovery: the entity record shows the remaining debt.
- **A missed milking is thought recoverable by a double session** - prevention: the count is shown as "sessions missed", not "milk owed"; recovery: the tank card explains the grade hold.
- **Trust risk: the countdown says one day but the fine posts tonight** - prevention: show the exact tick and time of the next posting; recovery: the fine ledger shows the posted day.

## Emotional experience and pacing

- **Before:** calm routine, with a glance at the board.
- **During:** rising tension as one row turns amber and then red while other work demands attention.
- **After:** relief when the board clears; honest weight when a window is already lost.
- **Peak and ending:** the peak is bringing a neglected herd back to a flat condition trend; the ending is a carried debt the player chose to accept. Remove shame without removing consequence.

## Juice and feedback moments

- **Clock turns amber** (level 1): a single segment fills with a quiet tone; reduced motion: static segment and day count; sound: none.
- **Chore completes** (level 2): the clock resets and the due row leaves the board with a small check; reduced motion: instant row removal; sound: one soft farm chime, opt-in.
- **Herd recovers** (level 3): the condition trend flips to rising after a run of care; reduced motion: final trend arrow; sound: a warm low note, opt-in.
- **Tank dump** (level 2): the milk card settles on the dump result with the lost litres shown; reduced motion: static result; sound: one muted pour, opt-in.

## Open questions

- How many clocks can a student track before the due board should switch to a calendar?
- Should overdue penalties be shown as an exact number or as a bounded band?
- Does the player learn faster when the consequence is shown before the first miss, or after it?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Every clock shows last done, due, overdue and the next consequence.
- [ ] A single later chore does not erase accumulated neglect debt.
- [ ] Repeating a chore or a fine is exactly-once and says so.
- [ ] The nearest irreversible deadline stays visible on a busy day.
- [ ] Clocks and debt survive the year boundary.
- [ ] No countdown promises more time than the engine will give.

## Core dependencies (out of scope)

- Care cadences, service intervals, tank limits, mortality and fine caps are engine constants and models; the UI reads them.
- Crew and machine capacity are scheduler truth; the board displays the slots and the blockers.
- Window coverage and void factors are engine calculations; the UI shows them as labelled estimates until harvest settles.
- The owner fatigue model is engine calibration; the chip displays it without inventing a recovery rate.

## Progress (2026-12-13)

- **Ledger:** **Partially supported** · status `open` (`gameplay_ux_reports/LEDGER.json`).
- **Area plan:** `_rerun/partials/partial_plan_of_attack-01-consequence-chains.md`.
- **Delivered since the report** (wave run, per the area plan): work-window strip with wrap-around, alert ranking/dedupe/critical floor, HUD deadline pin, herd care-due card.
- **Still open:**
  - The Today board is a suggestion list, not a due board: `buildSuggestions` emits at most eight heuristic items sorted by priority (`suggestions.ts:19-25,97-101,332-340`), so clocks compete with market events and the final "Finish the phase" entry, and nothing shows last-done or overdue days.
  - Alert and deadline records are typed `unknown[]` (`protocol.ts:1197-1198`) and the Journal Alerts tab prints only `summaryOf(alert)` (`journal-panel.tsx:346-362`). Severity, `expectedWindow`, `daysUntil`, `amountCents` and `enablingTool` are dropped; the Deadlines tab shows kind, days and amount but no entity or action (`364-390`).
  - Care clocks are scattered by desk: herd reserves and withdrawal clocks (`animals-desk.tsx:315-370,711-720`), tank temperature (`dairy-desk.tsx:143-162`), machine service (`equipment-desk.tsx:933-970`), water systems (`water-desk.tsx:800`), manure duties (`manure-desk.tsx:209,268`). No one surface answers "what is due today across the farm?" - likely addressed - verify (herd care-due card)
  - Compounding debt has no representation. The penalty terms exist inside engine factors (`perennial-blocks.ts:1487-1509`; herd condition models) but the UI shows a single current value with no trend, no bound and no "this is the cost of waiting one more day".
  - The no-catch-up rule is never stated at the moment of action. The action dialog previews the immediate effect but not what a missed session already cost; the dairy card does not show missed milking sessions at all, so a warm tank reads as a cooler problem only.
  - Owner wellbeing has no chip. `workedHoursToday` is charged by perennial tools (`tools/registry/perennial-blocks.ts:31-87`) and the gate can refuse with `OWNER_HOURS_EXCEEDED`, but the player never sees hours used, the cap, or fatigue.
  - Fine lines are not itemized: a manure overflow fine appears as a record field (`manure-plan.ts:41-65`) and a deadline amount as a number in the Journal; there is no per-fine ledger with due event, day and cap.
  - The nearest irreversible deadline is not pinned. It lives in a tab and in a capped list (`journal-panel.tsx:50-60`; `observe-views.ts:4448-4490`), not on the farm HUD.
  - Repeated chores are protected only by engine codes; the UI has no "already claimed today" phrasing, and the outcome banner falls back to the code words (`language.ts:35-43`).
- **Verification:** 2026-12-13 wave audit (area plan wave status); not spot-checked in source in this pass.
