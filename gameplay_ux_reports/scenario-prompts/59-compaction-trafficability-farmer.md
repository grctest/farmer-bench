# Compaction and trafficability - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/59-compaction-trafficability-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - trafficability, WFPS, ponding, drainage facts and spray-window verdicts are all published somewhere, but there is no ground card that makes the wait-or-go decision, no override with its cost, no per-operation window planning, no compaction driver view and no guided drainage install or repair.

## What the prompt asks for

- A Field desk ground card: trafficable or not, the reason, moisture, compaction band, drainage state and today's window.
- A wait-or-go dialog that names the gated operation, the next dry window and the override's cost in wear and fuel.
- An override that is never pre-selected, shows estimated cost, and needs a second confirm.
- Drainage as a lever: install tile, set the outlet, block or unblock, repair a blowout - each with the engine cost and the field state it changes.
- A tillage planner with system choices and one-line residue/erosion/relief consequences, plus a pass preview.
- A 7-day windows strip with spray, harvest and outdoor statuses per operation type, each with a word and icon.
- A compaction view: band, drivers (implement weight, tyre pressure, lane, wetness) and the yield-factor note.
- Honest limits: compaction is an effect on yield, never a made-up price; costs come from real fuel, wear and operation lines.
- A receipt after the pass: run or paused day, compaction before -> after, fuel and wear, and the new window.
- Machine/operator pickers with unavailable reasons, a blocked control that names its gate, keyboard path, units, reduced motion, 8th-grade copy and 360 px stacking.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Ground card: trafficable, reason, moisture, compaction, drainage, window | partial | partial | no | Trafficability hint only when blocked (`field-desk.tsx:192-202`); water/microclimate board `field-desk.tsx:1197-1326`; compaction chip `crop-plan.ts:149-157`; drainage table `water-desk.tsx:1775-1900`. No one card and no moisture diamond. |
| Wait-or-go dialog with next dry window | no | no | no | No override surface exists in the dashboard; the weather strip prints today's verdict only and says the engine publishes no future-day verdict (`weather-strip.tsx:152-158`). |
| Override with estimated wear/fuel and second confirm | no | no | no | Nothing in the guided or manual surfaces offers a trafficability override; the only override pattern is the nursery frost gate (`nursery-card.tsx:192-246`). |
| Drainage install / outlet / block / repair with cost | no | yes | no | Water desk shows drainage facts and blowout (`water-desk.tsx:1815-1885`); the tools `install_tile` and `get_drainage_status` exist in the registry (`field-work.ts:1381-1485`, `infrastructure.ts:959-1005`) but no guided verb. |
| Tillage planner with system consequences | partial | partial | no | Generic till and roll actions with depth/passes (`action-catalog.ts:166-196`); no tillage-system policy or consequence lines. |
| Windows strip, 7 days, per operation | partial | partial | no | Today-only spray/harvest/outdoor chips (`weather-strip.tsx:143-159`) plus a 7-day forecast (`weather-strip.tsx:37-65`); `WorkWindowStrip` is a crop-year calendar used only on the perennial desk (`perennial-desk.tsx:482`). |
| Compaction view with drivers and yield note | partial | partial | no | One compaction chip with a percentage (`crop-plan.ts:149-157`); the machine dossier knows tyres raise fuel burn (`machine-dossier.ts:441`) but no driver breakdown or yield-factor note. |
| Honest "effect, not price" limit | no | no | no | The chip shows a number with no statement that it is a yield effect rather than a cost. |
| Receipt: run/paused day, compaction change, fuel, wear, new window | partial | partial | no | The generic receipt keeps money lines only (`action-dialog.tsx:883-980`); a paused work order surfaces in the Needs-you queue (`farm-desk.tsx:44-90`). |
| Blocked pass reason on the control | partial | partial | no | Action chips show a reason in the dock (`action-dock.tsx:42-70`); the field card shows trafficability only after it is already blocked. |
| Machine/operator pickers | yes | yes | no | Work-order actions bind machine and operator (`action-catalog.ts:166-196`); target select `action-dialog.tsx:542-577`. |
| Units, glossary, reduced motion, 360 px | partial | partial | no | Trafficable glossary (`glossary.ts:72-77`); units %/mm appear; the strip has no day-by-day text list under the band. |

