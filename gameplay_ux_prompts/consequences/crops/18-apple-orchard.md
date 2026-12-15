# Consequence audit: apple orchard block - gameplay UX prompt

> Adapted from `prompts/consequences/crops/18-apple-orchard.md`. Focus: the Guided Farm experience of a four-year apple block whose memory of last year's crop shapes this year's harvest.

## Player fantasy

You plant an apple orchard and then you wait - four years of pruning, thinning and watching structure value accrue before the first fruit. You want to feel the orchard as a living balance sheet: every dormant prune is a deposit, every overloaded tree a withdrawal, and every heavy year a promise that next year will be lighter. The wait should be honest, and the first harvest should feel earned.

## Goals

- **Open the ledger:** acres, training system, age, crop load against 65%, prune and thin stamps, up to four yield records, structure resale, cash, opening NAV.
- **Pick the failure:** no dormant prune, no summer thin, a load pushed past 65%, bloom frost, a bearing year left unpicked, a lot relabeled or sold past a lien, a block removed too early.
- **Watch the first change:** the stamps, the load, a new yield record, a fruit lot, structure condition, a ledger line. A notice is not a change.
- **Let it accumulate:** ×0.85 with no prune, the overload term, the 0.18 swing after a heavy year, the age term - all inside the 0.6-1.2 clamp.
- **Follow it outward:** the NAV structure, owner hours, other blocks, the `FRUIT-<fieldId>-<year>` lot, the lien holder, the next crop on that field.
- **Meet it next year:** care stamps, yield history capped at four, age, structure resale and an unharvested year all persist.
- **Catch it early:** the overdue prune or thin alert with block id, expected window, next open day, severity past 30 late days and the enabling tool.
- **Buy it back honestly:** prune, thin, harvest, sell, repair or remove - once, bounded, never a free reset to full grade.
- **Stand at the gate:** refused grades are refused, liens block sales, and disposal costs money.
- **Close the books:** care, harvest, sale and removal posted once each.

## Where it appears

- **Guided Farm:** the Crops desk apple card (age, juvenile banner, crop load, next window), the establish dialog with training systems, the prune and thin dialogs, the biennial strip, the harvest card, the fruit-lot drawer, the lien note and the remove confirmation.
- **Manual:** the perennial tool group (`get_perennial_profiles`, `establish_perennial_block`, `get_perennial_status`, prune, thin, harvest, sell, remove) - brief.
- **AI cockpit:** block, structure and fruit-lot views with calls, deltas and rejected codes - brief.

## Core loop

1. **Notice** the apple card: juvenile or bearing, crop load, last prune and thin, next window, structure value, any lien.
2. **Choose** the care action: prune, thin, harvest, sell, repair or remove.
3. **Confirm** with owner hours, per-acre cost, and the expected load or grade swing.
4. **See** the stamp, the yield record, the lot or the ledger line, and the journal entry that explains it.
5. **Re-plan** for next year, with this year's record already feeding the biennial strip.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Establish block | Field card > Orchard | Training system, acres | Creates `PERENNIAL-<fieldId>` and posts the 1,800,000¢/acre establishment |
| Prune | Block card > Prune | Days 350-70 | Posts 24,000¢/acre and clears the unpruned penalty |
| Thin | Block card > Thin | Days 100-160, target 65% | Posts 32,000¢/acre and lowers crop load |
| Harvest | Block card > Harvest | Crew, age 4+ | Creates a fruit lot with a graded yield and one history record |
| Sell fruit | Fruit lot > Sell | Buyer | Posts cash if the grade is accepted and no lien blocks it |
| Dispose | Fruit lot > Dispose | Method | Clears a refused lot at the disposal cost |
| Remove block | Block card > Remove | Confirmation | Releases the structure at its resale basis |

- **Control specificity:** Establish offers the training systems as named options with their effect lines, never a free-text string; Prune and Thin take a bounded day inside their window (the wrap is one control, not two fields) and Thin shows the target 65% with the resulting load previewed.
- **Picker over id:** Harvest picks the crew from available hands with hours left; Sell picks the buyer by name from the outlet list; `PERENNIAL-<fieldId>` and `FRUIT-<fieldId>-<year>` stay in a title or the lot drawer, not on the card.
- **Bounds, units and defaults:** Acres bounded and defaulted from the field; per-acre costs and owner hours shown with units; crop load in % against 65%; chill hours against 900; structure resale labelled as NAV in dollars.

