# Tile drainage system - gameplay UX prompt

> Adapted from `prompts/plan-prompt/water-06-tile-drainage-system.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

That field is a bog every spring and you know it. You want to watch a drainage crew lay a real grid, see the waterlogging drop and the ground become drivable, then keep the system alive through storms, blocked outlets and slow decay - because wet ground is late planting, stuck machines and lost yield.

## Goals

- Let a student install drainage with a clear price per acre and a validated design, then see the physical benefit.
- Make waterlogging and trafficability visible before and after, with the field's own numbers.
- Teach maintenance: condition decays, the grid needs annual upkeep, and a blowout or blocked outlet cuts drainage hard.
- Make repair a real, priced work order with a visible recovery.
- Explain the interaction with irrigation and setbacks: too much water in plus a blocked outlet equals a drowned field.

## Where it appears

- **Guided Farm:** a `Drainage` chip on wet field cards, a Drainage detail screen, suggestion cards ("Field 4 stays wet - install tile drainage?"), journal and inbox.
- **Manual:** field detail `Drainage` tab; `More Tools` -> `Infrastructure` for `repair_tile`; `manage_water_ops` for the outlet; Shop -> Field improvements for installation; entity picker for the field.
- **AI cockpit:** a `Drainage` job view showing installation, inspection, blowout and repair calls with their cash and water effects.

## Core loop

1. **Notice** a field staying wet after rain or irrigation: a waterlogging badge and a slow trafficability warning.
2. **Open** the Drainage tab and see the proposal: spacing, depth, coefficient and price per acre.
3. **Confirm** the installation with a preview of cost, days, and expected waterlogging relief.
4. **Watch** the field dry: the waterlogging bar falls, the trafficability gauge rises, and wet-day delays stop.
5. **Maintain** it: inspect after storms, repair blowouts, clear the outlet, and pay the yearly upkeep.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Install tile drainage | Drainage tab, Shop | Field, spacing, depth, coefficient | Validates, charges per acre, writes the grid |
| Inspect system | Drainage tab | Field | Refreshes condition and last-inspection day |
| Repair blowout | Blowout banner | Field, crew | Charges a share of install cost, restores the coefficient |
| Block / unblock outlet | Drainage tab or manage water ops | Field, action | Halves or restores drainage while blocked |
| Pay annual maintenance | Drainage card, Night notice | Field | Keeps the grid and waterway in shape |
| View drainage status | Drainage tab | - | Condition, effective coefficient, outlet, maintenance |

- **Control specificity:** spacing, depth and coefficient are number inputs with the catalog's min/max/step shown beside each label and a unit chip (`m`, `m`, `mm/day`); each defaults to the validated design for the field's soil, and the price per acre readout updates as they change.
- **Picker over id:** the field is chosen from the farm's fields by name with acres and wetness band, never by a field id typed into the form.

## Screens and panels

- **Drainage card:** `Installed` yes/no, grid summary (`15 m spacing, 1.1 m depth, 12 mm/day`), condition %, effective coefficient, last inspection, outlet state (`open`, `blocked`), annual maintenance due.
- **Install wizard:** field map with the proposed grid overlay, three inputs with valid ranges and a plain-language explanation of each, price per acre x acres, total, days and the expected relief sentence.
- **Waterlogging gauge:** wetness band (`dry`, `moist`, `waterlogged`, `ponded`) with a bar and a sentence about trafficability.
- **Trafficability badge:** `workable`, `soft`, `too wet for machines`, used by the field action planner.
- **Blowout banner:** where, when, the coefficient penalty, the repair price and `Repair now`.
- **Maintenance card:** `250¢/acre grid + 1,200¢/acre waterway` due each year with `Pay` and `Defer` (and the consequence of deferring).
- **Empty state:** "No drainage on this field. Tile drainage lowers the water table and makes wet ground workable."

## Feedback and consequences

- **Before install:** cost per acre and total, days, expected waterlogging reduction and the trafficability gain.
- **After install:** journal line ("Tile drainage on Field 4: 40 acres, 3,800,000¢"), the field dries over the next days, and wet-day warnings stop.
- **Blowout:** immediate banner and journal entry; the drainage card's effective coefficient drops visibly.
- **Blocked outlet:** `Drainage reduced 75% - outlet blocked` with an `Unblock` action.
- **Warnings:** storm forecast on a high-risk field, condition below 50%, maintenance overdue, outlet blocked, soil temperature too low for the field to reopen.
- **Never hide:** that irrigation and drainage share the same soil water; over-watering a field with a blocked outlet is a double hit.
- **In-dialog receipt:** the install wizard ends on a receipt stage - acres, spacing, depth, coefficient, price per acre, total and days - with `View the system` or `Done`; a maintenance payment ends on its own receipt with the year and the amount posted.
- **Deal visible before commitment:** the confirm button states the deal (`40 acres - 95,000¢/acre - 3,800,000¢ - 6 days`) so the per-acre price and the total are read together.

## Progression and unlocks

- **New player:** drainage is introduced after the first heavy-rain week on one wet field.
- **Mid game:** maintenance and outlet management; the first storm blowout.
- **Later:** waterway upkeep, sediment management, and mastery badges ("No planting delay from wet ground", "Ten years with no blowout left unrepaired").

## Failure and recovery

- `Spacing must be between the valid range` / `depth out of range` / `coefficient out of range` -> inline field error with the allowed range.
- `This field already has tile drainage.` -> `View the existing system`.
- `The outlet is blocked - drainage is reduced.` -> `Unblock outlet`.
- `The soil is too cold (below 2 °C) for the field to reopen.` -> `Wait for spring`.
- `Not enough cash for installation.` -> shows the gap and the cost per acre for a smaller field.
- `A blowout was repaired but the waterway is silted.` -> `Schedule waterway maintenance`.
- Rejections leave the field unchanged and remain in the journal.

## Workers and automation

- Installation and repair are work orders with a crew, machinery and days; the drainage contractor can be hired from the contractors list, and the crew panel shows the booking.
- Maintenance is a yearly cost posted at Night with a notice; it can be deferred with a visible risk.
- AI mode: the cockpit shows the model's install-or-repair decision, the price and the resulting coefficient.

## Accessibility and comfort

- Keyboard path through the field list, drainage tab, wizard fields and confirm.
- Wetness and condition use words and icons as well as colour.
- Units on every number (`mm/day`, `¢/acre`, `acres`); tables for the grid summary.
- Reduced motion: the field drying is a value change, not an animation.
- Tooltips for "spacing", "coefficient", "blowout" and "trafficability".
- Full keyboard path: Tab walks the field list, the Drainage tab, the three wizard inputs (typed entry and steppers), the price readout and Confirm; Escape closes the wizard back to the Drainage tab with focus restored.
- At 360 px the wizard and drainage card are one column with no horizontal overflow; inputs and the `Repair now` button keep 44 px targets; axe is clean with the install wizard and blowout banner open.

## Player mental model and learnability

- **Prerequisites:** the student knows a wet field delays planting and that machines cannot work soft ground.
- **Likely misconception:** tile drainage makes the field dry all the time. It lowers the water table; irrigation and heavy rain still add water, and a blocked outlet undoes the relief.
- **First success:** install drainage on the first wet field, watch the waterlogging bar fall and the trafficability badge turn workable over the following days.
- **Teaching order:** the wet-field chip, the waterlogging gauge, the install wizard's three inputs, maintenance, outlet and blowout repair.
- **Safe practice:** the first proposal is a small field with a validated default design, so the student can confirm without guessing spacing and depth.

## Usability risks

- **Entering spacing, depth or coefficient outside the valid range** - prevention: the wizard shows the allowed range and a plain-language reason for each input; recovery: the inline error keeps the other values and the map overlay.
- **Expecting the field to dry instantly after install** - prevention: the preview states that the field dries over the next days; recovery: the drainage card shows the effective coefficient and the daily progress.
- **Deferring annual maintenance without understanding the risk** - prevention: the Defer button shows the condition decline and the blowout risk; recovery: pay later from the maintenance card.
- **Trusting a blowout repair when the waterway is silted** - prevention: the repair receipt checks the waterway; recovery: it offers `Schedule waterway maintenance`.
- **A blocked outlet or cold-soil refusal with an invisible reason** - prevention: the `Unblock` and `Wait for spring` states stay on the card with their reasons in text (`outlet blocked - drainage reduced 75%`, `soil below 2 °C`); recovery: the offered action is one press away.
- **The expected relief dressed as settled** - prevention: the install preview says "expected" waterlogging relief and the post-install card shows the measured drop each day; recovery: the days-remaining line explains a slower dry-down.

## Emotional experience and pacing

- **Before:** frustration at a soggy field that keeps delaying work.
- **During:** satisfaction of laying a real grid and watching the map dry.
- **After:** pride in a maintained system, with a jolt of urgency at a blowout.
- **Peak and ending:** the field turning workable is the peak; the yearly maintenance receipt is the ending. Remove any feeling that a blowout is unexplained.

## Juice and feedback moments

- **Install confirm** (level 2): the grid overlay solidifies on the field map and the waterlogging bar sinks; reduced motion: the bar jumps to the new value; sound: none.
- **Trafficability flips to workable** (level 1): the badge changes text and icon beside the field card; reduced motion: same; sound: none.
- **Blowout** (level 2): the banner appears with the coefficient drop shown in amber, not alarm red; reduced motion: static banner; sound: none.
- **Maintenance paid** (level 1): the due badge clears and the receipt posts; reduced motion: same; sound: none.

## Open questions

- Do students read the coefficient as drainage speed, or confuse it with the waterlogging percentage?
- Is the per-acre price enough for a student to judge whether a field is worth draining, or do they need a payback estimate?
- Does the yearly maintenance cost feel like a fair ritual or an annoying tax?

## Acceptance criteria

- [ ] A student can install drainage on a wet field and see the field dry without reading JSON or a tool name.
- [ ] The install price per acre, total and days are previewed and confirmed.
- [ ] Invalid spacing, depth or coefficient is refused inline with the valid range.
- [ ] A second installation on the same field is refused clearly.
- [ ] Waterlogging and trafficability change after installation and are shown with numbers.
- [ ] Condition decay and annual maintenance are visible and posted once.
- [ ] A blowout cuts drainage visibly and can be repaired with a price shown first.
- [ ] A blocked outlet is visible with an unblock action.
- [ ] Irrigation plus blocked drainage compounds, and the UI says so.
- [ ] The result appears in the journal/inbox and a rejected action changes nothing.
- [ ] No raw tool name, JSON or field id appears on a player surface; the field is a labelled picker and ids live only in hover titles.
- [ ] Spacing, depth and coefficient are bounded with the valid range visible, unit-labelled and defaulted; a test names that an out-of-range value is refused inline without losing the other inputs.
- [ ] The install wizard ends on a receipt with the per-acre price, total and days; the deal line is on the confirm button.
- [ ] A blocked outlet or cold soil is refused with a visible reason and a next action; a test names the blocked-outlet case.
- [ ] At 360 px the wizard has no horizontal overflow, 44 px targets and axe is clean with the wizard and blowout banner open.

## Core dependencies (out of scope)

- Drainage coefficients, condition decay, maintenance rates and blowout probability are engine calibration.
- The soil-water interaction between drainage and irrigation is engine math.
- Storm intensity and soil temperature come from the weather engine.
- The trafficability effect on machine work is engine rules; the UI reads the resulting status.
