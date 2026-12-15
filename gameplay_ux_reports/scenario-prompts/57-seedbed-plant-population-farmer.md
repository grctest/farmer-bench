# Seedbed and plant population - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/57-seedbed-plant-population-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the dashboard already shows trafficability, seed rate, emerged plants and a replant trigger, and the plant dialog exposes population factor and depth, but there is no planter setup sheet, no population guide band, no separate seeds-per-acre versus plants-per-acre preview, no emergence monitor and no replant advisor with remaining GDD.

## What the prompt asks for

- A Planting desk with a field card: trafficability and its reason, texture, moisture, prior stand, seed on hand, compaction and the planting window.
- A population guide per crop and field condition, with low/typical/high rates, seed cost at each and an out-of-band warning.
- A planter setup sheet: depth, downforce, plate, meter, cleanout, implement weight and tyre pressure, each with "what it changes" and a state word.
- A planting preview that separates seeds/ac from expected plants/ac, with total seed, cost, establishment band, machine/operator hours and the saturation note.
- A settlement receipt that distinguishes queued from planted, keeps seeds/ac and plants/ac, and states the seed was debited once.
- An emergence monitor that compares estimate against actual day by day, with crusting and frost event lines.
- A replant advisor with a verdict, remaining-GDD feasibility, seed cost and a terminate-then-replant path.
- Copy-setup across fields, bounded steppers with units, pickers with unavailable reasons and a blocked-pass reason on the control.
- Keyboard path, non-colour setup states, units everywhere, a text/table alternative for the emergence chart, reduced motion and 8th-grade copy for population, downforce, WFPS, GDD and crusting.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Field card with trafficability reason, moisture, prior stand, seed, compaction, window | partial | partial | no | Trafficability hint only when blocked (`field-desk.tsx:192-202`); water/microclimate board `field-desk.tsx:1197-1326`; drainage table `water-desk.tsx:1775-1900`; compaction chip `crop-plan.ts:149-157`. No single planting card and no seed-on-hand line. |
| Population guide with a band and out-of-band warning | partial | partial | no | Seed rate and a population gauge from rate x acres (`crop-desk.tsx:1013-1077`); no low/typical/high band, no cost at each rate, no out-of-band warning. |
| Planter setup sheet (depth, downforce, plate, meter, cleanout, weight, tyre) | no | partial | no | Only `populationFactor` and `planterDepthIn` are curated fields (`action-fields.ts:521-547`); the rest are raw arguments. Roll/till exist as separate seedbed passes (`action-catalog.ts:166-196`). |
| Planting preview: seeds/ac and plants/ac separate | no | no | no | Generic preview and deal (`action-dialog.tsx:457-539`, `694-730`); seed units are derived from acres x rate (`action-catalog.ts:2903-2946`), but no plants/ac or establishment band appears. |
| Machine and operator bound to the pass | yes | yes | no | Plant binds field, machine and operator (`action-catalog.ts:152-166`); target select in the dialog (`action-dialog.tsx:542-577`). |
| Queued versus planted distinguished | partial | partial | no | Work orders exist in the queue, but the stand card prints a stand row whether or not the pass ran (`field-stand-card.tsx:431-447`). |
| Stand receipt (seeds/ac, plants/ac, depth, downforce, machine, operator, saturation) | partial | partial | no | Generic receipt stage with money lines and flavour (`action-dialog.tsx:883-980`); no stand receipt and no "queued for day X" wording. |
| Emergence monitor: estimate vs actual over days, crust/frost lines | no | no | no | Emerged plants and crust loss are single settled values (`field-stand-card.tsx:469-500`); no day-by-day series. |
| Replant advisor: verdict, remaining GDD, seed cost, terminate path | partial | partial | no | Replant badge and a Replant button (`field-stand-card.tsx:463-467`, `595-611`); no remaining GDD, seed cost or terminate action. |
| Establishment credit and its basis | yes | partial | no | `populationBonusSplit` with basis and enabling tool (`field-stand-card.tsx:541-569`). |
| Copy setup to another field | no | no | no | No copy control anywhere in the planting path. |
| Keyboard, units, chart alternative, reduced motion, copy | partial | partial | no | Semantic forms and `tabular-nums`; no emergence chart to summarize; population/WFPS/GDD glossary terms exist (`glossary.ts:21-27`, `72-77`). |

