# Recovery, remediation and residual damage - gameplay UX prompt

> Adapted from `prompts/consequences/cross-system/11-recovery-remediation-and-residual-damage.md`. Focus: how a player decides to fix something, pays honestly, and lives with the scar that remains.

## Player fantasy

You want every wound on the farm to be tendable - the sick cow, the dirty sprayer, the worn tractor, the wet load, the failed stand - but you do not want a magic wand. You want a recovery card that says what it will fix, what it will cost and what it will not fix, and then you want to see the scar on the resale price and on next year's record.

## Goals

- **Damage is named:** the condition, grade, hold, residue, debt or missed window is shown before any remedy.
- **Recovery is quoted:** each option has a price, a time and an expected bounded gain.
- **Residual is explicit:** the card says what will remain after the remedy, in the same units as the damage.
- **Only the real gate clears:** a cure does not clear a withdrawal, a clean machine does not clear another field's debit, a repair does not restore full value.
- **Once only:** a second claim or a duplicate completion never double-charges or double-heals.
- **Post-recovery value is honest:** the sale or collateral price reads the residual state.
- **The year keeps the scar:** residual grade, holds, wear history and liability markers survive the boundary.

## Where it appears

- **Guided Farm:** the Recovery tab on each entity drawer, the vet dialog, the shop repair card, the drying card, the replant card, the cull dialog, the residue test card and the Settlement desk.
- **Manual:** the treatment, cleanup, repair, drying and replant tool groups with entity pickers - brief.
- **AI cockpit:** the recovery call, its quote, the resulting state and any rejected second claim - brief.

## Core loop

1. **Notice** a damaged entity and the remediation hint on its card.
2. **Choose** among the remedies by what each fixes and what each leaves.
3. **Confirm** the quote, the time, the residual and the once-only stamp.
4. **See** the renewed state, the remaining scar and the receipt.
5. **Re-price** the asset at its post-recovery value before selling or pledging it.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Treat | Vet dialog | Animal, course | Starts the course and the withdrawal |
| Clean sprayer | Shop card | Machine | Clears that machine's residue; not the field's |
| Dispose rinsate | Shop card | Site | Ends the rinsate hazard with a record |
| Repair machine | Shop card | Machine, job | Posts a bounded gain and keeps residual wear |
| Dry lot | Bin card | Lot, target | Lowers moisture; the heat damage stays |
| Replant | Field card | Field, crop | Restores a stand only within the window |
| Cull part of herd | Herd card | Head | Apportions head and value without minting |
| Remove block | Perennial card | Block | Ends the block and records its history |
| Dispose | Disposal card | Item, method | Ends the duty; the liability history stays |
| Test residue | Food-safety card | Lot | Writes the NAV bucket value up or down, capped |
| Choose remedy | Recovery card | Entity, remedy picker with cost, time and expected gain on each row | Preselects the remedy that clears the blocking gate and shows every option's residual |
| Set treatment course | Vet dialog | Animal picker, course bounded to the label, head count | Shows the withdrawal end date before the course starts |

## Screens and panels

- **Recovery card:** the damage summary, each remedy with quote and time, and two plain lists - "what this fixes" and "what it will not fix".
- **Residual meter:** the expected remaining grade, condition, hold or debt, shown beside the pre-recovery value.
- **Quote breakdown:** parts, labour, energy, downtime, fees and the net NAV effect.
- **Post-recovery value card:** the sale or collateral quote that a buyer would now see.
- **History tab:** every past recovery on this entity with its day, cost and residual.
- **Residue NAV card:** the pass credit or fail write-down, with the bucket cap stated.
- **Replant card:** the window state, the stand that would be restored and the history that stays.
- **Cull dialog:** the head and value apportionment and the resulting herd state.
- **Empty state:** "Nothing to recover yet. Damage appears here when something is hurt, wet, worn or held."

## Feedback and consequences

- **Before commitment:** the quote, the expected gain, the residual and the gate that will still block.
- **After commitment:** the receipt, the actual gain, the residual and the updated sale gate.
- **Never hide:** a withdrawal that outlasts the cure, a field debit left by another machine, a repair that leaves wear or a capped NAV credit.
- **Duplicate attempts:** "This recovery was already claimed on day 176. A second claim restores nothing."
- **Unavailable numbers:** a remedy with no published gain shows "gain not published" rather than a promise.
- **The deal before you commit:** each remedy row shows the quote, the expected gain and the residual in the damage's own units ("condition 62% -> 78%, residual 22%") beside "what this fixes" and "what it will not fix".
- **Receipt in the dialog:** the recovery receipt shows the actual gain, the residual, the gate that still blocks with its countdown, the cost posted and the once-only stamp, with "Recover another" and "Done".

## Progression and unlocks

- **New player:** one treatment with a visible withdrawal.
- **Mid game:** a repair with residual wear and a drying that does not restore premium.
- **Later:** a partial cull, a replant after a closed window and a capped residue NAV credit.
- **Mastery:** the player prices the scar before deciding to repair, replace or sell.

## Failure and recovery

