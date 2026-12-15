# Species chore stewardship - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/76-species-chore-steward-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Animals desk has a Species chores card driven by the engine's due list with a one-click chore action (`animals-desk.tsx:1579-1651`, `action-catalog.ts:1023-1030`), the herd page has egg, protection and litter panels (`animals-desk.tsx:877-934`, `:1287-1378`), but there is no registration action, no brooder or litter-condition panel, no interval/cost/effect on a chore row, and the predation opt-in is not reachable from Guided Farm.

## What the prompt asks for

- **See what is due:** eligible species, registration state, due chores, intervals, costs and health effects for every herd.
- **Register a herd:** free enrollment for the eligible species, a clear repeat-registration message, no hidden fee.
- **Do the chore:** brooder, litter, eggs, hooves, parasites, dog walk - each with interval, phase, species rule, cost and effect.
- **Make the effect real:** litter condition, brooder temperature, egg units, care stamps and health deltas that reach production, welfare, inventory or care reads.
- **Catch neglect:** litter decay, brooder expiry, missed-chore notices and penalties on owner-run and crewed farms alike.
- **Keep predation separate:** the dog walk and predator controls change risk only through persisted state; the opt-in predation decision is its own choice.
- **Judge the year:** eggs, litter, health and care effects on cash or NAV, with technical support reported separately from economic viability.
- Screens: Chore board, Species card, brooder and litter panels, egg basket, guardian-dog card, predation opt-in, season summary, empty state.
- Brooder warmth is a bounded control in C with the safe band marked, the default inside it, and the current temperature beside it.
- A not-due or already-registered action is disabled with its reason and next day on its face.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Chore board with due count and rows | partial | partial | partial | `SpeciesChores` `animals-desk.tsx:1579-1651`; due badge `:1595-1600`; rows `:1613-1643` |
| Row shows interval, last done, cost, effect | no | partial | partial | Rows show severity, message and `due day` only (`animals-desk.tsx:1613-1643`); the data lives in `SPECIES_CHORES` (`species-husbandry.ts:177-245`) |
| Register a herd | no | partial | partial | `register_species_detail` tool (`species-husbandry.ts:25-45`); no catalog verb, so it is a specialist entry at best |
| Species card with registration state | partial | partial | partial | `SpeciesHeader` shows the module label and header facts only (`animals-desk.tsx:678-702`); flock registration is in `EggPanel` (`:891-900`) |
| Brooder panel with safe band and warmth control | no | partial | partial | Only a chore call (`species-husbandry.ts:329-337`); band constants `:44-49`; no panel or temperature readout |
| Litter panel with condition bar | no | partial | partial | `LitterPanel` is maternity bedding (`animals-desk.tsx:1287-1330`); poultry litter condition is engine state (`species-husbandry.ts:338-345`) with no card |
| Egg basket with units and value | partial | partial | partial | `EggPanel` `animals-desk.tsx:877-934`: eggs ready, laying head, multiplier, flock program; no value |
| Guardian-dog card and walk | partial | partial | partial | `ProtectionPanel` `animals-desk.tsx:1331-1378`: risk band, protection %, recovery steps; walk is a chore row |
| Predation opt-in | no | partial | partial | `manage_predation` registry tool (`predation.ts:22`); no catalog verb, no opt-in card |
| Neglect and missed-chore notices | partial | partial | partial | Due rows and `herdCareRows` (`herd-plan.ts:86-125`); no overdue sort, no penalty line |
| Repeat registration / not-due explained | partial | partial | partial | Engine rejects a duplicate same-day chore (`species-husbandry.ts:297-317`); the UI shows the button disabled only when the whole action is unavailable |
| Chore in-dialog receipt | partial | yes | n/a | Shared dialog receipt `action-dialog.tsx:883-981`; no next-due line beyond the result details |
| Season summary of chores | no | no | no | Generic `SeasonRecap` (`season-recap.tsx:51-120`) |
| First-use explanations | partial | partial | n/a | Tutorial hint names eggs, dogs and brooder (`tutorial.ts:132-135`); no brooder, litter or guardian glossary entry |

Legend: yes = a named dashboard surface fully covers it; partial = a named piece covers part of it; no = nothing in the dashboard covers it.

## Gaps

