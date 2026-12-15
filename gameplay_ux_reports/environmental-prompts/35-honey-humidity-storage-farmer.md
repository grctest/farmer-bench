# Honey humidity and storage - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/environmental-prompts/35-honey-humidity-storage-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - each hive's stored grade, storage loss, store temperature and humidity and any treatment hold already reach the hive card and detail, but they are single fact rows: there is no honey-house summary, no lot cards, no storage-suitability rows, no extraction planner with kg per worker-day, no persistent hold banner, no storage-effect line on the sale ticket, no weather-to-store link and no season recap.

## What the prompt asks for

- Honey grade, moisture, storage temperature and humidity, and any residue hold on one card.
- Extraction limited by workers and equipment, with kg per worker-day shown, not hidden.
- Storage choice that shows warm-humid downgrade and cold crystallization risk before the honey goes in.
- A residue hold that pauses processing and sale, with reason, source treatment and release date, as a persistent focusable banner.
- Sale by grade, with a ticket showing how storage quality changed the price.
- The daily weather link to storage climate made visible on the weather strip.
- A season score of whether good storage paid.
- Lot, store, worker, equipment and buyer as pickers; no lot id as a label; "not measured" never read as dry.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Grade, moisture, storage climate, hold on one card | partial | partial | no | hive facts `apiary-desk.tsx:144-166`; hold chip `apiary-plan.ts:372-385`; no moisture row |
| Extraction capacity in kg per worker-day | no | partial | no | `HONEY_EXTRACTION_KG_PER_WORKER_DAY = 200` `apiary-quality.ts:19`; labour `208-240`; action `registry-livestock-bees.ts:257-258` |
| Storage suitability: humid downgrade vs cold crystallization | partial | partial | no | storage grade/loss/temp/RH facts `apiary-desk.tsx:144-166`; engine `apiary-quality.ts:339-372` |
| Residue hold as a persistent banner with source and release | partial | partial | no | hold countdown `apiary-plan.ts:219-228`, need chip `372-385`; sale block `food-safety.ts:986-1029`; no banner |
| Sale ticket shows the storage effect on price | no | partial | no | buyer channel gate `registry-livestock-sales.ts:1090-1130`; no storage-effect line in the UI |
| Weather link to storage climate | no | no | no | storage advances from ambient weather `apiary-quality.ts:309-336`; no UI row |
| Season recap of storage strategy | no | no | no | apiary folded into terminal value `season-recap.ts:166` |
| Lots, stores, workers, equipment, buyers as pickers | no | partial | no | generic `manage_bees` form lists fields; no lot picker in the desk |

Legend: yes = shipped and reaching the player; partial = some data or verb exists but the loop is incomplete; no = nothing player-facing in the UI.

## Gaps

- Storage facts are rows inside a hive's fact grid (`apiary-desk.tsx:144-166`), not a honey-house card; there is no lot concept in the desk at all - the only honey entity is the hive.
- Moisture is not shown; `honeyGrade` takes `moisturePct` (`apiary-quality.ts:126-160`) and storage quality depends on it (`339-372`), but no hive row publishes it.
- The residue hold appears only as a `Treatment withdrawal · N days left` need chip (`apiary-plan.ts:377-385`) and a summary count (`434-436`); there is no persistent banner, no source treatment and no release date in the UI.
- Extraction capacity is engine-only; no planner shows workers, equipment, kg per worker-day or honey waiting in supers (`apiary-quality.ts:19-21`, `916-950`).
- No storage room rows: each store's temperature, humidity, suitability and reason are absent; a full or unsuitable store has no disabled row with a reason.
- The sale ticket has no storage-effect line, so a downgrade caused by a warm humid week is invisible at sale.
- The weather strip never connects humidity and temperature to the honey store (`weather-strip.tsx:76-96`).
- No empty state and no season recap of storage outcomes.

## Proposed UX

- Add a **Honey house card** at the top of the Apiary desk's Hives tab when any hive holds honey: total kg, lots by grade, average moisture, and the room climate as `18 °C · 62% RH` on a comfort dial with a suitability word (`good`, `too warm`, `too humid`).
- **Lot rows** (one per hive or storage lot): grade chip `B · good`, moisture percent or `not measured`, age, store, hold flag, and a grade-trend word (`stable`, `slipping`, `crystallizing`) with its reason.
- **Storage room rows:** each store with temperature, humidity, suitability and a reason; a warm humid store reads `downgrade risk`, a cold one `crystallization risk`; a full store reads `full` and lists what would fit.
- **Extraction planner:** workers available, kg per worker-day, equipment, honey waiting in supers, and the capacity meter; the extract button previews kg, grade and hours before it runs.
- **Hold banner:** persistent, keyboard-focusable, non-dismissible: `Residue hold: lot 3 cannot be sold until 12 Mar - from a mite treatment on 5 Feb.` with a link to the lot.
- **Move to storage dialog:** lot picker and store picker, each store's suitability word, the climate before → after and the grade trend before → after; confirm repeats them.
- **Sale preview:** buyer, grade, moisture, price per kg, deductions and the storage-effect line, labelled an estimate until the ticket settles.
- **Weather strip row:** this week's humidity and temperature band with uncertainty, and which stores it affects.
- **Season recap Honey block:** lots by grade, average storage loss, and whether good storage paid.
- Empty state: "No honey in storage. Extraction puts honey in the house; the storage card opens with the first lot."

