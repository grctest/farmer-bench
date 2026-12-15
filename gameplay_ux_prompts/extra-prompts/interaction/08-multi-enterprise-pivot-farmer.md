# Pivot without breaking the farm - gameplay UX prompt

> Adapted from `prompts/extra-prompts/interaction/08-multi-enterprise-pivot-farmer.md`. Focus: a seeded pivot into livestock, bees, machinery and land grows the active enterprises, keeps the season's shape, and leaves the whole-farm plan valid and re-baselined.

## Player fantasy

Halfway through the season you decide to diversify - a small herd, some hives, a machine, a field. You want the pivot to feel like a bold but safe business move: the farm gets bigger, your plan gets updated rather than silently invalidated, and the season keeps its familiar rhythm. You want the "we did this" moment, not the "what broke?" moment.

## Goals

- **Pivot through real purchases:** livestock, bees, machinery and land activate only through the concrete shop actions, each with a real effect.
- **Plan stays valid:** the recorded whole-farm plan is never silently discarded; it is either still valid or explicitly re-baselined by the player.
- **Domains grow:** new enterprises appear on the Farm board and in the plan's coverage.
- **Same season shape:** the day count, the four phases and the ruleset are unchanged by the pivot.
- **State stays sound:** after the pivot, no half-filled enterprise state (a pen without animals, a hive site without hives) is presented as working.
- **Comparable runs:** the player can compare a pivot season with a no-pivot season under the same seed.

## Where it appears

- **Guided Farm:** the **Farm plan** panel (recorded plan, coverage, superseded versions), the Enterprises strip, the Shop purchase dialogs, and the pivot journal recap.
- **Manual:** `buy_livestock`, `manage_bees` establish, `buy_machine`, `buy_land` forms plus a plan record/replace form.
- **AI cockpit:** each purchase call with the domain delta and the plan's before/after state.

## Core loop

1. **Notice** the plan panel and Enterprises strip before the pivot: what the farm is and what it plans.
2. **Choose** a purchase from the Shop; the dialog previews the cost, the domain it activates, and "your plan will need updating".
3. **Confirm** and see the enterprise chip activate, the receipt post, and the plan panel show an Update plan chip.
4. **See** the pivot recap: domains added, cards added, chores added, season unchanged.
5. **Plan** by recording a revised same-year plan; the old plan is kept as a dated version and the new one becomes the queryable baseline.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Read the plan | Farm plan panel | - | Current plan, coverage, versions |
| Preview a pivot purchase | Shop dialog | Item | Cost, domain delta, plan impact warning |
| Buy livestock | Shop > Livestock | Species, head | Herd active, plan coverage changes |
| Establish bees | Shop > Apiary | Site, hives | Bees active |
| Buy a machine | Shop > Machinery | Model | Machinery active after delivery |
| Buy land | Shop > Land | Parcel | Acreage grows, plan coverage stale |
| Update the plan | Plan panel > Update | Enterprise list, intentions | New baseline; old plan kept as version |

