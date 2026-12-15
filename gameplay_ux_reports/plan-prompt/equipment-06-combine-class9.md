# Combine (class 9) - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/equipment-06-combine-class9.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - the class-9 combine can be browsed, bought and inspected as a $240,000 asset with a 35-day lead, a delivery window and a full machine dossier, but the feature's core promise - deciding whether to order it in time for harvest, and seeing the capacity gain over the class 7 - has no surface, and the 420 bu tank still has no unload flow in Guided Farm.

## What the prompt asks for

- Acquire the class-9 combine deliberately, respecting the 35-day lead before harvest.
- Show the capacity gain: 420 bu tank, 45 L/h burn, faster acreage - and the higher stakes.
- Keep loss, cracked grain and header matching front and centre.
- Make the grain-handling chain the real bottleneck when it is.
- Keep a $240,000 asset's NAV, service and resale legible.
- Guided Farm: a Machinery Shop card ("Combine - class 9", "Special order - 35 days") with a harvest-capacity badge, an On-order card, and a Harvest Capacity card comparing combines.
- Manual: combine detail, header config, settings, grain tank/unload, repair, auction.
- AI cockpit: the model's order timing, header match, settings and unload decisions.
- Deal before commitment: price or lease obligation, delivery date versus the harvest window, and cash after; harvest preview with expected bushels, loss, fuel and hours, labelled projections.
- Receipt in the dialog: the order ends on a receipt (option, price, delivery date, cash after) and the harvest ends on the loss report with `Harvest another field`.
- Failure recovery: late order warned, header mismatch refused, full tank, empty fuel, breakdown with the 35-day replacement lead, overdue calibration and lien each with a next step, rejected harvest rolls back.
- Accessibility: text equivalents, keyboard sliders with typed entry, icon + text warnings, reduced-motion tank bar, tabular numbers, 360 px stacked compare table.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Shop card with real prices, capability and 35-day lead | partial | partial | no | Dealer row shows tier, width, new/used/lease, lead and capabilities (`shop-dialog.tsx:246-311`); compare table shows delivery and cash after (`shop-dialog.tsx:324-391`); "absent from your starting fleet" is nowhere, though the catalog omits it (`equipment.json` starting_fleet) |
| On-order card with countdown | partial | partial | no | Delivery window with days left and an "on order" hint (`equipment-desk.tsx:1584-1614` via `machine-dossier.ts:1353-1378`); no dedicated on-order card, deposit or cancel terms |
| Order planner: delivery date versus harvest window | no | no | no | Harvest windows exist on the crop-year strip (`work-window-strip.tsx:9-12`; `work-window.ts:2-3`) but are never compared with a machine's available day |
| Capacity compare: class 7 vs class 9 tank, burn, acres/day, price | no | no | no | The dealer projection carries tank, burn, acres/hour and price (`protocol.ts:2895-2914`) but the shop compare table shows only option, price, delivery and cash after (`shop-dialog.tsx:324-391`) |
| New / used / lease as separate labelled figures | partial | partial | no | Three rows in the compare table (`shop-dialog.tsx:344-389`); lease is not actionable - "Lease opens in the machinery specialist form" (`shop-dialog.tsx:421-424`) |
| Header matching and settings loss preview | partial | partial | no | `configure_machine` validates header scope and settings (`machinery-configure.ts:172-243,428-481`); the harvest form asks only field, machine and operator (`action-catalog.ts:260-268`); the dossier shows header width/loss rows (`equipment-desk.tsx:1533-1547`) |
| 420 bu tank and unload flow visible in play | partial | partial | no | Tank and capacity are projected (`protocol.ts:3015-3016`; `observation.ts:3760-3765`) but not rendered in the equipment desk; `unload_grain` is tool-only (`machinery-logistics.ts:645-820`) |
| Harvest preview and loss report | partial | partial | no | Generic Details -> Review -> receipt (`action-dialog.tsx:421-456,883-982`); loss fields are returned by the engine (`crop-completion-harvest.ts:1069-1080,1498-1503`) but no loss table is shown |
| Breakdown recovery with the long replacement lead | partial | partial | no | Out-of-service badge, repair days, repair/resume rows (`equipment-desk.tsx:1471-1481,1758-1791`); no 35-day replacement lead, no contractor fallback from the stall |
| Auction preview with net cash and NAV | partial | partial | no | Resale/book value in the dossier (`equipment-desk.tsx:1428-1490`); auction check lists dependants only (`equipment-desk.tsx:1998-2039`) |
| State persists across save and year boundary | yes | yes | yes | Machine state is persisted session state projected by `observation.ts:3639-3786` |

