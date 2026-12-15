# Skid loader pallet forks - gameplay UX prompt

> Adapted from `prompts/plan-prompt/equipment-41-skid-loader-forks.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

You are the one who moves the heavy stuff: pallets of seed, lumber, a crate of parts. The forks are the narrow, precise attachment, and using them well feels like being the farm's hands.

## Goals

- Make the forks a distinct machine: new $1,650, used $825, lease $44/month, instant delivery.
- Teach mount/switch (0.5 h, 8 kph) and self-propelled operation.
- Make construction work concrete: bound `construct` orders add 10% structure condition, once per order.
- Show wear, 5 L/h fuel from the loader's 70 L tank, service, lay-up and resale.
- Expose condition, hours, attachment state and next action.

## Where it appears

- **Guided Farm:** Shop card "Skid loader pallet forks"; Plan-queue "Handle materials"; structure quick action; Inbox job report; journal; Holdings.
- **Manual:** Machinery tools and attachment picker; construct work-order form.
- **AI cockpit:** Trace shows the forks chosen, materials moved, condition gain and sale.

## Core loop

1. **Notice** a material-handling or structure task.
2. **Choose** buy, used, lease or mount the forks.
3. **Confirm** the loader + forks and the job.
4. **Work** and see the result.
5. **See** fuel, hours, wear and ledger.
6. **Decide** service, repair, lay up or sell.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Buy new/used / lease | Shop → Attachment | Price tab | Owned; used = condition 58, 2,000 h |
| Configure / mount | Loader detail → Configure | Loader, forks | Bound; 0.5 h switch |
| Start construct order | Structure → Work order | Structure, job | Bound work order |
| Service / repair | Attachment detail | Option | Restored condition; cost |
| Lay up / sell | Attachment detail | Shed / sale type | Stored or disposed |

- Loader, attachment and the pallet or material lot are named pickers from the farm's own lists, never typed ids; the price tab defaults to new and condition is bounded 0-100% with whole hours.

## Screens and panels

- **Shop card:** 1.2 m width (narrow), "Material handling / construction", instant delivery, three labelled prices.
- **Loader bay:** three slots with forks mounted, switch pill.
- **Attachment detail:** condition, hours, service due, last job, next action.
- **Construct job card:** structure, condition before/after (+10%), hours, fuel, idempotency note.
- **Journal:** condition gain, fuel, wear, cash.

## Feedback and consequences

- **Before:** gain preview, switch time, fuel estimate.
- **After:** "+10% structure condition", fuel and wear lines.
- **Warnings:** wrong attachment, wet/grounded site, reserve fuel.
- **Distinctness:** forks are their own Holdings row and NAV line.
- **Receipt, in the dialog:** the material-move or construct card keeps the outcome on screen - pallet moved, "+10% structure condition", fuel and wear lines - with "Do another" instead of a closing toast.
- **Deal visible before commitment:** before the job binds, the card shows condition before → after, 0.5 h switch, estimated fuel with the 5 L reserve, and the loader's 70 L tank level.

## Progression and unlocks

- Appears with the skid loader.
- Tutorial chain: mount → move materials → one construct job → service → sell.
- Later objectives: keep the attachment serviceable all season, compare lease vs buy, avoid a breakdown.

## Failure and recovery

| Situation | Message | Recovery |
|---|---|---|
| No loader | "Select a skid loader first." | Shop |
| Wrong attachment | "This job needs the bucket." | Switch |
| Wet/grounded | "Too wet / grounded." | Wait, force or repair |
| Empty tank | "Refill queued." | Wait |
| Breakdown | "Forks damaged." | Repair |
| Lien-blocked sale | "Release the lien first." | Lien action |

## Workers and automation

- Operator required; crew panel shows them.
- Batch: mount, handle materials, construct, service.
- Queued work resolves at Night.

## Accessibility and comfort

- Keyboard-first pickers and confirms.
- Text + icon status.
- Units: m, h, L, %, $.
- Reduced motion.
- Screen-reader labels.
- At 360 px the three-slot bay stacks vertically, mount pills and confirm buttons are 44 px targets, and nothing scrolls sideways.
- Axe serious/critical clean on the shop card and the job card; the visible "Material handling / construction" text is part of the attachment's accessible name.

## Player mental model and learnability

- **Prerequisites:** the student knows pallets and materials must be moved and that the loader mounts one attachment at a time.
- **Likely misconception:** the forks are just a narrower bucket. Forks are for material handling and still bind a construct order; the job form must say what the job needs.
- **First success:** mount the forks, move one material load, and complete one construct order with the +10% receipt.
- **Teaching order:** forks as an asset, prices, mount and switch, material handling, construct order, service.
- **Safe practice:** one light pallet on level ground before a structure job.

## Usability risks

- **Using forks for a job that needs the bucket** - prevention: the required-attachment chip sits on the work-order form; recovery: the refusal names the bucket and offers the switch.
- **Expecting precision from a narrow attachment on rough ground** - prevention: the site state (wet, frozen, grounded) shows before binding; recovery: wait or accept the wear.
- **Treating the forks as a separate machine in Holdings** - prevention: the row names the parent loader; recovery: the NAV line keeps the attachment and loader distinct but linked.
- **Losing a queued job in the Night resolve** - prevention: the job card stays open with its state; recovery: the pass card and journal show fuel, wear and result.
- **A greyed "Handle materials" with no reason** - prevention: the option states why (no loader, wrong attachment, grounded) beside it; recovery: one link each to shop, switch or repair.
- **A missing fuel figure read as zero** - prevention: an unknown burn prints "not published", never 0 L; recovery: the job report fills in actual litres and hours.

## Emotional experience and pacing

- **Before:** the practical satisfaction of having the right tool for heavy things.
- **During:** careful, precise moves - the narrowest attachment should feel the most exact.
- **After:** a tidy stack and a job done.
- **Peak and ending:** a clean material move is the peak; the condition and service line is the ending.

## Juice and feedback moments

- **Fork mount** (level 2): the tines slide into the bay and the mount pill shows 0.5 h; reduced motion: instant swap; sound: pin click, opt-in.
- **Material move** (level 2): the pallet snaps to the tines and settles on the pad; reduced motion: instant placement; sound: none.
- **Construct complete** (level 3): the structure bar gains its segment and the receipt stamps; reduced motion: final bar; sound: wood creak, opt-in.
- **Wear chip** (level 1): condition text updates; reduced motion: same; sound: none.

## Open questions

- Do students ever choose the forks over the bucket for construction, or is the bucket always first?
- Is the 1.2 m narrowness a felt advantage anywhere on the map?
- How should three attachments share one loader's tank in the UI without confusing the player?

## Acceptance criteria

- [ ] A student can buy, mount, work and sell the forks without JSON.
- [ ] They are distinct from the loader in Holdings and NAV.
- [ ] New/used/lease prices are labelled.
- [ ] Switch time is visible.
- [ ] A construct order adds 10% exactly once.
- [ ] Fuel comes from the loader tank with the reserve respected.
- [ ] Service/repair/lay-up settle once.
- [ ] Refusals are specific and safe.
- [ ] The AI cockpit can replay the job.
- [ ] No raw tool name, JSON or attachment id appears on a player surface; the pallet or lot is picked by name.
- [ ] Every number is bounded and unit-labelled (m, h, L, %, $); the used price shows condition 58% and 2,000 h before purchase.
- [ ] The job preview shows condition before → after, switch time and fuel against the 70 L tank with the reserve respected, and the receipt stays in the dialog.
- [ ] At 360 px there is no horizontal overflow, controls are 44 px targets, and axe reports no serious/critical violations.
- [ ] A test names the once-per-order +10% gain and the wrong-attachment refusal.

## Core dependencies (out of scope)

- Construction/wear math is engine-side.
- Configure-before-bind refusal is a core workflow dependency.
- Per-attachment economics are not yet evidenced; show actuals, not promises.
