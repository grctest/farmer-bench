# Weed program - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/41-weed-program-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Pest desk shows a weed screen with stage, pressure, seedbank projection, carryover and resistance, the Crop desk has a weed-window planner with weeder and hoe prefill, resistance history is visible, and the spray tool itself refuses a below-threshold or extreme same-mode booking; but there is no weed program card, no mode-streak warning before a spray, no seedbank-consequence preview for a mechanical pass, no tillage policy notes and no season programme comparison.

## What the prompt asks for

- See the pressure: scouting shows weed species, size, pressure against a threshold and the seedbank projection.
- Rotate modes: never lean on one herbicide mode of action; the resistance streak is visible per product.
- Use steel deliberately: price a weeding or hoe pass against a spray and see the seedbank consequence of a failed pass.
- Use tillage and rotation as tools: understand residue, erosion and rotation memory before changing the system.
- Stay legal: crop stage, rate, buffer, wind, rainfast, PHI and REI checked before every pass.
- Compare programmes at season end: rotated chemistry versus mechanical control versus treadmill chemistry.
- Read the result: pressure falls or stays, the mode history updates, and the journal records the pass and its cost.
- Warn before harm: same mode three passes running, pressure above threshold, a failed mechanical pass likely to spread seed, tillage conflicting with a residue policy.
- Keep honest gaps: "seedbank projection unavailable this tick" rather than a guess; never hide under-dosing, tank-mix effects or advisory versus enforced label reasons.
- Keep it accessible: full keyboard path, no color-only pressure, units everywhere, a seedbank text summary and table toggle, reduced motion and 8th-grade explanations of seedbank, mode of action, resistance, rainfast and PHI.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Weed program card per field | partial | partial | no | `WeedScreen` (`pest-desk.tsx:1165`) is a table of stage, pressure, seedbank, carryover, resistance and passes; no header card with species, trend and next verb |
| Scouting sheet with species, size and escape flag | partial | partial | no | `weedScreens` (`pest-plan.ts:1526`) reads stage and pressure from the field and alerts; species and escape flags are not broken out |
| Seedbank drawer with estimate, trend and drivers | partial | partial | no | `WeedScreen` shows "now -> projection" from a weed alert (`pest-desk.tsx:1256-1267`); the drivers (escapes, control, cover crop, decay) are never shown |
| Resistance strip with mode streak | partial | partial | no | `ResistanceSegments` (`pest-desk.tsx:1822`), `ResistanceHistory` (`:1749`), `resistanceHistory` (`pest-plan.ts:337`) count modes from records; `ResistancePrograms` (`:1868`) states the gate is not published |
| Pass planner: spray / weed / hoe / till | partial | partial | no | `FieldPassPlanner` (`field-pass-planner.tsx:202`) on the Crop desk (`crop-desk.tsx:2041`); weeder and hoe actions (`action-catalog.ts:199`, `:210`); tillage (`:354`); spray through the generic dialog |
| Mechanical pass cost and seedbank consequence before activation | partial | partial | no | `weedPassPlan` (`field-ops-plan.ts:104`) shows stage, pressure, row crop, injury risk, refusal and next step; no seedbank consequence and no cost |
| Label rows pass / advisory / block with a reason | partial | partial | no | `ProtectionLabelCatalogPanel` (`pest-desk.tsx:1948`), `protectionLabelCatalog` (`pest-plan.ts:525`); `spray_field` enforces rate, PHI/REI and buffer (`field-work.ts:369-374`) |
| Tillage system with residue and erosion notes | no | partial | no | `set_tillage_system` records the policy (`field-work.ts:1692`); no UI shows residue or erosion consequences |
| Same-mode streak warning before a spray | partial | partial | no | The tool refuses extreme same-mode resistance (`field-work.ts:374`) but no card or suggestion warns before the form |
| Season programme comparison | no | no | no | Nothing compares rotated, mechanical and treadmill programmes in `pest-plan.ts` or `pest-desk.tsx` |
| Journal line with pressure before -> after and mode recorded | partial | partial | partial | The spray result posts to the server journal/inbox; no dedicated weed line format is defined in the UI |

Legend: yes = reachable and complete for the requirement; partial = reachable but missing state, preview or recovery; no = absent from that mode; n/a = the mode does not have that surface.

## Gaps

