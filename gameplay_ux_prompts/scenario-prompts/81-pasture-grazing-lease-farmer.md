# Pasture and grazing-lease farmer - gameplay UX prompt

> Adapted from `prompts/scenario-prompts/81-pasture-grazing-lease-farmer.md`. Focus: the Guided Farm experience of running a herd on leased grass.

## Player fantasy

You farm grass you do not own. You rent the acres or the animal-unit months, you walk the paddocks, and you move the herd before it eats the pasture down to dirt. The fantasy is a mobile, light-footed operation: your capital is in animals and judgement, your land is a rolling lease, and the grass comes back because you gave it rest.

## Goals

- **See the grass before the herd**: herd forage demand, leased acres or AUMs, standing forage, paddock rest, residual, water, fence and stocking density.
- **Lease honestly**: `lease_pasture` by acres plus a per-acre rate, or by animal-unit months plus a per-AUM rate - mutually exclusive, with the lease basis and rent schedule shown.
- **Rotate within the rules**: assign pasture, check rotation, graze a paddock, rotate on, check the fence and heat the water - knowing how a leased field becomes grazable and that no public paddock-creation tool is assumed.
- **Let it recover**: rest the vacated paddock, watch parasite load decay and degraded ceilings recover, and do not invent a rest action that does not exist.
- **Watch stocking**: animal-unit conversion, aggregate acres, sustainable density, and the condition penalty and mortality uplift when you overstock.
- **Feed and condition**: grazed feed reaching sufficiency, reserve cover, condition, milk/wool/meat outcomes, and stored forage as a winter fallback without double counting.
- **Judge the year**: rent, feed, condition, mortality and terminal NAV, with technical support reported separately from economic viability.

## Where it appears

- **Guided Farm:** the Land desk with a Pasture map; the Lease sheet; the Rotation board; the Stocking card; the Reserves card; the season summary.
- **Manual:** leases, field-work, housing and livestock tool groups - brief here: `lease_pasture`, `assign_pasture`, `manage_pasture action=assign|status`, `check_rotation`, `rotate_pasture`, `graze_paddock`, `fence_check`, `heat_paddock_water`, `get_lease_status`.
- **AI cockpit:** lease and rotation calls, density deltas and rejected-call codes - brief here.

## Core loop

1. **Notice** the pasture map: paddocks with rest days, grass height, water, fence, and herd demand.
2. **Choose**: graze a rested paddock, rotate, lease more acres, fix a fence, heat water.
3. **Confirm** after a preview of rent, days of grazing, rest reset and condition effect.
4. **See** the result: the paddock grazed, the vacated paddock resting, the herd condition.
5. **Plan** the next rotation before the pasture runs short.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Read pasture status | Pasture map | Herd | Forage, rest, residual, water, fence, density |
| Lease pasture | Lease sheet | Acres + rate, or AUM + rate | Creates the lease and the rent schedule |
| Assign pasture | Rotation board | Herd, field | Makes a leased field grazable |
| Check rotation | Rotation board | Paddock | Rest, residual and capacity gates |
| Graze a paddock | Paddock card | Herd, paddock | Moves the herd in and consumes growth |
| Rotate on | Paddock card | Herd, next paddock | Moves the herd and starts rest on the old one |
| Fix fence / heat water | Paddock card | Paddock | Restores access |

- **Lease sheet controls:** the basis is a tab pair where the inactive tab is disabled with the reason in text, not only greyed out; acres and AUM are bounded numbers with a unit chip and a default derived from the herd's animal units; the rate defaults to the last paid rate and shows a live annual and monthly cost; the rent schedule is a read-only line, never an editable one.
- **Rotation and graze pickers:** the herd is a picker with its head count, the paddock is a tile picker showing rest days and residual on each option, and the next-paddock field is preselected to the best-rested paddock with the reason beside it.

## Screens and panels