Legend: yes = the mode exposes the task end to end; partial = an action or readout exists but the information, preview or recovery is incomplete; no = absent from that mode.

## Gaps

- No Harvest Capacity card and no class 7 vs class 9 comparison, even though the numbers (420 bu, 45 L/h, 7 ac/h versus 350 bu, 32 L/h, 4 ac/h) are already in `DealerMachineView` (`protocol.ts:2900-2907`).
- The 35-day lead is a bare text fragment in the shop row (`shop-dialog.tsx:293-297`); nothing shows the delivery date against the harvest window the machine must beat.
- The on-order state is buried in the machine dossier's Delivery section (`equipment-desk.tsx:1584-1614`); there is no on-order card, no deposit line and no cancel terms.
- Lease is a price row with no action (`shop-dialog.tsx:374-389,421-424`), so the higher-stakes financing choice cannot be committed from the shop.
- The tank is projected but unused: `grainTankBu`/`grainTankCapacityBu` (`protocol.ts:3015-3016`) never appear in the equipment desk, and `unload_grain` has no Guided entry.
- Storage capacity and wet-holding warnings are not in the unload path; wet hours only appear on a lot after the fact (`market-depth.tsx:129-133`).
- The order receipt is generic: the action dialog's receipt stage (`action-dialog.tsx:883-982`) does not show option, price, delivery date and cash after as an order ticket.
- Auction remains blind to net proceeds and NAV (`equipment-desk.tsx:1998-2039`).
- No disabled-option reason pattern: the used/lease rows simply disappear when the catalog value is absent (`shop-dialog.tsx:360-389`) instead of explaining why.

## Proposed UX

- **Shop > Machinery > Combine - class 9 card**: "T2 · 420 bu tank · 45 L/h · ~7 ac/h", $240,000 new / $126,000 used / $5,400/mo lease, "Special order - 35 days", a `Harvest capacity` badge and "not in your starting fleet". The card leads with the capacity gain, not the price.
- **Harvest Capacity card** in Holdings: class 7 and class 9 side by side in tank, burn, acres/day and price, with the projected acres/day labelled with its assumptions and the class-9 delta highlighted. One primary `Order class 9`; secondary `Compare lease`.
- **Order planner**: a small calendar strip with today, the delivery date band, and the harvest window drawn on it; a red overlap when the delivery lands after the window opens. Option picker (new/used/lease) with each price, delivery date and lease obligation as its own labelled line; cash after; `Confirm order`.
- **Order receipt**: option, price or monthly obligation, delivery date, cash after, and a `Track delivery` action.
- **On-order card** in Holdings: countdown, delivery date versus the harvest window restated, deposit, cancel terms, and a `Book contractor instead` fallback if the date slips.
- **Machine card**: condition, hours, tank, header, service countdown, calibration chips, bound orders, resale and book value.
- **Unload card**: tank fill with bushels, receiver picker with free capacity, bushels bounded by tank and receiver headroom, wet-holding warning, and a `Store` or `Haul` continuation.
- **Loss report** as the harvest receipt: graded bushels, rotor/header/cracked rows, destination, and `Harvest another field`.
- **Auction card**: hammer estimate, commission, transport, lien and net before listing.
- Primary flow: Holdings -> Harvest Capacity -> Order planner -> Confirm -> On-order card -> delivery -> header/settings -> harvest -> unload/store -> loss report -> service or auction.

## Data and server needs

- Project the next harvest window per crop (already computed for the strip in `work-window.ts`) beside a machine's `availableDay`, so the planner can draw overlap.
- Expose capacity assumptions with the acres/day figure so the compare is labelled, not a guarantee.
- Make the lease obligation a real preview: monthly cents, term, first payment and cash after, with the enabling action.
- Surface `cancel_machine_order` with its terms on the on-order card.
- Project grain tank, receiver free capacity and wet-holding limit into the unload card (`protocol.ts:3015-3016`; `bin-entry.ts:213-214`).
- Add a typed harvest dry-run projection with expected bushels, loss, fuel and hours, and render the engine's loss fields on the receipt.
- Project the dealer auction quote (hammer, commission, transport, lien, net) into the listing preview.
- For a disabled used/lease row, project the reason string rather than omitting the row.
- No new route: dealer, machine, storage and auction data already flow through the session context; keep seed redaction in `observation.ts`.

## Accessibility

