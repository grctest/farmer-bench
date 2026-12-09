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

## Core dependencies (out of scope)

- Construction/wear math is engine-side.
- Configure-before-bind refusal is a core workflow dependency.
- Per-attachment economics are not yet evidenced; show actuals, not promises.
