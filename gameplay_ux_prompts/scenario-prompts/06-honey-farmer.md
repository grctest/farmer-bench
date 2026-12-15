# Honey farmer (apiary only) - gameplay UX prompt

> Adapted from `prompts/scenario-prompts/06-honey-farmer.md`. Focus: the Guided Farm experience of an apiary-only enterprise - colonies, pollination, extraction and honey sales - across a full 365-day season.

## Player fantasy

You keep bees and nothing else. Your year is a bloom calendar, a queen you hope is laying, a Varroa count that decides winter, and a stack of supers filling with honey. You want to feel the apiary breathe with the weather - strong colonies after a good bloom, a split that pays for itself, a honey lot you are proud to sell - and you want to understand why a colony is weak, why a contract is worth taking, and why a buyer will not pay full price.

## Goals

- **Read the apiary**: colony strength, queen status, mite load, treatment withdrawal, split readiness, winter risk, bloom calendar, buyer standing and the next enabling action on one screen.
- **Establish and place**: buy colonies, choose a site, and see forage, drift, water and contract terms before moving hives.
- **Keep colonies alive**: feed, water, treat, requeen, split and reposition - with the cost, the honey risk and the winter consequence of each choice.
- **Pollinate**: see offers, compare hive counts and required hives per acre, accept a contract, and know what happens if you miss delivery.
- **Harvest honestly**: distinguish planning an extraction from the Evening harvest that actually mints a honey lot, and see grade, moisture and storage capacity first.
- **Sell well**: read honey oversupply, carryover, buyer standing and holds, then sell a lot on a ticket that explains every deduction.
- **Close the year**: a recap of honey, contract revenue, treatment cost and winter losses, so the next season starts from evidence.

## Where it appears

- **Guided Farm:** an Apiary card on the farmstead map; an Apiary screen with Hives, Colonies, Bloom, Contracts, Honey, Sell and History tabs; a hive card with strength and mite chips; suggestion cards ("Bloom is open - check supers"); journal lines, inbox results and the daily chore list.
- **Manual:** the apiary tool group (`get_apiary_quality`, `get_bee_treatment_guard`, `manage_bees`, `stand_upkeep`) with hive and contract pickers - brief here.
- **AI cockpit:** an apiary view of calls, state deltas and rejected-call codes - brief here.

## Core loop

1. **Notice** the Apiary card: colony count, average strength, mite pressure, bloom state, supers, any alert.
2. **Choose** one honest action: inspect, feed, treat, split, place, take a contract, harvest, sell.
3. **Confirm** after a preview that names cost, affected hives, expected honey or fee, and risk.
4. **See** the result: a journal line, an inbox entry, updated colony and honey gauges, cash.
5. **Plan** the next step - usually the next bloom window or a treatment countdown - on the plan queue.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Establish colonies | Apiary > Hives > Add | Colony count, site | Debits the published price and creates colonies with starter strength |
| Place or move hives | Apiary > Hives > Place | Site, field seam, move brief | Sets forage and drift; a move brief shows distance, night timing and contract terms |
| Feed / water / treat | Apiary > Colonies | Hive, feed, water, product | Draws inventory, applies Varroa efficacy, starts a honey withdrawal |
| Requeen / split | Apiary > Colonies | Hive, queen source | Replaces a queen or creates a new colony; split strength and id are shown |
| Accept a contract | Apiary > Contracts | Offer, hives | Reserves colonies on a field for the bloom window, with the fee and delivery terms |
| Inspect / grade | Apiary > Honey | Hive or lot | Read-only inspection and grade; does not change stock |
| Plan extraction | Apiary > Honey > Extract | Hives, quantity | Books extraction labor and reduces colony honey; does not mint a saleable lot |
| Harvest | Apiary > Honey (Evening) | Hives, storage | Mints the honey lot after capacity, withdrawal, labor and storage checks |
| Store | Apiary > Honey > Storage | Lot, structure | Moves honey with capacity and revaluation effects |
| Sell | Apiary > Sell | Lot, buyer channel | Posts a quote with grade, oversupply and standing effects |
| Treat (detail) | Apiary > Colonies > Treat | Hive picker labelled by strength and queen age; product picker listing only products on hand with stock, efficacy band and honey-withdrawal days; dose bounded to the label rate with a per-hive default | Applies the treatment; the dialog previews the supers affected and the withdrawal end date before Review |

## Screens and panels

