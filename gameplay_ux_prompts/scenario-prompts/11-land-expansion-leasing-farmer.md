# Land-and-capital expansion farmer - gameplay UX prompt

> Adapted from `prompts/scenario-prompts/11-land-expansion-leasing-farmer.md`. Focus: the Guided Farm experience of growing acreage through leases, auctions, credit, water and machinery.

## Player fantasy

You are building something bigger than one field: every parcel you add is a bet on next year, and every lease, loan and water right is a thread you must keep untangled. You want to feel the farm grow under your decisions - and to always know which deadline, payment or covenant could snap a thread.

## Goals

- **Know your standing before you act:** borrowing headroom, covenant windows, the payable wall, auction and lease deadlines, water and infrastructure state, in one read.
- **Acquire land honestly:** bid at auction or buy a parcel with engine reserves, fees and closing costs shown; know what the acreage becomes (fields, ids, liens) before money moves.
- **Choose the right tenure:** compare fixed, flex, crop-share and grazing leases on rent, notice, renewal and share, and understand what settles automatically versus what you must schedule.
- **Make the ground work:** secure water rights, install tile, keep pumps and infrastructure repaired, and see where drainage or a burst pipe blocks field work.
- **Size the machinery to the acres:** buy, lease or hire capacity and see whether the new acres actually get a machine and crew slot.
- **Stay bankable:** service rent, term loans, property tax, upkeep and insurance on time, and see a covenant turn before it becomes a remedy.
- **Close the year:** reconcile cash, debt, receivables, land, machinery, water and automation value to NAV - and know whether the expansion paid.

## Where it appears

- **Guided Farm:** the Land desk with a parcel map, a lease board, the auction sheet, the water card and the expansion ledger; the Finance desk for credit and covenants; the Workforce panel for machinery and contractor capacity.
- **Manual:** the land, finance, machinery and infrastructure tool groups with parcel/lease/machine pickers - brief here.
- **AI cockpit:** a job view of each call (bid, lease, credit request, tile install), its state deltas and rejected calls with codes - brief here.

## Core loop

1. **Notice** the Land desk: parcels owned and leased, next rent and notice dates, an auction closing soon, water or tile trouble, and a covenant chip on the Finance strip.
2. **Choose** one move: bid on a parcel, sign or renegotiate a lease, request credit, buy a water right, install tile, buy or lease a machine.
3. **Confirm** after a preview that names price or rent, fees, closing costs, cash and debt effect, and the deadline it lands against.
4. **See** the result: a parcel card appears with its fields, a lease row with its term, a disbursement scheduled, a machine in the fleet, and a journal line.
5. **Plan** the season: which acres get inputs, which lease renews, which loan installment is next - on the plan queue.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Bid at auction | Land desk > Auctions | Parcel, bid | Enters the auction; competitor bids and reserve are engine-driven |
| Buy a parcel | Land desk > Map > Parcel > Buy | Parcel | Posts price plus closing costs; materializes plantable fields |
| Sell a parcel | Land desk > Map > Parcel > Sell | Parcel | Posts a quote with capital gain/loss and lien checks |
| Create a lease | Land desk > Leases > New | Parcel, structure (fixed/flex/crop-share/grazing), term | Creates the lease; rent installments and notice dates appear |
| Settle a crop share | Land desk > Leases > Share | Lease, price context | Posts the 50/50 split settlement for the period |
| Give notice / terminate | Land desk > Leases > Notice | Lease, date | Records notice; renewal or termination follows the engine calendar |
| Renegotiate rent | Land desk > Leases > Renegotiate | Lease, proposal | Opens a rent change; the accepted terms update installments |
| Request credit | Finance desk > Credit | Product, amount, collateral | Runs underwriting; a decision, terms and a scheduled disbursement |
| Pledge collateral / release lien | Finance desk > Lender | Asset, loan | Updates the borrowing base and lien markers |
| Buy a water right | Water card > Rights | Source, volume | Posts cost; flow and volume appear on the water card |
| Install tile / winterize | Water card > Infrastructure | Field, type | Books work; drainage or frost protection changes after completion |
| Repair a burst pipe / failed asset | Water card > Alert | Asset | Posts deterministic repair cost and restores capacity |
| Buy / lease a machine | Workforce > Machinery | Machine, term | Adds capacity; the fleet card shows condition and fuel |

- **Bid, lease and credit controls:** the bid is a number bounded by cash plus borrowing headroom with the reserve shown only as context; parcel, lease, machine and water source are pickers; the lease term is a select that previews the notice window, and the credit amount is bounded by the product limit, defaulting to the next installment need.

## Screens and panels