## Screens and panels

- **Block pennant:** "Juvenile - harvest in N years" or "Bearing", crop load against 65%, chill hours against 900, structure condition and resale.
- **Window ribbon:** prune 350-70 (wrapping the year) and thin 100-160 on one timeline with a "today" marker and the next open day.
- **Biennial strip:** last year's yield against the running mean, with the 0.18 penalty shown only when it actually applies.
- **Fruit lot drawer:** grade, pounds, book value, lien state, buyer reply. No cooler is offered because none exists.
- **Horizon note:** at establishment, a plain line when no sale is possible inside the run's horizon.
- **Empty state:** "No apple block yet. Establish an orchard; apples bear from year four."

## Feedback and consequences

- **Before commitment:** owner hours (4 establish, 2 prune, 2 thin, 3 harvest, 2 remove), per-acre cost, the expected load or biennial swing, and the horizon note.
- **After commitment:** the block stamp, the yield record, the structure value and the journal line with its cause.
- **Warnings:** prune overdue, thin window closing, load above 65%, bloom frost, `NOT_BEARING`, lien active, lot will be refused.
- **Never hide:** the juvenile wait, the ×0.85 penalty, the biennial swing, a refused lot, or the fact that the fruit lot has no cold-chain storage.
- **Receipt in the dialog:** prune, thin and harvest keep their stamp and the resulting factor on screen - "pruned day 12 - harvest factor 1.0" - with the journal line and a way to do another, instead of a toast that scrolls away.
- **The deal before commitment:** owner hours left, per-acre cost, the expected load or harvest factor and the biennial swing sit beside the confirm button; a horizon note precedes the establish cost, not after it.

## Progression and unlocks

- **Seasons 1-3:** juvenile care - prune, thin, watch structure. No harvest exists.
- **Season 4 and beyond:** the first bearing year, then load management across the biennial cycle.
- **Later:** lien-aware sales, structure repair, and the keep-or-remove decision as the block ages.

## Failure and recovery

- "No dormant prune this year. The harvest factor will be 15% lower." -> Prune late with the penalty, and plan next season.
- "Crop load is 82%. Fruit size and grade will fall." -> Thin if the window is still open.
- "Last year was heavy, so this year is lighter by design." -> The biennial strip explains it; thin to soften the swing.
- "This block is juvenile. There is nothing to sell this year." -> The pennant names the first bearing year.
- "The fruit lot is refused: grade below the buyer's minimum." -> Dispose at cost, or try another outlet.
- "A lien on this lot blocks the sale." -> Clear the lien or wait.
- Every rejection keeps the lot selected and names the next valid action.

## Workers and automation

- Owner hours gate the day: the capacity card shows the 4/2/2/3/2 hour costs and fails safely at the cap.
- The crew panel shows which blocks were pruned and thinned, and which were skipped for lack of hours.
- The plan queue can stage prune -> thin -> harvest, with each window marked on the calendar.

## Accessibility and comfort

- Keyboard path: field list -> apple card -> care action -> confirm.
- The wrap-around prune window is drawn as one ribbon, and read aloud as "open day 350 through day 70".
- Crop load is a percent with the 65% target in text; pounds, dollars and hours are tabular.
- Overdue and juvenile states carry an icon plus words, never colour alone.
- Reduced motion for the biennial strip; no flashing on a frost warning.
- Keyboard: the wrap ribbon is operable with Tab plus arrow keys across the year (350 -> 70 crosses once, no dead focus stop), Escape closes each care dialog and focus returns to the block card.
- At 360 px the ribbon collapses to a readable "open day 350 - closes day 70" line plus today marker with no horizontal overflow; stamp, load meter and Remove stay 44 px targets, and axe reports no serious or critical violations in the establish dialog.

## Player mental model and learnability