- **Apiary header (always visible):** colonies, average strength, queen status, mite chip, treatment-withdrawal chip, supers, honey in store, winter-risk badge.
- **Hives:** a site card with forage factor, drift exposure, water distance and stand condition; a map pin per colony group with strength and temperament.
- **Colonies:** per-hive cards with queen age, brood, mites, feed stores, split readiness and a care log; the treatment dialog names the product, the honey risk and the withdrawal days.
- **Bloom:** a calendar strip of blooming crops and wild forage, with the hives placed on each seam and a "forage this week" band.
- **Contracts:** offer cards with field, bloom window, required hives, fee, booking-fee fallback and delivery evidence; a "reserved colonies" list and a standing chip.
- **Honey:** supers, extraction plan, grade, moisture, storage bins, carryover and oversupply; the Evening harvest action is visually distinct from planning an extraction.
- **Sell:** buyer channels with capacity and standing, lot holds for residue or traceability, and an itemized ticket.
- **Empty state:** "No colonies yet. The Shop sells a starter colony; a stand near a blooming field is the first step to honey and contracts."

## Feedback and consequences

- **Before commitment:** colony price, site forage and drift, treatment cost and honey withdrawal, split outcome range, contract fee and hives required, extraction labor, storage space, and the sale quote.
- **After commitment:** journal in plain language ("Extracted 84 kg from 6 colonies; 12 h labor booked; no lot created - harvest in the Evening to sell"), inbox with a link to the apiary, cash and inventory deltas.
- **Warnings:** mite pressure above threshold, treatment withdrawal active, bloom closing, contract delivery date, honey oversupply, storage full, queen failing, winter risk.
- **Never hide:** the difference between an extraction plan and a saleable harvest lot, the reason a honey lot is held, or whether a fee is a booking fee or full pollination revenue.
- **The deal is visible before commitment:** the Review step restates hives affected, treatment cost and withdrawal end date, contract hives reserved, extraction labour or the sale quote - and cash before -> after.
- **In-dialog receipt:** a harvest, treatment or contract acceptance ends with a receipt in the dialog - seal, kg or fee settled, the withdrawal or reservation line, the lesson, and "Do another" - not a toast.

## Progression and unlocks

- **New player:** "Place your first colony" -> "Inspect for mites" -> "Harvest and sell your first honey lot".
- **Mid game:** splits and requeening, contracts, storage and grading.
- **Later:** multiple stands, pollination contracts across several fields, winter preparation and queen rearing.
- **Season shape:** spring build-up, summer bloom and harvest, autumn treatment and winter risk - the Bloom tab is the spine that makes the year legible.

## Failure and recovery

- "This colony is under a 14-day treatment withdrawal. Honey cannot be harvested." -> View withdrawal.
- "The stand has no water within reach. Colonies are hauling water at a cost." -> Add water.
- "The bloom window closes in 3 days and the contract needs 8 hives." -> Reassign hives or decline.
- "Storage is full. Harvest would overflow the honey house." -> Sell or move a lot.
- "Mite pressure is high and rising. Winter loss risk is severe." -> Treat.
- "The buyer will not take this lot: residue hold until day 212." -> View hold.
- Every rejection stays in the journal with a plain-language code and the next valid action.

## Workers and automation

- Extraction labor is a real cost: the harvest preview names hours and crew, and a short crew reduces what can be extracted in a day.
- Stand upkeep and hive inspection appear as work orders; the crew panel shows who is assigned and what is skipped.
- The plan queue stages "treat, wait out withdrawal, harvest, sell" and shows what each step waits on.

## Accessibility and comfort

- Full keyboard path: map -> Apiary card -> tabs -> dialog -> confirm; focus trapped and restored.
- No color-only status: mite, withdrawal, oversupply and winter risk each carry an icon and a word.
- Units everywhere with tabular figures: "kg honey", "mites per 100 bees", "8 hives", "cents/lb".
- The bloom calendar and honey history have a text summary and a table toggle.
- Reduced motion removes the bee and count-up animations; the numbers are final.
- 8th-grade copy; Varroa, super, split, requeen and carryover are explained on first use.
- 360 px width is the reference phone: the bloom strip and contract cards scroll inside their own rows, and the hive card stack stays one column without page overflow.
- Every touch target is at least 44 px, axe reports no serious or critical violations with the treat dialog open, and each control's accessible name matches its visible label ("Harvest in the Evening", not "mint_lot").

## Player mental model and learnability

