# Consequence audit: sorghum - gameplay UX prompt

> Adapted from `prompts/consequences/crops/06-sorghum.md`. Focus: the Guided Farm experience of the drought-hedge crop - a plant that shrugs at heat but can still lose a late stand to an October frost, a corn header, or a wet bin.

## Player fantasy

You are betting on the hot, dry field where corn would curl: sorghum should keep its head when the mercury passes 38 °C and the rain forgets you. You want to feel that hedge honestly - the same drought priced through sorghum's flatter water curve and corn's steeper one - and you want the failure modes to be just as real: a July planting that never matures, a frost in the October tail, grain that comes off wet, or a combine wearing the wrong header.

## Goals

- **Baseline:** show field id, stand GDD and stage, plant date, site heat and drought exposure, soil and weed state, header scope and opening NAV.
- **Trigger:** name the omission - a Jul 5 planting that cannot mature before frost, drought on the explicit 0.65 curve, heat above the 38 °C ceiling, a wet October harvest, no harvest, or a damp bin.
- **Immediate damage:** show the first persisted change: stand or frost loss, stress or infection pressure, compaction, or a lot graded on sorghum's own moisture profile.
- **Delayed degradation:** let late-planting and frost loss, drought response, shatter and lodging, grain-moisture dock and night spoilage accumulate under visible bounds.
- **Spread:** show pressure reaching neighbouring fields, the following rotation crop, shared machines including the corn header, bins and buyers.
- **Persistence:** prove that failed stands, seedbank, pathogen pressure, lot condition and debts survive the year boundary.
- **Observation:** surface a late window, frost tail, drought stress, drydown forecast or wet bin with the resolving action.
- **Recovery:** price replant, spray, drying and aeration once, with residual damage kept.
- **Refusal and valuation:** trace the lot at 450¢/bu - not corn's 460¢/bu - with wet, frost-damaged and sample-grade lots at the same truth.
- **Settlement:** reconcile seed, N, fuel, drying, inventory, cash and NAV exactly once.

## Where it appears

- **Guided Farm:** the Crops desk sorghum field page (stage, boot, moisture, heat), the drought-hedge comparison card that puts sorghum and corn side by side on the same site, the 38 °C heat card, the frost-tail calendar, the header-scope note at harvest and the grain bin page.
- **Manual:** the planting, spraying, harvest and grain-handling tool groups with field, header and bin pickers - brief.
- **AI cockpit:** the field job view with calls, deltas and rejected codes - brief.

## Core loop

1. **Notice** the sorghum card: stage, heat, soil water, and the days to the frost tail.
2. **Choose** to plant, irrigate, spray, harvest with the right header, dry or sell.
3. **Confirm** after a preview that compares the outcome with corn on the same site.
4. **See** the field and the journal update, including the drought response actually applied.
5. **Review** the lot at 450¢/bu, then decide whether to dry or hold.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Plant | Field > Plant | Seed, acres, date | Debits seed at 70,000 seeds/ac; starts the 1,300-GDD clock |
| Irrigate | Field > Inputs | Field, amount | Raises soil water; posts fuel cost |
| Scout / spray | Field > Protect | Field, product | Lowers pest and disease pressure |
| Set header | Field > Harvest | Header type | Prevents the corn-header mismatch outcome |
| Harvest | Field > Harvest | Field, date | Creates a lot at 110 bu/ac ceiling with moisture and grade |
| Dry / aerate | Bin > Grain | Lot, target moisture | Lowers moisture; posts cost and shrink |
| Sell | Market > Sell | Lot, outlet | Quotes at 450¢/bu with moisture and frost discounts |

- **Control specifics:** irrigation is a bounded number (acre-inches, step, default the soil-water shortfall, capped per round) with the fuel cost updating live; the header is a picker of owned headers where the sorghum-compatible one is enabled and the corn header is shown disabled with its mismatch reason; the lot and outlet fields are pickers.
- **Bounds, units and defaults:** planting date defaults to the optimum window and warns before the frost-tail cutoff; drying target moisture is bounded and defaults to the current reading; every number carries its unit (°C, acre-in, bu/ac, %, ¢/bu).

## Screens and panels

- **Field header:** stage, GDD to 1,300, stand near 0.85, soil moisture, heat exposure, N and weed pressure.
- **Drought-hedge card:** the same dry week priced through sorghum's 0.65 curve and corn's 1.3, with the expected yield gap as an estimate.
- **Heat card:** the 38 °C ceiling, the current forecast and a note that heat loss only begins above it.
- **Frost-tail calendar:** the Sep 15-Oct 31 window with the maturity date projected from the plant date.
- **Header note:** "This crop wants its own header" with the mismatch consequence.
- **Grain bin page:** moisture, mould risk, heat and days held.
- **Sale gate:** 450¢/bu, grade, moisture discount and refusal codes.
- **Empty state:** "No sorghum yet. Plant the drought-hedge crop from the Crops desk."

## Feedback and consequences

- **Before commitment:** the plant preview shows the projected maturity date against the frost tail; the harvest preview shows the header check.
- **After commitment:** a journal line names the outcome ("Drought at boot: 0.65 curve held yield at 82%") and the field delta.
- **Warnings:** planting too late to mature, frost tail approaching, heat above the ceiling, wet grain, wrong header, bin heating.
- **Never hide:** a frost loss, a header mismatch, the 450¢/bu reference, or a partial recovery.
- **Estimates:** projected maturity and the corn comparison are estimates; the settled lot is not.
- **Deal before commitment:** the plant dialog shows seed cost, the round cost, cash before → after and projected maturity against the frost tail; the harvest dialog shows the header check; the sale dialog itemises 450¢/bu x bushels minus moisture and frost discounts before Confirm.
- **In-dialog receipt:** the harvest dialog keeps a receipt with the lot, bushels, moisture, grade, the header used and "Do another" until dismissed.

