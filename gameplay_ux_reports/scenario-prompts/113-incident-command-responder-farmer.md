# Incident-command responder farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/113-incident-command-responder-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partial. The loop now exists end to end in the engine and has a readable first surface: the Security desk's Incidents card lists each case with kind, status, a severity word, a deadline countdown, loss per day, late-response pricing and one button per remaining step carrying its cost, and the Disaster desk's Response recap is explicitly advisory. But the player still meets an engine console: the case is titled by incident id and event id, the playbook is only the remaining buttons (no checklist, no containment gauge, no crew, no deal preview), the overdue charge and grade have no panel, and there is no report, repair list or drill. The sharpest gap is trust: the card shows a flat per-day ceiling while the Night charge is containment- and compound-adjusted, and nothing shows the posted amount.

## What the prompt asks for

- Only documented incident kinds open a case; the case shows cause, location, spread and deadline.
- Each kind has distinct playbook actions with distinct costs - never a generic "fix it".
- Each step is consumed once and the remaining count falls correctly.
- Containment bounds damage; an overdue day charges the published amount once.
- The response grade is advisory unless a matching ledger or state change proves it.
- Close the incident, read the report, repair what it damaged.
- Guided Farm: Incident board with active card, playbook drawer, crew strip, containment gauge, deadline countdown, post-incident report, urgent suggestions, journal and inbox entries.
- Preview before commitment: cost, hands, time, estimated containment gain, loss if the step waits a day.
- In-dialog receipt: struck-through step with its posted ledger line; closure keeps the report and repair list in the dialog.
- Warnings: deadline today, stalled containment, not enough qualified hands, a second incident.
- Never hide the advisory grade, the estimate-versus-settled loss, or which asset was damaged.
- Manual: incident and resource pickers, not free-text ids. AI cockpit: response call, step consumed, containment before/after, every rejected call with its code.
- Accessibility: alarm never sound-only, severity word plus number, deadline as text, units, reduced motion, 8th-grade explanations, 360 px, 44 px targets, axe-clean, action-named buttons.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Case reads as a place ("Barn fire - hay loft"), not an id | no | no | no | `security-desk.tsx:184-213` renders the `INC-...` id, kind badge and `from EV-...`; the picker label is `flood · INC-...` (`action-catalog.ts:1669`). The slice has no location field (`protocol.ts:2758-2776`). |
| Only documented kinds open a case | yes | partial | no | `isIncidentKind` gate (`emergency-response.ts:176-178`, `registry/emergency-response.ts:31-34`); the Manual form's kind is free text from the generated schema (`registry.ts:856-905`). |
| Distinct playbook actions and costs, no generic fix-it | yes | partial | no | Action-named buttons with cost (`security-desk.tsx:255-276`); per-kind playbooks (`emergency-response.ts:40-155`); the Manual `action` input is a text id field (`action-catalog.ts:1549-1558`, `:2305-2316`). |
| Step consumed once; remaining count falls | partial | partial | partial | Duplicate guard (`emergency-response.ts:460-461`); used options disappear (`observe-views.ts:2206-2213`); no strike-through or "N of M" on the board (`security-desk.tsx:247-278`); the trace shows rejected codes only (`decision-trace-panel.tsx:335-343`). |
| Containment gauge, and containment bounds the loss | partial | partial | no | `response N%` text (`security-desk.tsx:225-229`); the loss is `lossPerDay × (1 − containment × 0.75) × compound` (`emergency-response.ts:687-690`); the fraction is private (`:180-188`); no gauge (`MetricGauge` exists, used only for flood watch at `security-desk.tsx:660`). |
| Deadline as text before it lapses | yes | partial | no | `deadline day N · N days left · overdue` (`security-desk.tsx:214-219`); picker detail `deadline day N` (`action-catalog.ts:1675`); the day-of-year arithmetic breaks across a year boundary (`observe-views.ts:2215` vs `emergency-response.ts:646-648`). |
| Overdue charge separated from the estimate | partial | no | no | `$X/day at risk` plus "posts each Night" (`security-desk.tsx:221-240`); the Night charge is ledger-only (`emergency-response.ts:621-734`) and its memo carries no incident id (`:694`); no charged/estimated panel. |
| Advisory grade labelled | partial | no | no | Response recap: "advisory", grade "Not published" (`disaster-desk.tsx:164-179`); the Security card's `response %` is unlabelled (`security-desk.tsx:225-229`). |
| Response preview: cost, hands, time, containment gain, loss if it waits | partial | partial | no | Generic dry-run preview of changed sections (`action-dialog.tsx:506-560`); cost only on the button (`security-desk.tsx:271-275`); no incident summary lines (`action-summary.ts:445-484`); no hands, time, gain or next-day loss in the slice. |
| Crew strip: qualified, assigned, hours, fatigue; assign hands | no | partial | no | A Workforce panel exists (`workforce-panel.tsx:47-166`) but nothing binds a worker to an incident; incidents are not work orders (no incident reference in `src/farmbench/engine/scheduler`). |
| Report card: timeline, costs, damage, containment, repairs | partial | partial | no | The advisory recap lists score, crew cost, loss/day, taken/remaining (`disaster-desk.tsx:183-215`, `disaster-recovery-view.ts:244-268`); no timeline, damage list, containment achieved or repairs, and no report on closure. |
| Repair the damaged asset from the report | no | partial | no | `repair_structure` exists (`machinery-repair.ts:502-507`) but there is no incident-attributed damaged list; `repair-machine` is a separate catalog action (`action-catalog.ts:765-770`). |
| Drill for safe practice | no | no | no | No drill path in the catalog or registry; the empty state does not mention one (`security-desk.tsx:162-166`). |
| Urgent suggestion card and alarm (text + icon, opt-in sound) | partial | no | no | A generic alert suggestion ranks `timely`, not `risk`: title is the humanized tool name, detail the raw alert message (`suggestions.ts:412-429`, priorities `:25-29`); a "Needs you" row (`farm-desk.tsx:124-165`); no incident icon or sound (sfx is opt-in but unwired: `sfx.ts:48-68`, `GameScreen.tsx:384,595`). |
| Journal/inbox entry per action and overdue charge | partial | partial | partial | One inbox entry per tool result (`journal-panel.tsx:635-737`); ledger postings (`protocol.ts:1822-1829`); the Night loss writes no notice (`emergency-response.ts:621-734`); the trace groups by tool and error (`decision-trace.ts:175-246`). |
| Manual pickers for incident, resource and playbook action | partial | partial | no | Incident select (`action-catalog.ts:1666-1683`, `action-dialog.tsx:591-625`); flood asset picker (`action-catalog.ts:1560-1567`); the action is free text (`:2305-2316`). |
| AI cockpit incident view: step consumed, containment before/after, rejected codes | no | no | partial | The decision trace lists calls and rejected codes (`decision-trace-panel.tsx:326-346`), but `respond_to_incident` falls in the "other" domain (`decision-trace.ts:22-103`) and no step or containment is carried (`:132-149`). |
| Accessibility: severity word + number, units, 44 px, no colour-only, 360 px | partial | partial | partial | Severity is a word only (`security-desk.tsx:195-199`); step buttons are 24 px (`button.tsx:24`, `security-desk.tsx:258`); status is text plus colour (`:186-194`); rows wrap (`:183`, `:221`, `:254`); deadline and money are tabular (`:214-224`). |

