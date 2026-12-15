# Culvert - gameplay UX prompt

> Adapted from `prompts/plan-prompt/infra-02-culvert.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

There is a road over the water, and under it a culvert you cannot see. When it silts up or a flood bends it, the lane holds water, the field gets wet and machines stop. You want to be the farmer who inspects the crossing on a 120-day rhythm, protects it before a storm, and gets it fixed with a real crew.

## Goals

- Make a hidden asset understandable: a water crossing with condition, a 120-day inspection clock and a clear service role.
- Show two consequences in one card: lane access and drainage.
- Make flood damage feel fair: capped, explained and preventable with a priced protection action.
- Let a student repair through a construct work order and see the water go down and the lane reopen.
- Keep the asset in NAV honestly: a failed culvert costs value once, and repair restores it.

## Where it appears

- **Guided Farm:** `Buildings & works` card, `Drainage and crossings` group. A `Culvert C-1` row with `Inspect in N days`, condition and a `Lane` service chip. A blocked lane or field shows a pinned banner. Storm warnings offer `Protect assets` here.
- **Manual:** `More tools` -> `Infrastructure` with an asset picker and inspect, repair, construct and protect actions. The service-effects panel lists the lane and fields served.
- **AI cockpit:** an `Infrastructure watchlist` row per culvert with condition, due day, flood exposure and the model's calls, plus the resulting notices.

## Core loop

1. The player sees `Culvert C-1 - 120-day inspection due` and a service chip for the lane.
2. They open the card and check the crossing's condition and the fields it drains.
3. They choose `Inspect` and read the risk before confirming.
4. A storm warning appears; they choose `Protect from flood` and see the price and the protected ids.
5. The storm passes; the receipt shows damage and the cap. They repair through a work order.
6. The lane reopens and the field drainage chip improves; the NAV line recovers.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Inspect culvert | Asset card | Asset, crew | Reveals condition and failure risk |
| Repair culvert | Asset card or banner | Work order, machine, crew | Restores condition and service after the job |
| Construct improve | Asset card > `Improve` | Job type, machine, crew | Adds condition in bounded steps |
| Protect from flood | Storm warning | Asset ids | Records protection and shows the price |
| View service effects | Asset card | None | Lane and field effects with a `Why?` note |
| Schedule inspection | Asset card | Day, crew | Queues the inspection |
| Assign crew | Work order | Worker, machine | Binds capacity |

- Money clamps at cash on hand; inspection days are bounded with the due day as default; the storm window is a game-day countdown, not a timestamp.
- Asset, crew and machine fields are pickers from the farm's own crossings, workers and machines; an unavailable entry keeps its reason instead of disappearing.

## Screens and panels

- **Culvert card:** id, condition ring, `Due day`, `Overdue`, status, `Serves: Lane north, Field 3`, last inspected, and a flood-exposure chip.
- **Inspection sheet:** cost, crew hours, risk band and what a failure would mean for the lane and field.
- **Storm warning card:** event name, expected window, exposed assets, `Protect` price and the cap on damage. The player sees the choice before the event.
- **Repair sheet:** machine and crew, days, cost, condition after, and the service restored.
- **Receipts:** flood damage with the cap, inspection result, failure notice, repair complete, NAV delta.
- **Records > Infrastructure:** all crossings with status and history.
- **Empty state:** "No culvert yet. A culvert carries water under a lane. Add one to improve drainage and keep access open."

## Feedback and consequences

- **Before inspection:** risk and cost, not a mystery roll.
- **After inspection:** condition delta and next due day, with last inspected updated.
- **On failure:** a notice names the culvert, the lane and the field, and a banner offers `Repair`.
- **On storm:** if protected, a receipt says `Protected - damage reduced`; if not, damage is applied up to the published cap and explained.
- **On repair:** cost once, condition restored, lane chip clears, field drainage improves.
- **Warnings:** `Storm coming`, `Overdue`, `Lane blocked`, `Condition low`.
- **No silent writes:** NAV changes appear in the journal with the reason.
- **In-dialog receipt:** inspection and repair keep condition before → after, new due day, cost and the service restored on screen; storm protection returns `Protected - damage reduced` with the covered ids.
- **Deal visible before commitment:** the storm card shows the protection price, exposed assets and damage cap before the event; the repair sheet shows machine, crew, days and cost before confirm.

## Progression and unlocks

- Unlocks with the first drainage or crossing tutorial, after a ditch.
- Later: multiple crossings, flood protection, and a `Storm readiness` objective.
- Mastery badge: "Protected a crossing before a storm" and "Kept the lane open through a wet season".

## Failure and recovery

- `Culvert overdue.` Explains the risk and offers `Inspect`.
- `Lane blocked by failed culvert.` Offers `Repair` and `Use another route` if one exists.
- `Not enough cash.` Shows the gap and alternatives.
- `No machine assigned.` Offers to queue or pick another machine.
- `Flood damage already applied.` Read-only receipt; no duplicate.
- `Pledged asset.` Names the lien and release path.
- A rejected action changes nothing.

## Workers and automation

- A `drainage crew` and machine do the work; the work order shows hours, fatigue and availability.
- Automation can watch the due day and storm alerts; protection and repair need confirmation.
- A `foreman` suggestion can rank crossings by flood risk.
- The AI cockpit shows each decision and the service change.

## Accessibility and comfort

- Condition and status are words plus numbers plus colour.
- The flood warning uses a countdown in game days, not a real-time flash.
- Service chips have text and a list alternative.
- Keyboard path and focus return.
- Amounts use separators and units; `culvert` is explained in one sentence.
- Reduced motion keeps the card update readable.
- At 360 px the culvert card and the storm warning stack with no horizontal scroll; `Protect`, `Inspect` and `Repair` keep 44 px targets.
- Axe is clean (no serious/critical) on the culvert card and the storm warning; the protection button names its price (`Protect assets - $X`).

## Player mental model and learnability

- **Prerequisites:** the student knows water crosses under roads and that a lane carries machines.
- **Likely misconception:** the culvert is invisible, so it is unimportant. One card must show both lane access and drainage; the service chips are the visible face of a hidden asset.
- **First success:** inspect one culvert before its 120-day due day, then protect it before a storm.
- **Teaching order:** what a culvert does, condition and due day, inspect, lane and field effects, flood protection, repair.
- **Safe practice:** a first storm with a low-cost protection option makes the choice reversible.

## Usability risks

- **Skipping the inspection** - prevention: the due-day chip and the storm-window warning sit on the card; recovery: `Culvert overdue` explains the risk and offers `Inspect`.
- **Ignoring the flood warning** - prevention: the storm card lists exposed assets, the protection price and the damage cap before the event; recovery: unprotected damage is applied up to the cap and explained.
- **Blocked lane with no route** - prevention: the failure banner names the lane and field; recovery: `Repair` or `Use another route` if one exists.
- **Duplicate storm damage** - prevention: the damage receipt is read-only once applied; recovery: the journal shows the single NAV change.
- **A disabled `Protect` with no visible reason** - prevention: when cash is short the button says `Not enough cash ($X short)` instead of going silent; recovery: the card offers `Sell grain` or protecting only the highest-exposure asset.
- **A missing flood cap read as unlimited** - prevention: an absent cap shows `Not published` and the receipt never invents one; recovery: the journal shows the single NAV change with its source line.

## Emotional experience and pacing

- **Before:** low awareness of an unseen asset.
- **During:** discovery and a satisfying protect-before-storm choice.
- **After:** relief that the lane stayed open.
- **Peak and ending:** the storm passing with reduced damage is the peak; the repair receipt and NAV recovery are the ending.

## Juice and feedback moments

- **Inspection** (level 2): the condition ring updates and the lane chip refreshes; reduced motion: instant; sound: none.
- **Storm protection** (level 1): protected asset chips lock in before the event; reduced motion: same; sound: none.
- **Storm receipt** (level 2): damage and cap appear in one card; reduced motion: static receipt; sound: none.
- **Lane reopens** (level 3): the blocked banner clears and the queued work starts; reduced motion: final state; sound: none.

## Open questions

- Does an invisible asset ever feel worth caring for without a failure first?
- Is flood protection priced so a student can rationally say yes?
- Should the culvert card lead with the lane or with the drainage effect?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every irreversible or expensive action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] A student can explain what a culvert does and why the 120-day inspection matters.
- [ ] The card shows both lane and drainage effects.
- [ ] Flood protection is a real, priced choice shown before the storm.
- [ ] Damage is capped and explained, and NAV moves once.
- [ ] Repair reopens the lane and restores service.
- [ ] A failed asset never silently blocks work.
- [ ] The storm card lists exposed assets, the protection price and the damage cap before the event.
- [ ] Inspection and repair show cost, days and condition after before confirm.
- [ ] A missing cap, price or condition reads `Not published`, never zero or unlimited.
- [ ] Protected and unprotected damage both produce one receipt with the cap applied.
- [ ] A test names the behaviour: protection recorded before a storm reduces the damage and the NAV moves once.

## Core dependencies (out of scope)

- The service effects on lane access and drainage are engine-owned.
- An assets array in the observation view is needed for the watchlist.
- Weather events must target infrastructure assets and respect the protection action.
- The damage caps and NAV pricing must come from one engine authority.
- Inspection risk and seeded outcomes are engine rules.