## Progression and unlocks

- **First season:** plant in the optimum, harvest once with the right header and sell.
- **Second step:** the same dry spell on sorghum and corn; a late planting that meets the frost tail.
- **Later:** multi-field drought comparison, rotation with soybeans and the year-boundary seedbank.

## Failure and recovery

- "Planted Jul 5; maturity is past the frost tail." -> Replant earlier or accept the frost risk.
- "The header does not match the crop." -> Fit the sorghum header before harvesting.
- "Frost in the tail hit the grain at high moisture." -> Dry quickly; the frost grade hit stays.
- "Drought at boot; the 0.65 curve is applied." -> Irrigate if you can, or accept the flatter loss.
- "The bin is heating." -> Aerate or dry; the spoiled share stays lost.
- Every refusal keeps the lot selected and names the next valid outlet.

## Workers and automation

- Planting and harvest orders show the crew, machine and header; a wrong header is a visible task failure.
- The plan queue can stage plant -> spray -> harvest -> dry, and pauses at the frost warning.
- A skipped aeration duty appears as a missed task with the bin.

## Accessibility and comfort

- Keyboard path: Crops desk -> sorghum field -> action -> confirm.
- Heat, frost and header status are icon plus text, never colour alone.
- Numbers in bu/ac, °C, %, ¢/bu and bushels, tabular; the Ky curve is described in words as "flatter" or "steeper", not as a bare number.
- Reduced motion freezes the heat-map animation; sound is opt-in.
- Plain copy for Ky, boot, frost tail and sample grade, with first-use tooltips.
- **Mobile and a11y gates:** the drought-hedge comparison and frost-tail calendar reflow to one column at 360 px with no horizontal overflow; the header picker and irrigation stepper keep 44 px targets; axe reports no serious or critical violations; the comparison bars carry the crop name in text, not colour alone.

## Player mental model and learnability

- **Prerequisites:** sorghum tolerates heat and drought better than corn, but it is not invincible; late planting faces frost.
- **Likely misconception:** "sorghum cannot fail in dry weather." The comparison card must show the flatter loss, not zero loss, and the heat card must show the ceiling.
- **First success:** harvesting a decent lot on a site where corn would have stressed.
- **Teaching order:** plant window -> drought curve -> heat ceiling -> frost tail -> header -> moisture and storage -> sale.
- **Safe practice:** Practice mode with sorghum and corn on adjacent fields under one weather seed.

## Usability risks

- **The drought hedge is read as invincibility** - prevention: the card shows both curves and a non-zero loss; recovery: the post-season comparison names the actual gap.
- **A corn header is used without warning** - prevention: the harvest card checks header scope before commit; recovery: the task failure names the right header.
- **Sorghum is priced as corn** - prevention: every ticket is stamped 450¢/bu; recovery: the sale gate shows the commodity id.
- **The frost tail is invisible in a hot September** - prevention: the calendar always shows the projected maturity date; recovery: the drydown card recalculates it.
- **A missing weather value reads as zero heat stress** - prevention: the heat card shows "forecast unavailable" rather than 0 °C above the ceiling; recovery: the journal records the last known reading.
- **The projected maturity is read as a settled date** - prevention: the calendar labels it an estimate and updates it with each drydown; recovery: a frost event names the actual date it hit.

## Emotional experience and pacing

- **Before:** contrarian confidence - the hot field is the opportunity.
- **During:** watching the sky for rain to matter less, and for frost to matter more.
- **After:** pride if the hedge held; a sharp lesson if the frost arrived first.
- **Peak and ending:** the peak is the side-by-side yield comparison with corn; the ending is the October frost check. Remove hubris, keep the hedge.

## Juice and feedback moments

- **Drought comparison settles** (level 2): sorghum and corn bars land side by side at their settled values; reduced motion: final bars; sound: none.
- **Frost tail warning** (level 2): the calendar's tail turns amber with the maturity date pinned; reduced motion: static amber tail; sound: one low note, opt-in.
- **Grain ticket at 450** (level 3): the ticket settles with the sorghum price clearly stamped; reduced motion: final ticket; sound: a dry rattle, opt-in.

## Open questions

- Is the drought comparison best as side-by-side fields or as a post-season card?
- How can the 0.65 curve be taught without turning the screen into a graph?
- Should a frost-lost sorghum stand still be cut for forage, and does the engine support it?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The drought-hedge card shows sorghum's 0.65 curve against corn's 1.3 in words and numbers.
- [ ] The heat card shows the 38 °C ceiling and that loss begins above it.
- [ ] A late planting shows the projected maturity against the frost tail.
- [ ] A header mismatch is caught before harvest.
- [ ] Sorghum lots settle at 450¢/bu, never corn's price.
- [ ] Irrigation is bounded, labelled in acre-inches, defaulted from the soil-water shortfall and shows its fuel cost.
- [ ] The corn header appears disabled with a visible reason, never hidden or silently accepted.
- [ ] The plant dialog shows projected maturity against the frost tail before commitment.
- [ ] The sale receipt stamps sorghum's 450¢/bu and itemises each moisture and frost discount.
- [ ] At 360 px the comparison card and calendar do not overflow horizontally and axe is serious/critical clean.

## Core dependencies (out of scope)

- The explicit water-stress curve and heat ceiling are engine calibration; the UI displays them.
- Header scope and grain-handling profile are engine and catalog truth.
- Grade discounts and settlement are engine settlement; the UI reconciles the ticket.
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.
