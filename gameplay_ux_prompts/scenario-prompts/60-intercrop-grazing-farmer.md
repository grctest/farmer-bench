# Intercrop-grazing farmer - gameplay UX prompt

> Adapted from `prompts/scenario-prompts/60-intercrop-grazing-farmer.md`. Focus: the Guided Farm experience of a companion crop grazed by the herd and terminated for nitrogen and residue.

## Player fantasy

You farm two layers at once. On top, the cash crop; underneath, a companion - clover, vetch or cereal rye - that feeds your animals, shades the soil, and when you terminate it, pays the next crop in nitrogen and residue. You want to feel the field as a system you can steer: a grazing that leaves enough behind, a rest period that brings the pasture back, a termination timed so the credit lands instead of leaching away. The fantasy is integration - animals and crops helping each other, with every tradeoff visible.

## Goals

- **Read the field**: companion identity and age, standing forage, grazing history, rest, parasite load, termination eligibility, herd feed reserves and field nutrients.
- **Plant deliberately**: one companion per field, chosen from clover, vetch or cereal rye, with seed cost and initial forage shown before confirm.
- **Graze within limits**: graze an existing ruminant herd for 1-30 days, respecting paddock rest, residual and forage floor.
- **Terminate for payoff**: see the minimum age, the N credit and residue before terminating, and get the credit once.
- **Tell the herd story**: grazed feed into reserves, manure back to the field, and how that changes condition and mortality.
- **Watch the cash crop**: early competition from the companion, and the N credit versus immobilization after termination.
- **Compare honestly**: a grazed companion versus a standard cover crop - the credits may not compose the same way.

## Where it appears

- **Guided Farm:** a Fields card and a Companion Layer panel on the field map; a field ribbon showing companion, forage, rest and termination readiness; a Herd card with feed reserves; suggestion cards ("Clover is ready to graze - residual is 9 cm"); journal lines and inbox results.
- **Manual:** the intercropping tool group (`get_intercrop_status`, `plant_intercrop`, `graze_cover_crop`, `terminate_intercrop`) with field, companion and herd pickers - brief here.
- **AI cockpit:** a field view of companion state, grazing calls, N credit and rejected-call codes - brief here.

## Core loop

1. **Notice** the field ribbon: companion, age, forage, rest days, parasite load, herd reserves, any alert.
2. **Choose** one action: plant, graze, rest, terminate.
3. **Confirm** after a preview that names seed or labor cost, days, residual, N credit and the effect on the herd and the cash crop.
4. **See** the result: the field changes, the herd reserves move, the journal line records it.
5. **Plan** the next graze or the termination date on the plan queue.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Read status | Fields > Companion | Field | Companion, age, forage, rest, parasite load, termination readiness |
| Plant | Fields > Companion > Plant | Field, companion (clover, vetch, cereal rye) | Posts seed cost, sets initial forage; one active companion per field |
| Graze | Fields > Companion > Graze | Field, herd, days 1-30 | Credits feed reserves, returns manure, costs labor; rest and residual apply |
| Rest | Fields > Companion | Paddock | Rebuilds forage and lowers parasite load |
| Terminate | Fields > Companion > Terminate | Field | Removes forage, credits N and residue if eligible |
| Review a graze | Grazing dialog > Review | Field, herd, days 1-30 | Reads back expected intake, residual before and after, labor cost, rest days consumed and herd reserve after; days are a whole-number stepper bounded by the paddock's forage floor and the herd's intake, and the herd is a picker filtered to ruminants with a reason on each excluded one |

## Screens and panels

- **Field ribbon:** a horizontal strip per field with companion icon, age, forage kg, rest days, residual, parasite load and a readiness badge.
- **Companion card:** the identity, planted date, standing forage, grazing history, the minimum age and the N-credit estimate with its basis.
- **Grazing dialog:** herd, days, expected intake, residual before and after, labor cost, and the paddock-rest warning.
- **Herd reserves:** feed days, reserve value, condition and mortality risk, with the grazed feed contribution marked.
- **Termination preview:** N credit, residue, forage removed, and a clear note when termination is refused and why.
- **Cash-crop interplay:** competition window, intercrop factor, and after termination the N available versus the cereal-rye immobilization penalty.
- **Empty state:** "No companion crop. Plant clover, vetch or cereal rye under a cash crop to feed the herd and the soil."

