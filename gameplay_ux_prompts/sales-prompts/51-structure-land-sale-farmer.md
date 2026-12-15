# Structure and land sale - gameplay UX prompt

> Adapted from `prompts/sales-prompts/51-structure-land-sale-farmer.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

You own a barn and a field. You want to sell the field - but there is a crop growing on it - so you learn the rules, harvest or abandon, pay the closing costs, and watch the proceeds land. The barn, meanwhile, is part of your net worth, and the game is honest about whether it can be sold.

## Goals

- Make land a real asset you can buy and sell, with gain, closing costs and cash.
- Block a land sale under a growing crop explicitly, with the reason and the way out.
- Treat structures honestly: if there is no sale path, show them as held assets that contribute to net worth - never a dead button.
- Show the net-worth effect of a land sale: parcel leaves the land bucket, cash arrives.
- Teach the difference between a machine (depreciating) and land (appreciating or stable).

## Where it appears

- **Guided Farm:** a "Holdings" card with land and structures; a parcel card with a sale action; a blocked-sale card when a crop is growing; the net-worth card.
- **Manual:** Holdings > Land, parcel detail, and Finance > Net worth.
- **AI cockpit:** a holdings view showing the model's sale attempt, block reason and proceeds.

## Core loop

1. **Notice** a parcel or structure in Holdings, with its value and use.
2. **Open** the parcel and read the sale sheet: estimated value, capital gain, closing costs, net.
3. **Attempt** a sale; if a crop is growing, see the block and the options.
4. **Resolve** it: harvest, abandon the crop, or wait.
5. **Confirm** the sale and see the settlement.
6. **Check** cash and net worth: the parcel is gone from the land bucket.
7. **Review** structures: held, valued, and clearly marked if unsellable.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| View holdings | Holdings card | Filter land / structures | Parcel and structure list with values |
| Open parcel | Holdings > Land | Parcel | Map, acreage, soil, crop, structures, value |
| Preview sale | Parcel > Sell | - | Value, capital gain, closing costs, net |
| Resolve growing crop | Block card | Harvest / abandon / wait | Clears or holds the block |
| Sell parcel | Parcel > Sell | Buyer (if any) | Cash posted, parcel leaves the farm |
| View structure | Holdings > Structures | Structure | Type, value, use, saleable status |

- **Parcel picker:** parcels are chosen from the holdings list by name and acreage with their current crop, never by a typed parcel id; the buyer field, when it exists, is a picker over known buyers.
- **Blocked sale control:** the Sell button is disabled, not hidden, and its reason ("42 acres of corn, harvest day 240") sits directly under it; the three ways out - Harvest, Abandon the crop, Wait - are buttons beside it.
- **Numbers with bounds:** the sale sheet's gross, costs and net are read-only engine figures, each with a dollar unit and a label; "Abandon the crop" carries a yield-loss estimate and a confirmation, not a silent click.

## Screens and panels

- **Holdings overview:** a map or list of parcels with acreage, current crop, structures and estimated value; a structures list with type, condition and value.
- **Parcel detail:** map tile, soil quality, crop status, structures on the parcel, estimated market value, and the sale button (disabled with a reason when blocked).
- **Sale sheet:** gross value, basis, capital gain (with the tax note if any), closing costs, net proceeds; a comparison to keeping the parcel (expected annual income).
- **Growing-crop block:** "This parcel has 42 acres of corn growing (harvest day 240). Land cannot be sold until the crop is harvested or abandoned." -> buttons "Harvest", "Abandon the crop", "Wait".
- **Structure card:** if no sale path exists, a clear "Held asset - contributes to net worth, no sale available" state with the value.
- **Settlement ticket:** parcel id, gross, costs, net, and the buyer.
- **Empty state:** "You own no land beyond your home farm."

## Feedback and consequences

- **Before commitment:** the net proceeds and what the farm loses (the parcel's future income and any structures on it).
- **After commitment:** journal line ("Sold parcel P-14 (80 acres): gross $X, closing costs $Y, gain $Z, net $N"), cash and net-worth changes.
- **Warnings:** "A crop is growing here", "This parcel contains your only grain bin", "The capital gain is taxable at settlement".
- **Never hide:** closing costs, capital gain, or the fact that structures have no sale path.
- **In-dialog receipt:** the settlement stays in the parcel dialog with the seal, gross, costs, gain and net as money lines, and a link "View the land bucket" - the sale does not disappear into a journal line.
- **Deal visible before commitment:** the net proceeds, the parcel's expected annual income given up and any structures lost are on the Review step together, so the trade is legible before the deed moves.

## Progression and unlocks

- **New player:** the home farm is fixed; a first lease or small parcel purchase is introduced early, and the sale sheet is shown with a simple net.
- **Mid game:** owning multiple parcels, structures, and the growing-crop block.
- **Later:** capital-gains planning, structure value in net worth and land-assembly strategy.
- **AI cockpit:** the holdings view unlocks after the player uses AI mode.

## Failure and recovery

- "This parcel cannot be sold while a crop is growing. Harvest it on day 240 or abandon it now." -> buttons "Harvest", "Abandon", "Wait".
- "No buyer for this parcel today." -> "Try next week" with the date.
- "This structure has no sale path. It stays on your balance sheet." -> no fake button; a "what is this worth" link.
- A blocked sale mutates nothing and the block card persists until resolved.

## Workers and automation

- Harvesting before a sale is a work order; the crew panel shows the schedule.
- AI mode: the cockpit shows the model's parcel choice, the block it hit and how it resolved it.

## Accessibility and comfort

- Keyboard path from Holdings to the parcel to the sale sheet.
- The block is stated in text with the date, not only a greyed button.
- Values are tabular with acreage units and currency.
- The map has a list alternative for screen readers.
- Reduced motion removes the parcel fly-out animation.
- Keyboard: the parcel list, the sale sheet, the blocked-sale card's three buttons and the structure list are reachable in order; Escape closes the sale sheet and returns focus to the parcel card.
- At 360 px the sale sheet's line items and the map/list toggle stack in one column with no horizontal overflow; the map keeps its list alternative and the sale buttons stay 44 px.

## Player mental model and learnability

- **Prerequisites:** the student knows a parcel is land with acreage, that a crop can be growing on it, and that a structure is a building tied to the farm.
- **Likely misconception:** land sells like a machine. Land carries a growing-crop block, capital gain and closing costs, so the parcel sheet must state "cannot sell while a crop is growing" before the sale button.
- **First success:** open a small parcel, read the sale sheet (value, gain, closing costs, net) and complete a sale with no crop on it.
- **Teaching order:** read holdings, read the parcel sheet, hit the growing-crop block once, resolve it by harvesting, then sell and check net worth.
- **Safe practice:** a first small lease or parcel purchase is guided, and the sale sheet's net is shown with a simple breakdown before the block appears.

## Usability risks

- **Discovering the growing-crop block only after clicking Sell** - prevention: the parcel card shows "42 acres of corn, harvest day 240" and the disabled sale button carries the reason; recovery: the block card offers "Harvest", "Abandon the crop" and "Wait".
- **Expecting structures to sell like land** - prevention: the structure card states "Held asset - contributes to net worth, no sale available" and shows no dead button; recovery: a "what is this worth" link explains its net-worth role.
- **Reading gross value as the cheque** - prevention: the sale sheet leads with net after closing costs and gain; recovery: the settlement ticket reconciles gross, costs and net against the preview.
- **Missing that a parcel holds a needed structure** - prevention: a warning names the grain bin before confirmation; recovery: the player can cancel and keep the parcel.
- **A disabled Sell with an invisible reason** - prevention: the reason is text under the button, tied to it by `aria-describedby`, and the parcel card repeats "42 acres of corn, harvest day 240"; recovery: the same card offers Harvest, Abandon and Wait.
- **A missing capital-gain figure read as zero** - prevention: when no basis is recorded the sheet says "gain not available - basis missing" rather than $0; recovery: the settlement ticket shows the figure actually used.
- **A blocked sale that looks like a failed one** - prevention: the block card is a state, not an error toast, and nothing posts; recovery: the card persists until harvested, abandoned or sold.

## Emotional experience and pacing

- **Before:** attachment to the land and a little greed at the estimated value.
- **During:** the tension of the block - harvest now, abandon, or wait - and the closing-cost arithmetic.
- **After:** a clean sense of a trade well made, tempered by losing the parcel's future income.
- **Peak and ending:** resolving the growing-crop block is the peak; the settlement ticket and the changed land bucket in net worth are the ending. Remove the feeling of a hidden fee.

## Juice and feedback moments

- **Sale sheet preview** (level 1): the net line updates as the parcel is selected, with closing costs itemized; reduced motion: same; sound: none.
- **Blocked sale card** (level 1): the corn acreage and harvest day pulse once beside the three options; reduced motion: static text with the date; sound: none.
- **Settlement** (level 2): the parcel tile flies off the holdings map while cash counts up; reduced motion: tile greys out and the final cash appears; sound: paper tear, opt-in.
- **Structure held note** (level 0): the structure value sits quietly in the net-worth line with no animation; reduced motion: same; sound: none.

## Open questions

- Should the first sale be a whole parcel or a fraction, so the student feels the cost of losing income?
- Is "abandon the crop" clear enough, or does it need a yield-loss preview before it is offered?
- Do players understand capital gain at all, or is a one-line tax note the most the game should show?

## Acceptance criteria

- [ ] A student can open a parcel and see its value, gain, costs and net before selling.
- [ ] A parcel under a growing crop is blocked with the reason and at least one way forward.
- [ ] Selling posts cash, removes the parcel and updates net worth.
- [ ] No button is offered for an action that cannot happen; unsellable structures say so.
- [ ] The settlement ticket reconciles to the preview.
- [ ] The capital gain and closing costs are visible line items.
- [ ] A blocked sale leaves the farm unchanged.
- [ ] No parcel id, tool name or JSON appears on the parcel card or sale sheet; the parcel and buyer are chosen from pickers.
- [ ] The disabled Sell button carries its reason in visible text, and a missing gain or value is labelled, never shown as zero.
- [ ] The sale sheet shows net proceeds, lost annual income and any structures lost before confirmation.
- [ ] The settlement is an in-dialog receipt that reconciles gross, costs, gain and net with the preview.
- [ ] The parcel-to-sale path is keyboard-complete, axe-clean and free of horizontal overflow at 360 px.

## Core dependencies (out of scope)

- Land values, capital gain and closing-cost formulas are engine values; the UI displays them.
- A dedicated structure-sale path does not exist in the core; if the game promises one, it is engine/tool work.
- Parcel ownership, leases and transfers come from the land/lease engine.
- NAV buckets for land and structures come from the scoring engine.