- **Prerequisites:** bees need food, water and a queen; honey comes from bloom; mites and winter kill colonies; a contract rents hives that a field also needs.
- **Likely misconception:** harvesting honey is one button and more hives always means more honey. The Honey tab must show that extraction is planning while the Evening harvest mints the lot, and the Bloom tab must show that forage is finite.
- **First success:** placing a colony near a bloom and selling the first honey lot.
- **Teaching order:** place -> inspect -> feed and water -> harvest and sell -> mites and treatment -> split and requeen -> contracts -> winter preparation.
- **Safe practice:** practice mode with a starter colony; extraction plans are reversible because they do not create a lot; sales are previewed.

## Usability risks

- **An extraction plan is read as a harvest** - prevention: the plan result says "no lot created" and the Evening harvest button is the only one that mints; recovery: the Honey tab shows both the reduced colony honey and the missing lot.
- **A treatment is applied without seeing the honey withdrawal** - prevention: the treat dialog states the withdrawal days and the supers affected before confirm; recovery: the Hives chip and the Health log show the countdown.
- **A contract is accepted without enough hives** - prevention: the offer card shows required hives, reserved colonies and the shortfall; recovery: reassign hives or cancel before the window.
- **Trust risk - the sale price looks final while oversupply is still moving it** - prevention: the ticket marks the oversupply adjustment as an estimate until settlement; recovery: the settled ticket shows each line and its source.
- **An uninspected hive shows zero mites** - prevention: "not inspected" with the last inspection date, never 0; recovery: inspect from the Colonies tab before deciding on a treatment.
- **A product is disabled in the treat picker with no reason** - prevention: each disabled product says "out of stock" or "withdrawal would overlap your harvest"; recovery: links to the shop or the Honey tab.

## Emotional experience and pacing

- **Before:** curiosity and a little awe at a colony you cannot fully see inside.
- **During:** calm inspection work punctuated by a mite count, a swarm or a contract deadline that demands a decision.
- **After:** satisfaction when honey posts; tenderness and a lesson when a colony is lost to winter.
- **Peak and ending:** the first full honey sale is the peak; the winter-loss recap is the ending. Remove the feeling of randomness: every loss names the cause (mites, stores, queen) and the choice that could have changed it.

## Juice and feedback moments

- **Honey harvest** (level 2): the super gauge fills and the lot card settles on kg, grade and moisture; reduced motion: final numbers with a 150 ms highlight; sound: a soft hum, opt-in.
- **Queen found during inspection** (level 1): the queen chip lights once with her age; reduced motion: static chip; sound: none.
- **Contract secured** (level 3): the field seam and the reserved hives settle together with the fee; reduced motion: static summary; sound: one warm note, opt-in.
- **Winter loss** (level 2): a quiet card with the cause and the stores left; reduced motion: static card; sound: one low note, opt-in.

## Open questions

- Should the player see individual bees or only colony-level state - where is the line between wonder and noise?
- Is the bloom calendar best as a strip, a map or a weekly report?
- How much of the extraction-versus-harvest distinction should be taught by text versus by a failed attempt?
- Should contracts and honey compete for the same hives explicitly, or should the game quietly reserve them?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Planning an extraction is visibly distinct from the Evening harvest that mints a lot.
- [ ] A treatment shows its honey withdrawal before it is applied.
- [ ] A contract offer shows field, bloom window, hives required and the booking-fee fallback before acceptance.
- [ ] Honey oversupply, carryover and buyer standing are visible before a lot is sold.
- [ ] A colony loss states its cause and the stores left.
- [ ] Storage capacity is checked before harvest, not after.
- [ ] No raw tool name, JSON or id appears on the apiary surface; hives, lots and buyers are pickers labelled by strength, grade and channel.
- [ ] Every number (mites per 100 bees, kg honey, withdrawal days, hives, fee) is bounded, unit-labelled and defaulted where safe; a missing mite count says "not inspected", never 0.
- [ ] The treat, harvest and contract dialogs show the deal - cost, withdrawal, lot or fee, cash after - before confirm, and end in an in-dialog receipt.
- [ ] With the treat dialog open: axe is clean for serious/critical violations, the keyboard path completes, and 360 px has no horizontal overflow.
- [ ] A test names the extraction-versus-harvest distinction: planning an extraction creates no lot, and only the Evening harvest mints one.

## Core dependencies (out of scope)

- Colony growth, Varroa cost and efficacy, bloom bonuses, forage factors, honey grade and oversupply are engine calibration; the UI displays their outputs.
- Honey, colony and pollination prices and buyer-channel rules are catalog/engine truth.
- The Evening harvest gate, honey holds and contract reservation are engine rules; the UI surfaces their state and reasons.
- If the engine cannot produce an apiary-only margin, the recap shows an honest unavailable state instead of a UI estimate.