Legend: yes = a named dashboard surface covers it; partial = a raw record, generic form or read tool covers part of it; no = nothing in the dashboard covers it.

## Gaps

- Trafficability is a warning, not a decision: the word appears only when the field is already blocked, and no operation, window or alternative is attached (`field-desk.tsx:192-202`).
- The next dry window is explicitly not published on the weather surface (`weather-strip.tsx:152-158`), so "wait" has no date.
- There is no override path at all, so the prompt's central lesson - the cost of driving anyway - cannot be taught.
- Drainage data is split between a facts table (`water-desk.tsx:1775-1900`) and Manual tools; no guided install, outlet, block or repair verb with a cost preview.
- Compaction is one chip. The drivers (implement weight, tyre pressure, lane, wetness) and the yield-factor note are absent, so the number cannot be reasoned about.
- The 7-day strip is weather, not work: there are no per-operation verdicts for future days.
- A paused pass is visible in the Needs-you queue but has no receipt that says "paused until day X" beside the operation.
- There is no tillage-system policy or erosion/residue consequence, only generic till and roll.
- No empty state for "no field selected", and no day-by-day text alternative under the forecast band.

## Proposed UX

- **Ground card** on the Field desk for the selected field: a moisture diamond (dry, workable, marginal, too wet) with WFPS %, the reason in words, compaction band, drainage chip with blowout badge, and today's window. Every band has a word and a texture, not only a colour.
- **Wait-or-go dialog** opened by a pass: operation, gate word (open, paused, refused) with its reason, the next dry window, machine/operator availability, and an off-by-default override toggle that reveals extra wear and fuel as estimates. "Go anyway" requires a second confirm and is never pre-selected; "Wait - plan for day X" sits beside it.
- **Windows strip:** seven day cells with spray, harvest and outdoor statuses, each a word plus icon, and a text list under the band for narrow widths.
- **Drainage panel:** tile presence and coefficient, outlet level, blocked state, blowout badge, and install/repair costs. Verbs are install, set outlet, block/unblock and repair; each opens its action with the field and cost prefilled.
- **Tillage planner:** system choices with one-line consequences (residue, erosion, relief) and a pass preview that names the operation and depth.
- **Compaction view:** current band, drivers with values, and a sentence that the yield factor is an effect, not a price; the ledger shows only real operation costs.
- **Receipt:** operation, field, run or paused day, compaction before -> after (or "band unchanged"), fuel and wear lines (estimates marked until settled), and the new window; a paused pass links to the queued row.
- **Primary flow:** select field -> read ground card -> choose a pass -> gate dialog shows reason or window -> wait or override with cost -> Confirm -> receipt -> strip and card update.

## Data and server needs

- A next-dry-window projection per field and operation type, reusing the work-window engine rather than a UI threshold.
- Override wear and fuel estimates in the action details, with the settled values after the pass.
- Drainage install/repair/outlet costs and the field state each changes, from the tile-drainage projection.
- Compaction drivers and the yield factor on the field observation, plus a note distinguishing effect from cost.
- Per-operation window verdicts for the coming days, not only today.
- Paused work-order resume day and reason in the receipt payload.
- A tillage-system policy field with residue/erosion/relief consequence text.

## Accessibility

- Full keyboard path: map -> Field desk -> ground card -> action -> dialog -> Confirm; focus trapped and restored (`action-dialog.tsx:137`, `216-235`).
- No colour-only state: each trafficability band has a word and a texture; the moisture diamond has a text equivalent.
- Units everywhere: %, kPa, mm, psi, L, $, with tabular figures.
- Reduced motion stops the diamond animation; values are final.
- 8th-grade copy; trafficability, WFPS, compaction and controlled drainage are explained on first use.
- At 360 px the wait-or-go dialog stacks "wait" above "go anyway", both full-width 44 px targets; the windows strip lists day by day in text.
- Axe serious/critical clean on the ground card and dialog; the diamond's accessible name reads its band word and WFPS ("marginal, 78% water-filled").

