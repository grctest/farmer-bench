# Skid loader bucket - gameplay UX prompt

> Adapted from `prompts/plan-prompt/equipment-39-skid-loader-bucket.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

You are the person with the loader: scooping, moving dirt and gravel, and fixing up the farmstead one structure at a time. The bucket is the cheap, honest workhorse attachment, and every scoop should feel like visible progress on the ground.

## Goals

- Make the attachment a real, distinct machine - not a free label on the loader.
- Teach acquisition: new $1,500, used $750, lease $40/month, instant delivery.
- Show mount/switch cost (0.5 h, 8 kph travel) and the self-propelled nature.
- Make construction work concrete: a bound `construct` work order adds 10% structure condition, once per work order.
- Show wear, fuel from the loader's 70 L tank at 5 L/h, service, lay-up and resale.
- Expose condition, hours, attachment state and the next action.

## Where it appears

- **Guided Farm:** Shop card "Skid loader bucket"; Plan-queue chore "Work on structure"; structure quick action "Send loader"; Inbox construction report; journal; Holdings attachment slot.
- **Manual:** Machinery tools (buy, lease, configure, start construct work order, service, repair, lay up, sell), attachment picker.
- **AI cockpit:** Trace shows the attachment choice, construct order, condition gain and resale.

## Core loop

1. **Notice** a structure that needs work or an attachment that is worn.
2. **Choose** buy, used, lease or use what you own.
3. **Confirm** the loader + bucket mount and the structure job.
4. **Work** the construct order and see the structure condition rise.
5. **See** fuel, hours, wear and the ledger line.
6. **Decide** next: service, repair, lay up, or sell.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Buy new/used / lease | Shop → Attachment | Price tab, payment | Owned attachment; used = condition 58, 2,000 h |
| Configure / mount | Loader detail → Configure | Loader, attachment | Bound with 0.5 h switch and travel time |
| Start construct order | Structure → Work order | Structure, work order type | Loader + bucket bound; job queued |
| Service | Attachment detail → Service | Option | Hours reset; cost |
| Repair | Attachment detail → Repair | Quote | Condition restored |
| Lay up | Attachment detail → Lay up | Shed | Stored state |
| Sell / auction | Attachment detail → Sell | Sale type | Proceeds after fees |

## Screens and panels

- **Shop card:** 1.8 m width, "Construction", "Delivers immediately", "New $1,500 / Used $750 / Lease $40/month", and "Works with your skid loader".
- **Loader bay:** base loader plus three attachment slots (bucket, blade, forks) with the mounted one highlighted, and a "switch: 0.5 h" pill.
- **Attachment detail:** condition gauge, engine hours, service due, fuel share, last job, and a next-action line.
- **Construct job card:** structure name, condition before/after (+10%), work-order id, hours, fuel, and a "once per order" note.
- **Journal:** structure condition gain, fuel used, wear, cash.

## Feedback and consequences

- **Before:** price, switch time, structure gain preview, fuel and hours estimate.
- **After:** "+10% structure condition", "-X L diesel", "Condition -2", "Service due in N hours".
- **Warnings:** "This job needs a different attachment", "Site is too wet - wear ×2.5", "Attachment is grounded - repair first", "Only the 5 L fuel reserve remains".
- **Distinctness:** the bucket always shows separately from the loader in Holdings and NAV.
- **Idempotency:** completing the same work order twice does not grant another 10%.

## Progression and unlocks

- Appears when the player owns a skid loader.
- Tutorial chain: mount bucket → complete one construct order → service → sell.
- Later objectives: raise a structure by 50% condition, run a full season on one attachment, compare leasing versus buying.

## Failure and recovery

| Situation | Message | Recovery |
|---|---|---|
| No loader | "Buy or select a skid loader first." | Shop shortcut |
| Wrong attachment | "This job needs the blade." | Switch attachment |
| Grounded site/machine | "Too wet / machine grounded." | Wait, force with wear, or repair |
| Empty tank | "Refill queued." | Wait |
| Breakdown | "Attachment damaged." | Repair |
| Cold start | "Cold diesel - start may fail." | Retry later |
| Lien-blocked sale | "Sale blocked by a lien." | Release the lien |

## Workers and automation

- The loader operator is required; the crew panel shows them.
- Batch: mount bucket, work structure A, work structure B, service.
- No autonomous construction; queued orders resolve at Night.

## Accessibility and comfort

- Keyboard: attachment picker, structure picker, confirm.
- Condition and fuel have text values.
- Units: m, h, L, %, $.
- Status uses icon + text.
- Reduced motion.
- Screen-reader labels on the condition gauge.

## Acceptance criteria

- [ ] A student can buy, mount, work and sell the bucket without JSON.
- [ ] The bucket is distinct from the loader and appears separately in NAV.
- [ ] The three prices are labelled new/used/lease.
- [ ] The switch time and travel are shown.
- [ ] A construct order changes structure condition by 10% exactly once.
- [ ] Fuel comes from the loader tank and the reserve is respected.
- [ ] Wear, service, repair and lay-up are reachable and settle once.
- [ ] Refusals are specific and non-destructive.
- [ ] The AI cockpit can replay the same job.

## Core dependencies (out of scope)

- Construction condition gain and wear math live in the engine.
- Configure-before-bind may currently be refused; that is a core workflow dependency.
- The economics of each attachment are not yet evidenced; the UI should show actual costs and returns rather than promised ones.