- **Pasture map:** paddocks as tiles with grass height, days rested, water and fence icons, and the herd's current paddock highlighted.
- **Lease sheet:** two mode tabs (per acre, per AUM), a rate field, the lease basis, the rent schedule, and a preview of annual cost.
- **Rotation board:** paddocks sorted by rest, a residual warning, and the next recommended paddock with the reason.
- **Stocking card:** animal units, total pasture acres, density against the sustainable band, and the penalty if over.
- **Reserves card:** grazed intake, stored feed, cover days, and condition.
- **Empty state:** "No pasture leased. Lease acres or AUMs to start grazing - the herd can only eat what you rent."

## Feedback and consequences

- **Before commitment:** rent per acre or AUM, total cost, grazing days expected, rest days required, density after the move, condition risk - estimates labelled.
- **After commitment:** a lease line in the ledger, a paddock state change, a condition delta, a journal entry.
- **Warnings:** residual below minimum, paddock not rested, fence failed, water cold or empty, stocking above the sustainable band.
- **Never hide:** the rent, the AUM conversion, the density band, or which fields the herd is actually eating. If intake comes from only the first field while density counts all acres (F1), the map must show the discrepancy rather than draw a uniform bite.

- **In-dialog receipt:** a lease, graze or rotate ends with a receipt card - what changed on the map (paddock state, rest counter, rent line), the cost posted or `No cash moves` for a rotation, and `Do another`.
- **Deal before commitment:** the graze preview and the lease confirm each show, together, the rent or grazing days, the rest days the vacated paddock will need, the herd density after the move and the condition risk band - the receipt repeats the same lines after the Night pass instead of a rosier summary.

## Progression and unlocks

- **New player:** one leased field, one herd, one rotation.
- **Mid game:** multiple paddocks, rest discipline, and stocking pressure.
- **Later:** multi-parcel leases, winter forage planning and a lease-expansion decision.

## Failure and recovery

- "This paddock has only 3 days of rest. Cows need 21. Grazing now will hurt regrowth." -> the board shows the rest bar and the option to graze a better paddock.
- "Residual grass is below 5 cm. Growth will stall." -> rotate off; the card shows the recovery time.
- "The fence is down. The herd cannot access paddock 4." -> fix it or choose another.
- "Your lease rate was entered but is listed as ignored." -> the sheet says which rate input is honored.
- Every rejection stays in the journal with a plain-language code and the next valid action.

## Workers and automation

- Fencing and water hauling are work orders; the crew panel shows who is assigned.
- The Night grazing pass runs the herd's intake and rest; the board shows the last Night's growth and condition.
- Automation never hides a failed fence or a cold water trough.

## Accessibility and comfort

- Keyboard: map tiles focusable, arrow-key navigation, lease tabs with Home/End.
- No colour-only status: rest, residual, water and fence each carry an icon and a word.
- Units: acres, AUM, hectares where used, kg, cm, days, cents - with a unit toggle and tabular figures.
- Map has a table view for each paddock.
- Reduced motion removes tile transitions; sound is opt-in.
- 8th-grade copy; AUM, residual, rest and stocking density explained on first use.
- 360 px: the pasture map collapses to the paddock table with no horizontal overflow, and the lease sheet's two tabs stay reachable; 44 px tiles and buttons on touch; axe reports no serious/critical violations on the map and with the lease sheet open; each tile's accessible name matches its visible label ("Paddock 4 - 12 days rest", not "tile-4").

## Player mental model and learnability

- **Prerequisites:** grass grows back when rested; cows eat a lot; rented land has a rent and terms.
- **Likely misconception:** "A paddock with green grass is ready." Rest days and residual height matter more than colour. The paddock card must show rest days and residual before the graze button, and the first overgraze must explain the regrowth delay.
- **First success:** one full rotation where the herd gains condition and the first paddock starts recovering.
- **Teaching order:** the map, then a lease, then a graze, then a rotate, then rest, then stocking density.
- **Safe practice:** practice herd; grazing decisions show a preview; the lease is confirmed with its cost.

## Usability risks