- **Land desk header:** owned acres, leased acres, cash, debt, NAV, next three deadlines as chips, and a covenant status light.
- **Parcel map:** each parcel tinted owned or leased, with field count, lien icon and water access; selecting one opens a parcel drawer.
- **Parcel drawer:** tenure, basis, liens, fields and ids, water rights attached, improvements, and Buy/Sell/Lease verbs.
- **Lease board:** one row per lease - parcel, structure, rent or share, next installment, notice window with countdown, renewal status. Flex leases show the trigger condition; crop-share rows show the last settlement.
- **Auction sheet:** parcels on offer, reserve, current bid, competitors, closing window, fees, and the post-win closing cost estimate.
- **Water card:** rights with source, volume left, flow, curtailment; wells with output; infrastructure assets with condition and last inspection; a burst-pipe alert with repair cost.
- **Workforce panel:** machines with hours, condition, fuel; contractor slots available; automation with service and power.
- **Expansion ledger:** every acquisition and lease payment this season with its NAV effect.
- **Empty state:** "No parcels yet. The auction sheet lists leases and sales; a lease needs no down payment - a purchase needs cash or credit."

## Feedback and consequences

- **Before commitment:** auction fees and closing costs, lease rent schedule and notice dates, credit terms and disbursement date, tile or water cost, and the effect on cash, debt and NAV.
- **After commitment:** parcel or lease card created, disbursement or payment posted, NAV delta, and a journal line ("Leased 120 acres, flex rent; first installment due in 14 days").
- **Warnings:** rent due soon, notice window closing, covenant near breach, water right curtailed, burst pipe blocking a field, machine capacity short for the acres.
- **Never hide:** that a rent is an installment of a larger annual obligation, that a flex rent is an estimate until the trigger settles, or which lien blocks a sale.

- **Deal before commitment:** the acquisition preview puts price or rent, fees, closing costs, cash before -> after, debt change and the deadline it lands against on one sheet; a flex or crop-share rent is labelled "estimate until settlement".
- **In-dialog receipt:** after a win or a signature the dialog keeps the parcel or lease card, the posted disbursement or rent schedule, and the NAV delta split into land, machinery, water, automation, cash and debt - with "View the ledger".

## Progression and unlocks

- **New player:** one leased field, fixed rent, a single parcel - "Take your first lease" then "Plant your first leased field".
- **Mid game:** a second parcel, flex or crop-share terms, an operating line, water rights and tile.
- **Later:** auction purchases, multiple parcels, machinery leasing, automation, and a full covenant-and-collateral relationship with the lender.

## Failure and recovery

- "You missed the notice window; the lease renewed for another term." -> show the new term and the next window; keep the old date visible in history.
- "Cash is short by $4,200 for this installment." -> offer drawing the operating line or selling a stored lot; never silently defer.
- "This parcel is liened and cannot be sold until the loan is released." -> name the lender, the loan and the release action.
- "The water right is curtailed; irrigation tonight is not possible." -> show the curtailment order and the fields affected.
- "Competing bids exceeded your bid at auction." -> the auction sheet keeps the outcome and the parcel returns to the list.
- Every rejection stays in the journal with the next valid action and preserved inputs.

## Workers and automation

- Added acres appear as work orders needing machine and crew slots; the workforce panel shows whether capacity is short before the field work is booked.
- Contractor bookings show slot, price and cancellation terms; a cancelled booking releases the slot visibly.
- Automation (irrigation controller, power) appears as an owned asset with condition, power draw and last service, with a manual path always available.

## Accessibility and comfort

- Keyboard path: Land desk -> parcel or lease row -> drawer -> dialog -> confirm; focus is trapped and restored.
- No color-only tenure, lien or covenant state: pattern, icon and word ("Leased", "Liened", "Watch").
- Units everywhere: acres, $/acre, bushels, mm, kWh, % rates, with tabular figures.
- The parcel map has a table alternative; the lease board sorts by deadline.
- Reduced motion turns off map transitions and count-ups; NAV values appear final.
- 8th-grade copy; "crop-share", "flex lease", "basis" and "covenant" are explained on first use.

- At 360 px the parcel drawer, auction sheet and lease board stack with no horizontal overflow; the parcel map's table alternative exists at every width, money and acres are tabular, and bid, confirm and notice controls are 44 px targets.
- Axe reports no serious or critical violations with the Land desk and the buy or lease dialogs open; tenure and covenant states are words plus icons, and button names match their visible labels ("Submit bid").

## Player mental model and learnability

- **Prerequisites:** farmland can be owned or rented; rent is a recurring obligation; a loan must be serviced; water and machines are required to farm.
- **Likely misconception:** that a lease's rent is its whole cost. The lease board must show rent plus share or flex terms, fees and the notice obligation; the expansion ledger is the correction.
- **First success:** taking a lease and seeing the parcel's fields appear plantable.
- **Teaching order:** one fixed lease -> rent installment -> notice date -> a second structure (flex or share) -> water -> machinery capacity -> credit and covenants.
- **Safe practice:** practice mode; a bid is confirmed and can be previewed; a lease renewal is previewed with its new terms; no parcel changes hand without a confirm.