Legend: yes = a player-facing surface covers the requirement; partial = something exists but not the full requirement; no = nothing player-facing exists.

## Gaps

- **The case has no identity a player can read.** The id and the event id lead the row (`security-desk.tsx:184`, `:209-213`), the target option repeats the id (`action-catalog.ts:1669`), and the alert message lists raw step ids (`emergency-response.ts:756`). No location, cause or spread is published, even though the linked event knows `affectedSystems` (`disaster-recovery-view.ts:213`).
- **No checklist.** Done steps vanish; the player sees neither a strike-through nor "2 of 3 steps". `remainingActionOptions` only carries outstanding steps (`observe-views.ts:2206-2213`), and the card renders only those (`security-desk.tsx:247-278`).
- **No containment gauge and no explanation of its effect.** `response N%` is a text badge (`security-desk.tsx:225-229`). The engine reduces the next loss by up to 75% as steps complete (`emergency-response.ts:687-690`), but that relationship is never shown.
- **No deal before commitment.** Opening a step goes to the generic dialog, whose "The deal" section has only a "Selected" line (`action-summary.ts:452-465`) and whose preview reports changed sections, not cost, hands, time, containment gain or next-day loss (`action-dialog.tsx:516-560`).
- **No overdue panel and a trust problem in the day figure.** The card says `$X/day at risk` (`security-desk.tsx:221-224`), but the posted loss is scaled by containment and `compoundFactor` (`emergency-response.ts:687-690`) and is capped at four postings (`:166`, `:660-661`). The player cannot see what was charged or what the next day would charge.
- **No crew strip.** Qualified hands, hours and fatigue are never resolved for an incident; the incident actions do not consume a work order, so there is nothing to assign (`src/farmbench/engine/scheduler` has no incident link; the Workforce panel at `workforce-panel.tsx:47-166` is a different surface).
- **No report card and no repair path.** Closure just flips the status badge to `contained` (`security-desk.tsx:186-194`, `:230-233`). Damage is not attributed to the incident, so no repair list can be built; `repair_structure` needs a construct work order anyway (`machinery-repair.ts:522-560`).
- **No drill.** `open_incident` is a live, paid incident (`registry/emergency-response.ts:23-42`); the empty state offers no practice (`security-desk.tsx:162-166`).
- **The alarm is an ordinary row.** Incidents enter the suggestion list with priority `timely` (`suggestions.ts:412-429`) and the "Needs you" queue with the severity word as detail (`farm-desk.tsx:148-164`). There is no icon, no urgency tier and no incident sound, although the opt-in sfx system exists (`sfx.ts:48-68`).
- **The deadline can be wrong after New Year.** `deadlineDay = openedDay + deadlineDays` is compared with the day of year (`observe-views.ts:2215`, `security-desk.tsx:170`, `:214-219`), while the engine's overdue test uses absolute days (`emergency-response.ts:646-648`). An incident opened late in the year can read hundreds of days left while it is being charged.
- **A missing slice reads as an empty farm.** `context.desks?.incidents ?? []` (`security-desk.tsx:978-980`) renders "No open incidents" (`:162-166`), while the Flood watch card honestly says `unavailable · no incident slice` (`:492-495`).
- **The advisory label is in the wrong place.** The Response recap is careful (`disaster-desk.tsx:164-179`), but its "Containment rate" is the share of incidents contained (`emergency-response.ts:765-773`), not progress, and the per-incident `response %` on the Security card has no advisory label at all.
- **"Crew cost" is not crew cost.** The recap sums playbook action costs (`disaster-recovery-view.ts:262-265`) under the label `crew cost` (`disaster-desk.tsx:206-207`); no crew is modelled.
- **The receipt cannot reconcile.** `respond_to_incident` does not return the charged amount, and the ledger projection drops the `onceKey` (`protocol.ts:1822-1829`), so the in-dialog receipt cannot match the posting to the step.