Legend: yes = a named dashboard surface covers it; partial = a raw record, generic form or read tool covers part of it; no = nothing in the dashboard covers it.

## Gaps

- The field card is not a planting surface: trafficability appears among ten generic agronomy hints (`field-desk.tsx:151`, `192-202`) and disappears entirely when the field is trafficable, so there is no "go" word either.
- There is no population guide. The gauge shows a number with no band, so a student cannot tell whether 32,000 seeds/ac is thin, typical or thick (`crop-desk.tsx:1057-1072`).
- The plant dialog never separates seeds from plants. `seed_units` is the only required input, and `populationFactor` is a bare multiplier with no expected plants/ac (`action-fields.ts:521-547`).
- The setup sheet does not exist: downforce, plate, meter, cleanout, implement weight and tyre pressure are buried in "More arguments" (`action-dialog.tsx:623-691`) with no state word or explanation.
- There is no emergence monitor and no estimate-versus-actual trace; crust loss is one number (`field-stand-card.tsx:481-499`).
- The replant path skips the advisor: the button opens a fresh plant (`field-stand-card.tsx:595-611`) without remaining-GDD feasibility, seed cost or a terminate step.
- A queued pass is not distinguished from a planted stand on the stand card, so field value can be trusted before emergence.
- The empty state says "No crop stand reported yet" (`field-stand-card.tsx:443-446`) instead of teaching the first action.

## Proposed UX

- **One Planting desk** on the Crop desk, not a new global place: a field picker, the field card, the population guide, the planter setup sheet and the stand monitor in that order.
- **Field card:** trafficability as a word chip (workable, marginal, too wet) with WFPS %, the reason in words, texture, soil water against capacity, prior stand, seed on hand in bags and the next enabling action. A blocked field names the next dry window.
- **Population guide:** a band per crop with low/typical/high, seeds/ac and cost/ac at each, and an out-of-band warning when the chosen rate leaves the band. The band is the stepper's bound.
- **Planter setup sheet:** one row per setting with a value, unit, state word (ok, warning, mismatch) and a one-line "what it changes"; plate and meter mismatch blocks the guided pass; cleanout has a verified checkbox; tyre pressure shows its compaction effect as an estimate.
- **Plant preview:** seeds/ac and expected plants/ac as two labelled lines, total seed and cost, establishment band marked as an estimate, machine/operator hours, the saturation note, and any trafficability override with its extra wear. Confirm introduces no new number.
- **Receipt:** after the pass, keep seeds/ac, plants/ac, seed debited once, depth, downforce, machine, operator and the saturation note until dismissed; a queued pass says "queued for day X" and links to the work-order row, never "planted".
- **Emergence monitor:** a compact day strip of emerged plants/ac against the target band, with the estimate line until the first count lands, and crusting or frost event lines. Text summary plus a table toggle.
- **Replant advisor:** verdict (hold, monitor, replant), remaining GDD feasibility, seed cost, and a terminate-then-replant path that carries the reason.
- **Copy setup** from the last pass to the next field, with each copied value still editable.
- **Primary flow:** pick a trafficable field -> read the guide band -> choose population/depth/downforce -> setup rows turn ok -> Review shows seeds/ac, plants/ac, cost and hours -> Confirm -> receipt -> monitor -> replant call if needed.

## Data and server needs

- Expected plants/ac and an establishment band on the plant preview, derived from the engine's establishment factors rather than a UI guess.
- Plate/meter compatibility and a cleanout-verified state in the action schema, with the reason each blocks.
- The saturation note and trafficability override cost on the preview.
- A population guide projection with low/typical/high and the band's basis.
- Remaining GDD and the replant threshold on the field observation, plus the terminate action.
- Queued versus active versus completed state for the planting pass on the stand projection.
- A copy-setup surface that reads the last committed pass's arguments.

## Accessibility

