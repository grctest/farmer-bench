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

## Acceptance criteria

- [ ] A student can configure a header and harvest a field without reading JSON.
- [ ] Header crop scope is checked with the mismatch loss explained.
- [ ] Settings show a live loss estimate within the published windows.
- [ ] Grain tank fill and unload are visible and gated.
- [ ] Losses and cracked-grain dock appear on the lot, not just in a log.
- [ ] Breakdown has a recovery path with contractor fallback.
- [ ] Resale/auction shows net and NAV before commitment.
- [ ] State persists across save and year boundary.

## Core dependencies (out of scope)

- Header crop scope, settings windows and loss math must be engine-exposed to be shown.
- The 365-day calibration effect on base loss is a core mechanic.
- Grain tank capacity, storage receiving and wet-holding clocks are server-side.
- Starting-fleet condition, resale values and lead times are catalog facts.