- "The animal is cured, but withdrawal runs for 7 more days." -> The sale stays blocked.
- "The sprayer is clean. The contaminated field debit remains until it is remediated."
- "The machine is repaired. Its condition is 64%, and the resale quote reflects that."
- "The lot is dried. Heat damage caps its grade below the never-wet comparator."
- "The stand is replanted, but the lost window stays in the field history."
- "The cull apportioned head and value. No value was minted on the partial removal."
- "The residue NAV credit is capped; the failed test still wrote value down."
- Every message keeps the entity selected and names the next valid action.

## Workers and automation

- The vet, shop, dryer and field crew are booked through work orders; the card shows the day and the cost.
- A queued remedy re-checks its prerequisites at execution; a missing part or operator leaves the order paused.
- Custom work and insurance pay only through their completed-order and claim keys, never a second time.

## Accessibility and comfort

- Keyboard path: Entity drawer -> Recovery tab -> remedy -> confirm.
- Fixed, remaining and blocked states are icon plus text plus the number; color is redundant.
- Units match the damage: percent condition, days withdrawal, moisture points, dollars; all tabular.
- Reduced motion: the residual meter updates as a number; no celebration on a partial fix.
- Plain words for "residual", "withdrawal", "apportionment", "coinsurance" and "NAV credit" with first-use tooltips.
- At 360 px the remedy comparison stacks one card per remedy and the residual meter becomes a labelled number row; no horizontal scroll.
- Remedy actions and the cull confirm are at least 44 px, and axe reports no serious or critical violations with the Recovery tab and the vet dialog open.

## Player mental model and learnability

- **Prerequisites:** damage can be reduced, and a fix can be partial; a sale reads the remaining state.
- **Likely misconception:** "Recovery means undo." The correction: a remedy clears only the gate it addresses and leaves a residual that still prices.
- **First success:** treating one animal and watching the health return while the withdrawal correctly keeps the sale blocked.
- **Teaching order:** treat and withdrawal -> clean one asset -> repair with residual -> dry and regrade -> replant after a window -> cull -> residue NAV.
- **Safe practice:** practice mode with a small damaged lot and a quote that is always shown before the paid action.

## Usability risks

- **A cure is assumed to clear the sale** - prevention: the card lists the remaining gate and its countdown; recovery: the sale gate shows the same code.
- **One clean asset is assumed to clean everything** - prevention: the card names the entity it fixes and the sibling debit it does not; recovery: the contamination record lists every affected id.
- **A second claim is made by mistake** - prevention: the action changes to "claimed" with the receipt; recovery: the journal shows the single posting.
- **Trust risk: the post-recovery price ignores the residual** - prevention: the value card reads the residual state and says so; recovery: the quote breakdown links to the condition record.
- **A remedy that can clear nothing is still offered** - prevention: it is disabled with "this will not clear the hold" on its face; recovery: the card names the remedy that will.
- **A partial cull is read as free value** - prevention: the cull dialog shows the head and value apportioned and the herd after, not a cash gain; recovery: the receipt shows that no value was minted.

## Emotional experience and pacing

- **Before:** hope mixed with the knowledge that this will cost something.
- **During:** careful comparison of remedies and acceptance of the residual.
- **After:** satisfaction when the real gate clears; honest disappointment when the scar is the best outcome.
- **Peak and ending:** the peak is the cure that actually clears a sale; the ending is the residual line on the year-end record. Remove the fantasy of a free undo.

## Juice and feedback moments

- **Treatment starts** (level 1): the course chip fills with its remaining days; reduced motion: day count only; sound: none.
- **Repair completes** (level 2): the condition bar settles on the gained value and the residual tick stays visible; reduced motion: final values; sound: one solid mechanical click, opt-in.
- **Gate clears** (level 3): the refusal chip disappears from the sale card after the real condition clears; reduced motion: static cleared chip; sound: a soft release, opt-in.
- **Residual recorded** (level 1): the scar line writes into the history with its day; reduced motion: instant row; sound: none.

## Open questions

- Should the residual be shown as an exact number or as a band when the engine only bounds it?
- How many remedy options can a student compare before the card should rank them?
- Does the player learn better from a residual on the resale ticket or on the year-end record?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Every remedy previews its cost, expected gain and residual.
- [ ] Residual damage persists to resale, collateral and the year boundary.
- [ ] A second claim or duplicate completion is blocked and explained.
- [ ] Only the real gate clears; other holds remain with their countdowns.
- [ ] No remedy restores full premium value for free.
- [ ] The residue NAV credit never exceeds its bucket cap.
- [ ] Remedy fields are pickers over the farm's animals, machines and lots; no entity id is typed.
- [ ] The remedy card shows quote, expected gain and residual in the damage's own units before confirm, and the receipt shows the actual gain and residual.
- [ ] A remedy that cannot clear the blocking gate is disabled with its reason visible, and the clearing remedy is named.
- [ ] A second claim is disabled with the first claim's day and receipt on its face.
- [ ] The Recovery tab fits 360 px without horizontal overflow; axe reports no serious or critical violations with the vet dialog open.

## Core dependencies (out of scope)

- Treatment courses, withdrawal lengths, contamination factors and drying rates are engine models.
- Repair quotes, parts delays and residual condition are engine and catalog truth.
- Residue NAV bucket values and caps are engine scoring rules.
- Exactly-once keys, settlement and NAV are engine postings; the UI displays them and never recomputes them.