- **Prerequisites:** fruit trees take years to bear; pruning and thinning shape future fruit; a block is an asset with resale value.
- **Likely misconception:** "An orchard should fruit every year at the same level." The biennial strip shows the 0.18 swing and why a heavy year predicts a lighter one.
- **First success:** the first dormant prune inside the wrap window, with crop load settled at 65%.
- **Teaching order:** establish -> window ribbon -> prune -> thin -> load -> biennial swing -> bearing year -> lot -> lien -> removal.
- **Safe practice:** practice block; the horizon note is always visible and removal is previewed.

## Usability risks

- **The wrap-around prune window is missed** - prevention: the ribbon shows both ends and the next open day; recovery: a late prune with the penalty named.
- **A load above 65% is read as more fruit** - prevention: the load meter shows the overload term's direction; recovery: thinning brings it down with the grade effect shown.
- **The biennial swing is read as bad luck** - prevention: the strip names last year's crop as the input; recovery: thin and care show next year's factor.
- **Structure resale is read as cash** - prevention: it is labeled NAV, not cash; recovery: the removal ticket shows the resale basis.
- **A care action is disabled with an invisible reason** - prevention: Prune and Thin keep their place when out of hours or out of window, with "needs 2 owner hours - 1 left" or "opens day 350" written under them; recovery: the message names the next open day or the capacity cap.
- **A missing yield record reads as a zero harvest** - prevention: an empty history slot says "no harvest yet - juvenile" instead of a 0 lb row; recovery: the pennant names the first bearing year.
- **The harvest estimate is dressed as settled** - prevention: the pre-harvest grade and pounds are marked "(estimate)" until the lot is created; recovery: the lot drawer shows the settled grade and pounds.

## Emotional experience and pacing

- **Before:** long-horizon hope, with the wait made explicit.
- **During:** rhythmic seasonal care - the quiet craft of the prune and the thin.
- **After:** quiet pride in a well-kept block; a small ache after a missed window.
- **Peak and ending:** the first bearing harvest is the peak; removing or selling the block is the ending. Remove the feeling that the wait was wasted.

## Juice and feedback moments

- **First prune in the wrap window** (level 1): the ribbon marker slides and the stamp lands; reduced motion: static stamp; sound: none.
- **Biennial swing warning** (level 2): the strip shows last year's heavy crop predicting a lighter one; reduced motion: static strip; sound: one low note, opt-in.
- **First bearing harvest** (level 3): the fruit lot drawer opens with its grade and the history gains a record; reduced motion: static drawer; sound: a warm low chime, opt-in.
- **Block removed** (level 2): the structure releases to NAV at its resale basis; reduced motion: static ticket; sound: quiet, no fanfare.

## Open questions

- Should a juvenile block be removable, or is that a trap worth preventing?
- Should the biennial penalty be visible before harvest, or only in the record afterward?
- How many years should a player keep a block before keeping it feels like a mistake?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The four-year bearing wait and the run horizon are stated before establishment.
- [ ] The wrap-around prune window is usable by keyboard and readable in words.
- [ ] A skipped prune or an overload visibly lowers the harvest factor.
- [ ] The biennial swing is explained rather than appearing as random loss.
- [ ] A refused or liened fruit lot cannot be sold, and disposal posts once.
- [ ] Care stamps, yield history, structure condition and resale survive the year boundary.
- [ ] No raw tool name, JSON or id appears on a player surface; `establish_perennial_block` and the lot ids stay in a title or drawer.
- [ ] Establish shows training systems as named options with their effects, acres bounded and defaulted, and the horizon note before the cost is confirmed.
- [ ] Prune and Thin days are bounded to their windows with the wrap handled in one control; the expected load or factor change is visible before confirm.
- [ ] Prune, thin and harvest end in an in-dialog receipt with the posted stamp and factor; a disabled action states its reason in text.
- [ ] At 360 px the window ribbon is readable with no horizontal overflow, and axe is clean of serious or critical violations with the establish dialog open.

## Core dependencies (out of scope)

- Block growth, biennial strength, age and quality factors are engine calibration; the UI displays them.
- Owner-hour capacity, care windows and the bearing gate are engine truth.
- Buyer grades, lien rules and structure salvage are engine truth; the UI never recomputes NAV.
