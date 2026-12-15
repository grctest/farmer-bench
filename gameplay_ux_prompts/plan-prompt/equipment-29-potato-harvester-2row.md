# Potato harvester (2-row trailed) - gameplay UX prompt

> Adapted from `prompts/plan-prompt/equipment-29-potato-harvester-2row.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

You are lifting your own potatoes with a slow, careful machine, protecting the grade you grew all season. The tension is real: lift too early, too late, in frost or over stones, and the crop is bruised, cut or rejected. A good lift feels like bringing in treasure.

## Goals

- Let the player weigh owning, leasing or hiring out the lift, with the 35-day lead made obvious.
- Make potato-only scope, 150 hp tractor and 2 ac/h pace legible before committing.
- Show storage as the real bottleneck: a full cellar blocks lifting and the player must see why.
- Make stone, frost, mud and bruise risk visible before the pass, and grade loss visible after.
- Support a full machine life: acquire, lift, cure, store, service, repair, winter lay-up, resell.

## Where it appears

- **Guided Farm:** Shop card "Potato harvester (2-row trailed)"; field quick action "Lift potatoes"; Plan-queue chore; Inbox grade report; journal; the cellar capacity chip; suggestion "Book the lift before the frost window".
- **Manual:** Harvesting machinery tools (buy, lease, configure, start harvest work order), the work-order form, storage handoff form, repair/service forms.
- **AI cockpit:** The job trace should show the planned lift, the chosen pass, any refusals (storage full, mud, stones), and the final cure/grade outcome.

## Core loop

1. **Notice** the potatoes are ready and the frost window is closing.
2. **Choose** to own, lease or hire; compare cost per acre.
3. **Confirm** the machine and tractor/operator, or book a contractor.
4. **Lift** with a live pass showing acres, pace and crop entering storage.
5. **See** the cure/grade result and the stored potato lot.
6. **Decide** next: sell at grade, hold, service, repair or lay up.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Buy harvester | Shop → Equipment | Cash payment | Asset after 35-day lead |
| Lease harvester | Shop → lease tab | Lease preview | Usable after the same lead; lease cost posted |
| Compare contractor | Shop card → "Hire the lift" | Acres | Quote comparison; if no potato-lift contractor exists, an honest "not available yet" state |
| Configure | Machine detail → Configure | Tractor (150 hp+), operator, crop = potato | Saved setup with attach/travel time |
| Lift field | Field quick action → Lift potatoes | Field, harvester, tractor, operator | Harvest work order; pass; stored lot |
| Choose storage | Action dialog → Storage | Cellar/bin, lot weight | Destination reserved; capacity checked |
| Service / repair | Machine detail | Service or repair option | Cost, time, restored condition |
| Lay up | Machine detail → Winter lay-up | Shed | Stored state; cannot hitch until un-laid |
| Sell / auction | Machine detail → Sell | Sale type | Proceeds after fees |

- **Control specificity:** Choose storage is a cellar/bin picker whose options show free capacity and current moisture, not a free-text store id; Lift field pairs a potato-filtered field select, a harvester select, a 150 hp tractor picker and an operator picker grouped Available / Off shift / Unavailable with the reason on each.
- **Bounds, units, defaults:** the destination defaults to the cellar with the most free capacity; lot weight is entered in cwt with t and short-ton equivalents shown live and is bounded by free capacity.
- **Picker over id:** field, harvester, tractor, operator and destination all come from the farm's lists with current state (acres, tonnes already stored); no machine, worker or store id is typed.

## Screens and panels

- **Shop card:** 2-row trailed badge, 1.8 m width, 2 ac/h, "Potato only", 150 hp, "Buy $68,000", "Resale $35,700", "Lease $1,530/month", "35-day delivery". A "Compare with hiring" button.
- **Pre-lift dialog:** field acres, expected tonnes/cwt, soil moisture, stone class, frost forecast, bruise-risk meter, storage destination and free capacity, estimated pass hours, and a cost preview (fuel, labour, wear).
- **Pass card:** progress, tonnes lifted, storage fill bar, a "slow pass" note (2 ac/h), and a stop control that respects the field boundary.
- **Cure/grade panel:** cure stage (curing / holding), temperature band, grade chips (US No. 1 / No. 2 / cull), damage reasons (stones, bruise, frost, disease), and the projected sale value.
- **Storage handoff:** destination structure, capacity before/after, and a block reason when full.
- **Journal entry:** acres, tonnes, grade, damage, fuel, hours, condition, cash.

## Feedback and consequences

- **Before commitment:** cost preview, 35-day arrival date, storage availability, stone/frost/mud warnings with effect text, and grade-risk estimate.
- **After:** grade and damage are shown as concrete bushels/cwt and dollars, not just a note.
- **Warnings:** "Stony field - 2-row lifters can ingest stones and bruise tubers", "Frost forecast tonight - lift now or protect the crop", "Cellar is 92% full - store only 180 cwt", "Mud increases wear ×2.5 and can ground the machine".
- **Storage full:** lifting is blocked with "Your root cellar has no room. Sell, move or expand storage first." The next enabling tool is linked.
- **Condition/pace:** a worn harvester visibly reduces ac/h and raises breakdown risk in the pass estimate.
- **After the pass:** the stored lot shows cure days, grade, and loss rate so the player understands that storage is not free.
- **In-dialog receipt:** after the lift settles the dialog keeps a receipt - field, acres, tonnes, grade chips, damage reasons, fuel, hours, condition and cash - with "Lift another field" and "Sell at grade".
- **The deal is visible before commitment:** the pre-lift block totals fuel, labour and wear as a cost, shows the destination's free capacity after the load, and labels the grade-risk figure an estimate before Lift enables.

## Progression and unlocks

- Surfaces when the player first grows potatoes or accepts a potato contract.
- Tutorial chain: compare hire vs own → lift one field → store correctly → sell at grade.
- Later objectives: preserve a premium grade on a stony field, complete a cure without a frost event, run a second season with the same machine, and decide whether to sell or keep it.
- The UI reveals complexity in layers: basics, then storage/cure, then wear/service/repair, then resale.

## Failure and recovery

| Situation | Message | Recovery |
|---|---|---|
| Arrival after window | "This harvester arrives after your lift window." | Hire, or plan next season |
| Wrong crop | "Potato-only machine. Select a potato field." | Filtered field picker |
| Storage full | "No space in the destination store." | Sell/move/expand, or choose another store |
| Stones | "Stone load is high: bruise damage likely." | Pick another field, or accept with warning |
| Frost | "Frozen ground and frost will damage tubers." | Lift now with damage warning, or wait |
| Mud/grounded | "Field too wet; machine may get stuck." / "Machine is grounded." | Wait, force with wear cost, or repair |
| No operator/tractor | "Needs a 150 hp tractor and a qualified operator." | Auto-bind |
| Dry tank | "Out of diesel - refill queued." | Wait or refuel |
| Rejected repair/sale | Specific reason + unchanged state | Retry when condition or lien allows |

Every rejection is non-destructive: no potatoes are half-lifted and no cash moves.

## Workers and automation

- Operator required; crew panel shows who is assigned and their hours.
- Auto-bind suggests tractor + operator; the player can override.
- Batch plans can include: lift field A → store → service → sell part of the lot.
- No robotic harvesting; automation means queued work orders resolved at the Night tick with results in the journal.

## Accessibility and comfort

- Keyboard path through field → action → storage → confirm.
- Grade and damage use text plus colour.
- All quantities show units (ac, cwt, t, %, h, L) with tabular numbers.
- Warnings are sentences with a cause and a fix.
- Reduced motion: no shaking or animated damage effects; progress updates discretely.
- Storage fill bars have accessible labels ("Cellar: 820 of 1,000 cwt").
- At 360 px the pre-lift dialog and storage handoff stack in one column with no horizontal overflow; the bruise-risk meter and storage fill bar keep text values.
- Accessible names match visible content ("Cellar: 820 of 1,000 cwt") and axe reports no serious or critical violations with the pre-lift dialog open; the stop control and grade chips are 44 px targets.

## Player mental model and learnability

- **Prerequisites:** the student has grown potatoes and knows they are stored before sale, and that a harvester is potato-only.
- **Likely misconception:** the harvester is the bottleneck. Storage is: a full cellar blocks lifting, and the 35-day lead means the machine must be planned before the frost window closes.
- **First success:** lift one field with storage space free, then see the cure/grade panel and the stored lot.
- **Teaching order:** compare own vs lease vs hire, storage capacity, pre-lift risks (stone, frost, mud), the pass, then cure and grade.
- **Safe practice:** every refusal is non-destructive - no potatoes half-lifted, no cash moved - and the pass can stop at the field boundary.

## Usability risks

- **Lifting into a nearly full cellar** - prevention: the pre-lift dialog shows destination and free capacity, and a full store blocks with "Sell, move or expand storage first"; recovery: the enabling tool is linked.
- **Ignoring stone, frost or mud risk** - prevention: the pre-lift warnings each state the effect ("Mud increases wear x2.5 and can ground the machine"); recovery: wait, choose another field, or accept with a damage warning.
- **Treating grade as a flag rather than money** - prevention: damage and grade show as cwt and dollars; recovery: the sale value on the lot reconciles.
- **Trusting a contractor option that does not exist** - prevention: an honest "not available yet" state rather than an invented service; recovery: own or lease is offered.
- **A storage option disabled without a reason** - prevention: every cellar stays in the picker with its free capacity and a "full" or "too wet" reason written out; recovery: the refusal links to sell, move or expand.
- **Reading the projected lot value as the settled grade price** - prevention: the lot value is labelled "projected from grade and days" and kept visually apart from the sale ticket; recovery: the journal reconciles projection and actual.

## Emotional experience and pacing

- **Before:** protective tension - the crop you grew is at risk.
- **During:** slow, careful pace with the storage bar in view.
- **After:** pride at a good grade; candid loss at damage.
- **Peak and ending:** the cure/grade panel settling is the peak; the stored lot and its sale value are the ending. Remove the surprise of a rejected load.

## Juice and feedback moments

- **Lift pass** (level 2): tonnes lifted count up while the storage fill bar rises; reduced motion: discrete updates; sound: harvester chain, opt-in.
- **Grade panel** (level 2): grade chips settle with damage reasons attached; reduced motion: instant; sound: none.
- **Storage-full block** (level 1): the block reason and next tool appear in the dialog; reduced motion: same; sound: none.
- **Frost warning** (level 1): the forecast chip turns amber with "lift now or protect"; reduced motion: same; sound: none.

## Open questions

- Is 2 ac/h too slow to be fun, or does it sell the weight of harvest?
- Do students understand the cure window, or is it just a waiting timer?
- How should the game show that storage is not free - shrink, loss rate, or a dollar figure?

## Acceptance criteria

- [ ] A student can compare owning versus hiring before buying.
- [ ] The 35-day lead and the price/residual/lease figures are clearly distinct.
- [ ] Potato-only scope, 150 hp requirement and 2 ac/h pace are shown before the pass.
- [ ] Storage capacity is checked before lifting, and a full store blocks with a next step.
- [ ] Stone, frost, mud and bruise risk are visible before commitment.
- [ ] The cure and grade outcome, including damage reasons, is visible afterwards in the journal and on the lot.
- [ ] A bad lift is visibly worth less at sale, not just flagged.
- [ ] Service, repair, lay-up and resale are reachable and settle once.
- [ ] Refused actions leave cash, crop and storage unchanged.
- [ ] The AI cockpit can show the same lift decision and its outcome.
- [ ] No raw store, machine or worker id appears in the lift dialog; storage, harvester, tractor and operator are pickers with human labels and current state.
- [ ] The pre-lift deal shows cost, destination free capacity and a labelled grade-risk estimate before Lift enables.
- [ ] Lot weight is bounded by free capacity and shown in cwt with t / short-ton equivalents.
- [ ] The lift ends in an in-dialog receipt with grade chips and damage reasons, and a next step to lift another field or sell.
- [ ] A test asserts a full cellar blocks lifting and leaves potatoes and cash unchanged.

## Core dependencies (out of scope)

- Potato cure and grade modelling, stone ingestion and bruise math live in the engine; the UI can only display their results.
- A potato-lift contractor service may not exist in the core catalog; the frontend must show an honest unavailable state rather than invent one.
- Full-store preflight currently covers bushel lots only; root-store capacity checks are a core dependency. The UI should still show cellar capacity from the root-store numbers it can read.