- **The herd is grazed on an unrested paddock** - prevention: the rest bar and the gate are on the tile; recovery: the board shows the regrowth penalty after.
- **AUM and acres are confused** - prevention: the lease sheet shows the conversion and the total animal units before confirm; recovery: the stocking card explains both numbers.
- **Overstocking is not felt until condition falls** - prevention: density against the band is always shown; recovery: the condition penalty and mortality uplift are explained.
- **Trust mismatch: all acres count for density but only one field is eaten** - prevention: the map shows actual intake per field and the density basis; recovery: the engine gap is named in the summary rather than smoothed over.
- **A zero-grass paddock reads as "no data" because the tile shows a blank** - prevention: residual height always shows a number with its unit, and "not measured" is written out rather than left empty; recovery: the check-rotation action fills the reading.
- **The lease rate field is accepted but silently ignored** (F2) - prevention: the sheet marks the honored input and disables the other with a reason before confirm; recovery: the journal line names which rate was applied.

## Emotional experience and pacing

- **Before:** landless ambition, a herd and a map.
- **During:** attentive walking of the paddocks, a satisfied rotation, tension when grass is short.
- **After:** relief when the herd is fed and the pasture recovers; worry at a rent decision.
- **Peak and ending:** the first full rotation cycle is the peak; the year-end NAV with the herd in good condition is the ending. Remove the feeling of vagueness: every decision shows what it costs in grass, money and days.

## Juice and feedback moments

- **Rotation complete** (level 2): the old paddock tile fades to a resting state and the rest counter starts; reduced motion: static tile change; sound: soft grass, opt-in.
- **Lease signed** (level 3): the new field outline settles on the map with its rent chip; reduced motion: static outline; sound: one warm stamp, opt-in.
- **Stocking warning** (level 2): a calm amber card with density and the consequence; reduced motion: static card; sound: one low note, opt-in.

## Open questions

- Should the unit be acres or hectares by default for a student?
- How much of AUM math should be shown versus done for the player?
- Is the pasture map the primary teaching surface, or the rotation list?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Leasing accepts exactly one basis (acres or AUM) and shows the conversion and rent schedule before confirm.
- [ ] A leased field's path to grazable is explained without assuming a paddock-creation tool.
- [ ] Rest days and residual are shown before a paddock can be grazed, and the penalty is explained after.
- [ ] Rotating rests the vacated paddock and the rest is visible on the tile.
- [ ] Stocking density against the sustainable band is always visible, and overstocking consequences are explained.
- [ ] Grazed intake reaches sufficiency and reserves without double counting pasture.
- [ ] The UI shows actual per-field intake when density aggregates all acres.
- [ ] The season summary separates technical support from economic viability.
- [ ] No raw tool name, JSON, field id or paddock id appears on the map or the lease sheet; paddocks read by name and number.
- [ ] Acres, AUM, rate and herd size are bounded, unit-labelled and defaulted; the inactive lease basis is disabled with a written reason.
- [ ] The graze and lease confirm show the current state (rest days, residual, density, rent already paid) beside the choice, and the deal - cost, grazing days, rest needed, density after - before commitment.
- [ ] A graze or rotate ends in an in-dialog receipt with `Do another`, and a rotation states `No cash moves`.
- [ ] A paddock with no grass reading shows "not measured", never a blank that reads as zero.
- [ ] The map and lease sheet render at 360 px without horizontal overflow and pass axe with no serious/critical violations.
- [ ] A test names the behaviour: grazing an unrested paddock is either blocked or explicitly overridden, and the regrowth penalty appears on the receipt.

## Core dependencies (out of scope)

- Lease calculation and rent settlement, paddock rest, residual, growth, parasite decay, animal-unit conversion, stocking penalties, pasture intake and condition drift are engine-owned; the UI displays their results.
- Intake debiting only the first eligible field while density aggregates all pasture acres (F1), honored rate inputs being listed as ignored (F2), and a 65th paddock throwing a `TypeError` (F3) are engine issues; the UI must show the discrepancy and must cap the paddock map gracefully rather than crash.
