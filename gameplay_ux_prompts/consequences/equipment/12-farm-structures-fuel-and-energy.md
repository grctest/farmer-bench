# Farm structures, fuel and energy - gameplay UX prompt

> Adapted from `prompts/consequences/equipment/12-farm-structures-fuel-and-energy.md`. Focus: the Guided Farm experience of the fixed backbone of the farm - barn, shed, bin, fuel tank, water system, fence, protected crops and power - and what happens when the shelter, the fuel or the grid gives way.

## Player fantasy

You are the steward of the farm's fixed things: the barn that shelters animals, the shed that protects machines, the bin that holds grain, the tank that fuels everything, the grid that runs the automation. You want to feel that these are living assets, not furniture - a roof that fails in a storm, a tank that leaks, an outage that stops the milking. And you want preparation to feel worthwhile: sandbags, repairs and a serviced generator before the storm, not after.

## Goals

- **See the baseline**: `barn`, `machine_shed`, `grain_bin_hopper`, `fuel_tank`, `water_system` and `perimeter_fence` structures with condition and resale, `greenhouse`/`high_tunnel`/`nursery`/`cold_frame` kinds, and energy assets - solar, wind, digester, generator - with power state and fuel reserve.
- **Name the limit**: 2,000 sq ft barn, 3,000 sq ft shed, 1,000 bu bin, 2,000 L fuel tank, 40 ac fence, lay-up cover per implement, installed automation load in kW.
- **Feel the first effect**: a storm-damaged roof, a fuel reserve below the line, a grid outage with automation dependent on it, a greenhouse climate fault.
- **Watch it compound**: condition decay, spoilage of stored contents, reserve depletion, outage hours, repair and decommission debt.
- **See the spread**: a failed bin spoils grain, a leak reaches machines and workers, an outage stops irrigation, cooling and milking, a broken fence lets livestock out.
- **Find it after the year boundary**: condition, storm and flood stamps, spoilage, contamination, outage debt, fuel grade.
- **Act on the first warning**: storm forecast, low reserve, leak, outage, fence gap - cause, ids, deadline, action.
- **Recover at a real cost**: repair or rebuild, protect, clean up, refuel or correct grade, service the generator, replace - once and bounded.
- **Face the buyer**: stored products are downgraded or refused; structures and assets sell distressed.
- **Reconcile**: repair, cleanup, fuel, energy, product sales, liabilities and NAV once.

## Where it appears

- **Guided Farm:** the Homestead desk structure cards, the fuel board, the power panel (generation, load, outage banner, generator reserve), the protected-cultivation climate card, the incident center, and the market desk for stored lots.
- **Manual:** the structures, fuel and power tool groups - structure picker, tank picker, energy asset picker.
- **AI cockpit:** the job view with the affected structures, fuel or power state deltas, and any refused repair or refuel with its code.

## Core loop

1. **Notice** the structure cards and the power panel: a storm warning, a fuel reserve low, an automation load above backup, a leak alert.
2. **Choose** to protect, repair, refuel, service the generator, or shed load.
3. **Confirm** with cost, parts, downtime, expected condition gain, and what contents are protected.
4. **See** the structure condition change, the reserve refill, the outage banner clear or persist, and the journal.
5. **Review the contents**: grain, machines, animals - what was saved and what was lost.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Inspect structure | Structure card | Structure | Reports condition, damage stamps, linked assets |
| Repair structure | Repair shop | Structure, parts | Posts cost and restores bounded condition |
| Protect from flood | Structure card | Structure | Posts sandbagging cost; lowers exposure |
| Schedule fuel delivery | Fuel board | Litres | Posts cost within tank capacity |
| Refuel machine | Fuel board | Machine, litres | Posts cost; checks grade |
| Report outage | Power panel | Cause | Starts the outage and load check |
| Start generator | Power panel | Generator | Covers load while reserve lasts |
| Shed load | Power panel | Automation groups | Turns off non-critical load |
| Service greenhouse climate | Climate card | Structure | Posts cost; restores climate |
| Sell structure | Auction house | Structure | Quote from condition |