## Proposed UX

- **Incident board card, first in the Farm desk when a case is open.** One card per incident, newest first: place title ("Barn fire - hay loft"), severity as `serious · 2 of 3` with the band defined, a sentence deadline ("6 hours to deadline" / "overdue by 1 day"), and the next enabling step. The raw ids move into a details disclosure.
- **Playbook checklist.** Every step always visible: action name, cost, hands, time and containment gain, with done steps struck through and their posted ledger line beside them. A step that cannot run says why on the row ("needs 2 qualified hands - 1 available").
- **Containment gauge with consequence.** A `MetricGauge` (already axe-shaped: `game-ui.tsx:138-207`) labelled "Containment", text percentage, and one line under it: "At 67% the next overdue loss would post about $X instead of $Y (estimate)". The percentage and the adjusted estimate must come from the engine, not be recomputed in the UI.
- **Response preview sheet.** Before Confirm: cost, hands required versus available, time, estimated containment gain and the loss if the step waits a day, with "estimated" visually distinct from the published overdue charge; the cheapest effective step is listed first and marked.
- **Overdue panel.** Two rows, never merged: `Charged: $450 · 1 overdue day` (from ledger postings) and `Estimated next day: $600 if unmitigated` (engine estimate), plus the deadline date and what lowers the estimate.
- **Crew strip.** Qualified workers grouped by available/assigned, hours left in the shift, fatigue, and "1 of 2 hands available", with `Assign hands` committing hours without leaving the card.
- **Report card on closure, kept in the dialog.** Timeline of steps with their ledger lines, cash and inventory costs, damaged assets, containment achieved, and the grade labelled `advisory - not a cash result` unless a posting matches. The repair list follows, each item opening the right repair or replant action.
- **Drill entry.** On the empty board, "Practise a drill": one kind, one step, no damage and no cash, clearly marked `Practice, unranked`.
- **Alarm banner.** On a new incident, a static banner with an icon, the place, severity word and deadline, and an opt-in tone; no pulse when reduced motion is set.
- **Progressive disclosure.** Card, then playbook, then crew, then report - one open drawer at a time, never every incident expanded.