- The weed program is split across three places: `WeedScreen` on the Pest desk (`pest-desk.tsx:1165`), the pass planner on the Crop desk (`crop-desk.tsx:2041`) and resistance history on the Pest desk (`pest-desk.tsx:1749`); no single card holds the field's weed story.
- `weedScreens` reads a seedbank only when a weed alert carries it and says so ("not published (only inside a weed alert)", `pest-desk.tsx:1258`); the drawer has no driver breakdown or trend arrow.
- Resistance is a record-based proxy, not the persisted factor: `ResistancePrograms` states the engine's spray gate is not published (`pest-desk.tsx:1935-1938`).
- No under-dose or tank-mix marks exist in the strip, although `spray_field` warns that under-rate trains resistance (`field-work.ts:374`).
- `weedPassPlan` prices nothing: it shows injury risk and a refusal, but not the pass cost or the seedbank consequence of running it on mature weeds.
- There is no tillage policy surface; the tool records a system string and the UI shows no residue, erosion or rotation-memory note.
- `buildSuggestions` (`suggestions.ts:100`) has no "same mode of action three passes running" card; the only spray-adjacent suggestion is sprayer residue (`suggestions.ts:327`).
- No season comparison of rotated chemistry, mechanical and treadmill programmes.
- Empty states are per-table ("No weed pressure or carryover reported. Scout a field to start the record.", `pest-desk.tsx:1187-1191`), not a first-run teaching state.

## Proposed UX

- **Weed program card (Pest desk, first row per field):** field, crop and stage, the top three species, a pressure band with a threshold line, a seedbank sparkline labelled "estimated", a resistance-risk chip and one next enabling verb.
- **Scouting sheet:** species, count band, size, escape flag and recommended action, copyable, with a zone-map toggle when zones exist.
- **Seedbank drawer:** current estimate, trend arrow, and one row per driver (escapes, control, cover crop, decay) with its direction; "seedbank projection unavailable this tick" when the engine does not publish it.
- **Resistance strip:** one chip per mode used, a streak count, under-dose and tank-mix marks, and a warning that names at-risk products and alternative modes.
- **Pass planner:** spray / weed / hoe / till tabs; each shows cost, expected control band, label rows (pass, advisory, block with reason) and the seedbank consequence before activation; a mechanical pass on mature weeds warns "may spread seed" with the estimate.
- **Tillage panel:** current system, residue policy, erosion note and rotation memory, with a preview of what changing it would affect before it posts.
- **Programme comparison (season end):** three columns - rotated chemistry, mechanical, treadmill - with cost, pressure, seedbank and yield.
- **Primary flow:** open a field -> scout -> read pressure against threshold -> choose a pass -> preview cost, label and seedbank -> run it -> see the streak and pressure update -> rotate next time.
- **Empty state:** "No weeds scouted yet. Open a field and scout it to see species and pressure."

## Data and server needs

- Project the seedbank estimate, trend and driver breakdown from the engine's weed model; when a driver or the projection is unpublished, say so per row.
- Publish the persisted resistance factor and the spray gate per field and product, not only record-derived mode counts (`pest-plan.ts:431`).
- Return the expected control band and seedbank delta for mechanical passes from the engine, so `weedPassPlan` can price a pass without inventing numbers.
- Extend `PreviewResult.details` for spray, weed and hoe actions with cost, streak after, label row and seedbank estimate.
- Add a tillage policy slice (residue, erosion, rotation memory) beside `set_tillage_system` (`field-work.ts:1692`).
- Add a season comparison row set from the season summary for the three programmes.
- Project under-dose and tank-mix events from spray records so the strip can mark them.

## Accessibility

- Full keyboard path: map -> Pest desk -> field -> planner tab -> dialog -> confirm; tabs are arrow-reachable, focus is trapped in the dialog and returned to the field card on Escape.
- No color-only pressure: each band carries a word (low, watch, over) and a shape.
- Units everywhere: plants/m2, %, L/ac, $, days; tabular figures.
- The seedbank sparkline has a text summary and a table toggle.
- Reduced motion stops the pressure meter animation; the number is final.
- At 360 px the weed header, scouting table and planner tabs stack in one column with no horizontal overflow; tab buttons and table rows are 44 px targets; axe is clean (no serious/critical) on the planner and scouting sheet.
- The pressure band's accessible name matches its visible word and number, and copy is 8th-grade with seedbank, mode of action, resistance, rainfast and PHI explained on first use.

