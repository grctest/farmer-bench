# Combines and headers - gameplay UX prompt

> Adapted from `prompts/consequences/equipment/04-combines-and-headers.md`. Focus: the Guided Farm experience of harvest setup, grain loss, rock strikes, wet grain and the shared race between the field, the tank and the truck.

## Player fantasy

It is harvest: the one week where everything you own has to work at once. You want to feel the craft of setting a combine - concave, fan, rotor, sieve - and the real stakes of a wrong header, a rock, a full tank, or wet grain going into the bin. You want the harvest to end with a number you earned, not a number that surprised you.

## Goals

- **See the baseline**: `combine_class7`, `combine_class9`, `grain_header_20ft`, `corn_header_8row` - pairing, condition, hours, service, calibration, settings, rock trap, tank load - plus field lodging, stones, moisture, weather, storage capacity and truck slots.
- **Name the limit**: 4 / 7 ac/h, 32 / 45 L/h, 350 / 420 bu tanks, 6.1 m headers at 8 kph, header crop scopes and T2 qualification for the class 9.
- **Feel the first effect**: a wrong header refusal, a cracked-grain dockage, a rock strike with downtime, a full tank that pauses the pass.
- **Watch it compound**: rotor and shatter loss at extreme settings, moisture-coupled loss in wet crop, wear, fuel, repair debt, spoilage in wet holding.
- **See the spread**: the tank fills and starves the truck; the truck is down and starves the tank; wet grain heats in storage and drags other lots down.
- **Find it at the year boundary**: settings, wear, repair debt, lot grade and wet holding survive.
- **Act on the first warning**: tank nearly full, moisture rising, header mismatch, rock, calibration overdue - cause, ids, deadline, action.
- **Recover at a real cost**: reconfigure, clean, unload, repair, dry, dispose - once and bounded, keeping residual quality loss.
- **Face the buyer**: cracked, wet or contaminated grain is docked or refused; the header and combine sell for less.
- **Reconcile**: lot creation, fuel, repair, drying, sales and NAV settle exactly once.

## Where it appears

- **Guided Farm:** the Equipment desk combine/header pairing card, the machine settings panel (concave, fan, rotor, sieve), the harvest dashboard (field, tank, truck, bin), the unload action, the storage and drying desk, the repair shop and the grain lot card.
- **Manual:** the harvest, unloading and machinery tool groups - combine picker, header picker, truck picker, settings form.
- **AI cockpit:** the job view with the harvest call, tank and lot deltas, and any rejected header or unload with its code.

## Core loop

1. **Notice** the harvest card: acres left, crop moisture, lodging and stones, tank level, truck availability, bin space.
2. **Choose** the header, the settings and the next action - harvest, unload, dry, or repair.
3. **Confirm** with acres, expected loss and dockage estimates, fuel, tank delta and the destination lot.
4. **See** the lot appear with quantity, moisture and grade; the tank drop; the truck move; the journal line.
5. **Adjust**: re-set the combine if the loss readout climbs, unload before the tank overflows, dry before the grain heats.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Pair header | Machine > Configure | Combine, header | Refuses a wrong crop or non-combine mount |
| Set combine | Settings panel | Concave, fan, rotor, sieve, speed | Raises or lowers loss and dockage |
| Harvest | Field card | Field, combine, header | Creates the grain lot and fills the tank |
| Unload grain | Harvest dashboard | Combine, truck or bin | Moves grain to a truck or storage |
| Dry grain | Storage desk | Lot, target moisture | Posts fuel and fee; lowers moisture |
| Aerate | Storage desk | Lot or structure | Reduces heating risk where air is available |
| Repair | Repair shop | Combine, header, component | Posts downtime and parts |
| Dispose lot | Market | Lot, method | Removes unsaleable grain at a cost or feed value |
| Sell grain | Market | Lot, buyer | Settles grade, dockage and price once |
| Choose header | Pairing card | Combine picker, header picker filtered to the crop | Disables a wrong crop scope with the crop named, before dispatch |
| Set combine | Settings panel | Concave, fan, rotor, sieve and speed, each bounded with a preset default | Shows loss and dockage per setting as labelled estimates |