- **No registration surface.** `register_species_detail` exists as a tool (`species-husbandry.ts:25-45`) but the chore card's empty state only says "Register a species detail" (`animals-desk.tsx:1601-1605`) with no button; the herd page shows registration only for flocks, inside the egg panel (`:891-900`).
- **The chore row hides its economics.** Interval, cost and health delta are in `SPECIES_CHORES` (`species-husbandry.ts:177-245`) but the row shows severity, message and due day only (`animals-desk.tsx:1613-1643`); a student cannot see that a brooder check costs $9 and resets seven days.
- **No brooder panel.** Brooder temperature is persisted and penalized outside 24-35 C (`species-husbandry.ts:44-49`, `:329-337`) yet no screen shows the current temperature or its band.
- **No litter condition.** Poultry litter condition and its nightly decay (`species-husbandry.ts:338-345`) are not shown; the only "Litter" panel is sow maternity (`animals-desk.tsx:1287-1330`), which invites a false association.
- **The egg basket has no value or range.** `EggPanel` lists units but not their worth (`animals-desk.tsx:877-934`), while the engine books a graded egg lot with a value into inventory (`species-husbandry.ts:412-440`).
- **Predation is read-only.** `ProtectionPanel` shows the risk band and protection percent (`animals-desk.tsx:1352-1367`) but the opt-in tool has no Guided verb; the dog walk only stamps the predation seam when management is already registered (`species-husbandry.ts:453-476`).
- **The guardian walk can look stronger than it is.** The herd card shows "Protection N% avoided" from persisted state, but a student cannot tell whether that percent comes from the walk, the yard or registered controls.
- **No overdue ordering or neglect line.** Rows keep their engine order; a missed chore is not pinned first and no penalty is named.
- **The chore form is generic.** `choreId` gets options from the due list (`entity-options.ts:241-248`), but the row never shows which species rule or phase it obeys.

## Proposed UX

- **Keep the chore board as the hub, one row per due chore**, sorted overdue first, with an icon per species. Each row: chore name, herd, "done day 203 - next day 210" or "overdue 2 days", cost, and a "what it changes" line ("litter 62 -> 82", "eggs -> basket", "hoof -> health note", or "record only").
- **Species card inside the herd page:** species, "Registered" badge or a free "Register this herd" button with the line "Registration is free and unlocks chores"; a repeated click shows "Already registered - chores are on the board" instead of an error code.
- **Brooder panel (poultry tab):** current temperature in C, the 24-35 C safe band as a marked gauge, age of the setting, and a warmth stepper bounded to the band's outer limits with the default inside it; the chore button becomes "Warm to 33 C".
- **Litter panel (poultry tab):** condition percent with a decay bar and the nightly loss, threshold at 40%, and a "Turn and top up" chore button.
- **Egg basket:** eggs ready, dozens, and the value marked "estimate" when the price is not settled, plus the collected-lot line: "Day 204 collection: 3 dozen, grade A, $14.40 booked to inventory".
- **Guardian-dog card:** the dog herd, the walk button, and two separate rows - "Walk: fresh day 201 (30-day decay)" and "Predation management: not registered - install controls" with a link to the opt-in.
- **Primary flow:** Animals -> herd -> register -> chore board row -> preview (cost, labour, interval reset, effect) -> confirm -> stamp and next due day -> season summary.

## Data and server needs

- Project `speciesDetail` fields (`brooderTempC`, `litterConditionPct`, `lastChore*`, `eggsCollectedDozens`) into the herd observation; today only the due-chore list is projected (`observation.ts:3115-3125`).
- Add catalog verbs for `register_species_detail`, `perform_species_chore` with curated fields, and `manage_predation`, so registration and the opt-in are reachable without the tool index.
- Project the per-chore interval, cost and effect from `SPECIES_CHORES` into the chore rows instead of the client guessing.
- Project the egg lot the chore books (`species-husbandry.ts:412-440`) with its grade and value so the basket can show a settled or estimated number.
- Project the guardian-walk stamp and its decay (`species-husbandry.ts:590-620`) separately from registered predation controls.
- Fix the `perform_species_chore` description ("counting only, no saleable lot", `species-husbandry.ts:47-56`) to match the graded egg lot the engine books, so the UI has one truth to repeat.

## Accessibility

- Keyboard: chore board -> row -> chore form -> Review -> Confirm; species panels are arrow-key tabs and focus is trapped and restored (`action-dialog.tsx:215-228`).
- Due, overdue and healthy states each carry an icon and a word, never colour alone.
- Units always: eggs, dozens, C, days and cents with tabular figures; the brooder band and litter bar have text values.
- At 360 px chore rows stack with 44 px buttons and the species tabs scroll without horizontal page overflow.
- Reduced motion removes the stamp animation; the stamp text remains. Sound (cluck, bark) is opt-in.