- **Control specificity:** structure, tank and energy assets are pickers (each shows condition, capacity and linked contents), the automation load is a set of groups with checkboxes, and fuel grade is a select, not free text.
- **Bounds, units and defaults:** fuel litres are bounded by the 2,000 L tank and defaulted to fill the reserve line; repair parts are bounded by the structure's need; the generator starts only if it is usable, and the power panel shows load versus backup before the button is pressed.

## Screens and panels

- **Structure cards:** barn, shed, bin, tank, water system, fence - condition, resale, storm and flood stamps, linked assets, contents summary.
- **Fuel board:** tank level, 2,000 L capacity, reserve line, diesel price, current grade, delivery button, and the machines that would run dry.
- **Power panel:** generation by source, current load, automation load in kW, outage banner with day count, generator usable or failed, reserve bar.
- **Protected cultivation:** per structure - climate on or off, temperature, humidity, disease factor, protected yield factor.
- **Incident center:** fire, leak, spill, storm cards with status, cleanup quote and containment.
- **Fence card:** condition, enclosure head capacity, predation risk band.
- **Empty state:** "The farmstead starts with a barn, shed, bin, tank, water system and fence - inspect any of them from the Homestead desk."

## Feedback and consequences

- **Before commitment:** repair cost and condition gain, protection cost and exposure reduction, fuel litres and price, outage duration estimate - estimates labelled.
- **After commitment:** settled condition, reserve, power state, contents saved or lost, journal.
- **Warnings:** storm forecast, condition below a threshold, bin spoilage, tank below reserve, wrong fuel grade, outage active, automation load above backup, greenhouse fault, fence gap.
- **Never hide:** a spoilage loss inside a bin, a leak's spread, an outage that will last past the generator reserve, or a decommission liability.
- **Deal before commitment:** the repair, protect and fuel dialogs show cost, parts, condition gain or exposure reduction, litres x price, the round cost and cash before → after in one block before Confirm; an unknown figure says "not published", never 0.
- **In-dialog receipt:** the repair, refuel, outage and climate dialogs keep a receipt - settled condition, reserve, power state, contents saved or lost - with "Do another" until dismissed, rather than clearing into the outage banner.

## Progression and unlocks

- **New player:** inspect the barn and bin, see the fuel reserve, survive a first small outage.
- **Mid game:** storm protection, fuel grade, generator sizing, greenhouse climate, fence repair.
- **Later:** energy assets and decommission, multi-day outage, contaminated fuel, insurance and salvage, year-boundary condition.

## Failure and recovery

- "A storm is forecast. The bin roof is at 55% condition." -> Protect or repair before it hits.
- "The fuel tank is below reserve. Two machines cannot start tomorrow." -> Schedule a delivery.
- "This diesel lot is contaminated. Machines may stall and buyers will refuse it." -> Correct the grade or dispose.
- "The grid is out and automation load exceeds generator backup. Milking and cooling are at risk." -> Start the generator and shed load.
- "The greenhouse climate faulted. Disease pressure is rising in the crop."
- "The fence failed. Livestock escape and predation risk are high." -> Repair or install control.
- Every refusal keeps the asset selected and names the next valid action.

## Workers and automation

- Crew bindings show who repairs, who fuels and who responds; a storm repair exposure card warns first.
- The generator and automation appear as a load budget: what runs, what sheds, what must never shed.
- The plan queue can stage: sandbag -> repair -> refuel -> test generator.

## Accessibility and comfort

- Keyboard path: Homestead desk -> structure -> action -> confirm.
- Storm, outage, leak, spoilage and grade are icon plus text with numbers.
- sq ft, bu, L, kW, % and $ with tabular figures.
- Reduced motion: outage banner appears without flashing; gauges settle instantly.
- Sandbagging, load shedding, generator reserve, co-storage and fuel grade have plain-language tooltips.
- The fuel board and power panel fit 360 px with no horizontal overflow; the delivery, shed-load and generator controls are 44 px targets; axe reports no serious or critical violations in the outage dialog.
- Storm, outage, leak, spoilage and grade states are icon plus words with numbers ("reserve 8%, outage day 2, load 14 kW of 18 kW backup"), never a colour or a gauge alone.