## Screens and panels

- **Pairing card:** combine and header with a crop-scope verdict and a plain reason when mismatched.
- **Settings panel:** four sliders with a loss readout per setting and a "balanced / aggressive / gentle" preset, each with expected loss and dockage.
- **Harvest dashboard:** field progress, tank fill against 350/420 bu, truck positions, bin space, and a pause banner with the blocking cause.
- **Grain lot card:** quantity, moisture, grade, cracked-kernel dockage, contamination chips, storage location and wet-holding clock.
- **Storage and drying desk:** bin capacity, moisture per lot, heating risk, dryer batch capacity (500 bu/h) and cost.
- **Empty state:** "No combine yet. Buy a used class 7 combine and a grain header from the Shop; you will need a truck and a bin."

## Feedback and consequences

- **Before commitment:** expected loss and dockage for the chosen settings, acres, fuel, tank fill and destination capacity, all as labelled estimates.
- **After commitment:** lot quantity and grade, tank and bin deltas, journal lines, and any heating risk on the lot.
- **Warnings:** tank nearly full, truck unavailable, bin full, header mismatch, wet grain, rock strike, combine overdue for service, calibration overdue.
- **Never hide:** dockage already applied, wet holding that will cost drying, or a header break that pauses the pass.
- **The deal before you commit:** the harvest dialog shows acres, expected loss and dockage for the chosen settings, fuel, tank fill and the destination's free capacity - so a full bin or a late truck is visible before the pass.
- **Receipt in the dialog:** after the pass, the lot card lands with quantity, moisture and grade, the tank delta, the truck move and the journal line, with "Harvest next field" and "Done".

## Progression and unlocks

- **New player:** one used class 7, one grain header, one field, one truck; learn pairing, settings and unload.
- **Mid game:** corn header, class 9 with T2, drying and storage, rock ingestion, repair downtime.
- **Later:** shared truck and bin capacity, contaminated lots, custom harvest, auction and collateral.

## Failure and recovery

- "The corn header is mounted on a combine configured for a grain header. This crop is not covered." -> Reconfigure.
- "The tank is full. Harvest is paused until grain is unloaded." -> Unload to truck or bin.
- "A rock was ingested. The combine stopped for 2 days and repair costs X." -> Repair; the stone is now recorded.
- "Grain at 22% moisture is entering storage. Heating risk is high." -> Dry or aerate before it heats.
- "This bin is full. The truck cannot unload here." -> Choose another bin or truck.
- "This lot is contaminated with prior-crop residue. The buyer will discount it." -> Blend is refused; dispose or accept the discount.
- Every refusal keeps the field and machine selected and names the next valid action.

## Workers and automation

- Operators and truck drivers are work-order bindings shown with skill and shift; a tired operator is a visible risk.
- A custom harvest contractor is a dated booking with a rate and window, shown beside the owned combine.
- The plan queue can stage: pair header -> set combine -> harvest A -> unload -> dry -> harvest B.

## Accessibility and comfort

- Keyboard path: dashboard -> field -> settings -> harvest -> unload.
- Loss, moisture, dockage and heating are icon plus text with numeric readouts.
- Bushels, moisture in %, loss in %, speed in kph or mph with a toggle.
- Reduced motion: the tank gauge snaps to its value; no shaking on a rock strike.
- Concave, sieve, dockage, wet holding and mycotoxin have plain-language tooltips.
- At 360 px the harvest dashboard stacks field, tank, truck and bin as four labelled rows, and the settings sliders keep a number input; no horizontal scroll.
- Harvest and Unload are at least 44 px, and axe reports no serious or critical violations on the harvest dashboard and settings panel.

## Player mental model and learnability