- Full keyboard path: map -> Crop desk -> field -> setup sheet -> dialog -> Confirm; focus trapped and restored (`action-dialog.tsx:137`, `216-235`).
- No colour-only setup state: every row carries a word (ok, warning, mismatch) and an icon.
- Units everywhere: seeds/ac, plants/ac, in, psi, kPa, kg, $, with tabular figures.
- The emergence chart has a text summary and a table toggle.
- Reduced motion stops the emergence counter; final numbers appear at once.
- Population, downforce, WFPS, GDD and crusting are explained on first use through the glossary.
- At 360 px the setup sheet stacks one row per setting, no horizontal scroll, and every stepper meets 44 px.
- Axe serious/critical clean on the planting dialog; each setting row's accessible name includes its state word.

## Player mental model and learnability

- **Prerequisites:** seed goes into the ground at a depth and spacing; the stand can fail; wet fields cannot be worked; plants come from seeds.
- **Likely misconception:** more seed is always better. The guide must show the cost band and diminishing returns, and the monitor must show actual emergence against target.
- **First success:** planting one field and watching an even stand band appear in the monitor.
- **Teaching order:** trafficability, then population, then depth and downforce, then settlement, then replant.
- **Safe practice:** practice mode with a forgiving field; a plant can be previewed and cancelled, and terminate requires a reason.

## Usability risks

- **Seeds and plants are confused** - prevention: the preview and receipt always show seeds/ac and expected plants/ac separately; recovery: the monitor shows actual emerged plants.
- **A queued pass is read as planted** - prevention: the field card distinguishes queued, active and completed, and the receipt says "queued for day X"; recovery: the work-order row links to the queue.
- **A plate/meter mismatch only warns** - prevention: the guided pass is blocked until matched, with the chart one tap away; recovery: a one-tap swap from the warning.
- **Trust risk - a missing emergence value is read as zero** - prevention: before emergence the monitor says "not emerged yet - estimate 28,000 plants/ac" with the estimate label; recovery: the actual line appears as soon as the first count lands.
- **A disabled Plant button with no visible reason** - prevention: a blocked pass writes the reason and the enabling action on the button; recovery: the button opens the fix (plate chart, cleanout mark, wait for the window).

## Emotional experience and pacing

- **Before:** cautious optimism, with a planter to set up.
- **During:** careful tuning - a mechanic's satisfaction in pairing settings with conditions.
- **After:** the quiet hope of emergence, then either relief or a hard replant call.
- **Peak and ending:** the peak is an even stand emerging on schedule; the ending is the stand-value readout before the next field. Remove tedium with copy setup, and remove dread with an advisor that names its reasons.

## Juice and feedback moments

- **Stand emerges** (level 2): the emerged count climbs to the settled band and the row markers turn even; reduced motion: final count and band; sound: none.
- **Planter settings match** (level 1): the setup rows step to ok together with a short summary; reduced motion: static rows; sound: none.
- **Replant call made** (level 2): the failed-stand card settles into a decision with remaining GDD; reduced motion: static card; sound: one low note, opt-in.
- **Season stand summary** (level 3): population versus target across fields settles field by field; reduced motion: final table; sound: none.

## Open questions

- Should downforce be a number or a few named presets ("soft, neutral, firm")?
- Is the emergence monitor the right first success, or should a full plant-to-harvest loop come first?
- How should crusting be taught without a dedicated seedbed tool?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Trafficability is shown with a reason before the planting dialog opens.
- [ ] Seeds per acre and expected plants per acre are shown separately in preview and receipt.
- [ ] A queued planting is never valued as a stand.
- [ ] Plate/meter mismatch and unverified cleanout are surfaced as warnings with an enabling action.
- [ ] Replant advice shows the failed-stand verdict and remaining GDD before terminate.
- [ ] The preview names the machine and operator, or states the pass will queue and when it can run.
- [ ] Field, machine and operator are pickers; population, depth and downforce are bounded steppers with units.
- [ ] A blocked pass writes its reason on the Plant control and offers the enabling action.
- [ ] At 360 px the setup sheet has no horizontal overflow and every control meets 44 px.
- [ ] The emergence monitor labels its band as an estimate until a count lands, and axe reports no serious or critical violation on the dialog.

## Core dependencies (out of scope)

- Field capacity, infiltration, trafficability and crusting/frost emergence loss are engine models.
- Seed-rate catalogs, population factors and establishment factors are engine/catalog truth.
- Work-order scheduling, seed debit and stand creation are engine rules.
- Stand valuation and NAV treatment are engine authority.
