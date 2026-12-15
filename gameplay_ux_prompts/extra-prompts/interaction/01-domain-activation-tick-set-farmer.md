# Growing the farm without changing the shape of the season - gameplay UX prompt

> Adapted from `prompts/extra-prompts/interaction/01-domain-activation-tick-set-farmer.md`. Focus: adding an enterprise changes what the farm owns, never the rhythm of the day the player plays.

## Player fantasy

You are the farmer who keeps adding pieces - a pen of animals, a hive, a second machine, one more field - and the farm grows around you. The sun still rises in four phases, the season is still 365 days, and nothing you buy rewires the clock. You want to feel "my farm got bigger", never "my game changed shape".

## Goals

- **Grow the enterprise set honestly:** activating livestock, bees, machinery or land adds its cards, chores and tools because the state really exists, not because a flag was flipped.
- **Keep the day stable:** the four phases, their round budgets and the 365-day season read identically before and after any activation.
- **Keep seasons comparable:** two runs under the same seed and ruleset can be compared even when one has more enterprises active.
- **Validate before running:** a newly active domain is checked for its supporting state before its systems act; a missing piece is a plain-language warning, not a silent no-op.
- **Teach the trade-off:** the student sees what a new enterprise asks of them (chores, cash, attention) before they pay.
- **Protect the plan:** a pivot never silently invalidates the whole-farm plan the player recorded.

## Where it appears

- **Guided Farm:** the Farm board's **Enterprises** strip with domain chips; the Enterprise card for each available domain; the Season card (day, phase, rounds); the journal line for each activation; the plan chip when a plan needs re-baselining.
- **Manual:** the Shop forms `buy_livestock`, `manage_bees` establish, `buy_machine` and `buy_land`, plus a **Farm shape** readout that lists active domains and capabilities.
- **AI cockpit:** the job view shows the active-domain set before and after a call and whether the tick-system list changed (it must not).

## Core loop

1. **Notice** the Enterprises strip: each chip says Active, Available or Needs setup, and the Season card says "Day 40 of 365 - morning - 5 rounds left".
2. **Choose** an enterprise and open its card: what it adds (cards, chores, tools), what it costs, and the line "The shape of the day stays the same".
3. **Confirm** in the action dialog after the preview names the cost, the domain that becomes active, and the chores that will appear.
4. **See** the new chip turn active, the new desk cards appear, a receipt post, and the Season card unchanged.
5. **Plan** the follow-up: assign the new chores, update the whole-farm plan, and check the next morning arrives with the same phases.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Open the enterprise set | Farm board > Enterprises | - | Domain chips with state and capability badge |
| Preview an activation | Enterprise card > Add | Catalog item | Cost, new domain, new chores, "season unchanged" statement |
| Buy livestock | Shop > Livestock | Species, head, pen | Herd exists; Livestock domain active |
| Establish bees | Shop > Apiary | Hive count, site | Colonies exist; Bees domain active |
| Buy a machine | Shop > Machinery | Model, delivery | Machine delivered; Machinery domain active |
| Buy land | Shop > Land | Parcel | Acreage grows; plan coverage changes |
| Record a plan | Farm plan > Record | Enterprise list, intentions | New plan supersedes the old baseline |
| Inspect capabilities | Farm shape | Domain filter | Enabled / present / needs-attention per domain |
| Choose herd details | Shop > Livestock | Species (picker), head (whole number, 1 to pen capacity, default 1), pen (picker with free places) | Preview names the herd size and any pen overflow before paying |

## Screens and panels

- **Enterprises strip:** one chip per domain (Crops, Livestock, Bees, Machinery, Storage, Manure, Aquaculture) with an icon, a state word, and a small capability badge. Locked chips explain how to unlock them in one sentence.
- **Enterprise card:** a "What this adds" list (desk cards, chores, tools), a "What stays the same" line naming the four phases and 365-day season, a cost preview, and one primary Add button.
- **Season card:** day and phase pips with rounds remaining, plus a small lock label: "Enterprise changes never alter the shape of the season."
- **Farm shape panel:** one row per domain - state, capabilities enabled, capabilities present, and a plain-language verdict ("Bees are active but hive storage isn't set up").
- **Activation receipt:** itemized ticket with money posted, tools unlocked, cards added, and the explicit note "No phase or day was inserted."
- **Empty state:** "No extra enterprises yet. Your farm starts with crops; add animals, bees, machines or land whenever you're ready."

