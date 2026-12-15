# Tile-drainage farmer - gameplay UX prompt

> Adapted from `prompts/scenario-prompts/63-tile-drainage-farmer.md`. Focus: the Guided Farm experience of turning a wet field into one that works earlier.

## Player fantasy

You are the field's plumber. A wet field costs you days you cannot get back, and you can see exactly where the water sits. You want to feel the engineering: laying tile, setting the outlet, watching a soggy field reopen a day earlier, and repairing a blowout before the water wins.

## Goals

- **See the water**: waterlogging, outlet state, blowouts, asset condition and inspections in one place.
- **Install with judgment**: tile spacing, depth and coefficient within bounds, with the cost and the expected trafficability gain.
- **Control the outlet**: retain water when the crop needs it, release it when the field needs to work.
- **Recover fast**: notice a blowout, repair it, and know the cost beforehand.
- **Maintain the edges**: ditches, culverts, lanes and entrances inspected and repaired before they block work.
- **Count the payoff**: workable days, yield, maintenance cash and NAV across tiled versus neglected fields.

## Where it appears

- **Guided Farm:** a Drainage desk with a field drainage card; a Water-ops panel; a Repair queue; an Infrastructure list; suggestion cards ("Storm damage: outlet blocked on Field 4"); journal and inbox.
- **Manual:** the field-work, infrastructure, water-operations and observability tool groups - field status, drainage status, infrastructure status, install tile, manage water ops, repair tile, register/inspect/repair infrastructure asset - with field and asset pickers.
- **AI cockpit:** a drainage view of calls and deltas - soil water, outlet level, blowout state, repair cost, rejected calls with codes.

## Core loop

1. **Notice** the drainage card: waterlogging band, outlet mode, blowout badge, next inspection, and the next enabling action.
2. **Choose** install tile, set outlet, block/unblock, repair, or inspect an asset.
3. **Confirm** after a preview: cost, capacity, expected drainage change, and the field days it should reopen.
4. **See** the result: soil water drops, the field reopens, the journal posts, and the ledger line settles.
5. **Plan** the next maintenance or the next field on the plan queue.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Read drainage status | Drainage desk > Field card | Field | Waterlogging, outlet, blowout, condition, inspection due |
| Install tile | Field card > Install | Spacing, depth, coefficient | Validates against bounds, posts the cost, adds drainage |
| Set outlet | Water-ops panel > Outlet | Field, level | Applies controlled-drainage retention |
| Block or unblock | Water-ops panel > Block | Field | Stops or restores outflow |
| Repair tile | Repair queue > Repair | Field | Fixes a blowout at the engine cost |
| Register asset | Infrastructure list > Register | Kind (ditch, culvert, lane, entrance) | Adds the asset for inspection |
| Inspect asset | Infrastructure list > Inspect | Asset | Reveals condition and failures |
| Repair asset | Infrastructure list > Repair | Asset | Restores function and unblocks field work |
| Review an install | Install dialog > Review | Field, spacing, depth, coefficient | Reads back spacing in ft, depth in in and coefficient in mm/day within their allowed ranges, the expected drainage gain (estimate), cost, cash after and the frozen-ground check; spacing, depth and coefficient are bounded steppers defaulted from the field's soil, and the field is a picker |

## Screens and panels

- **Drainage card:** field name, waterlogging band with a word, days unworkable, outlet chip, blowout badge, tile coefficient, and next inspection.
- **Water-ops panel:** three modes (outlet level, blocked, unblocked) with a one-line consequence each and the current soil-water readout.
- **Install dialog:** spacing, depth and coefficient with the allowed range shown, expected drainage gain (estimate), cost, cash check, and frozen-ground check.
- **Repair queue:** one row per blowout or failed asset, with the field, the engine cost, and a repair button; duplicates are impossible.
- **Infrastructure list:** each asset with kind, condition, last inspection, and what field work it blocks when failed.
- **Payoff view (season end):** workable days, yield, repair cash and capital value per field, tiled versus untouched.
- **Empty state:** "No drainage records. Install tile or register an asset to begin."

## Feedback and consequences

- **Before commitment:** install cost and expected trafficability gain; repair cost; the field days expected to reopen; whether cash is short.
- **After commitment:** the journal line ("Installed 1,800 ft of tile on Field 3; drainage coefficient 8 mm/day; cost $6,400"), the field reopening date, and the ledger line.
- **Warnings:** frozen ground blocks install, cash short, outlet blocked, blowout unrepaired, asset failed and blocking work.
- **Estimate versus settled:** expected drainage gain is an estimate; actual soil-water change is settled after the next weather tick.
- **Never hide:** the blowout state, the outlet mode, or a repair that is queued but not done.
- **Receipt in the dialog:** after the install or repair, the dialog keeps the receipt - field, ft of tile, coefficient, cost, and the field's reopen date or "reopens when soil water drops" - until dismissed, with the ledger line linked; a queued work order says "queued for day X" and is never shown as done.
- **The deal before the commitment:** cost, capacity, expected drainage gain and cash after sit above Confirm; the drainage gain is labelled an estimate until the next weather tick settles it.

## Progression and unlocks

- **New player:** one wet field, one tile install with a simple spacing, and a visible reopening.
- **Mid game:** outlet control, the first blowout repair, and an infrastructure asset.
- **Later:** multiple fields, controlled-drainage strategy, and the season payoff comparison.
- **Unlock rule:** the water-ops panel opens after a tile is installed; infrastructure appears with the first ditch or culvert.

