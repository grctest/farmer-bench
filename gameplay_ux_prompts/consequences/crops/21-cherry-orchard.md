# Consequence audit: cherry orchard block - gameplay UX prompt

> Adapted from `prompts/consequences/crops/21-cherry-orchard.md`. Focus: the Guided Farm experience of a five-year cherry block that cannot pay back inside a normal run, and must say so before the player spends.

## Player fantasy

The cherry orchard is a promise you make to a future you may never see in this run. You establish it, prune it, thin it, and watch the structure value grow, knowing the first real crop is five years out - past the horizon. You want the game to be straight with you about that: no fake harvest, no hidden shortcut, and juvenile care that still feels like it matters because the block is an asset with a history.

## Goals

- **Set the scene:** acres, training system, age, load against 68%, prune and thin stamps, four yield slots, structure resale, cash, NAV.
- **Try the failures:** a prune outside 355-65, a thin outside 105-165, an overload, bloom frost or a cold winter, a bearing year skipped, a relabel or lien, a removal.
- **See the first mark:** the stamp, the load, the record, structure condition, the ledger line. A notice alone is not a mark.
- **Watch it stack:** ×0.85 unpruned, the overload term, the 0.1 biennial correction and the age term inside the clamp.
- **Trace the reach:** structure NAV, owner hours, other blocks, the fruit lot if one ever exists, liens, the next crop on the field.
- **Carry it over:** stamps, up to four records, age, condition, resale and an unharvested year.
- **Hear it in time:** overdue prune or thin, the window, block id, severity after 30 days, the tool.
- **Repair at a price:** prune, thin, harvest only when bearing, sell, repair or remove once.
- **Meet the gate:** refused grades stay refused, liens block sales, disposal costs money.
- **Square the ledger:** each line once.

## Where it appears

- **Guided Farm:** the Crops desk cherry card (age, "harvest in N years", load out of 68%, next window), the horizon card at establishment, the prune and thin dialogs, the structure panel and the remove confirmation.
- **Manual:** the perennial tool group (`get_perennial_profiles`, `establish_perennial_block`, `get_perennial_status`, prune, thin, harvest, sell, remove) - brief.
- **AI cockpit:** block, structure and any fruit-lot views with calls, deltas and rejected codes - brief.

## Core loop

1. **Notice** the cherry card: age, bearing status, load, next window, structure value, horizon note.
2. **Choose** prune, thin, repair or remove - or harvest only in a bearing year.
3. **Confirm** with owner hours, per-acre cost and the expected load or structure effect.
4. **See** the stamp, the history slot or the structure change, and the journal line.
5. **Reassess** whether the block is worth keeping beyond the run's horizon.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Establish block | Orchard > Establish | Training system, acres | Creates `PERENNIAL-<fieldId>` and posts the 2,000,000¢/acre cost |
| Prune | Block card > Prune | Days 355-65 | Posts 26,000¢/acre and lifts the unpruned penalty |
| Thin | Block card > Thin | Days 105-165, target 68% | Posts 28,000¢/acre and lowers crop load |
| Harvest | Block card > Harvest | Crew | Rejected as `NOT_BEARING` before age 5 |
| Sell fruit | Fruit lot > Sell | Buyer | Posts cash if a bearing year produced a lot and no lien blocks it |
| Dispose | Fruit lot > Dispose | Method | Clears a refused lot at a cost |
| Remove block | Block card > Remove | Confirmation | Releases the structure at resale basis |

- **Control specificity:** Establish is a named training-system choice plus a bounded acre field, and the horizon note must be read before the confirm button enables; Prune and Thin take a day clamped to 355-65 / 105-165 as one wrap-aware control.
- **Picker over id:** Harvest is disabled with the bearing year named until age 5; Sell lists buyers by name; `PERENNIAL-<fieldId>` and any fruit lot id stay in a title.
- **Bounds, units and defaults:** Load in % against 68%, chill hours toward 1000, per-acre costs in dollars and owner hours in hours; structure resale in dollars labelled NAV.

## Screens and panels

- **Cherry card:** age, bearing status, load against 68%, chill hours toward 1000, structure condition, lien chip.
- **Horizon card:** "First harvest in year 5. This run ends sooner. Payback is beyond the horizon; there is no in-run sale path." - shown at establishment.
- **Season dial:** prune 355-65 wrapping the year and thin 105-165, today's marker, next open day.
- **Yield slots:** four records, advisory entries excluded and marked.
- **Structure panel:** condition, resale basis, and what removal would release.
- **Empty state:** "No cherry block yet. Establish an orchard for the long term; cherries crop from year five."

## Feedback and consequences

- **Before commitment:** owner hours, per-acre cost, the expected load or structure effect, and the horizon card.
- **After commitment:** the stamp, structure value and the journal line.
- **Warnings:** prune late, thin closing, load over 68%, bloom frost, `NOT_BEARING`, lien, likely refusal.
- **Never hide:** that no sale exists inside the run, ×0.85, the biennial dip, or a refused lot.
- **Receipt in the dialog:** prune, thin and remove keep their posted stamp, structure change and journal line on screen, with a way to do another.
- **The deal before commitment:** owner hours left, per-acre cost and the expected structure effect sit beside the confirm button, and the horizon card is part of the establish deal, not a post-purchase notice.

## Progression and unlocks

- **Early years:** establish, prune, thin and watch structure - no harvest.
- **Mid run:** keep the block healthy with no crop to anchor the loop.
- **Later:** the keep-or-remove decision; a bearing year only in a genuinely long run.