## Feedback and consequences

- **Before commitment:** seed cost, forage estimate, grazing days and labor, N credit estimate, competition effect, herd reserve change.
- **After commitment:** journal in plain language ("Grazed 18 days on Field 3 clover; 640 kg feed credited; 12 kg N returned as manure"), inbox with a link to the field, cash and reserve deltas.
- **Warnings:** overgrazing, residual below floor, paddock not rested, parasite load high, termination too early, immobilization risk.
- **Never hide:** that the N credit is an estimate until termination, whether the companion or the standard cover path consumed the credit, or the rest days remaining.
- **Receipt in the dialog:** after a graze or termination, the dialog keeps the result - field, days grazed, kg feed credited, manure N returned, labor or seed cost, and the reserve or N-credit line - until dismissed, with "rest this paddock" as the next step.
- **The deal before the commitment:** residual after, rest days owed, labor cost and the estimate-labelled N credit sit together above Confirm; termination shows the refusal reason in the same block when it is not eligible.

## Progression and unlocks

- **New player:** "Plant a companion" -> "Graze it once" -> "Terminate and read the N credit".
- **Mid game:** rotation, parasite management, herd reserve planning.
- **Later:** multi-field companions, legumes versus rye, matching grazing to bloom and cash-crop windows.
- **Year shape:** the companion is a short season inside the cash-crop season - plant, graze, rest, terminate - and the ribbon should make that arc obvious.

## Failure and recovery

- "This field already has an active companion." -> View it or terminate first.
- "No herd is assigned to this field." -> Assign a herd.
- "This species is not a ruminant; it cannot graze the companion." -> Choose a ruminant herd.
- "The paddock has rested 8 of 21 days; forage will not recover." -> View rest or choose another field.
- "The companion is below the minimum age for termination." -> View eligibility date.
- "Termination is not available for this field." -> the card states the exact reason and the next valid action rather than offering a dead button.
- Every rejection stays in the journal with a plain-language code and the next valid action.

## Workers and automation

- Grazing and termination are work orders or direct actions with labor cost; the crew panel shows who is assigned and what is skipped.
- The herd move is a plan-queue step with a paddock gate and a rest check.
- The plan queue stages "plant, graze, rest, terminate" per field and shows what each step waits on.

## Accessibility and comfort

- Full keyboard path: map -> Fields -> companion -> dialog -> confirm; focus trapped and restored.
- No color-only readiness: grazed, resting, ready and terminated each carry an icon and a word.
- Units everywhere: "kg forage", "days", "cm residual", "kg N/ha", "head", "AU/ha".
- The forage and rest charts have text summaries and table toggles.
- Reduced motion removes the field and herd animations; the numbers are final.
- 8th-grade copy; companion, residual, N credit, immobilization, AU/ha and parasite load are explained on first use.
- At 360 px the grazing dialog stacks herd, days and residual as full-width rows with no horizontal scroll, and the day stepper meets 44 px.
- Axe serious/critical clean on the companion panel and the grazing dialog; readiness badges read "ready - residual 9 cm", matching the visible badge text.

## Player mental model and learnability

- **Prerequisites:** plants grow and animals eat them; grazing removes forage but returns manure; a rested paddock regrows; legumes can add nitrogen.
- **Likely misconception:** grazing a companion is free feed, and any cover crop credit is the same. The graze preview must show the residual and rest cost, and the termination card must show the actual credit path for this companion.
- **First success:** planting a companion and watching the forage appear on the ribbon.
- **Teaching order:** plant -> read forage -> graze within limits -> rest -> terminate -> read the credit.
- **Safe practice:** practice mode with a forgiving field; grazing can be previewed; termination is one-time and previewed.