- **Prerequisites:** a combine cuts and threshes; a header must match the crop; grain quality depends on moisture and handling; the tank must be emptied.
- **Likely misconception:** "harvest is just driving the combine." The dashboard must show the three-way race - field, tank, truck - so the player sees that a truck delay stops the combine as surely as a breakdown.
- **First success:** harvesting a field with low loss, unloading in time and seeing a clean lot in the bin.
- **Teaching order:** pairing -> settings and loss -> unload -> moisture and drying -> rocks and repair -> shared capacity -> lot contamination.
- **Safe practice:** practice mode; settings show expected loss before dispatch; unload and dry are reversible before sale.

## Usability risks

- **A student harvests with a mismatched header** - prevention: the pairing card refuses before dispatch with the crop scope shown; recovery: reconfigure and resume.
- **The tank overflows because the truck was late** - prevention: the dashboard shows tank fill and truck position together; recovery: pause with the blocking cause and the unload action.
- **Wet grain is blended into a dry lot** - prevention: the lot card separates moisture per lot and the unload destination shows the receiving lot's moisture; recovery: dry the wet lot, keep the lots separate.
- **Loss and dockage numbers are trusted without a source** - prevention: each readout is labelled estimate or settled lot value; recovery: the lot card and journal show the settled dockage.
- **A setting is changed mid-pass without a shown cost** - prevention: the panel shows the stop time or disables the change with its reason while harvesting; recovery: the loss readout shows the effect afterwards.
- **A full bin is discovered when the truck arrives** - prevention: the destination picker shows free capacity beside each bin and truck; recovery: the pause names the full bin and offers another.

## Emotional experience and pacing

- **Before:** the anticipation and pressure of a short window.
- **During:** focused flow, then the sharp interruption of a rock or a full tank.
- **After:** satisfaction from a clean lot, or the honest calculation of a wet one.
- **Peak and ending:** the peak is a full, clean harvest with every truck moving; the ending is the year's grain lots and their grades. Remove panic: a pause is explained, never a silent stall.

## Juice and feedback moments

- **Field harvested** (level 3): the field strip clears and the lot card lands with quantity and grade counting up to the settled values; reduced motion: final card; sound: a rich engine fade, opt-in.
- **Rock strike** (level 2): the combine tile holds a down badge and the repair chip appears; reduced motion: static badge; sound: one hard knock, opt-in.
- **Truck unload** (level 2): grain flows from tank to truck and the tank gauge drains; reduced motion: final gauge; sound: a soft pour, opt-in.
- **Lot sale** (level 3): the grade, dockage and net settle on one ticket; reduced motion: final ticket; sound: a quiet stamp.

## Open questions

- Should combine settings be free to change at any time, or cost a brief stop?
- How much of the truck/bin logistics should be automated for beginners?
- Is wet holding best taught through a dryer or through a refused sale first?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] A header mismatch is refused before dispatch with the crop scope named.
- [ ] Combine settings show expected loss and dockage before harvest.
- [ ] The dashboard shows tank, truck and bin capacity together, and a pause names the blocking cause.
- [ ] Moisture and wet holding are per lot and reach drying cost and buyer grade.
- [ ] Rock ingestion posts damage, downtime and repair once.
- [ ] Lot creation and sale reconcile once in the ledger.
- [ ] Combine and header are pickers, and a header outside the crop scope is disabled with the crop named.
- [ ] Every setting is bounded, has a preset default, and shows its expected loss and dockage as labelled estimates before harvest.
- [ ] The harvest dialog shows tank and destination capacity before dispatch, and the receipt shows the lot's quantity, moisture and grade.
- [ ] The harvest dashboard fits 360 px without horizontal overflow; axe reports no serious or critical violations.
- [ ] Moisture and wet holding are per lot on the receipt and reach the drying cost.

## Core dependencies (out of scope)

- Loss, dockage, moisture, heating and mycotoxin are engine harvest and drying models; the UI displays them.
- Header compatibility, grain grades and settled lot prices are engine/catalog truth.
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.
