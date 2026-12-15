# Ditch - gameplay UX prompt

> Adapted from `prompts/plan-prompt/infra-01-ditch.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

You walk the drainage before a storm, spot a soft bank before it becomes a flooded field, and send a crew out to fix it. A ditch is the quiet infrastructure that decides whether water leaves your field and whether the tractor can get in afterwards. You want to feel like a steward who catches problems early, not a player who is punished by a hidden timer.

## Goals

- Make a decaying asset visible: condition, inspection due day, overdue days and failed state, always in plain numbers.
- Teach the 90-day rhythm: inspect before it is due, because an uninspected, overdue ditch is where failures come from.
- Connect condition to service: a failing ditch lowers drainage and can block field work, and repair restores both.
- Make repair real work: a construct job with crew, machine, time and money, not a magic button.
- Keep storm and flood damage bounded and explained, and let NAV move with condition.
- Reward planning: the cost of maintenance against the loss it prevents.

## Where it appears

- **Guided Farm:** a `Buildings & works` card on the farm board with a `Drainage` group. The ditch row shows a condition meter and `Inspect in N days` or `Overdue`. When it fails, a pinned banner says which field is blocked. Inspection reminders arrive in the `Inbox` and on the `Deadline wall`.
- **Manual:** `More tools` -> `Infrastructure` with an asset picker, `Inspect`, `Repair` and `Construct` actions, and a read-only service-effects panel. Work orders appear in the work-order list.
- **AI cockpit:** an `Infrastructure watchlist` panel with each asset's condition, due day, failed state, service derate and the model's inspect/repair calls, plus the notices they generated.

## Core loop

1. The player notices `Ditch D-2 - inspect in 3 days` and a condition bar that is no longer full.
2. They open the ditch card and read the service chips: `Field 4 drainage`, `Field 4 access`.
3. They choose `Inspect` and see the cost, the crew time and an honest risk preview before confirming.
4. The inspection result arrives: condition drops, or the ditch fails and the field-work banner appears.
5. They open `Repair`, preview the work order, assign a machine and crew, and confirm.
6. When the job completes, condition rises, the field reopens and the receipt shows the cost against the avoided loss.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Inspect ditch | Asset card or `Drainage` chore | Asset, optional crew | Spends time and money, reveals condition and failure risk |
| Schedule inspection | Asset card | Day, crew | Queues a work order and a reminder |
| Repair ditch | Asset card or blocked banner | Work order, machine, crew | Restores condition and clears failure after the job |
| Construct reinforcement | Asset card > `Improve` | Job type, machine, crew | Adds condition in bounded steps with a real cost |
| Protect from flood | Storm warning or asset card | Asset id | Records protection before the event and shows its price |
| View service effects | Asset card | None | Lists affected fields, drainage effect and access effect |
| Assign crew | Work order | Worker, machine | Binds qualified resources and shows the schedule |
| Dismiss or snooze notice | Inbox item | Days | Hides the reminder without hiding the underlying state |

- Amount and day fields are bounded: money clamps at cash on hand, inspection days are 1-30 ahead with the due day as default.
- Asset, crew and machine fields are pickers fed by the farm's own ditches, workers and machines; an unavailable entry stays visible with its reason (`machine in use until day 12`) instead of disappearing.

## Screens and panels

- **Ditch card:** name and id, condition ring with the number, `Due day 42` or `Overdue by 3 days`, status (`healthy`, `due`, `overdue`, `failed`), service chips, last inspected, and a small season sparkline.
- **Inspection sheet:** cost, crew hours, expected risk band, and a plain sentence: "A poor inspection can cost condition; an uninspected overdue ditch is more likely to fail at night."
- **Repair sheet:** work-order summary, machine and crew needed, estimated days, condition after, cost, and `What this prevents` (field access, drainage loss, NAV write-down).
- **Blocked-field banner:** `Field 4 work is blocked - ditch D-2 has failed.` Buttons: `Repair ditch`, `Inspect`, `Choose another field`.
- **Service effects panel:** field list with `drainage -X%` and `access blocked` badges, each with a `Why?` note.
- **Receipts:** inspection result, night failure, storm damage with the cap, repair completion, NAV change.
- **Records > Infrastructure:** a table of all assets with kind, condition, due day, status and last action.
- **Empty state:** "No drainage assets yet. Ditches move water off fields and keep access open. Add one from the Shop or the Buildings & works card."

## Feedback and consequences

- **Before inspecting:** cost, time, risk band and what a failure would mean.
- **After inspecting:** the condition change and the new due day, with `last inspected` updated; a pass is a quiet, satisfying receipt.
- **At night:** an uninspected, overdue asset can fail. The Inbox notice names the asset, the field and the repair tool; the card turns red and the field banner appears. Never a silent failure.
- **Storm or flood:** a damage receipt states the condition lost, the cap that applied and the NAV change, so the number is never mysterious.
- **On repair:** the cost is posted once, condition is restored, the field banner clears and the next due day is set.
- **Warnings:** `Inspection overdue`, `Condition below 40%`, `Field work blocked`, `Storm coming - protect assets`.
- **No hidden penalties:** every derate on a field or NAV has a source line and a link to the asset.
- **In-dialog receipt:** inspect and repair keep their result on screen - condition before → after, new due day, cost - and the night failure posts its own receipt naming the asset and field, not just a red card.
- **Deal visible before commitment:** the inspection and repair sheets show cost, crew hours, days and the condition after above the confirm; the storm protection sheet shows the price and covered assets first.

## Progression and unlocks

- The first ditch arrives in the opening farm or the `Drainage basics` tutorial, with a guided inspect-and-repair loop.
- Later unlocks add multiple ditches, storm events, flood protection and a `Maintenance planner` suggestion that ranks assets by risk.
- A student can graduate from "fix it when it breaks" to "inspect before the storm" through objectives.
- Mastery badge: "Kept every drainage asset above 50% for a season" and "Repaired a failed ditch before harvest".

## Failure and recovery

- `Inspection overdue.` The card explains the higher failure risk and offers `Inspect now`.
- `Ditch failed. Field work is blocked.` One action repairs, one chooses another field; the block names the asset and the tool.
- `Not enough cash for the repair.` Shows the shortfall and offers `Partial construct`, `Sell grain` or `Emergency microloan`.
- `No machine available.` Offers `Assign another machine` or `Queue the work order`.
- `Storm damage already applied.` The receipt is read-only; no double write-down.
- `This asset is pledged.` Names the lien and the release path.
- A rejected repair changes no condition, cash or field access.

## Workers and automation

- A `drainage crew` performs inspections and repairs; hours, fatigue and machine availability appear in the work order.
- A `foreman` suggestion can rank "repair before harvest" but does not act.
- Automation can remind on the due day and pre-fill an inspection; repairs need confirmation.
- The AI cockpit shows the model's inspection and repair decisions, the seeded outcome as a receipt, and the service change on the field.

## Accessibility and comfort

- Condition is a number, a word and a shape, not only a colour.
- The due day is written as a date-like day number and a countdown in words.
- Service chips have text labels and an accessible list alternative.
- Keyboard path from card to inspect to confirm; focus returns to the card.
- Money and condition use separators and units; `construct` is explained as "hire a crew and machine to do the work".
- Reduced motion removes the ring animation but keeps the value.
- At 360 px the ditch card and the service-effects list stack in one column with no horizontal scroll; `Inspect`, `Repair` and the snooze control keep 44 px targets.
- Axe is clean (no serious/critical) on the ditch card and the blocked-field banner; `Repair ditch` includes the ditch name in its accessible name.

## Player mental model and learnability

- **Prerequisites:** the student knows water must leave a field and that machines need access.
- **Likely misconception:** a ditch is a static map decoration. It decays, has a 90-day inspection clock and can fail at night; the card must show condition, due day and service chips.
- **First success:** inspect one ditch before its due day and see the condition and next due day update.
- **Teaching order:** condition and due day, inspect, service effects, failure and blocked field, repair with a work order.
- **Safe practice:** a starter ditch far from harvest lets the first overdue inspection be survivable.

## Usability risks

- **Letting the inspection go overdue** - prevention: the due-day countdown, Inbox reminder and Deadline wall item; recovery: "Inspection overdue" explains the higher failure risk and offers `Inspect now`.
- **Repairing without a machine or crew** - prevention: the repair sheet shows the machine and crew before confirm; recovery: "No machine available" offers `Assign another machine` or `Queue the work order`.
- **Reading a field block as a crop problem** - prevention: the blocked banner names `ditch D-2` and links to the card; recovery: the banner offers `Repair ditch`, `Inspect` and `Choose another field`.
- **Treating storm damage as random** - prevention: the receipt states condition lost, the cap and the NAV change; recovery: the protection action is offered before the next storm.
- **A missing condition or cost read as zero** - prevention: an absent value shows `Not published` with a `Why?` note; recovery: Records > Infrastructure shows the last settled value and the journal line.
- **Two failure banners for one ditch** - prevention: one banner per blocked field that replaces rather than appends; recovery: dismissing it keeps the field's blocked chip and the repair path.

## Emotional experience and pacing

- **Before:** stewardship and quiet awareness of the drainage.
- **During:** a satisfying inspection rhythm with a little risk.
- **After:** relief when a field reopens; responsibility when a failure was avoidable.
- **Peak and ending:** the repaired field banner clearing is the peak; the receipt with avoided loss is the ending.

## Juice and feedback moments

- **Inspection receipt** (level 2): the condition ring moves and the new due day prints; reduced motion: instant ring; sound: none.
- **Failure at night** (level 2): the card turns red and the field banner appears; reduced motion: static banner; sound: none.
- **Repair complete** (level 3): the condition ring refills and the blocked banner clears; reduced motion: final state; sound: gravel, opt-in.
- **Storm protection** (level 1): the protection price and covered ids show before the event; reduced motion: same; sound: none.

## Open questions

- Is 90 days long enough that students forget, and is the reminder the only thing saving them?
- Does a failed ditch read as fair when the inspection was overdue?
- Should the service effect be a percentage or a plain "field blocked" state?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every irreversible or expensive action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] A student can explain the 90-day inspection rhythm and why overdue is risky.
- [ ] Condition, due day and failed state are visible without opening a report.
- [ ] A failed ditch blocks the named field with a reason and a repair path.
- [ ] Repairing restores condition and visibly reopens the field.
- [ ] Storm damage is capped, explained and reflected once in NAV.
- [ ] A rejected action never changes condition, cash or access.
- [ ] The inspection and repair sheets show cost, crew hours, days and condition after before confirm.
- [ ] The blocked-field banner names the ditch and the field and offers `Repair ditch`, `Inspect` and `Choose another field`.
- [ ] Condition reads as a number, a word and a shape; a missing value reads `Not published`, never zero.
- [ ] Storm protection is priced per asset with the covered assets listed before the event.
- [ ] A test names the behaviour: an overdue uninspected ditch can fail at night and the failure receipt names the field.

## Core dependencies (out of scope)

- A live service effect from ditch condition to drainage and field access is engine-owned; the UI cannot invent it.
- An asset list in the observation projection is needed for a watchlist; status reads alone are not enough.
- Storm and flood damage must target infrastructure assets in the engine.
- NAV must price the asset from one authority, and the UI must read that value rather than guess.
- Inspection risk and seeded outcomes are engine rules; the UI can only preview and explain them.