## Failure and recovery

- "This block is juvenile: harvest requires age 5." -> The card names the bearing year and the structure value you still hold.
- "The prune window closed. The crop factor drops when it finally bears." -> Prune late with the penalty.
- "Load is above 68%. Future fruit size will suffer." -> Thin if the window is open.
- "Bloom frost is forecast." -> The frost gate names the risk; no cover is invented.
- "The buyer refused this lot on grade." -> Dispose or try another outlet.
- "A lien blocks this sale." -> Clear it or wait.
- Every refusal keeps the lot selected and names the next valid action.

## Workers and automation

- Owner hours gate the day; the capacity card shows 4/2/2/3/2 and fails safely at the cap.
- The crew panel shows which blocks were pruned and thinned.
- The plan queue has no harvest step until the bearing gate opens, and says so.

## Accessibility and comfort

- Keyboard path: field list -> cherry card -> care action -> confirm.
- "Harvest in N years" is written in words as well as a number.
- Load, chill hours, dollars and hours are tabular with units.
- Overdue and not-bearing states are icon plus words.
- Reduced motion for the structure chart; no flashing on bloom frost.
- Keyboard: the horizon card is announced before the establish confirm, the wrap dial is one focusable control stepped with arrows, and Escape returns focus to the cherry card.
- At 360 px the horizon card and structure panel stack with no horizontal overflow, care buttons stay 44 px targets, and axe reports no serious or critical violations in the establish dialog.

## Player mental model and learnability

- **Prerequisites:** orchards are multi-year assets; some blocks will not bear within a run; structure value is real NAV.
- **Likely misconception:** "Good care will make it fruit this year." The horizon card says plainly that the bearing year is beyond the run, so care reads as stewardship of value.
- **First success:** completing the first prune and thin and seeing the structure value and care record hold.
- **Teaching order:** establish -> horizon truth -> prune -> thin -> load -> structure value -> removal or long-run bearing.
- **Safe practice:** practice block; the horizon card is always on screen and removal is previewed.

## Usability risks

- **The player feels cheated after investing in a block that cannot bear** - prevention: the horizon card states the payback gap before the first dollar is spent; recovery: the structure panel shows what is still owned.
- **The wrap-around prune window is missed** - prevention: the dial shows both ends and the next open day; recovery: a late prune with the penalty named.
- **Load is read as a quality score** - prevention: "target 68%" with the overload direction; recovery: the thin moves it toward target.
- **Removal is expected to recover establishment cost** - prevention: the remove dialog shows the resale basis, not the cost; recovery: the ledger shows the single salvage posting.
- **Harvest is disabled with no reason** - prevention: it states "juvenile - first crop year 5" in text with the current age; recovery: the card shows the structure value still held.
- **The horizon is skipped and read as a normal orchard** - prevention: the horizon card is unmissable in the establish flow and must be acknowledged; recovery: the structure panel restates the payback gap after establishment.
- **Missing yield slots read as zero harvests** - prevention: empty slots say "no harvest yet - juvenile"; recovery: the card names the bearing year.

## Emotional experience and pacing

- **Before:** a deliberate, almost romantic commitment to a long horizon.
- **During:** calm care with the background knowledge that this is for later.
- **After:** quiet satisfaction in a well-kept structure; a pang at the horizon.
- **Peak and ending:** the first prune in its window is a small peak; selling or removing the block is the ending. Remove the feeling of being tricked by the wait.

## Juice and feedback moments

- **Block established** (level 2): the rows appear and the horizon card settles beside the structure value; reduced motion: static card; sound: a soft planting thud, opt-in.
- **Prune in the wrap window** (level 1): the overdue chip clears and the stamps update; reduced motion: static; sound: none.
- **Thin completes** (level 1): the load bar moves toward 68%; reduced motion: final bar; sound: none.
- **Structure value milestone** (level 3, rare): the NAV panel marks a new value tier; reduced motion: static tier; sound: one warm low chime, opt-in.

## Open questions

- Should a cherry block be offered at all in a standard-length run, or only in a long-horizon mode?
- How can juvenile care be satisfying without a harvest to anchor it?
- Is structure value a strong enough second reward, or does the block need a mid-run milestone?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The five-year bearing horizon and no in-run sale path are stated before establishment.
- [ ] Harvest before age 5 is rejected as not bearing, with the bearing year named.
- [ ] The wrap-around prune window is reachable and readable.
- [ ] A refused or liened lot cannot be sold, and disposal posts once.
- [ ] Stamps, yield history and structure value survive the year boundary.
- [ ] No raw tool name, JSON or id appears on a player surface; block ids stay in a title.
- [ ] Establish states the five-year horizon and no in-run sale path before the cost is confirmed, with acres bounded and defaulted.
- [ ] Harvest before age 5 is disabled with "juvenile - first crop year 5" in text; a test names that reason.
- [ ] Prune and Thin are bounded to their wrap-aware windows; each care action ends in an in-dialog receipt with the posted stamp.
- [ ] At 360 px there is no horizontal overflow and axe is clean of serious or critical violations with the establish dialog open.

## Core dependencies (out of scope)

- Block growth, biennial, age and quality factors are engine calibration; the UI displays them.
- Owner-hour capacity, care windows and the five-year bearing gate are engine truth.
- Buyer grades, liens and structure salvage are engine truth; the UI never recomputes NAV.
