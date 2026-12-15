# Honey humidity and storage - gameplay UX prompt

> Adapted from `prompts/environmental-prompts/35-honey-humidity-storage-farmer.md`. Focus: the Guided Farm experience of extracting honey within capacity, choosing storage that protects grade, and clearing residue holds before sale.

## Player fantasy

You are the keeper of the honey house. The supers come in heavy, the extractor hums, and then the quiet part begins: where the barrels sit, how warm the room is, whether the air is dry. You want to feel like a cellar master - cool and dry protects the gold, warm and damp steals it, and a residue hold is a locked door you must wait out, not argue with.

## Goals

- **See the lot**: honey grade, moisture, storage temperature and humidity, and any residue hold on one card.
- **Extract within capacity**: harvest and extraction limited by workers and equipment, with the kg-per-worker-day capacity shown, not hidden.
- **Choose storage well**: warm humid storage downgrades, cold storage risks crystallization, and each store's suitability is visible before the honey goes in.
- **Respect the hold**: a residue hold pauses processing and sale, with the reason, the source treatment and the release date.
- **Sell by grade**: a graded lot reaches the right buyer channel, and the ticket shows how storage quality changed the price.
- **Learn the weather link**: daily humidity and temperature drive the storage climate, so the weather strip matters to the honey house.
- **Score the season**: the recap shows whether good storage paid.

## Where it appears

- **Guided Farm:** the apiary desk with hive and honey-house cards, the extraction planner, the storage room card, the residue hold banner, the sale ticket and the journal.
- **Manual:** `get_apiary_quality`, `honey_grade`, `extraction_plan`, `dry_storage` and sale forms with lot pickers - brief.
- **AI cockpit:** the apiary view with grade, storage climate, hold status, the calls made and the price delta - brief.

## Core loop

1. **Notice** the honey-house card: grade, moisture, room climate and any hold.
2. **Choose** to extract, move a lot to a better store, wait out a hold, or sell.
3. **Confirm** with the capacity, the storage suitability and the price estimate in view.
4. **See** the lot's grade and the ticket after the move or sale, plus the journal line.
5. **Plan** the next extraction around the weather and the hold calendar.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Read quality | Apiary desk > Honey house | - | Grade, moisture, climate, hold status |
| Plan extraction | Extraction planner | Hives, workers, equipment | Capacity used, kg extracted, labour booked |
| Extract | Planner > Extract | Supers, crew | Fills a lot; capacity and hours consumed |
| Move to storage | Storage card > Move | Lot, store | Recomputes suitability; grade risk previewed |
| Set store climate | Storage card > Climate | Store, vent, cool | Previews the humidity and temperature change |
| Wait out a hold | Hold banner > Details | - | The hold stays visible with the release date |
| Sell | Sale flow | Lot, buyer | Ticket with grade, price and deductions |

- Move-to-storage takes lot and store pickers with each store's suitability word; vent and cool settings are bounded to the store's capability and show the humidity and temperature they target.
- Extraction takes worker and equipment pickers with the kg-per-worker-day capacity shown, and the sale flow uses lot and buyer pickers, never lot ids.

## Screens and panels

- **Honey-house summary:** total kg, lots by grade, average moisture, and the room's temperature and humidity on a comfort dial.
- **Lot card:** grade chip, moisture percent, age, storage location, hold flag and an estimated grade trend ("stable", "slipping", "crystallizing").
- **Storage room card:** each store as a row with temperature, humidity, suitability word and the reason; a warm humid store shows downgrade risk, a cold one the crystallization risk.
- **Extraction planner:** workers available, kg per worker day, equipment, and the honey waiting in supers.
- **Hold banner:** "Residue hold: lot 3 cannot be sold until 12 Mar - from a mite treatment on 5 Feb." with no dismiss button.
- **Weather strip:** the week's humidity and temperature band with uncertainty, and which stores it affects.
- **Sale ticket:** buyer, grade, moisture, price per kg, deductions and the storage-effect line.
- **Empty state:** "No honey in storage. Extraction puts honey in the house; the storage card opens with the first lot."

## Feedback and consequences

- **Before commitment:** capacity used, storage suitability, expected grade direction and price band.
- **After commitment:** the lot's new location and grade, the ticket, and the journal line naming store and weather.
- **Warnings:** a humid warm spell, a cold store, a hold about to be applied, a buyer rejecting a grade.
- **Never hide:** a hold, a grade downgrade, a deduction, or a price that is an estimate rather than a settled sale.
- **Receipt:** an extraction receipt shows kg, grade and capacity used; a move receipt shows the store climate and the grade trend before → after; the sale ticket keeps the grade, moisture, deductions and storage-effect line until dismissed.
- **The deal before commitment:** the extract preview shows capacity used and hours before it runs, and the sale preview labels the price as an estimate until the ticket settles.

## Progression and unlocks