## Failure and recovery

- "Ground is frozen. Tile cannot be installed until the thaw." -> show the next install window.
- "Out of cash: the install needs $6,400, available $2,900." -> suggest a smaller spacing or selling a stored lot.
- "Blowout detected on Field 4: drainage throttled until repaired." -> repair with cost and the queue row.
- "Culvert failed; Field 2 cannot be worked until repaired." -> repair the asset.
- Every rejection stays in the journal with the reason and the next valid action; the design inputs are kept.

## Workers and automation

- Tile install and repair are work orders with crew and machines; the queue shows binding and run day.
- The drain controller automation, when owned, shows condition and last run, and always has a manual outlet control.
- The plan queue stages "inspect -> repair -> harvest".

## Accessibility and comfort

- Full keyboard path: map -> Drainage desk -> field -> panel -> dialog -> confirm; focus is trapped and restored.
- No colour-only state: waterlogging, outlet and blowout each carry a word and an icon.
- Units everywhere: ft, mm/day, %, $, days - with metric conversions shown beside.
- The drainage map has a text list of fields and states.
- Reduced motion stops the water-level animation; final values appear.
- 8th-grade copy; "tile", "outlet", "blowout", "coefficient" and "controlled drainage" are explained on first use.
- At 360 px the install dialog stacks spacing, depth and coefficient as full-width rows with their ranges, no horizontal scroll, and Confirm is a 44 px sticky target.
- Axe serious/critical clean on the drainage desk and the install dialog; the blowout badge's accessible name reads "blowout - drainage throttled", matching the visible badge.

## Player mental model and learnability

- **Prerequisites:** water makes soil soft; drains carry water away; fields can be too wet to work; repairs cost money.
- **Likely misconception:** tile means the field is always dry. The card must show that outlet state and blowouts change drainage, and that a storm can undo it.
- **First success:** a soggy field that reopens a day earlier after the install.
- **Teaching order:** read the water, install, control the outlet, recover from a blowout, maintain the edges.
- **Safe practice:** practice mode with one field; an install is previewed with cost and bounds, and an outlet change is instantly reversible.

## Usability risks

- **The field is assumed drained when the outlet is blocked** - prevention: the outlet chip is always on the card and the soil-water readout reflects it; recovery: unblock in one action.
- **A blowout repair is trusted but the order is unbound** - prevention: the repair queue shows queued versus repaired, and the throttled state stays visible; recovery: a direct repair_tile action with the cost.
- **Install cost is read as final** - prevention: the dialog shows spacing, depth, coefficient and total cost together; recovery: the ledger line links to the design.
- **Capital is confused with maintenance** - prevention: the payoff view separates install capital from repair cash; recovery: NAV shows the asset value.
- **A disabled Install with no visible reason** - prevention: when frozen ground, cash or a pending inspection blocks the install, the reason is written on the control with the number that blocks it; recovery: the dialog shows the next install window or a smaller spacing.
- **A missing soil-water readout read as dry** - prevention: when the engine has not published soil water, the card says "soil water not published" and keeps the last value with its date; recovery: the next weather tick refresh.

## Emotional experience and pacing

- **Before:** mild frustration - the field is wet and the clock is running.
- **During:** purposeful engineering - choosing a design, setting an outlet, watching the water fall.
- **After:** satisfaction when the field works sooner; vigilance after a storm.
- **Peak and ending:** the peak is a field reopened early because of your design; the ending is the season payoff showing what the drainage bought. Remove the feeling of a bottomless money pit: every repair has a reason and a receipt.

## Juice and feedback moments

- **Field reopens** (level 2): the water band drops into workable and the unworkable-days counter stops; reduced motion: static states; sound: none.
- **Outlet set** (level 1): the mode chip changes with its one-line consequence; reduced motion: static chip; sound: none.
- **Blowout repaired** (level 2): the badge clears and the drainage chip returns to active; reduced motion: static badge; sound: a short water gurgle, opt-in.
- **Season payoff** (level 3): workable days and repair cash settle side by side; reduced motion: final table; sound: none.

## Open questions

- Should controlled drainage be taught with a visible crop-benefit line, or only as water level?
- How much of the infrastructure list belongs here versus a general farm-maintenance desk?
- Is the blowout the right first failure to teach, or should a blocked outlet come first?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Outlet mode and blowout state are always visible on the field card.
- [ ] Tile design inputs are validated against bounds with the range shown.
- [ ] Install and repair show cost before posting and reconcile to the ledger after.
- [ ] A storm-queued repair is distinguishable from a completed repair.
- [ ] The payoff view separates capital, maintenance and workable days.
- [ ] Spacing, depth and coefficient are bounded steppers with their ranges and units shown, and the field is a picker.
- [ ] Expected drainage gain is labelled an estimate until the next weather tick settles it.
- [ ] The install/repair receipt - ft, coefficient, cost, reopen date - stays in the dialog until dismissed.
- [ ] A missing soil-water value shows "not published", never a dry reading.
- [ ] At 360 px the install dialog has no horizontal overflow, and axe reports no serious or critical violation.

## Core dependencies (out of scope)

- Tile drainage, controlled-drainage retention and blowout probability are engine models.
- Soil water, trafficability and work windows are engine rules shared with other systems.
- Infrastructure failure draws, repair costs and inspection cadence are engine/Night authority.
- Capital value and maintenance accounting are engine scoring truth.