- Head count, hive count and parcel are bounded whole-number pickers (minimum 1, maximum the farm's capacity or advertised stock) with species, site, machine model and parcel chosen from the served lists - the purchase dialog never asks for a typed id, and the plan update is a checklist of enterprises plus intention tags, not free text.
- Every money figure in the dialog (price, financing per period, plan total) carries the currency unit and tabular figures, and the plan-update form defaults to the current plan's enterprises with the new one pre-checked.

## Screens and panels

- **Farm plan panel:** current plan summary, enterprise coverage chips, a "recorded on day N" stamp, a version list, and a coverage warning when the farm has enterprises the plan does not mention.
- **Pivot recap:** a journal-styled card - "You added Livestock and Machinery on day 128. The season still runs 365 days." with cost total.
- **Purchase dialog:** price, financing, domain activated, chores added, plan impact.
- **Plan version compare:** old vs new side by side, differences highlighted.
- **Empty state:** "No plan recorded. Record one to guide the season and update it when you pivot."

## Feedback and consequences

- **Before commitment:** the dialog warns "This enterprise is not in your plan - you'll be asked to update it", and shows the exact cost.
- **After commitment:** receipt, journal line, and an Update plan chip that never disappears until handled.
- **Plan stale state:** the plan panel shows the old plan greyed with "Recorded before your pivot on day 128" and the new enterprise list it is missing.
- **Invalid state:** if a purchase leaves an enterprise incomplete (no pen, no hive site), the card says so and the plan update is blocked until it is resolved.
- **Never hide:** that machinery slots start on delivery, or that land purchase changes the acreage every plan number is based on.

- **In-dialog receipt:** the purchase dialog ends on a receipt - item, price, financing, domain activated, chores added, and the plan status ("plan needs updating") - with "Update plan" and "Done" right there; the plan update ends on a receipt naming the new version and the day it was recorded.
- **The deal is visible before commitment:** the review step shows the exact cost, the cash after, the domain delta and the plan consequence in one block, and for land the changed acreage that every plan number will be based on.

## Progression and unlocks

- **New player:** a plan is not required; the pivot lesson starts with one cheap enterprise.
- **Early:** the first plan record and the first Update plan chip.
- **Mid:** a four-way pivot (livestock, bees, machinery, land) with a plan version compare.
- **Later:** comparing two seasons under the same seed, one pivot and one not, to see the cost and the diversification upside.
- The plan panel grows from a single line to a versioned list.

## Failure and recovery

- "Livestock needs a pen. Nothing was charged and your plan is unchanged." -> a build-pen action in the dialog.
- "The plan update failed: one enterprise is missing its setup." -> a checklist of what each enterprise needs.
- "This land purchase makes two plan fields stale." -> the plan compare highlights them and offers an update.
- Every refusal keeps the plan and the farm state intact and visible.

## Workers and automation

- New enterprises add chores; the crew panel groups them by enterprise and the plan's coverage chip shows whether chores are staffed.
- Night automation toggles appear per enterprise in the plan update step, so the player can decide what runs unattended during the pivot.
- Owner hours are shown as one shared budget across the added enterprises.

## Accessibility and comfort

- Plan coverage chips are icon + name + state word (Covered, Missing, Stale).
- Version compare uses text labels plus an outline, not color alone.
- Money and acreage carry units and tabular figures.
- Keyboard: the version list is a table; the Update plan flow is a form with the preview before save.
- Reduced motion: the pivot recap appears instantly with a short outline on the new chips.
- Plain copy: "re-baseline" is shown as "update your plan".

- Keyboard path: the version list is arrow-navigable, the purchase dialog returns focus to the Shop item on close, and the plan-update form traps focus with Escape guarded while it is dirty.
- 360 px: the version compare stacks old above new instead of side by side with no horizontal overflow; chips and confirm buttons are 44 px; axe is clean for serious/critical issues with the purchase and plan-update dialogs open; coverage chips' names include their visible state word ("Livestock - Missing").

## Player mental model and learnability

- **Prerequisites:** the student knows a plan is a list of intentions and that enterprises can be added mid-season.
- **Likely misconception:** buying an enterprise automatically updates the plan. The Update plan chip and the stale warning must prove otherwise.
- **First success:** a pivot that activates one enterprise and a plan update that takes effect in the same day.
- **Teaching order:** plan -> purchase -> domain grows -> plan stale -> update -> compare versions.
- **Safe practice:** Practice mode with a cheap machine first; the land purchase, which cannot be undone, comes last with a second confirmation.

## Usability risks

- **The plan silently disappears** - prevention: versions are never deleted; recovery: restore a previous version.
- **A purchase looks active but its enterprise is not** - prevention: setup checklist before the purchase settles; recovery: the card names the missing piece.
- **The pivot is assumed to change the season structure** - prevention: the recap repeats "same 365 days, same four phases"; recovery: a Season card link.
- **Trust risk: the plan's enterprise count disagrees with the Enterprises strip** - prevention: both read the same engine domain set; recovery: a refresh action and a "why is this different" note.

- **The Update plan chip is dismissed without a plan update** - prevention: the chip persists until handled and the plan panel keeps the stale warning; recovery: the purchase receipt still carries the Update plan action.
- **A purchase settles while its setup checklist is invisible** - prevention: the dialog lists the missing piece (pen, hive site, delivery day) before confirm, and nothing is charged while it is unresolved; recovery: the build-pen or wait-for-delivery action sits in the dialog.

## Emotional experience and pacing

- **Before:** ambition mixed with the fear of breaking something.
- **During:** decisive purchases with clear consequences.
- **After:** pride in a bigger, still-coherent farm.
- **Peak and ending:** the peak is the moment the revised plan supersedes the old one and the farm board shows the new enterprises covered; the ending is the version compare that shows how far the farm has come. Remove the fear that the pivot quietly invalidated something.

## Juice and feedback moments

- **Enterprise chip activates** (level 2): the chip fills and the plan panel's coverage chip flips to Missing; reduced motion: instant; sound: soft latch, opt-in.
- **Plan superseded** (level 3): the new version slides in with the old one stamped "day 128 version" and a compare link; reduced motion: static stamp; sound: quiet stamp, opt-in.
- **Pivot recap** (level 2): the recap card counts domains added and repeats the unchanged season line; reduced motion: static card; sound: none.

## Open questions

- Should the game ever block a purchase until the plan is updated, or is a persistent reminder enough?
- How many plan versions should be kept before archiving?
- Is "land" best taught as a plan-coverage change or as a separate expansion lesson?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Each pivot purchase (livestock, bees, machinery, land) activates its enterprise only through a real shop action and appears on the Farm board.
- [ ] A recorded plan is never silently invalidated; after a pivot the player sees a stale warning and an explicit update action.
- [ ] A revised same-year plan supersedes the old one as the baseline while the old version stays inspectable.
- [ ] The pivot recap states that the season length and phase structure are unchanged.
- [ ] Incomplete enterprise setup is surfaced as a plain checklist, never as a working enterprise card.
- [ ] The purchase dialog shows price with unit, cash after, the domain delta and the plan consequence (and changed acreage for land) before confirm, and ends in an in-dialog receipt with the plan status.
- [ ] Head counts and parcels are bounded pickers fed from served lists; no purchase requires a typed id.
- [ ] At 360 px the version compare stacks with no overflow, targets are 44 px, and axe is clean for serious/critical issues with the dialogs open.
- [ ] A test names the pivot: buying one enterprise leaves the plan stale, updating supersedes it, and the old version stays inspectable.

## Core dependencies (out of scope)

- Domain activation from state presence and the fixed tick-system list are engine-owned; the UI displays them.
- Plan persistence, versioning and supersession rules are engine-owned; the UI mirrors them and never edits history.
- Purchase routing, delivery and setup requirements are engine state; the UI does not assume a purchase is instantly productive.
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.