## Player mental model and learnability

- **Prerequisites:** animals have needs that change by species; chores repeat on intervals; a dog can protect a flock.
- **Likely misconception:** "One chore done today covers the week." Each chore resets its own interval, so the row must show the next due day and the first overdue chore must explain what it costs.
- **First success:** registering a herd and finishing its first chore with a visible effect.
- **Teaching order:** registration, brooder, eggs, litter, a small-ruminant check, dog walk, predation.
- **Safe practice:** practice farm; chores are cheap and repeatable, and a duplicate call is rejected without a charge (`species-husbandry.ts:297-317`).

## Usability risks

- **A chore is repeated on the same day and double-charged** - prevention: the row says "done today, next in N days"; recovery: the rejection is non-destructive and the journal shows no charge.
- **A stamp is assumed to change the animal** - prevention: each row names its consumer or says "record only"; recovery: the state history shows what changed.
- **The dog walk is assumed to stop predation** - prevention: the predation panel distinguishes the walk from registered controls; recovery: install a control and see the risk change.
- **Trust risk: eggs are valued at a constant that is not the live price** - prevention: the basket labels the value as an estimate or a fixed reference; recovery: the sale price appears when eggs are sold.
- **A chore button is disabled with no visible reason** - prevention: "not due" and "already registered" rows carry the next day or the state on their face; recovery: the row links to the interval explanation.
- **The egg value is missing and read as $0** - prevention: an unpublished price shows "value not published" with any range labelled estimate; recovery: the sale price appears when eggs are sold.

## Emotional experience and pacing

- **Before:** a calm morning list.
- **During:** a pleasant rhythm of small completed tasks, with a prickle of worry when a brooder is cooling.
- **After:** quiet pride in a board with nothing overdue.
- **Peak and ending:** the first full day with every chore done is the peak; the season summary of eggs, health and care is the ending. Remove grind: intervals should teach, not demand busywork.

## Juice and feedback moments

- **Chore stamped** (level 1): the row ticks and shows the next due day; reduced motion: static tick; sound: none.
- **Eggs collected** (level 2): the basket count rises to the settled number; reduced motion: final count; sound: soft cluck, opt-in.
- **Brooder warmed** (level 2): the temperature band moves into safe; reduced motion: static band; sound: none.
- **Guardian dog walk** (level 2): the dog card shows the walk and a gentle path line; reduced motion: static card; sound: a soft bark, opt-in.

## Open questions

- Should chores be shown per chore or per herd once several species are registered?
- Is the guardian-dog walk better as a chore or as a predation control with a visible risk effect?
- How many repeated chores per day is teaching, and how many is grind?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Every eligible species can be registered for free, and a repeat registration is explained.
- [ ] Each chore shows its interval, next due day, cost and effect before it is done.
- [ ] A duplicate same-day chore is rejected without a charge.
- [ ] A chore that only records a stamp is labelled record-only.
- [ ] Missed chores produce an observable notice and any neglect penalty on both owner-run and crewed farms.
- [ ] The guardian-dog walk and predation management are shown as separate effects on risk.
- [ ] The season summary separates technical support from economic viability.
- [ ] No raw tool name, JSON or species id appears on the chore board; herds are chosen from a labelled picker.
- [ ] Brooder warmth is bounded, unit-labelled and defaulted inside the safe band, with the current temperature beside it.
- [ ] A not-due or already-registered action is disabled with its reason and next day on its face.
- [ ] The review shows cost, labour, interval reset and effect before commitment, and each chore ends in an in-dialog receipt.
- [ ] At 360 px the board has no horizontal overflow and 44 px targets, axe is serious/critical clean, and Escape closes with focus returned to the chore row.

## Core dependencies (out of scope)

- Chore intervals and effects, litter and brooder state, egg value, care stamps, neglect penalties, predation risk and Night passes are engine-owned (`species-husbandry.ts`, `predation.ts`); the UI displays their results.
- The guardian-dog walk writing a control that predation risk filters out (F1) is an engine issue; the UI shows the walk as recorded but must not claim it lowers risk until the engine consumes it.
- The `perform_species_chore` description drift ("counting only") against the egg lot the engine books is a tool-catalog fix, not something the UI should paper over.