## Data and server needs

- Publish moisture per lot, with an explicit `not measured` state (`honeyGrade`, `apiary-quality.ts:126-160`).
- Publish storage climate per store and its suitability word with issues (`apiaryStorageQuality`, `339-372`), not just the hive's aggregate grade and loss.
- Publish extraction capacity, booked workers and equipment, and honey waiting in supers so the planner can show kg per worker-day (`19-21`, `916-950`).
- Publish the hold record with source treatment, start and release day (`food-safety.ts:457-474`), the same clock that blocks sale (`986-1029`).
- Publish the sale ticket's storage-effect line and deductions from the buyer channel gate (`registry-livestock-sales.ts:1090-1130`).
- Publish the ambient humidity and temperature that advance the store (`apiary-quality.ts:309-336`).
- Publish a recap aggregate of lots, grades and storage loss.
- Keep grading, suitability, extraction capacity and residue rules engine-owned.

## Accessibility

- Grade is never colour alone: letter grade plus a word plus an icon.
- Moisture, temperature, humidity and money use tabular figures with units.
- The hold banner is a persistent, keyboard-focusable region, not a toast, and survives tab changes.
- Reduced motion: the grade chip updates without flipping.
- Plain language for "residue hold", "crystallization" and "moisture", with tooltips.
- At 360 px the honey-house summary, lot rows and storage rows stack with no horizontal overflow; Move, Extract and Sell are 44 px targets.
- Axe clean on the honey house with the sale flow open; the grade chip's accessible name is "grade B, good", matching the visible letter and word.

## Player mental model and learnability

- **Prerequisites:** honey can spoil or lose grade; heat and moisture are bad; some treatments leave residues.
- **Likely misconception:** "Cooler is always better." Cold slows spoilage but crystallizes honey - the storage card shows both risks so a middle band is chosen.
- **First success:** moving a lot to a better store and seeing the grade trend improve.
- **Teaching order:** grade → moisture → storage suitability → weather link → hold → sale channel.
- **Safe practice:** Practice mode; moves are reversible until a sale, and holds are explained before they bite.

## Usability risks

- **Crystallization is mistaken for spoilage** - prevention: separate words and icons for "crystallized" and "downgraded", with the remedy; recovery: a gentle warming action if available.
- **A hold is read as a bug** - prevention: the banner names the treatment, date and release; recovery: the lot row repeats it.
- **The price band is read as the final price** - prevention: label it an estimate until the ticket; recovery: the ticket reconciles.
- **Trust risk: a grade drops with no visible cause** - prevention: the lot history lists climate hours and holds; recovery: the detail shows which factor moved the grade.
- **A store is disabled with no reason** - prevention: a full or unsuitable store says "full" or "too warm - downgrade risk" on its row; recovery: the card lists what would fit there or where to move a lot.
- **A missing moisture reading is read as dry honey** - prevention: "not measured" shown distinctly and the trend says "unknown"; recovery: measure before selling, and the ticket repeats the reading it used.

## Emotional experience and pacing

- **Before:** quiet pride in a full honey house.
- **During:** caretaking - small decisions about stores, weather and holds.
- **After:** either the warmth of a good sale or a resolve to build a better store.
- **Peak and ending:** the peak is a premium grade clearing the right buyer; the ending is the season's honey recap. Remove anxiety: the hold should feel like a rule, not a punishment.

## Juice and feedback moments

- **Extraction completes** (level 2): the lot row fills with kg and the extractor spins down; reduced motion: final kg; sound: a brief extractor hum, opt-in.
- **Grade holds through a humid week** (level 3, milestone): the grade chip stays bright with a "held" stamp; reduced motion: static stamp; sound: a soft chime, opt-in.
- **Hold released** (level 2): the banner closes and the lot becomes sellable; reduced motion: static change; sound: one unlock click, opt-in.

## Open questions

- Should crystallization be a reversible nuisance or a permanent grade cap?
- How much climate detail does a student need before the storage choice is meaningful?
- Should a hold show the exact release day or a countdown?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The honey-house card shows grade, moisture, storage climate and hold status.
- [ ] Storage suitability warns about both humid downgrade and cold crystallization.
- [ ] A residue hold blocks sale and processing, with its source and release date visible.
- [ ] The sale ticket shows how grade and storage changed the price.
- [ ] Daily weather is reflected in the storage climate, or the card says why not.
- [ ] Lots, stores, workers, equipment and buyers are pickers; no lot id is a label.
- [ ] Extraction capacity in kg per worker-day is shown before extract, and the receipt shows kg, grade and capacity used.
- [ ] Storage suitability names both the humid downgrade and the cold crystallization risk before a move.
- [ ] A residue hold is a persistent focusable banner with its source and release date, and sale is blocked while it is active.
- [ ] A missing moisture reading shows "not measured", never 0.
- [ ] The honey house at 360 px has no horizontal overflow; axe is serious/critical clean with the sale flow open.

## Core dependencies (out of scope)

- Honey grading, storage suitability, extraction capacity and residue rules are engine authority.
- Daily weather humidity and temperature come from the engine weather model; the UI displays their effect on storage.
- Buyer channels and settlement prices remain engine processes.