## Data and server needs

- Per-incident containment fraction and the loss-adjustment basis: `incidentContainmentFraction` is private (`emergency-response.ts:180-188`) and the `(1 − containment × 0.75) × compoundFactor` formula lives only at `:687-690`. Publish both on the incidents slice (`protocol.ts:2758-2776`).
- An absolute deadline: `IncidentState.deadlineTick` is recorded (`:323`) but never projected, and the card compares a day-of-year deadline with today (`observe-views.ts:2215`, `disaster-recovery-view.ts:254`). Publish an absolute day or tick.
- The posted overdue loss per incident: the once-key is `settlement:incident-loss:<id>:<deadline>` (`emergency-response.ts:610-619`), but `LedgerPostingView` has no `onceKey` (`protocol.ts:1822-1829`) and the memo has no incident id (`:694`).
- The charged response cost: `IncidentActionRecord.costCents` exists (`emergency-response.ts:301-306`) and is applied at `:473-495`, but `respond_to_incident` returns no `chargedCents` (`registry/emergency-response.ts:101-110`).
- A place and cause: `IncidentState` has only `kind` and `eventId` (`emergency-response.ts:309-325`); join the event's name and `affectedSystems` (`disaster-recovery-view.ts:203-215`) or add an explicit location.
- Playbook metadata per step: hands required, hours, containment gain and a dry-run loss estimate. `remainingActionOptions` carries only id, label and cost (`protocol.ts:2767-2771`, `observe-views.ts:2207-2213`).
- A damaged-asset list attributed to the incident, from infrastructure authority (`InfrastructureDeskView` structures carry `cause` and `stormDamagePct`, `security-desk.tsx:372-376`), plus the repair options the engine will accept.
- A notice for each Night loss: `advanceIncidentsNight` posts the ledger but returns no notice (`emergency-response.ts:621-734`), so the inbox has nothing for the overdue charge.
- Incident-specific suggestion data: `incidentAlerts` already carries `remainingActions` and `deadlineDay` (`:737-763`) but no containment or next-loss estimate, and `buildSuggestions` ranks it `timely` (`suggestions.ts:412-429`).
- A drill flag on `open_incident` or a practice incident kind (`registry/emergency-response.ts:23-42`) with zero damage and no cash.

## Accessibility

- **Keyboard:** step buttons are native buttons in a wrapping flex (`security-desk.tsx:254-277`); the response dialog traps focus, restores it and closes on Escape (`action-dialog.tsx:76`, `:262-284`). The step targets are 24 px tall (`button.tsx:24`), below 44 px.
- **Names:** step buttons are named by their action and cost (`security-desk.tsx:271-275`), never "Do it". Incident rows, picker options and the receipt's next-step button leak ids and the raw tool name (`security-desk.tsx:184`, `action-catalog.ts:1669`, `outcome-banner.tsx:552-561`).
- **No colour-only state:** status is a text badge (`open`/`contained`/`escalated`) with a colour variant (`security-desk.tsx:186-194`); severity is a word (`:195-199`); the overdue warning is text, not just `text-warning` (`:234-240`).
- **Units and figures:** money, days and percent are shown with `tabular-nums` (`:214-224`); hands and hours have no representation because they are not modelled; severity has no number, only the band word (`:195-199`).
- **360 px:** the card is a single column below `md` (`:827`) and every incident row uses `flex-wrap` (`:183`, `:221`, `:254`), so it stacks; the long mono `from EV-...` token (`:209-213`) is the one string that can crowd the line.
- **Reduced motion:** there is no alarm pulse or containment animation to remove, so the card is already static; the global reduce rule exists (`global.css:216`).
- **Axe:** the markup uses native buttons inside `ul`/`li` (`security-desk.tsx:168-282`) with text badges, so no incident-specific violation is apparent from reading; it is not verified because the app is not run.

