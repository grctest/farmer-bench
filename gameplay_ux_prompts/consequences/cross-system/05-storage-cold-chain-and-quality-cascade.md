# Storage, cold chain and quality cascade - gameplay UX prompt

> Adapted from `prompts/consequences/cross-system/05-storage-cold-chain-and-quality-cascade.md`. Focus: how a player reads a lot's condition at a glance, feels the clock on a wet or warm load, and accepts an honest regrade.

## Player fantasy

You want to be the custodian of everything you harvested: the grain in the bin, the milk in the tank, the apples in the cooler, the honey in the drum. You want to open one lot card and know its moisture, temperature, shelf life and grade - and you want the quiet satisfaction of saving a load just before it turns.

## Goals

- **One lot truth:** product, unit, quantity, grade, moisture, temperature, hold, source and age on one card.
- **The clock is visible:** wet holding hours, shelf life and temperature drift are shown as they grow, not after the loss.
- **Grade is honest:** the displayed grade and the expected discount match what the buyer will use.
- **Capacity is real:** a full bin, cooler or tank blocks intake with a clear reason instead of silently spoiling the overflow.
- **Every outlet agrees:** spot, elevator, direct, specialty, processing, feed and donation consume the same grade, hold and unit.
- **Recovery is priced:** drying, aeration, cooling, cleaning and processing show their cost, time and expected gain.
- **Once only:** a repeated drying or settlement does not double-charge or double-heal.
- **Year memory:** grade, hold and residue follow a lot split across the boundary.

## Where it appears

- **Guided Farm:** the Storage desk with bin, cooler, tank and drum views; the lot drawer; the milk tank card; the postharvest line; the market sale gate.
- **Manual:** the storage, drying, postharvest and dairy tool groups with lot pickers - brief.
- **AI cockpit:** the lot deltas, the drying calls and any rejected unit or hold code - brief.

## Core loop