## Usability risks

- **A missed notice silently renews the lease** - prevention: the notice window is a countdown chip on the lease row and in the desk header; recovery: a "you are now in a new term" card with the next window and a renegotiation option.
- **Flex or crop-share rent is read as fixed cost** - prevention: the row labels it "estimate until settlement" and shows last year's settled amount; recovery: the settlement receipt reconciles to the shared price.
- **New acres are assumed to be workable** - prevention: the acquisition preview shows machine and crew capacity for the added acres; recovery: link to lease or hire capacity.
- **NAV is read as cash** - prevention: NAV is labeled as value including land, machines and water, with the cash line separate; recovery: the breakdown shows each bucket.

- **The credit dialog defaults to a disabled product or an over-limit amount** - prevention: the first usable product is preselected and the amount is clamped to the limit with the headroom shown; recovery: the field explains the cap and the next step.
- **A missing water-right volume reads as zero** - prevention: "not measured - gauge last read 3 days ago" instead of 0 mm; recovery: the water card links to the gauge reading or the curtailment order.

## Emotional experience and pacing

- **Before:** ambition and a slight knot - more acres, more obligations.
- **During:** the careful attention of reading a lease and a closing sheet; small satisfactions as fields appear.
- **After:** relief when rent and installments clear; pride when the parcel map grows; unease when a covenant light turns.
- **Peak and ending:** winning the auction and seeing the fields appear is the peak; the expansion ledger at year end - did it pay? - is the ending. Remove the feeling of paperwork fog: one deadline list, one ledger.

## Juice and feedback moments

- **Parcel acquired** (level 3): the map outline draws the new parcel and its fields settle into place; reduced motion: static outline and field list; sound: quiet stamp, opt-in.
- **Lease renewed** (level 3): the lease row stamps "Renewed" and the term timeline extends; reduced motion: static stamp; sound: one warm chime, opt-in.
- **Notice deadline approaching** (level 2): a calm amber chip with days left and the action; reduced motion: static chip; sound: one low note, opt-in.
- **Covenant back within limits** (level 2): the status light returns to clear with the headroom number; reduced motion: static value; sound: none.
- **Payment posted** (level 1): the cash and debt rows update together; reduced motion: final values; sound: soft ledger click, opt-in.

## Open questions

- Is the parcel map or the lease board the better home screen for a student who owns nothing yet?
- How much of the flex-rent trigger formula should be visible before the first settlement - the rule, or just the settled result?
- Should the auction have a visible competitor personality, or stay an abstract reserve and bid?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A lease row shows structure, rent or share basis, next installment and notice window with days remaining.
- [ ] An auction preview shows reserve context, competitor bids, fees and closing costs before a bid is confirmed.
- [ ] Acquired or leased acres materialize as plantable fields with visible ids, and no parcel is listed twice.
- [ ] A liened parcel cannot be sold from the UI, and the block names the loan and the release action.
- [ ] Water rights show source, volume left and curtailment, and a curtailed right blocks irrigation with a reason.
- [ ] A burst pipe or failed infrastructure asset is visible with repair cost and the fields it blocks.
- [ ] Rent, interest, property tax and lease installments appear once on the payable wall and match the ledger.
- [ ] NAV after an acquisition separates land, machinery, water, automation, cash and debt.

- [ ] No tool name, JSON or internal loan id on the Land desk; a lien reads "First Ag - loan L-12".
- [ ] Every number is bounded and unit-labelled: bid within cash plus headroom, acres, $/acre, mm, kWh and %, with term and installment defaults.
- [ ] The deal is visible before commitment: price or rent, fees, closing costs, cash and debt effect, and the deadline it lands against.
- [ ] The acquisition ends in an in-dialog receipt with the NAV buckets separated, and a flex rent is marked estimate until settled.
- [ ] 360 px has no horizontal overflow and axe is clean; a test names the notice-window countdown and the lien block.

## Core dependencies (out of scope)

- Auction reserves, competitor bids, closing costs, capital gain, lease rent formulas (fixed, flex, crop-share, grazing) and notice/renewal dates are engine rules; the UI displays them.
- Underwriting, rates, caps, disbursement timing, interest, covenant tests and remedies are engine authority.
- Water right volume and flow, tile drainage effects, burst-pipe outcomes, infrastructure repair costs and Night failures are engine state.
- Machine prices, contractor capacity, automation service and power draw are catalog/engine truth.
- Any value the engine does not publish (for example a market appraisal of a parcel beyond engine NAV) keeps an honest unavailable state instead of a UI estimate.