## Player mental model and learnability

- **Prerequisites:** the student knows a fire spreads, a spill travels, water damages things, and an emergency has a window.
- **Likely misconception:** that one click resolves it, or that any action helps. The current card half-corrects this: only remaining steps are shown, but there is no gauge or checklist to show that steps are specific and partial (`security-desk.tsx:247-278`).
- **First success:** containing a small fire with two steps and seeing 100%. Today the last step silently flips the badge to `contained` (`:230-233`) with no gauge, sound or report.
- **Teaching order:** drill, then a real incident, then hands contention, then the overdue day, then the report and repair. None of this scaffolding exists; the first contact may be a "Needs you" row listing raw step ids (`farm-desk.tsx:156-164`).
- **Safe practice:** no drill and no incident practice mode; `open_incident` is live and paid (`registry/emergency-response.ts:23-42`).

## Usability risks

- **The deadline reads as a soft target** - prevention: countdown on the card and a warning before it lapses; recovery: the overdue panel shows the posted charge and the steps stay open (`emergency-response.ts:648-682`).
- **A completed action is repeated** - prevention: strike-through plus a disabled row (today only the option disappears; the guard is a generic `PRECONDITION_FAILED`, `emergency-response.ts:460-461`); recovery: the journal explains the duplicate and that nothing was charged.
- **The day figure is mistaken for the charge** - prevention: label it a ceiling and show the adjusted estimate separately (`:687-690`); recovery: the report reconciles every posting by once-key.
- **The grade is mistaken for money** - prevention: the advisory chip travels with every score, including `response %` (`security-desk.tsx:225-229`); recovery: the report shows the grade beside posted costs.
- **A step is disabled with no visible reason** - prevention: "needs 2 qualified hands - 1 available" on the row; recovery: assign hands from the crew strip without leaving the card.
- **Containment at 100% is read as all damage prevented** - prevention: the report separates contained loss from actual damage and lists repairs; recovery: the repair list itemises every damaged asset.
- **The alarm is lost in the queue** - prevention: a pinned incident banner above the suggestion list, not a `timely` row (`suggestions.ts:412-429`); recovery: the Security desk and the journal keep the case.

## Emotional experience and pacing

- **Before:** currently a small jolt at most - a bordered row among deadlines and work orders (`farm-desk.tsx:513-560`), not an alarm.
- **During:** a generic form with a prefilled text id (`action-catalog.ts:2305-2316`); no sense of triage because hands, time and containment gain are invisible.
- **After:** no relief beat and no sober report - the status badge simply changes (`security-desk.tsx:186-194`).
- **Peak and ending:** the intended peak is containment reaching 100% before the deadline and the ending is the report with repairs; both are missing. The panic to remove is the unlabelled money figure that does not match the charge.

## Juice and feedback moments

- **Alarm opens** (level 2): today nothing moves; target is a once-only card rise with severity and place. Reduced motion: static card. Sound: one urgent, non-harsh opt-in tone (`sfx.ts:48-68` has no alarm cue).
- **Containment crosses a threshold** (level 2): today the percentage text changes; target is a gauge advance and the next step unlocking. Reduced motion: final percentage. Sound: a short rising opt-in note.
- **Incident resolved** (level 3): today a badge flip; target is the card folding into the report with the damage list. Reduced motion: final report. Sound: a held breath released, opt-in.
- **Overdue charge** (level 1): today a ledger row only; target is the amount posting in the overdue panel. Reduced motion: same. Sound: none.

## Open questions

- How frequent should incidents be before they feel seasonal rather than random?
- Should the advisory grade exist at all when it cannot influence cash, or should "containment achieved" replace it?
- Does a two-incident-at-once lesson teach triage or just stress - and should the second case be a drill first?

## Acceptance criteria