## Usability risks

- **A graze is assumed free** - prevention: the dialog shows labor cost, residual after, and the rest days it will cost; recovery: the field history shows the regrowth lag.
- **The N credit is assumed paid at planting** - prevention: the credit is labeled estimate until termination and shown on the termination card; recovery: the soil nutrient panel after termination.
- **The companion credit is assumed to stack with a standard cover crop** - prevention: the interplay card shows which path consumed the credit; recovery: the field nutrient ledger lists one line, not two.
- **Trust risk - the herd reserve jumps without explanation** - prevention: the reserve card separates grazed feed from purchased feed; recovery: the reserve history shows the grazing entry.
- **A disabled Terminate with no visible reason** - prevention: the exact reason (minimum age not reached, no companion, already terminated) is written on the control with the eligibility date; recovery: the card offers the next action (view eligibility date, plant first).
- **A missing forage count read as zero** - prevention: when the engine has not measured forage, the ribbon says "forage not measured" with the last reading's date, never 0 kg; recovery: the next field read updates it.

## Emotional experience and pacing

- **Before:** curiosity - a field with two layers is a small puzzle.
- **During:** the pleasure of watching animals do useful work, tempered by the rest and residual discipline.
- **After:** satisfaction when the termination credit lands; a lesson when overgrazing sets the field back.
- **Peak and ending:** the first termination with a visible N credit is the peak; the season recap is the ending - show grazed days, feed credited, N returned and cash-crop yield. Remove the feeling that the companion is just a checkbox: every graze should change something you can see.

## Juice and feedback moments

- **Companion planted** (level 1): the field ribbon fills with the companion color and the age counter starts; reduced motion: static ribbon; sound: none.
- **Herd grazing** (level 2): the forage bar falls while the reserve bar rises; reduced motion: final numbers; sound: a soft herd ambience, opt-in.
- **Termination credit** (level 3): the N credit line posts and the field nutrient card updates; reduced motion: static card; sound: one warm soil thump, opt-in.
- **Residual warning** (level 2): a calm amber card with the residual and the move action; reduced motion: static card; sound: one low note, opt-in.

## Open questions

- Should the player see kg of forage or days of feed - which is more intuitive for a student?
- Is the N credit best taught as a number, a soil color, or a next-crop yield comparison?
- How do we make the rest period feel active rather than empty?
- Should a companion ever be worth terminating early, and how is that tradeoff shown?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Only one companion is active per field, and the second plant is refused with a reason.
- [ ] Grazing requires an existing ruminant herd and shows residual, rest and labor before confirm.
- [ ] A paddock below its rest requirement warns before grazing.
- [ ] The N credit and residue are estimated before termination and settled after it.
- [ ] The field shows which path consumed the N credit - companion or standard cover.
- [ ] Herd reserve changes from grazing are separated from purchased feed.
- [ ] Termination is one-time and year-boundary safe.
- [ ] An unavailable termination states its reason and next action.
- [ ] Grazing days are a bounded whole-number stepper (1-30) with the forage floor and rest shown next to it; the herd is a picker of ruminants with a reason on each excluded herd.
- [ ] The grazing dialog keeps its receipt - days, kg credited, N returned, cost - until dismissed.
- [ ] An unmeasured forage value shows "not measured", never zero.
- [ ] At 360 px the grazing dialog has no horizontal overflow and the day stepper is a 44 px target.
- [ ] Axe reports no serious or critical violation on the companion panel or the grazing dialog.

## Core dependencies (out of scope)

- Companion competition, forage growth, grazing intake, N credit, residue and immobilization are engine models; the UI displays their outputs.
- Seed and feed costs, cover-crop profiles and nutrient recommendations are catalog/engine truth.
- Paddock rest, grazing limits, herd ticks and work orders are engine rules; the UI surfaces the state and the reason.
- If the engine cannot terminate a companion-only field, the UI shows the refusal with its reason rather than promising a credit it cannot pay.