1. **Notice** a lot card turning amber, a temperature gauge rising or a cooler at capacity.
2. **Choose** between drying, aeration, cooling, processing, selling at a discount or disposing.
3. **Confirm** with the cost, the time and the grade you expect afterwards.
4. **See** the clock change, the grade settle and the ticket that follows.
5. **Review** the residual: what the lot lost even after the recovery.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Dry grain | Bin card | Lot, target moisture | Burns energy and time; clears the wet clock only when actually dry |
| Aerate | Bin card | Lot, hours | Lowers heat and humidity risk |
| Cool | Cooler card | Room, lot | Protects shelf life within the cooler's capacity |
| Clean bin | Bin card | Bin | Removes the changeover contamination |
| Process harvest | Postharvest line | Lot, grade | Grades and packs produce with its shelf life |
| Bale forage | Forage card | Field, moisture | Stores the bale with its spoilage risk |
| Bottle honey | Honey card | Lot | Re-checks the hold at sale |
| Sell lot | Market gate | Outlet, lot | Prices the persisted grade; unit-aware |
| Dispose | Lot card | Method | Ends the lot; the loss and fee remain recorded |
| Set dry target | Dryer queue | Lot, target moisture in % (bounded to the product's safe band, defaulted to it), energy price | Shows moisture before and after as an estimate and the grade the dryer can and cannot recover |
| Route lot to outlet | Market gate | Outlet picker limited to outlets that take the lot's unit, lot | Previews the net per outlet; an incompatible unit is disabled with the reason on its face |
| Choose cooling room | Cooler panel | Room picker labelled with temperature and free capacity, lot | Refuses a full or warm room with its capacity number instead of silently spoiling the lot |

## Screens and panels

- **Lot card:** product, unit, quantity, grade, moisture, temperature, wet clock, shelf life, hold, source herd or field and age.
- **Bin gauge:** temperature and humidity with the safe band, plus the spoilage and mycotoxin risk as labelled estimates.
- **Dryer queue:** lots waiting, energy price, estimated time and the expected grade after drying.
- **Cooler panel:** capacity, each room's temperature and which lots are at risk of spoilage.
- **Shelf-life meter:** days left for graded produce and flowers, with the discount expected at each step.
- **Outlet matrix:** the same lot shown at spot, elevator, specialty, processing, feed and donation with the code or discount each applies.
- **Drying receipt:** energy, labour, moisture before and after, and the grade that actually settled.
- **Honey and fish cards:** hold, grade, storage quality and the sale block.
- **Empty state:** "No stored lots. Harvest, milk or bottle something and it will appear here with its condition."

## Feedback and consequences

- **Before commitment:** the drying or cooling cost, the time, the expected grade and whether the lot can still reach premium.
- **After commitment:** the new moisture or temperature, the settled grade and the journal line with the lot id.
- **Never hide:** a regrade, a mycotoxin risk, a hold, a capacity block or a discount already applied at the ticket.
- **Unit-aware warnings:** a bunch or weight lot routed to a bushel outlet is stopped before pricing, not after.
- **Duplicate attempts:** "This lot was already dried on day 212. The second run will not restore the lost grade."
- **Unavailable numbers:** if a product has no published shelf life, the card says so rather than showing a guess.
- **The deal before you commit:** the dry or cool dialog shows the lot's current moisture or temperature, the target, the energy and time cost, the grade expected after and the discount if you sell now instead - one block, with every projected grade labelled as an estimate.
- **Receipt in the dialog:** when the dryer or cooler finishes, the same dialog shows moisture before -> after, the energy and labour posted, the grade that settled and the residual loss, with "Do another lot" and "Done"; it never closes into a toast.

## Progression and unlocks

- **New player:** one bin of grain and one drying decision.
- **Mid game:** milk tank, cooler and forage, with the first regrade.
- **Later:** multi-product storage, holds, specialty contracts and unit-aware outlets.
- **Mastery:** the player stores and routes by expected grade instead of by quantity alone.

## Failure and recovery

- "Wet grain has been in the bin for 3 days. Spoilage is rising and the elevator will dock it." -> Dry now.
- "The cooler is full. Two crates are above their safe temperature." -> Move or process them.
- "The milk tank is warm. The next pickup will be downgraded or dumped." -> Chill or dump.
- "This honey lot is on hold; bottling now will not release it." -> Wait for the hold.
- "This lot is measured in bunches. The elevator takes bushels only." -> Route it to the florist.
- "Drying already ran. The remaining loss is heat damage, not moisture." -> Sell at the honest grade.
- Every refusal keeps the lot selected and names the valid outlet or action.

## Workers and automation

- Drying, hauling and cooling are work orders; the card shows the worker, the machine and the start time.
- A dryer that is already running shows the queue position and the expected finish.
- Automation that sells a lot re-checks grade, hold and unit at execution, not at scheduling.

## Accessibility and comfort

- Keyboard path: Storage desk -> lot -> action -> confirm; the lot list keeps its order.
- Temperature, moisture and grade are text plus gauge; color is redundant.
- Units are always shown (bu, kg, L, %, days) with tabular figures.
- Reduced motion: gauges become numbers; no flicker on a temperature change.
- Plain words for "dockage", "mycotoxin", "shelf life" and "hold" with first-use tooltips.
- At 360 px the lot card stacks its gauges as labelled rows and the outlet matrix becomes one outlet per row, with no horizontal scroll.
- Dry, cool and sell targets are at least 44 px, and axe reports no serious or critical violations with the lot drawer and outlet matrix open.

## Player mental model and learnability

- **Prerequisites:** harvested products keep changing after harvest, and buyers pay by condition.
- **Likely misconception:** "I can dry it later and get the same price." The correction: wet hours cause spoilage and heat damage that drying cannot undo.
- **First success:** saving one bin from a regrade by drying at the right moment.
- **Teaching order:** one bin -> wet clock -> drying -> milk tank -> cooler -> shelf life -> holds -> unit-aware outlets -> year carryover.
- **Safe practice:** practice mode with a small wet lot and a visible grade ladder.

## Usability risks

- **A wet lot is believed dry** - prevention: the card shows measured moisture and the wet clock together; recovery: the dryer receipt shows before and after.
- **Drying cost surprises** - prevention: the queue shows energy, time and the expected grade before confirmation; recovery: the receipt reconciles the estimate.
- **A cooler is filled past capacity** - prevention: intake blocks with the capacity number; recovery: move or process the overflow.
- **Trust risk: the lot card grade differs from the elevator ticket** - prevention: both show the same grade ladder and basis; recovery: the ticket links to the lot record.
- **A lot at capacity is read as safely stored** - prevention: the bin card shows free capacity beside the lot quantity and blocks intake when full; recovery: the block names the overflow lots and offers another bin or drying.
- **The shelf-life meter is read as a guarantee** - prevention: days left are a band with the discount at each step, labelled estimate; recovery: the buyer ticket shows the settled grade and the discount applied.

## Emotional experience and pacing

- **Before:** quiet custodial attention.
- **During:** tension while a gauge climbs and the decision is dry, cool or sell.
- **After:** relief when a load is saved; sober acceptance when the honest grade is lower.
- **Peak and ending:** the peak is the dryer finishing and the grade holding; the ending is the elevator ticket that matches the card. Remove the feeling of being cheated by hidden spoilage.

## Juice and feedback moments

- **Wet clock turns amber** (level 1): the clock fills and the expected discount appears; reduced motion: static number; sound: none.
- **Dryer runs** (level 2): the moisture number counts down to the settled value and the queue advances; reduced motion: final numbers; sound: a low mechanical hum, opt-in.
- **Grade settles** (level 2): the grade chip locks with its discount; reduced motion: static chip; sound: one soft stamp, opt-in.
- **Cold chain saves a load** (level 3): the cooler card returns to the safe band and the shelf life extends; reduced motion: final gauge; sound: a cool, quiet chime, opt-in.

## Open questions

- Should a lot show its spoilage as an exact estimate or as a risk band?
- How many product types can the Storage desk show before it needs a filter-first layout?
- Is the grade ladder better taught on the lot card or at the elevator ticket?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Every lot shows grade, moisture or temperature, hold, source and age.
- [ ] The wet clock never resets without a real drying action.
- [ ] Every outlet applies the same grade, hold and unit truth.
- [ ] A non-bushel lot cannot be sold through a bushel outlet.
- [ ] Drying and settlement are once-only under retry.
- [ ] Grade, hold and residue follow lot splits across the year boundary.
- [ ] Storage, room and outlet fields are pickers over the farm's own entities; no raw bin, room or outlet id is typed.
- [ ] Target moisture is bounded to the product's safe band and defaults to it, with current moisture shown beside the target.
- [ ] The dry or cool dialog shows cost, time, expected grade and residual loss before confirm, and the same lines on its receipt.
- [ ] The lot drawer and outlet matrix fit 360 px without horizontal overflow, and dry, cool and sell are 44 px targets.
- [ ] Axe reports no serious or critical violations with the lot drawer open.

## Core dependencies (out of scope)

- Spoilage, shrink, shelf life and mycotoxin models are engine calibration; the UI shows them with their bounds.
- Grade discounts, dockage and elevator tickets are engine and catalog truth.
- Cooler, bin and tank capacity are engine storage limits; the UI displays the capacity and the block.
- Holds, residue results and food-safety grades come from the engine; the market gate consumes them.