## Feedback and consequences

- **Before commitment:** the preview names the exact cost, the domain that becomes active, the chores and cards it adds, and states plainly that phases, rounds and season length are unchanged.
- **After commitment:** a receipt and a journal line such as "Livestock added - the season still runs 365 days in four phases."
- **Needs-attention state:** if a domain activates but its supporting state is incomplete, a card names the missing piece and the enabling action instead of showing a dead button.
- **Plan warning:** after a pivot, the plan panel shows "Recorded before your pivot" with the old enterprise list and an explicit Update plan action.
- **Never hide:** that a machine adds a dispatch slot only once it is delivered and serviceable, or that new land changes the acreage the plan must cover.
- **Estimates vs settled:** projected season value is labelled as an estimate; activation cash and receipts come from the ledger.
- **Deal before commitment:** the activation preview shows cost, cash after, the new chores and the Season card's day, phase and rounds side by side before Add is enabled.
- **Receipt:** the activation receipt stays: itemized money, tools unlocked, cards added and the line "No phase or day was inserted", until dismissed.

## Progression and unlocks

- **New player:** crops only; the strip shows one or two available chips with short, concrete explanations.
- **Early:** livestock and machinery become available after the first season lesson; the Farm shape panel appears.
- **Mid:** bees and storage; the student records and revises a whole-farm plan for the first time.
- **Later:** manure and aquaculture; the student can compare two seasons with different enterprise mixes under the same ruleset and see the same day count and phase structure.
- The Season card stays visible throughout, so complexity grows around a rhythm that never changes.

## Failure and recovery

- "This enterprise needs a pen before animals can arrive." -> a Build pen action in the same dialog; nothing is charged.
- "Bees need a hive site. Nothing was charged." -> a site picker, and the offer stays in the list.
- "The farm can't run this enterprise's systems yet: <capability> is missing." -> the Farm shape row is highlighted and a Report action files it; the card never pretends to work.
- "Your plan still lists crops only." -> an Update plan chip; the old plan is kept as history, not deleted.
- Every refusal stays in the journal with what was and was not charged, and the next valid action.

## Workers and automation

- Each new enterprise adds chores to the crew panel, grouped by enterprise chip (feed animals, check hives, service machines), with a line for what is skipped when nobody is free.
- Night automation toggles appear only for domains that have an automation seam; where none exists the panel says "No night automation for this enterprise yet" rather than showing an empty switch.
- Owner hours are shown as a shared budget: the ancillary-work card and the chore list draw from the same counter, so adding an enterprise visibly competes for the same hands.

## Accessibility and comfort

- Domain chips are never color-only: icon plus name plus state word (Active, Available, Needs setup).
- The Season card's phase pips carry text labels and a screen-reader sentence: "Day 40, morning, 5 rounds left".
- The activation receipt is keyboard reachable, selectable as plain text, and keeps its numbers in tabular figures with units (days, phases, $).
- Reduced motion: the chip appears without bounce, and the Season card never animates when an enterprise is added.
- Plain copy: "tick set" is never shown; the player reads "the shape of the day".
- Keyboard path: the Enterprises strip is a tab list; arrows move between chips, Enter opens the card, Escape returns to the strip, and Add precedes the receipt in tab order.
- 360 px: the strip scrolls in one row without page overflow, enterprise cards stack, and Add is a 44 px target whose name includes the enterprise.

## Player mental model and learnability

