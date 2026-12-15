# Combine (used class 7) - gameplay UX prompt

> Adapted from `prompts/plan-prompt/equipment-05-combine-class7.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

Harvest is the payoff, and the combine is the star. This used class-7 machine is the affordable workhorse: a bit worn, already in your shed, and capable of turning a golden field into graded bushels if you treat it right. The fantasy is the long harvest day - matching the header, dialing the settings, watching the grain tank fill, and unloading before it overflows.

## Goals

- Run a used combine profitably: acquisition, header matching, settings, unload and storage.
- Make harvest quality visible: rotor loss, cracked grain, header mismatch losses.
- Teach maintenance under pressure: breakdown during harvest hurts.
- Keep the grain-handling chain honest: tank, truck, bin, wet holding.
- Show resale and NAV on a substantial used asset.

## Where it appears

- **Guided Farm:** a Harvest card on ready fields, a Combine card in Holdings, and a "Harvest day" guided sequence (configure -> harvest -> unload -> store).
- **Manual:** combine detail, header configuration, concave/fan/speed panel, grain tank and unload, refuel, repair, auction.
- **AI cockpit:** header choice, settings, unload timing and losses per pass.

## Core loop

1. **Notice:** a field reaches harvest stage; the combine card shows condition, hours, tank and header.
2. **Choose:** the header for the crop, settings within windows, and whether to calibrate first.
3. **Confirm:** a pass preview with expected loss, speed, fuel and tank fill.
4. **See:** grain tank filling, loss percentage, cracked-grain dock, and unload prompt.
5. **Next:** unload to a truck or bin, keep harvesting or stop for weather.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Configure header | Machine card | Header | Crop coverage check, switch time |
| Adjust settings | Settings panel | Concave, fan, speed | Rotor loss estimate updates |
| Calibrate | Calibration panel | Kind | Clears the base loss |
| Harvest | Work order | Field, header, settings | Grain lot and losses |
| Unload grain | Tank card | Truck or bin | Bushels moved |
| Refuel / repair | Machine card | Option | Capacity restored |
| Sell / auction | Holdings | Direct or auction | Proceeds and NAV update |

- Control specificity: concave (4-20 mm), fan (600-1200 rpm) and speed are sliders/steppers with units, in-window bands and typed entry that clamps on blur with a reason; Unload's receiving truck or bin is a named picker showing free capacity, with bushels bounded by tank fill and receiver headroom and defaulted to that headroom.

## Screens and panels

- **Combine card:** condition 60, 4,100 hours, 350 bu tank, header installed, service countdown, calibration chip, resale value.
- **Header selector:** compatible headers with a crop-scope checkmark or a red "does not cover corn" warning and the 18% mismatch loss consequence.
- **Settings panel:** concave (4-20 mm), fan (600-1200 rpm), speed (<=8 kph) sliders with a green in-window band and a live rotor-loss estimate; "1 point per out-of-window setting, 1.5 per kph over 8".
- **Harvest preview:** expected bushels, loss %, cracked-grain dock %, fuel, hours, tank fills before unload.
- **Grain tank card:** fill bar, unload action, receiving truck/bin with capacity.
- **Loss report after the pass:** rotor loss, header loss, cracked grain, net graded bushels.
- **Auction card:** hammer estimate, commission, transport, lien, net.

## Feedback and consequences

- **Before harvest:** header mismatch is a hard warning with the loss number; settings show their estimated loss before the pass.
- **During harvest:** the tank fill bar and an unload reminder at 90%.
- **After harvest:** graded bushels, losses, fuel, hours, wear, and the storage destination.
- **Breakdown:** out-of-service banner, readiness days, repair or contractor fallback.
- **Rock ingestion:** a visible damage event with cost and downtime.
- **Deal before commitment:** the harvest preview sits beside the header and settings and shows expected bushels at the current loss, the cracked-grain dock, fuel, hours, wear, and cash effect - with the loss figure labelled an estimate until the graded ticket.
- **Receipt in the dialog:** after the pass, the loss report is the receipt stage - graded bushels, rotor/header/cracked rows, destination - with a "Harvest another field" action, not a toast.

## Progression and unlocks

- The combine tutorial unlocks at the first harvest-ready field.
- Settings and calibration detail unlock after the first pass.
- Unload and storage management unlock when the grain tank first fills.
- The class-9 combine appears later as a capacity upgrade.

## Failure and recovery

- Mismatched header: refused with the crop-scope explanation and a header suggestion.
- Full grain tank: harvest pauses with an Unload action.
- Empty tank: Refuel action.
- Out-of-window settings: warned, not blocked, with the loss shown.
- Overdue calibration: chip plus the base-loss explanation.
- Breakdown/parts/lien: each with a next tool.
- Rejected harvest rolls back without minting grain.

## Workers and automation

- Binds an operator; a custom-combine contractor is a quoted fallback when out of service.
- The plan queue can stage harvest passes; the advisor can suggest settings, and the copilot can draft a pass for approval.

## Accessibility and comfort

- Loss and dock percentages are text with units, not only gauges.
- The settings sliders are keyboard-operable with typed values allowed.
- Warnings pair icon and text; charts have data tables.
- Reduced motion keeps the tank bar updated without animation.
- Sliders take arrow keys and typed entry; Tab reaches header, settings, tank and Unload in that order; Escape leaves the harvest preview without running the pass and returns focus to the Harvest button.
- At 360 px the settings sliders and the tank card stack without horizontal overflow; 44 px targets on sliders and Unload; axe clean for serious/critical violations with the unload prompt open; each slider's name includes its unit and range.

## Player mental model and learnability

- **Prerequisites:** the student can read a field as harvest-ready and knows a combine needs a header matched to the crop and somewhere for the grain to go.
- **Likely misconception:** any header fits any crop and faster is always better. The crop-scope mismatch costs 18% and every kph above 8 costs 1.5 points of loss, so the header selector and speed band must carry the numbers.
- **First success:** fit the right header, harvest a small field with settings inside their windows, and unload before the 350 bu tank fills.
- **Teaching order:** header match, tank and unload, settings windows, calibration, the loss report, storage and sale.
- **Safe practice:** the guided "Harvest day" sequence on a small field lets the student change settings before running the pass, and a rejected harvest rolls back without minting grain.

## Usability risks

- **Ignoring the header mismatch warning** - prevention: a red "does not cover corn" notice with the 18% loss consequence; recovery: a one-click header suggestion.
- **Running settings outside their windows** - prevention: the green in-window band plus a live rotor-loss estimate that names "1 point per out-of-window setting, 1.5 per kph over 8"; recovery: the loss report attributes the loss and links back to the setting.
- **Reading the loss percentage as a settled yield** - prevention: projections are marked estimate and the graded ticket is visually separate; recovery: the journal places estimate beside actual.
- **Overflowing the grain tank mid-pass** - prevention: the fill bar plus an unload reminder at 90%; recovery: harvest pauses with an Unload action.
- **Typing a speed the window hides as zero loss** - prevention: out-of-window values stay visible with their penalty ("9 kph: +1.5 loss") rather than snapping silently; recovery: the loss report attributes it and links back to the speed field.
- **Unloading into a receiver with no headroom** - prevention: the receiver picker shows free capacity and disables a full one with the reason; recovery: an alternate bin or truck remains one click away and the grain stays in the tank.

## Emotional experience and pacing

- **Before:** anticipation with a little worry about an old, high-hours machine.
- **During:** absorbed focus and a rhythm as the tank fills, with a spike of tension at the unload reminder.
- **After:** pride in graded bushels; honest disappointment, not shame, when cracked grain docks the lot.
- **Peak and ending:** the tank filling and the unload is the peak; the loss report and storage destination is the ending. Remove the fear that a breakdown will appear without warning.

## Juice and feedback moments

- **Grain tank fills** (level 2): the grain level rises and the unload prompt slides in at 90%; reduced motion: numeric fill updates; sound: grain pour, opt-in.
- **Unload** (level 2): bushels count down to the truck as the truck fills; reduced motion: final values; sound: auger, opt-in.
- **Setting leaves its window** (level 1): an amber band tick appears and the loss number bumps; reduced motion: static tick; sound: none.
- **Loss report** (level 1): rotor, header and cracked-grain rows settle in separately; reduced motion: same; sound: none.

## Open questions

- Which loss cause - rotor, header, cracked grain - is most common for a new student, and is it the one the report explains best?
- Does the 350 bu tank force an unload decision at a useful rhythm, or does it interrupt the pass too often?
- Is the used-machine condition penalty legible enough without a number on every field operation?

## Acceptance criteria

- [ ] A student can configure a header and harvest a field without reading JSON.
- [ ] Header crop scope is checked with the mismatch loss explained.
- [ ] Settings show a live loss estimate within the published windows.
- [ ] Grain tank fill and unload are visible and gated.
- [ ] Losses and cracked-grain dock appear on the lot, not just in a log.
- [ ] Breakdown has a recovery path with contractor fallback.
- [ ] Resale/auction shows net and NAV before commitment.
- [ ] State persists across save and year boundary.
- [ ] No raw tool name, JSON or machine id appears on the combine card; the header and receiver are named pickers.
- [ ] Every setting is bounded, unit-labelled and defaulted inside its window, and out-of-window values show their loss instead of clamping silently.
- [ ] The harvest preview shows expected bushels, loss, dock, fuel and hours before the pass, with loss labelled an estimate.
- [ ] The pass ends in the loss-report receipt with a harvest-another action.
- [ ] At 360 px the settings and tank cards have no horizontal overflow and axe is clean with the unload prompt open.

## Core dependencies (out of scope)

- Header crop scope, settings windows and loss math must be engine-exposed to be shown.
- The 365-day calibration effect on base loss is a core mechanic.
- Grain tank capacity, storage receiving and wet-holding clocks are server-side.
- Starting-fleet condition, resale values and lead times are catalog facts.
