# Skid loader blade - gameplay UX prompt

> Adapted from `prompts/plan-prompt/equipment-40-skid-loader-blade.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

You are grading the yard and pushing snow before the animals and the crew have to walk through it. The blade is the widest attachment, and using it well feels like tidying the whole farmstead in a few passes.

## Goals

- Make the blade a distinct, purchasable machine: new $1,800, used $900, lease $48/month, instant delivery.
- Teach mount/switch (0.5 h, 8 kph) and that it is self-propelled with the loader.
- Make construction work concrete: bound `construct` orders add 10% structure condition, once per order.
- Show wear, 5 L/h fuel from the loader's 70 L tank, service, lay-up and resale.
- Expose condition, hours, attachment state and next action.

## Where it appears

- **Guided Farm:** Shop card "Skid loader blade"; Plan-queue "Grade the yard" / "Clear snow"; structure quick action; Inbox job report; journal; Holdings.
- **Manual:** Machinery tools and attachment picker; construct work-order form.
- **AI cockpit:** Trace shows the blade choice, job, condition gain and sale.

## Core loop

1. **Notice** a structure or yard task and the weather.
2. **Choose** buy, used, lease or mount the blade.
3. **Confirm** the loader + blade and the job.
4. **Work** and see the structure/ground result.
5. **See** fuel, hours, wear and ledger.
6. **Decide** service, repair, lay up or sell.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Buy new/used / lease | Shop → Attachment | Price tab | Owned; used = condition 58, 2,000 h |
| Configure / mount | Loader detail → Configure | Loader, blade | Bound; 0.5 h switch |
| Start construct order | Structure → Work order | Structure, job | Bound work order |
| Service / repair | Attachment detail | Option | Restored condition; cost |
| Lay up / sell | Attachment detail | Shed / sale type | Stored or disposed |

- Loader, attachment and work-order structure are chosen from named pickers, never typed ids; the price tab defaults to new, the sale quantity to zero, and condition is a bounded 0-100% with hours as whole numbers.

## Screens and panels

- **Shop card:** 2.1 m width (widest), "Construction / grading / snow", instant delivery, three labelled prices.
- **Loader bay:** three attachment slots with the blade mounted, switch pill.
- **Attachment detail:** condition, hours, service due, last job, next action.
- **Construct job card:** structure, condition before/after (+10%), hours, fuel, idempotency note.
- **Journal:** condition gain, fuel, wear, cash.

## Feedback and consequences

- **Before:** gain preview, switch time, fuel estimate, weather wear.
- **After:** "+10% structure condition", fuel and wear lines.
- **Warnings:** wrong attachment for the job, wet/frozen site, grounded machine, reserve fuel.
- **Distinctness:** the blade is its own Holdings row and NAV line.
- **Receipt, in the dialog:** after the construct order the job card stays open with the seal, "+10% structure condition" (before → after), hours, litres drawn and wear, and a "Do another job" action - the result never vanishes into a toast.
- **Deal visible before commitment:** the order review restates condition before → after, 0.5 h switch, estimated fuel against the 70 L tank with the 5 L reserve marked, and any repair cash, so the player confirms a full picture rather than a bare button.

## Progression and unlocks

- Appears with the skid loader.
- Tutorial chain: mount → one grading job → one snow/weather job → service → sell.
- Later objectives: keep a structure above a condition target through winter, compare lease vs buy, and complete a season without a breakdown.

## Failure and recovery

| Situation | Message | Recovery |
|---|---|---|
| No loader | "Select a skid loader first." | Shop |
| Wrong attachment | "This job needs the bucket." | Switch |
| Wet/grounded | "Too wet / grounded." | Wait, force or repair |
| Empty tank | "Refill queued." | Wait |
| Breakdown | "Blade damaged." | Repair |
| Lien-blocked sale | "Release the lien first." | Lien action |

## Workers and automation

- Operator required; crew panel shows them.
- Batch: mount, grade, clear snow, service.
- Queued work resolves at Night.

## Accessibility and comfort

- Keyboard-first pickers and confirms.
- Text + icon status.
- Units: m, h, L, %, $.
- Reduced motion.
- Screen-reader labels.
- At 360 px the loader bay stacks its three attachment slots in one column with 44 px switch and price buttons and no horizontal overflow.
- Axe serious/critical clean on the shop card and the construct job card, with the visible "Construction / grading / snow" wording matching the attachment's accessible name.

## Player mental model and learnability

- **Prerequisites:** the student knows the skid loader can mount different attachments and that the blade is for grading and snow.
- **Likely misconception:** the widest attachment is best for every job. The blade handles grading and snow, but a structure construct order may still need the bucket; the job form must name the needed attachment.
- **First success:** mount the blade, grade the yard or clear snow once, and see the structure or ground result with the fuel and wear lines.
- **Teaching order:** blade as its own asset, three prices, mount and switch, grading versus snow jobs, wear and service.
- **Safe practice:** one light grading job on a dry yard before a winter snow job.

## Usability risks

- **Taking the blade to a job that needs the bucket** - prevention: the work-order form shows the required attachment as a chip; recovery: the refusal says "This job needs the bucket" and links to the switch.
- **Working a wet or frozen site** - prevention: the weather wear warning appears before the order binds; recovery: wait, force with the visible wear, or repair first.
- **Reading the blade as a separate vehicle** - prevention: it stays an attachment row with the loader named as the base; recovery: the Holdings row and NAV line keep the parent link.
- **Ignoring the reserve** - prevention: the fuel line shows the 5 L reserve and the tank source; recovery: refuel the loader, then the job is queued.
- **A disabled "Start construct" with an invisible reason** - prevention: the button carries the block on its face (wrong attachment, grounded, too wet); recovery: each reason links to the switch, repair or wait action.
- **Reading the fuel estimate as settled litres** - prevention: the order card marks litres "(estimate)" and the job report replaces them with actuals; recovery: the report keeps estimate and actual side by side.

## Emotional experience and pacing

- **Before:** the urge to tidy the whole farmstead.
- **During:** broad, satisfying passes with visible ground change.
- **After:** a clean yard and a worn edge that needs service.
- **Peak and ending:** the first cleared yard is the peak; the service-or-sell choice is the ending.

## Juice and feedback moments

- **Snow clear** (level 3): the drift thins along the blade path and the yard brightens; reduced motion: instant cleared tiles; sound: blade scrape, opt-in.
- **Grading pass** (level 2): a level line settles on the ground strip; reduced motion: final line; sound: gravel, opt-in.
- **Switch attachment** (level 2): the blade drops into the bay and the mount pill shows 0.5 h; reduced motion: instant swap; sound: pin click, opt-in.
- **Wear update** (level 1): the condition chip changes with text; reduced motion: same; sound: none.

## Open questions

- Should grading and snow clearing have different juice budgets, or one shared quiet pass?
- Does a student understand why a wider blade is not always the right attachment?
- Is 2.1 m meaningful on the map, or just a number on the shop card?

## Acceptance criteria

- [ ] A student can buy, mount, work and sell the blade without JSON.
- [ ] It is distinct from the loader in Holdings and NAV.
- [ ] New/used/lease prices are labelled.
- [ ] Switch time is visible.
- [ ] A construct order adds 10% exactly once.
- [ ] Fuel comes from the loader tank with the reserve respected.
- [ ] Service/repair/lay-up settle once.
- [ ] Refusals are specific and safe.
- [ ] The AI cockpit can replay the job.
- [ ] No raw tool name, JSON or attachment id appears on the shop card, job card or receipt; ids stay in the title.
- [ ] Every number is bounded and unit-labelled (m, h, L, %, $); the used price shows condition 58% and 2,000 h before purchase.
- [ ] The construct order shows condition before → after, switch time and fuel estimate with the reserve before it binds, and ends in an in-dialog receipt.
- [ ] At 360 px there is no horizontal overflow, slots and buttons are 44 px targets, and axe reports no serious/critical violations.
- [ ] A test names the once-per-order condition gain and the reserve-fuel refusal.

## Core dependencies (out of scope)

- Construction/wear math is engine-side.
- Configure-before-bind refusal is a core workflow dependency.
- Per-attachment economics are not yet evidenced; show actuals, not promises.
