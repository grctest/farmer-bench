# Grain header (20 ft) - gameplay UX prompt

> Adapted from `prompts/plan-prompt/equipment-31-grain-header-20ft.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

You are cutting your first small-grain and soybean harvest with a 20-foot header, learning that the header and its settings decide how much grain actually makes it into the tank. Every good cut feels earned; a rushed or mismatched one costs real bushels.

## Goals

- Represent the header as a complete tool: acquire, mount, switch, set, cut, wear, repair, store, sell.
- Distinguish the three price figures clearly: new purchase, used/replacement, and monthly lease.
- Make the six-crop scope and the 8 kph / 6.1 m capability legible.
- Teach settings and loss: reel, height, concave, fan, ground speed.
- Make wet grain and bin capacity real gates.
- Make the wrong-header mismatch a visible economic loss, not a warning.

## Where it appears

- **Guided Farm:** Shop card "Grain header (20 ft)"; field quick action "Harvest"; Plan-queue chore; Inbox loss report; journal; Holdings header slot; suggestion "Switch to the grain header for soybeans".
- **Manual:** Combine/header configuration form, harvest work order, settings panel, repair/service, storage handoff.
- **AI cockpit:** Trace shows mount/switch, settings chosen, loss booked, and storage destination.

## Core loop

1. **Notice** a field is ready and which header it needs.
2. **Choose** buy, used, lease or keep the current header.
3. **Confirm** the combine + header mount and any 1-hour switch.
4. **Set** reel, header height, concave and fan; preview loss.
5. **Cut** and watch loss, tank fill and moisture.
6. **Store** only if the bin accepts the lot; otherwise route to drying.
7. **Review** the lot's bushels and loss reason; decide repair/store/sell.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Buy new / used / lease | Shop → Header | Price tab, payment | Asset after 7-day lead |
| Mount / switch header | Combine detail → Configure | Header, combine | Setup saved; 1-hour switch cost shown |
| Adjust settings | Harvest dialog → Settings | Reel speed, height, concave, fan, speed | Loss preview updates |
| Start harvest | Field quick action | Field, combine, operator, header | Work order; bushels to tank |
| Unload / store | Pass card → Unload | Destination bin | Lot stored or routed to dryer |
| Repair / service | Header detail | Option | Cost, downtime, restored condition |
| Lay up | Header detail → Winter lay-up | Shed | Stored, protected from weather |
| Sell / auction | Header detail → Sell | Sale type | Proceeds after fees |

- **Control specificity:** Adjust settings is one slider per setting with the published window marked on the track and a numeric field beside it; Mount / switch is a combine picker that shows each combine's current header, so a switch is a comparison rather than a blind choice.
- **Bounds, units, defaults:** reel speed, height, concave and fan default to the middle of their published windows, clamp on blur and carry their units; ground speed is bounded to the 8 kph capability.
- **Picker over id:** field, combine, header and operator are chosen from the farm's lists with current state (acres, mounted header, hours); no header or combine id is typed.

## Screens and panels

- **Shop card:** 20 ft (6.1 m), combine-mounted, crop chips for soybean, winter wheat, oats, barley, canola and dry bean. Three labelled prices, "7-day delivery", and a starting-condition note.
- **Combine/header bay:** a visual slot showing combine + mounted header, the 1-hour switch button, and the crops the pair can cut.
- **Harvest dialog:** field status (moisture, lodging, stones, weather), settings with safe ranges, a loss preview in bu and %, tank space, and a destination choice.
- **Settings panel:** each setting has a slider, the published window, a "why it matters" hint, and the current estimated loss.
- **Pass card:** acres cut, bushels harvested, loss bushels, tank fill, unloading prompt.
- **Storage handoff:** bin capacity, moisture check, "too wet to store" state, dryer shortcut.
- **Journal/lot card:** crop, bushels, moisture, grade, loss attributed to header/settings, and value.

## Feedback and consequences

- **Before commitment:** loss preview, 1-hour switch cost, tank/destination room, moisture warning.
- **After:** a loss breakdown ("Header loss 12 bu, settings loss 8 bu, mismatch penalty 18%") and the dollar value.
- **Mismatch:** if the header does not cover the crop, show a red banner "This header does not cover soybeans. Running it anyway causes about 18% loss." The player may proceed only with an explicit confirm, and the resulting lot must show the loss.
- **Wet grain:** "Moisture 18% - store only after drying" with a dryer link.
- **Full bin:** "Bin full - unload elsewhere or sell."
- **Wear:** condition chip on the header; low condition raises loss and breakdown risk.
- **In-dialog receipt:** after the pass the dialog keeps a receipt - field, acres, bushels, moisture, grade, header loss, settings loss, mismatch penalty and dollars - with "Cut another field" and "Store or dry".
- **The deal is visible before commitment:** the harvest dialog shows the 1-hour switch as lost field time, the tank room, the moisture gate and the loss preview in bu and $, labelled an estimate, before Start enables.

## Progression and unlocks

- Appears when the player first grows a compatible crop or buys a combine.
- Tutorial chain: mount → set → cut one field → store/dry → read the loss report.
- Later objectives: cut below a loss threshold, switch headers in a busy week, survive a wet harvest, complete a season with the same header.

## Failure and recovery

| Situation | Message | Recovery |
|---|---|---|
| Header on non-combine | "This header only mounts on a combine." | Pick a combine |
| Wrong header for crop | "This header does not cover this crop - 18% loss if forced." | Switch header or confirm with warning |
| Missed switch window | "The combine is already in the field with the wrong header." | Reschedule with switch cost |
| Rock/breakdown | "Header damaged - repair before cutting." | Repair |
| Storm-damaged lay-up | "Stored header took storm damage." | Repair, protect next time |
| Already sold | "This header has already been sold." | Refresh Holdings |

## Workers and automation

- Operator required; the combine + header + operator form one crew.
- Auto-bind picks a matching combine/header/operator.
- Batch: switch header, cut field A, unload, cut field B.
- No robotic harvesting; queued work resolves at Night with a loss report.

## Accessibility and comfort

- Keyboard: tab through settings, arrow keys adjust sliders, Enter confirms.
- Loss shown as text and number, not colour alone.
- Units: bu, %, ac, kph, h.
- Settings hints are short sentences.
- Reduced motion for the pass animation.
- Screen-reader announcements when loss changes materially.
- At 360 px each setting keeps its slider, window marker and loss line together in one column with no horizontal overflow; arrow-key changes announce the new value and unit.
- Accessible names match visible content ("Reel speed 420 rpm", "Loss 12 bu") and axe reports no serious or critical violations with the harvest dialog open; slider thumbs and confirm buttons are 44 px targets.

## Player mental model and learnability

- **Prerequisites:** the student knows a combine needs a header and that a field has a crop, a moisture and a readiness state.
- **Likely misconception:** any header cuts any crop. The 20 ft header covers soybean, winter wheat, oats, barley, canola and dry bean, not corn; the crop chips and the mismatch banner must say so before the pass.
- **First success:** mount the header on the combine, set reel and height inside their windows, and cut one soybean field with the loss preview staying under its warning line.
- **Teaching order:** mount and switch, the three prices, settings and loss, tank and storage handoff, wear and lay-up.
- **Safe practice:** a small starter field or practice mode absorbs the first pass, and the loss report stays open beside the pass card.

## Usability risks

- **Buying the used header while reading the new price** - prevention: each price tab carries its own label ("New", "Used/replacement", "Lease per month") on the same row; recovery: the receipt repeats the chosen figure and the 7-day lead before payment posts.
- **Forcing the header onto a crop it does not cover** - prevention: the harvest dialog shows red crop chips and the ~18% loss estimate in bushels and dollars before the confirm; recovery: the confirm repeats the warning and the lot card attributes the lost bushels to the header.
- **Losing a settings change after a rejection** - prevention: validate reel, height, concave and fan against the published window inline; recovery: keep every entered value and link the error to the field.
- **Trusting the loss preview as final** - prevention: label it an estimate and keep the graded lot card visually separate; recovery: the journal places the preview beside the booked loss.
- **A setting outside the window looks accepted** - prevention: the window is shown inline and the value becomes a field error with the allowed range on blur; recovery: the last valid value is kept and the error links to the field.
- **The tank gauge read as the stored bushels** - prevention: the pass card separates tank fill from the stored lot and makes unload an explicit step; recovery: the storage handoff shows bushels before and after.

## Emotional experience and pacing

- **Before:** ownership and a little caution ("is this header right for this field?").
- **During:** steady focus while the pass runs, with a small spike when the tank fills or moisture crosses the storage line.
- **After:** satisfaction at a clean lot; a clear, non-punishing explanation when the loss is high.
- **Peak and ending:** the tank unloading into the bin is the peak; the lot card with its loss breakdown is the ending. Remove the feeling of being tricked by the header.

## Juice and feedback moments

- **Mount confirm** (level 2): the header slides onto the combine slot and the crop-coverage strip lights the valid chips; reduced motion: instant slot swap with the crop list; sound: metal latch, opt-in.
- **Loss preview updates** (level 1): the loss figure and dollar value tick as a slider moves, with the window marker; reduced motion: same; sound: none.
- **Pass complete** (level 3): bushels count into the tank, the loss bar settles and the lot card slides in; reduced motion: final numbers with a highlight; sound: grain rustle, opt-in.
- **Mismatch warning** (level 1): the banner holds a steady red with the 18% figure until confirmed; reduced motion: same; sound: none.

## Open questions

- Is the 1-hour header switch felt as a real cost, or does it need a visible "lost field time" line in the plan?
- Which loss source - header, settings or mismatch - do students hit first, and does the report name it in their words?
- Should the three prices default to used for a beginning farm, or stay neutral until the player compares them?

## Acceptance criteria

- [ ] A student can mount, set, cut and store grain without reading JSON.
- [ ] The three price figures are distinctly labelled.
- [ ] The 7-day lead and 1-hour switch are visible in the plan and receipt.
- [ ] Crop scope is enforced; the mismatch case is a real, visible loss.
- [ ] Settings show safe ranges and a loss preview before cutting.
- [ ] Wet grain and full bins are blocked with a next step.
- [ ] Wear, repair and lay-up are reachable and settle once.
- [ ] The lot card shows bushels, moisture and grade after the pass.
- [ ] The AI cockpit can replay the same decisions and losses.
- [ ] No raw header, combine or setting id appears; settings read as named controls with units.
- [ ] Every setting is bounded to its published window, defaults mid-window and shows its unit.
- [ ] The loss preview is labelled an estimate in bu and $, and the lot card keeps the booked loss separate from it.
- [ ] The harvest dialog ends in a receipt with the loss breakdown and a next step.
- [ ] A test asserts forcing a non-covering header books a real loss in the lot and its sale value.

## Core dependencies (out of scope)

- Header loss, settings windows and mismatch penalties are engine math; the UI displays them.
- Whether setting windows are constants or vary with crop/weather is a core modelling question; the UI shows the published window it receives.
- Weather-derived loss inputs and lodging modelling are engine-side.