## Player mental model and learnability

- **Prerequisites:** weeds compete with crops; sprays have modes of action; some control is mechanical; a season has stages.
- **Likely misconception:** more spraying means cleaner fields. The strip and the seedbank must show that repeats of one mode raise resistance and that escapes feed the bank.
- **First success:** a scouted field where one pass visibly drops pressure below the threshold.
- **Teaching order:** scout and threshold, then spray with one mode, then rotate, then mechanical, then tillage and rotation.
- **Safe practice:** practice mode with a light-pressure field; scouting is free, and a pass is previewed with its cost and resistance effect before it runs.

## Usability risks

- **Pressure is sprayed below the threshold** - prevention: the meter shows the threshold line and the pass cost; recovery: the preview states the expected gain honestly, including "small".
- **Resistance builds silently** - prevention: the strip is always visible and names the streak; recovery: the warning lists at-risk products and alternative modes.
- **A failed mechanical pass spreads seed** - prevention: the planner warns when weeds are mature; recovery: the seedbank drawer shows the increase and names the pass that caused it.
- **Trust risk: the seedbank number is read as exact** - prevention: the estimate is labelled with its uncertainty; recovery: the drawer explains the projection's drivers and dates.
- **A missing seedbank value reads as zero weeds** - prevention: an unavailable projection says "seedbank projection unavailable this tick", never 0; recovery: the scouting sheet shows the observed species and pressure.
- **A blocked pass names no reason** - prevention: the pass button is disabled with the blocking label row named under it; recovery: the planner suggests the nearest allowed stage or a mechanical alternative.
- **The streak resets invisibly after a mechanical pass** - prevention: the strip records every pass with its mode or "mechanical"; recovery: the history row explains the reset.

## Emotional experience and pacing

- **Before:** curiosity as you open the field.
- **During:** the detective work of reading species and pressure, then the deliberate choice of tool.
- **After:** quiet satisfaction when the bank trends down; caution when a streak warns.
- **Peak and ending:** the peak is a field that stays below threshold with a falling seedbank; the ending is the programme comparison. Remove the temptation to spray by default: make restraint feel like the smart move.

## Juice and feedback moments

- **Threshold crossed down** (level 2): the pressure band steps below the line and the species list shrinks to the survivors; reduced motion: static band and list; sound: none.
- **Mode rotated** (level 1): the new mode chip joins the strip with the streak reset to 1; reduced motion: static chip; sound: none.
- **Resistance warning** (level 2): a calm amber card names the mode, the streak and an alternative; reduced motion: static card; sound: one low note, opt-in.
- **Season comparison** (level 3): the three programme columns settle, seedbank last; reduced motion: final columns; sound: none.

## Open questions

- Is the threshold best shown as a line on a meter or as a written band with advice?
- Should mechanical passes be taught before sprays for first-time players?
- How much of the seedbank model should the drawer expose without overwhelming?
- Should the resistance strip show a per-product streak or a per-field one when a tank mix carries two modes?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Pressure is always shown against the threshold, never as a bare number.
- [ ] The mode-of-action streak and resistance risk are visible before each spray.
- [ ] A mechanical pass shows its cost and its seedbank consequence before activation.
- [ ] Label rows state pass, advisory or block with a reason before any spray.
- [ ] The seedbank estimate is labelled as an estimate, with an honest unavailable state when it cannot be projected.
- [ ] No raw tool name, engine id or JSON appears on the weed card or planner; fields, products and implements are named as the player knows them.
- [ ] Rate is bounded by the label range, unit-labelled and defaulted; the crop stage and threshold are written beside the pass choice.
- [ ] The resistance streak and seedbank trend sit beside every pass choice, and the projection is visibly distinct from observed history.
- [ ] A pass ends in an in-dialog receipt, and a test names it: a third same-mode spray shows the streak warning before the pass can be activated.

## Core dependencies (out of scope)

- Seedbank dynamics, herbicide carryover decay and resistance increments are engine models.
- Weed-control efficacy for sprays and mechanical passes is engine truth.
- Label rules, PHI/REI and worker-injury consequences are engine authority.
- Yield, quality and lot value effects flow through the general crop engine.