- **New player:** one hive, one extractor, one store; grade is explained on the first lot.
- **Mid game:** multiple stores, the weather link, holds and buyer channels.
- **Later:** moisture management and long holding across seasons, with the recap comparing store strategies.

## Failure and recovery

- "The store is full. Move a lot or sell before extracting more." -> the storage card opens.
- "This lot has a residue hold and cannot be sold until 12 Mar." -> shows the source and the earliest legal action.
- "No extractor is free today." -> queues with the next slot.
- "The buyer will not take grade C at this channel." -> lists channels that will.
- Every refusal stays in the journal with the reason and the next valid action.

## Workers and automation

- Extraction and moves are work orders with crew and equipment; the queue shows what waits on the extractor or the store.
- Automation can keep a store within a climate band, but a move that risks grade is previewed and confirmed.

## Accessibility and comfort

- Grade is never colour alone: letter grade plus a word plus an icon.
- Moisture, temperature and money use tabular figures with units.
- The hold banner is a persistent, keyboard-focusable region, not a toast.
- Reduced motion: the grade chip updates without flipping.
- Plain language for "residue hold", "crystallization" and "moisture" with tooltips.
- At 360 px the honey-house summary, lot cards and storage rows stack with no horizontal overflow; Move, Extract and Sell are 44 px targets.
- Axe clean on the honey house with the sale flow open; the grade chip's accessible name is "grade B, good", matching the visible letter and word.

## Player mental model and learnability

- **Prerequisites:** honey can spoil or lose grade; heat and moisture are bad; some treatments leave residues.
- **Likely misconception:** "Cooler is always better." Cold slows spoilage but crystallizes honey - the storage card shows both risks so the player picks a middle band.
- **First success:** moving a lot to a better store and seeing the grade trend improve.
- **Teaching order:** grade -> moisture -> storage suitability -> weather link -> hold -> sale channel.
- **Safe practice:** practice mode; moves are reversible until a sale, and holds are explained before they bite.

## Usability risks

- **Crystallization is mistaken for spoilage** - prevention: separate words and icons for "crystallized" and "downgraded", with the remedy; recovery: a gentle warming action if available.
- **A hold is read as a bug** - prevention: the banner names the treatment, date and release; recovery: the lot card repeats it.
- **The price band is read as the final price** - prevention: label it an estimate until the ticket; recovery: the ticket reconciles.
- **Trust risk:** a grade that drops with no visible cause - prevention: the lot history lists climate hours and holds.
- **A store is disabled with no reason** - prevention: a full or unsuitable store says "full" or "too warm - downgrade risk" on its row; recovery: the card lists what would fit there or where to move a lot.
- **A missing moisture reading is read as dry honey** - prevention: "not measured" is shown distinctly and the grade trend says "unknown"; recovery: measure before selling, and the ticket repeats the reading it used.

## Emotional experience and pacing

- **Before:** quiet pride in a full honey house.
- **During:** caretaking - small decisions about stores, weather and holds.
- **After:** either the warmth of a good sale or a resolve to build a better store.
- **Peak and ending:** the peak is a premium grade clearing the right buyer; the ending is the season's honey recap. Remove anxiety: the hold should feel like a rule, not a punishment.

## Juice and feedback moments

- **Extraction completes** (level 2): the lot card fills with kg and the extractor spins down; reduced motion: final kg; sound: a brief extractor hum, opt-in.
- **Grade holds through a humid week** (level 3): the grade chip stays bright with a "held" stamp; reduced motion: static stamp; sound: a soft chime, opt-in.
- **Hold released** (level 2): the banner closes and the lot becomes sellable; reduced motion: static change; sound: one unlock click, opt-in.

## Open questions

- Should crystallization be a reversible nuisance or a permanent grade cap?
- How much climate detail does a student need before the storage choice is meaningful?
- Should a hold show the exact release day or a countdown?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The honey-house card shows grade, moisture, storage climate and hold status.
- [ ] Storage suitability warns about both humid downgrade and cold crystallization.
- [ ] A residue hold blocks sale and processing, with its source and release date visible.
- [ ] The sale ticket shows how grade and storage changed the price.
- [ ] Daily weather is reflected in the storage climate, or the card says why not.
- [ ] Lots, stores, workers, equipment and buyers are pickers; no lot id is a label.
- [ ] Extraction capacity in kg per worker-day is shown before extract, and the receipt shows kg, grade and capacity used.
- [ ] Storage suitability names both the humid downgrade and the cold crystallization risk before a move.
- [ ] A residue hold is a persistent focusable banner with its source and release date, and sale is blocked while it is active.
- [ ] The honey house at 360 px has no horizontal overflow; axe is serious/critical clean with the sale flow open.

## Core dependencies (out of scope)

- Honey grading, storage suitability, extraction capacity and residue rules are engine authority.
- Daily weather humidity and temperature come from the engine weather model; the UI displays their effect on storage.
- Buyer channels and settlement prices remain engine processes.