## Player mental model and learnability

- **Prerequisites:** structures protect things; fuel runs machines; power runs automation; storms and outages can happen at once.
- **Likely misconception:** "the farm is safe between events." The cards should show slow condition decay and reserve draw so the next storm is not a surprise.
- **First success:** protecting a bin before a storm and keeping the grain sound.
- **Teaching order:** inspect and condition -> storm protection -> fuel reserve and grade -> outage and generator -> greenhouse climate -> fence and livestock -> year-boundary.
- **Safe practice:** practice mode; protection is priced before commit; repairs are quoted; an outage can be rehearsed.

## Usability risks

- **A structure is believed fine because it has not failed yet** - prevention: condition and storm stamps are on the card with a threshold warning; recovery: repair before the event.
- **Fuel contamination is spread by refuelling** - prevention: the grade is shown on the fuel board and at each machine; recovery: quarantine the lot and clean the machines.
- **An outage is handled by starting the generator without checking reserve** - prevention: the power panel shows reserve against expected outage length; recovery: shed load and refuel.
- **Stored grain loss is hidden inside a bin** - prevention: the bin card shows lots inside with spoilage risk; recovery: the loss is itemised when the bin is opened.
- **The generator is disabled during an outage with no reason shown** - prevention: the button carries its reason in text ("generator failed - service it" or "reserve for 3 h, outage estimate 6 h") beside the service action; recovery: the power panel keeps the shed-load plan one click away.
- **The fuel tank level is missing and reads as empty or full** - prevention: a missing gauge shows "not published - no reading" with the reserve line drawn, never 0 L; recovery: an inspection fills it in and the delivery dialog refuses to guess.

## Emotional experience and pacing

- **Before:** the settled feeling of a well-kept farmstead.
- **During:** a spike of attention in a storm or outage; satisfaction in a quick, competent fix.
- **After:** relief when the contents survived; a careful reckoning when they did not.
- **Peak and ending:** the peak is a storm passing with the barn, bin and fuel intact; the ending is the year-boundary condition and NAV. Remove panic: an outage is a checklist, not chaos.

## Juice and feedback moments

- **Storm passes protected** (level 3): the structure cards settle with lower damage and the contents stay bright; reduced motion: final cards; sound: a distant thunder fading, opt-in.
- **Power restored** (level 2): the outage banner clears and automation chips light back up in order; reduced motion: final chips; sound: a soft relay click, opt-in.
- **Fuel delivered** (level 2): the tank gauge rises to the settled litres and the reserve line clears; reduced motion: final gauge; sound: a pump-stop, opt-in.

## Open questions

- How much of the energy system should be visible as numbers versus a simple on/off?
- Should insurance be a real product with a deductible, or a narrative safety net?
- Is a multi-day outage good drama or just a pause button for a student?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Storm and flood exposure, with the protection comparison, is shown before the event.
- [ ] Fuel reserve and grade are visible on the fuel board and at each machine.
- [ ] An outage shows which automation is at risk and whether the generator can cover it.
- [ ] A failed structure's contents are itemised as saved or lost.
- [ ] A fence failure reaches livestock escape and predation through the asset state.
- [ ] Repair, cleanup, fuel and energy entries reconcile once in the ledger.
- [ ] No raw structure id (`grain_bin_hopper`, `fuel_tank`), tool name or JSON appears on a player surface; the structure is named in words.
- [ ] Fuel litres, parts and repair cost are bounded, unit-labelled and defaulted; an unpublished value reads "not published", not 0.
- [ ] The repair and fuel dialogs show the deal (cost, condition gain or exposure reduction, cash before → after) before Confirm and end in a receipt with "Do another".
- [ ] The outage dialog is 360 px overflow-free and axe serious/critical clean, and reserve versus load reads without the gauge.

## Core dependencies (out of scope)

- Structure decay, storm and flood damage, spoilage, power, fuel burn, greenhouse climate and predation are engine models; the UI displays them.
- Condition, capacity, energy contracts, decommission liability and settlement are engine/catalog truth.
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.