- The order dialog focuses the option picker first; Tab runs shop card, option, window comparison, Confirm; Escape cancels the order with no cash movement and returns focus to the shop card (`action-dialog.tsx:215-235` discipline).
- At 360 px the capacity-compare table becomes stacked rows with no horizontal overflow.
- 44 px targets on Confirm and Unload; the confirm button's accessible name matches its visible text.
- All values have text equivalents; settings remain keyboard sliders with typed entry (`action-inputs.tsx:483-607`).
- Warnings are icon + text; the tank bar keeps its number under reduced motion (`global.css:216`).
- Axe-clean for serious/critical violations with the order dialog open.

## Player mental model and learnability

- **Prerequisites:** the student has run a harvest with the class-7 combine, or understands header match, settings windows, tank and unload.
- **Likely misconception:** a bigger combine removes the harvest bottleneck. The 420 bu tank and 45 L/h burn usually move the bottleneck to trucks, bins and the dryer, and the 35-day lead means "order now" can still miss the window.
- **First success:** order in time, watch the on-order countdown, then finish a field in fewer unload passes than the class 7.
- **Teaching order:** order timing against the harvest window, capacity gain, header set, settings, then the unload and storage chain.
- **Safe practice:** the order planner preview can be cancelled, and a rejected harvest rolls back without grain or cash moving.

## Usability risks

- **Ordering after the harvest window has started** - prevention: the order planner shows delivery date against the harvest window; recovery: the on-order card offers the contractor fallback or the next window.
- **Buying capacity without grain logistics** - prevention: the unload card shows storage capacity and the wet-holding warning before the pass; recovery: a storage move or sale can be queued.
- **Reading the capacity compare as guaranteed acres/day** - prevention: the projection is labelled with its assumptions; recovery: the post-season journal shows actual acres/day.
- **Treating the shop price as the only number** - prevention: new, used and lease are separate labelled figures; recovery: the finance preview shows the lease obligation before confirming.
- **A delivery estimate read as a promise** - prevention: the date is labelled an estimate with the window it must beat and restated on the on-order card; recovery: the contractor fallback stays offered if it slips.
- **A disabled order option with no reason** - prevention: a disabled used or lease row keeps its reason text in the list; recovery: the new option stays selectable and the row links to what unlocks it.

## Emotional experience and pacing

- **Before:** ambition and excitement at the flagship machine.
- **During:** a sense of power and efficiency, with pressure when the grain chain backs up.
- **After:** satisfaction if the harvest finishes on time; frustration if the chain, not the combine, was the limit.
- **Peak and ending:** the wide tank eating acres is the peak; the harvest-window verdict is the ending. Remove buyer's remorse that no screen explains.

## Juice and feedback moments

- **Order confirmed** (level 2): the on-order card slides in with a countdown; reduced motion: static countdown; sound: confirm click, opt-in.
- **First class-9 pass** (level 3, milestone): the tank bar sweeps wider than the class 7 and the acres counter runs to the settled value; reduced motion: final values; sound: engine swell, opt-in.
- **Wet-holding warning** (level 1): an amber chain icon runs from tank to dryer; reduced motion: static icon; sound: none.
- **Unload card updates** (level 1): the tank bar and receiving capacity move together; reduced motion: numbers only; sound: none.

## Open questions

- Does the class-9 speed actually shift the bottleneck to grain handling, and does the UI say so early enough to matter?
- Is the 35-day lead visible enough on the shop card, or does it need a calendar with the harvest window drawn on it?
- Should the capacity compare include lease cash flow, not just tank, burn and price?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The 35-day lead is visible before ordering and tracked afterward.
- [ ] The class-9 capacity gain over the class 7 is explained, not just priced.
- [ ] Header matching and settings loss are previewed.
- [ ] The 420 bu tank and unload flow are visible in play.
- [ ] Breakdown recovery accounts for the long replacement lead.
- [ ] Auction preview shows net cash and NAV.
- [ ] No raw tool name, JSON or machine id appears on the shop or on-order card.
- [ ] The order dialog shows price or lease obligation, delivery date against the harvest window, and cash after before Confirm.
- [ ] The delivery date is labelled an estimate, and a disabled option carries its reason in text.
- [ ] The order and the harvest each end in a receipt stage.
- [ ] At 360 px the capacity compare and unload card have no horizontal overflow and axe is clean with the order dialog open.

## Core dependencies (out of scope)

- Order lead, catalog condition and starting-fleet omission are server facts (`equipment.json`).
- Loss math, tank capacity and calibration effects are engine mechanics (`harvest.ts:342-395`; `calibration.ts:83-99`).
- Grain receiving and wet-holding clocks are server-side (`bin-entry.ts:213-214`).
- Auction and lien settlement are core.