- **Prerequisites:** the student knows a farm can run several enterprises at once and that a day is split into parts.
- **Likely misconception:** adding a big enterprise will slow the day down or add a new phase. The Season card must show the same day count and the same four phases before and after.
- **First success:** buying one machine and seeing a new machinery card and slot readout while the day counter is unchanged.
- **Teaching order:** enterprise chip -> what it adds -> "what stays the same" -> activate -> receipt -> update plan.
- **Safe practice:** Practice mode with a cheap machine or a single hive; the irreversible land purchase stays behind a second confirmation until the receipt has been seen once.

## Usability risks

- **The Season card appears to reshuffle after activation** - prevention: pin day, phase and rounds, and repeat "unchanged" in the receipt; recovery: a help link explaining that enterprise activations never insert phases.
- **A new enterprise card looks usable but is dead** - prevention: the capability report marks Needs attention before the card offers an action; recovery: the card names the missing seam and the enabling tool.
- **A bought machine is assumed to add a slot immediately** - prevention: the preview says "slot available when delivered and serviceable"; recovery: the machinery card shows delivery day and condition.
- **Trust risk: the plan still shows the old enterprise mix** - prevention: an Update plan chip appears after every pivot and never auto-overwrites; recovery: the plan panel labels the old plan with its date and enterprise list.
- **A locked chip is disabled with no reason** - prevention: the one-sentence unlock hint sits under the chip; recovery: a link to the shop item that unlocks it.
- **The Enterprises strip overflows on a phone** - prevention: one scrollable row with edge fades and the active chip kept in view; recovery: a "See all" grid one tap away.

## Emotional experience and pacing

- **Before:** curiosity, with a little worry about overextending.
- **During:** the satisfaction of a purchase that fits into a rhythm already understood.
- **After:** ownership and reassurance - a bigger farm, the same day.
- **Peak and ending:** the peak is the first morning after activation, when the new chores appear inside the familiar phase sequence; the ending is a plan that has been consciously re-baselined. Remove the anxiety that the game secretly changed underneath the player.

## Juice and feedback moments

- **Enterprise chip activates** (level 2): the chip fills, new cards settle in under the strip, and the Season card stays perfectly still; reduced motion: instant appearance with a 120 ms highlight; sound: soft latch, opt-in.
- **First chore from the new enterprise** (level 2): the crew-panel line appears with its enterprise tag and settles on assignment; reduced motion: static tag; sound: none.
- **Same-rhythm comparison** (level 3): two season summaries side by side with identical day counts and different enterprise mixes, stamped "Same ruleset, same rhythm"; reduced motion: static stamp; sound: quiet stamp, opt-in.

## Open questions

- Should the Enterprises strip show all domains from the start as locked, or appear progressively as the student is ready?
- Does a student understand "comparable seasons" without a benchmark explanation, or does it need a one-line metaphor?
- Should the receipt prove the tick-system list is identical by name (an expandable detail), or is the "shape of the day" statement enough?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Activating any enterprise changes the Enterprises strip and desk cards but never the day count, phase set or rounds shown on the Season card.
- [ ] The activation preview states cost, new domain, new chores and what stays the same before confirm.
- [ ] A domain with a missing capability seam shows a plain-language Needs attention state, never a working-looking dead card.
- [ ] A recorded farm plan is not silently invalidated by a pivot; the UI offers an explicit update and keeps the old plan visible.
- [ ] Two seasons with different enterprise mixes under the same ruleset show the same season length and phase structure.
- [ ] The enterprise chip's state word (Active, Available, Needs setup) is text, not colour, and the locked hint is one sentence.
- [ ] Add is disabled with a visible reason when a pen or hive site is missing, and enabled once the picker holds a valid value.
- [ ] The activation receipt names the money posted, the tools unlocked, the cards added and "No phase or day was inserted".
- [ ] A 360 px render of the Enterprises strip and the enterprise card has no horizontal overflow.
- [ ] A test would fail if activation changed the day count, phase set or rounds on the Season card.

## Core dependencies (out of scope)

- The engine owns domain resolution from state presence and the fixed tick-system list; the UI only displays them.
- A full per-domain capability report must be published by the engine for the Farm shape panel to be honest.
- Season length, phase windows and round budgets are engine constants; the UI must not imply they are configurable.
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.