- [x] A student can complete the core task without reading JSON: the step buttons are action-named (`security-desk.tsx:255-276`), though the dialog still shows the raw action id (`action-catalog.ts:2305-2316`).
- [ ] Every expensive or irreversible action has a preview and a confirmation: confirmation exists, the preview is generic (`action-dialog.tsx:506-560`).
- [ ] The result is visible in the journal/inbox and inspectable: a per-call entry exists (`journal-panel.tsx:635-737`), the overdue charge has none.
- [x] Only documented incident kinds open a case: `isIncidentKind` (`emergency-response.ts:176-178`).
- [ ] The case shows cause, location, spread and deadline: only kind, event id and deadline (`protocol.ts:2758-2776`).
- [ ] Each kind has distinct playbook steps and costs: yes in the engine (`emergency-response.ts:40-155`), but the full checklist is not shown.
- [ ] Each playbook step is consumed once and the remaining count updates: engine guard at `:460-461`, no count in the UI.
- [ ] The deadline and its consequence are visible before it lapses: the countdown is (`security-desk.tsx:214-219`), the consequence amount is not.
- [x] An overdue day posts the published charge once: once-keyed at `emergency-response.ts:610-619`, `:667-710`, tested at `tests/unit/engine/emergency-response.test.ts:82-90` - though the posted amount is containment-adjusted, not the flat published figure.
- [ ] Containment changes a real loss or damage value, not only a label: it does in the engine (`:687-690`), but the player cannot see it.
- [ ] The advisory grade is labelled as such unless a matching ledger line exists: only the Disaster recap labels it (`disaster-desk.tsx:164-179`).
- [ ] Any value the engine does not publish shows "unavailable", never a guess: the Flood watch block does (`security-desk.tsx:397-408`, `:492-495`), but the Incidents card collapses a missing slice to "No open incidents" (`:162-166`, `:978-980`).
- [ ] No tool name, JSON or incident id on the board; the case reads "Barn fire - hay loft": ids at `security-desk.tsx:184`, `:210-212`, raw tool name at `outcome-banner.tsx:552-561`.
- [ ] Every number is bounded and unit-labelled, with the cheapest effective step defaulted: units exist, hands and hours do not, no step is defaulted (`security-desk.tsx:255-276`).
- [ ] The deal is visible before commitment: cost, hands, time, estimated containment gain and loss if it waits (`action-summary.ts:445-484` has no incident lines).
- [ ] Each step is consumed once and the overdue charge posts once, with the report in-dialog and the grade labelled advisory: the first two are engine-side, the report is missing.
- [ ] 360 px has no horizontal overflow and axe is clean; a test names the duplicate-response guard: wrapping is present (`security-desk.tsx:183`, `:221`, `:254`), axe is unverified, and the guard is asserted inside a general test (`tests/unit/engine/emergency-response.test.ts:60-80`) rather than named.
- [ ] An incident row opens as a case with a place, severity word and number, containment bar with text %, and a next enabling step.
- [ ] Responding from the board opens a playbook action picker, never a free-text id.
- [ ] The response receipt shows the posted charge and reconciles it to the ledger once-key.
- [ ] The overdue panel shows `charged` and `estimated next day` separately, with the reason for the difference.
- [ ] The report card opens when the case is contained and lists each damaged asset with its repair action.
- [ ] The empty state offers a drill, and the drill posts no loss and damages nothing.

## Core dependencies (out of scope)

- Incident generation, spread and deadlines are engine event rules (`events.ts:1126` hands the event expiry to the incident); the UI displays the case it is given.
- Playbook actions and costs are engine and catalog authority (`emergency-response.ts:40-155`); the UI renders them and never invents a step.
- Containment and per-day losses are engine models (`:180-188`, `:687-690`); the UI may separate charged from estimated but must not recompute either.
- Night settlement, the ledger and repairs are engine authority (`:621-734`, `ledger.ts`); the UI shows posted values.
- Hands, hours and fatigue for emergency response need the workforce/scheduler to treat a response as a work order - the scheduler has no incident link today (`src/farmbench/engine/scheduler`), so the crew strip cannot be built from the current state.
- Incident-attributed damage and location need event/infrastructure authority to stamp the incident on the asset and publish a place; the UI cannot infer either from `eventId` alone.