## Player mental model and learnability

- **Prerequisites:** wet soil is soft; heavy machines squeeze it; water drains downhill; some work needs dry ground.
- **Likely misconception:** a field that looks dry is workable. The card must show WFPS and the reason, and the override must teach its cost.
- **First success:** a pass that is correctly postponed and then runs in the next window without extra wear.
- **Teaching order:** read the ground, wait or go, then drainage, then tillage, then windows.
- **Safe practice:** practice mode with a marginal field; an override is previewed with its cost and can be cancelled before it runs.

## Usability risks

- **The override is taken casually** - prevention: never a default, names the extra wear and fuel, needs a second confirm; recovery: the journal and machinery card show the cost.
- **Rainfall is read as soil moisture** - prevention: the card separates rainfall from the moisture profile; recovery: the 7-day band shows drying.
- **Tile is assumed to work after a blowout** - prevention: the blowout badge is on the field card and the drainage chip; recovery: repair with its cost.
- **Trust risk - compaction is assumed to have a price** - prevention: the view labels the yield factor as an effect, not a cost; recovery: the ledger shows only real operation costs.
- **A disabled pass with an invisible reason** - prevention: the gate word and reason sit on the control ("harvest - too wet, 91% WFPS"); recovery: the dialog offers "wait - plan for day X" beside the override.
- **An override cost is read as settled** - prevention: wear and fuel are labelled estimates until the pass runs; recovery: the receipt and machinery card show settled numbers.

## Emotional experience and pacing

- **Before:** watchfulness - reading the sky and the ground.
- **During:** the discipline of patience, choosing not to act, then the satisfaction of a well-timed pass.
- **After:** calm when the field reopens without damage; a lesson when an override costs wear.
- **Peak and ending:** the peak is a field reopening a day early because of drainage you installed; the ending is the season's compaction map. Remove the feeling of helpless waiting: every wait has a next window and an option to improve it.

## Juice and feedback moments

- **Field reopens** (level 2): the moisture diamond steps into workable and the paused row turns queued; reduced motion: static states; sound: none.
- **Tile installed** (level 2): the drainage chip changes from none to active and the water line drops; reduced motion: final numbers; sound: a soft water sound, opt-in.
- **Window opens** (level 1): the strip's day cell flips to open with the operation names; reduced motion: static cell; sound: none.
- **Blowout repaired** (level 2): the blowout badge clears and the repair receipt settles; reduced motion: static badge; sound: one low note, opt-in.

## Open questions

- Should trafficability be a single gate or shown per operation from the start?
- Is the override ever a good teaching choice outside a labelled trial?
- How much of the drainage detail belongs on this persona versus the tile-drainage farmer?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Trafficability is shown with a reason and the next dry window before any pass.
- [ ] An override shows its extra wear and fuel and is never pre-selected.
- [ ] Drainage install and repair show their cost and the field state they change.
- [ ] Compaction is shown as an effect on yield, separate from operation cost.
- [ ] Work windows are shown per operation type, not as one global status.
- [ ] The pass form uses pickers for machine and operator, and the override is off by default with estimated wear and fuel before a second confirm.
- [ ] A gated pass writes its reason on the control and offers the wait-for-window action.
- [ ] The dialog keeps a receipt with the run or paused day, compaction change, fuel and wear until dismissed.
- [ ] At 360 px the wait-or-go dialog has no horizontal overflow and both choices are full-width 44 px targets.
- [ ] Axe reports no serious or critical violation on the ground card or dialog, and the diamond's accessible name matches its visible band.

## Core dependencies (out of scope)

- Water-filled pore space, field capacity, infiltration and trafficability thresholds are engine models.
- Tile drainage, outlet retention and blowout probability are engine rules.
- Compaction uplift and yield drag are engine models; the UI never turns them into prices.
- Work-window assessment, machine wear and fuel are engine/Night authority.
