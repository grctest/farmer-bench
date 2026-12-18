# Compaction and trafficability - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/59-compaction-trafficability-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the current Field Environment Board and Water desk publish exactly the *ground truth* this persona needs: trafficability with a plain reason, soil water against field capacity and wilting point, ponding, drainage retention with its basis, and per-operation spray-stop status, with an explicit refusal to invent a "waterlogged" word (`src/_astro/src/components/game/field-desk.tsx:1192-1326`, `src/_astro/src/components/game/water-desk.tsx:1903-1907`). A real `WorkWindowStrip` plus a pure `workWindowState()` give days-left/next-open in plain words (`work-window.ts:58-134`). What is missing is the *decision and consequence layer*: no wait-or-go dialog with an off-by-default override that names extra wear and fuel, no compaction band/yield-factor view priced honestly as an effect not a cost, no tillage planner, no install/repair cost dialog, and no moisture diamond. The strongest new finding is that the honesty scaffolding already exists — season rain is labelled "estimate against a regional average, not a forecast" (`field-desk.tsx:1271-1283`) — so the remaining work is mostly composition, not new semantics.

## What the prompt asks for

- A Field desk with a ground card, a Wait-or-go dialog, a Drainage panel, a Tillage planner, a Work-windows strip and suggestion cards.
- A ground card with a moisture diamond (dry/workable/marginal/too wet) carrying WFPS %, the reason in words, a compaction band, a drainage chip and today's window.
- A wait-or-go dialog that names the gate (open/paused/refused), the next dry window, machine and operator availability, and an override's extra wear and fuel - with "go anyway" never preselected and a second confirm.
- Drainage levers: install tile (spacing/depth/coefficient with bounds and cost), set outlet, block/unblock, and repair a blowout at the engine cost.
- A tillage planner with system choices and residue/erosion/relief consequences.
- Honest pricing: compaction shown as a yield factor and an effect, *separate* from real operation costs; override wear/fuel labelled estimates until settlement.
- A receipt in the dialog (operation, run/paused day, compaction before→after, fuel and wear, new window) that persists; a paused pass says "paused until day X".
- Work windows shown per operation type, not as one global status.
- Keyboard path, word+texture bands, tabular units (%/kPa/mm/psi/L/$), a text equivalent for the diamond, reduced motion, first-use terms, 360 px full-width choices and axe-clean surfaces.

## Current UX support

Legend: yes = a named dashboard surface covers it; partial = a raw record, generic form or read tool covers part of it; no = nothing in the dashboard covers it.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Trafficability with a reason | yes | partial | no | Field Environment Board shows a trafficable/not-trafficable badge and destructive reason line (`field-desk.tsx:1223-1231`, `1296-1300`); water desk repeats it with a `title` (`water-desk.tsx:1836-1843`, `1889-1897`). |
| WFPS / water-filled pore space | partial | partial | no | Water desk prints pore space as a percent from `waterFilledPoreSpace` (`water-desk.tsx:1815`, `1854-1858`); no moisture diamond. |
| Soil water vs field capacity | yes | partial | no | Gauge with field-capacity target and wilting-point min (`field-desk.tsx:1233-1257`). |
| Rainfall vs soil moisture separated | yes | partial | no | Season rain shown against a regional normal and labelled an estimate, not a forecast (`field-desk.tsx:1271-1283`). |
| Compaction band / yield factor | no | no | no | No compaction field in the game components; only a `compaction01` code in grid telemetry (`grid-telemetry.tsx:251`). |
| Drainage state / blowout / outlet | yes | partial | no | Water desk drainage table: tile condition, effective mm/day, retention + basis, outlet blocked/control, blowout badge (`water-desk.tsx:1817-1901`). |
| Install tile / set outlet / repair cost dialogs | no | partial | no | Contractor desk labels "Tile drainage" as a booking (`contractor-desk.tsx:54`, `63`); no bounded install/repair dialog with cost above Confirm. |
| Wait-or-go dialog + override cost | no | no | no | Irrigation wizard checks `trafficable === false` and reports "not trafficable" (`irrigation-pass-wizard.tsx:231-257`), but no generic override dialog or wear/fuel numbers. |
| Work windows per operation | partial | partial | no | `WorkWindowStrip` (`work-window-strip.tsx:15-71`) and `workWindowState()`/`workWindowText()` (`work-window.ts:58-134`); spray stop shown per field (`field-desk.tsx:1301-1316`), but not a 7-day work/harvest/spray strip. |
| Tillage planner with system consequences | no | partial | no | Hint "Tillage creates the seedbed... before working wet soil" (`hints.ts:7`); no system-choice surface. |
| Stone-pass decision (related field work) | yes | partial | no | Stone load vs ceiling meter, hours at 3 ac/h, verdict and enabling pass button (`field-pass-planner.tsx:55-115`, `field-ops-plan.ts:36-80`). |
| Drive time / paused work order state | partial | partial | no | Work orders desk shows binding/run state; no "paused until day X" with a resume row. |
| Persistent receipt with compaction/fuel/wear | no | no | no | Generic receipt stage exists (`action-dialog.tsx:1043-1083`) but keeps only call lines. |
| Glossary / teaching | partial | partial | no | `trafficable` has an entry (`glossary.ts:73-79`); WFPS, compaction and controlled drainage do not. |

## Gaps

- **No ground card surface.** The truth exists in `FieldEnvironmentBoard` (`field-desk.tsx:1198-1326`) but is a 6-field grid, not a single-field decision card with a moisture diamond and a next enabling action.
- **No compaction band anywhere.** The only `compaction` token in the frontend is a telemetry code (`grid-telemetry.tsx:251`); the prompt's central "yield factor as effect, not price" cannot be shown because no compaction projection reaches the dashboard.
- **No wait-or-go override.** The irrigation pass refuses a wet field (`irrigation-pass-wizard.tsx:231-257`) but there is no generic dialog that offers "wait - plan for day X" beside an off-by-default "go anyway" with a second confirm and estimated wear/fuel.
- **No drainage design dialog.** Contractor booking has a "Tile drainage" label (`contractor-desk.tsx:54`) but no spacing/depth/coefficient steppers with ranges, cost, cash-after and frozen-ground check above Confirm.
- **No tillage planner.** Beyond the hint (`hints.ts:7`), there is no system choice with residue/erosion/relief notes.
- **Work windows are per-window, not per-operation-day.** `WorkWindowStrip` shows one band with days-left (`work-window-strip.tsx:43-69`); the spray stop is shown separately (`field-desk.tsx:1301-1316`) but there is no combined 7-day spray/harvest/work strip.
- **No receipt or paused state** after a gated pass; the generic receipt cannot express compaction before→after or fuel/wear estimates.
- **First-use terms missing.** WFPS, compaction and controlled drainage have no glossary entries, though `trafficable` does (`glossary.ts:73-79`).

## Proposed UX

- **One Field desk** with a single-field ground card at top, a Wait-or-go dialog, a Drainage panel, a Tillage planner and a Work-windows strip below. Reuse the existing Card/Badge/MetricGauge and `WorkWindowStrip`; no new global navigation.
- **Ground card:** a moisture diamond rendered as a word + WFPS % (dry / workable / marginal / too wet) with a text-equivalent `aria-label`, the trafficability reason in plain words (`field-desk.tsx:1296-1300`), the soil-water gauge against capacity (`field-desk.tsx:1233-1257`), a drainage chip (outlet mode, blowout badge from `water-desk.tsx:1848-1852`) and today's work window. If the engine publishes no band word, keep the existing honesty: print pore space, ponding and trafficability rather than inventing "waterlogged" (`water-desk.tsx:1903-1907`).
- **Wait-or-go dialog:** reuse `action-dialog.tsx` step/preview/receipt. Above Confirm, put the gate word and reason, the next dry window, machine/operator availability, and the override's extra wear and fuel as labelled estimates. "Wait - plan for day X" is the primary, full-width control on narrow screens; "Go anyway" is a toggle off by default that needs a second confirm checkbox (the irreversible-acknowledgement pattern at `action-dialog.tsx:787-796`). Ticket fields from `action-summary.ts` carry real operation costs; compaction's yield factor is a separate, effect-labelled line, never a price.
- **Drainage panel:** tile presence/coefficient, outlet level and blocked state from the water desk table (`water-desk.tsx:1817-1901`), blowout badge, and Install/Set outlet/Block/Repair actions with cost above Confirm, bounded steppers for spacing (ft), depth (in) and coefficient (mm/day) with their ranges shown, and a frozen-ground/cash reason on any disabled control (`action-dialog.tsx:846-858`).
- **Tillage planner:** system choices with one-line residue, erosion and soil-relief consequences, and a pass preview that refuses a conflict with a no-till policy and offers "change system".
- **Work-windows strip:** three rows - spray, harvest, outdoor work - each a `WorkWindowStrip` with its own band and plain text (`work-window.ts:120-134`), plus a 7-day text list at 360 px.
- **Receipt:** after a pass runs or queues, the dialog keeps operation, field, run/paused day, compaction before→after (or "band unchanged"), fuel and wear, and the new window until dismissed; a paused pass links to its queued row in `work-orders-desk.tsx`.
- **Suggestions:** reuse `suggestions.ts` and the suggestions panel for "Field 3 unworkable 4 days - tile would reopen it," gated on the same published fields the board reads.

## Data and server needs

- A compaction band and yield-factor projection per field; it is not currently published to the client (`grid-telemetry.tsx:251` is only a code). Until then the UI says "compaction not published".
- Extra wear and fuel for an override, as estimates before settlement and settled values after, tied to the operation and machine (`action-summary.ts` already has the cost/cash line vocabulary).
- Tile spacing, depth and coefficient bounds, install cost, frozen-ground check, blowout state and repair cost; the water desk already reads tile condition, retention and blowout (`water-desk.tsx:1817-1843`).
- Per-operation work-window states (spray/harvest/work) for the 7-day strip; `workWindowState()` is pure and needs only specs + day (`work-window.ts:58-118`).
- A pass result with run/paused day and compaction before/after for the receipt.
- Privacy: farm-state projections only (`redact.ts:25-45`).

## Accessibility

- Full keyboard path: map → Field desk → ground card → action → dialog → Confirm; focus trapped and restored (`action-dialog.tsx:264`).
- No colour-only state: each trafficability band carries a word and a texture; existing badges pair word with variant (`field-desk.tsx:1223-1231`).
- Units everywhere: %, kPa, mm, psi, L, $ with tabular figures (`water-desk.tsx:1778-1805` already uses `tabular-nums`).
- The moisture diamond needs a text equivalent carrying band word and WFPS; `WorkWindowStrip` already exposes `role="img"` with an `aria-label` (`work-window-strip.tsx:45-48`) to copy.
- Reduced motion stops the diamond animation; values are final.
- Explain trafficability, WFPS, compaction and controlled drainage on first use; only `trafficable` has a glossary entry today (`glossary.ts:73-79`).
- At 360 px the Wait-or-go dialog stacks "wait" above "go anyway", both full-width 44 px targets, and the windows strip lists day by day in text; axe serious/critical clean on the ground card and dialog.

## Player mental model and learnability

- **Prerequisites:** wet soil is soft; heavy machines squeeze it; water drains downhill; some work needs dry ground.
- **Likely misconception:** a field that looks dry is workable. The card shows WFPS and the reason, and the override teaches the cost.
- **First success:** a pass correctly postponed and then run in the next window with no extra wear - today the nearest proxy is reading the trafficability reason and the plain work-window text.
- **Teaching order:** read the ground → wait or go → drainage → tillage → windows.
- **Safe practice:** practice mode with a marginal field; the override is previewed with cost and can be cancelled before it runs.

## Usability risks

- **The override is taken casually** - prevention: never a default, names extra wear and fuel, needs a second confirm (`action-dialog.tsx:787-796`); recovery: journal and machinery card show the settled cost.
- **Rainfall is read as soil moisture** - prevention: the board separates season rain from the moisture profile and labels rain an estimate (`field-desk.tsx:1271-1283`); recovery: the 7-day window shows drying.
- **Tile is assumed working after a blowout** - prevention: blowout badge on the card and drainage chip (`water-desk.tsx:1848-1852`); recovery: repair action with cost.
- **Compaction is assumed to have a price** - prevention: label the yield factor as an effect and show only real operation costs in the ledger; recovery: the receipt separates the two lines.
- **A disabled pass with an invisible reason** - prevention: gate word and reason written on the control ("harvest - too wet, 91% WFPS"), as `action-dialog.tsx:846-858` does for plan blocks; recovery: "wait - plan for day X" beside the override.
- **Trust risk - override cost read as settled** - prevention: extra wear and fuel labelled estimates until the pass runs; recovery: receipt and machinery card show settled numbers.

## Emotional experience and pacing

- **Before:** watchfulness - reading the sky and the ground.
- **During:** the discipline of patience, then the satisfaction of a well-timed pass.
- **After:** calm when the field reopens without damage; a lesson when an override costs wear.
- **Peak and ending:** the peak is a field reopening a day early because of drainage you installed; the ending is the season's compaction map. Remove helpless waiting: every wait has a next window and an option to improve it.

## Juice and feedback moments

- **Field reopens** (level 2): moisture diamond steps into workable and the paused row turns queued; reduced motion: static states; sound: none.
- **Tile installed** (level 2): drainage chip changes from none to active and the water line drops; reduced motion: final numbers; sound: soft water, opt-in.
- **Window opens** (level 1): the strip's day cell flips to open with operation names; reduced motion: static cell; sound: none.
- **Blowout repaired** (level 2): badge clears and drainage chip returns to active; reduced motion: static badge; sound: one low note, opt-in.
- Decision surfaces stay at level 1; "go anyway" never gets celebratory feedback.

## Open questions

- Should trafficability be a single gate or per-operation from the start, given spray stop is already per-field (`field-desk.tsx:1301-1316`)?
- Is the override ever a good teaching choice outside a labelled trial?
- How much drainage detail belongs here versus the dedicated tile-drainage persona (prompt 63), which reads the same water desk table?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Trafficability is shown with a reason and the next dry window before any pass.
- [ ] An override shows its extra wear and fuel and is never preselected.
- [ ] Drainage install and repair show cost and the field state they change.
- [ ] Compaction is shown as an effect on yield, separate from operation cost, or as an honest unavailable state.
- [ ] Work windows are shown per operation type.
- [ ] The pass form uses machine/operator pickers and the override is off by default with estimates shown before a second confirm.
- [ ] A gated pass writes its reason on the control and offers the wait-for-window action.
- [ ] The dialog keeps a receipt with run/paused day, compaction change, fuel and wear until dismissed.
- [ ] At 360 px both choices are full-width 44 px targets, and axe is serious/critical clean on the ground card and dialog.

## Core dependencies (out of scope)

- Water-filled pore space, field capacity, infiltration and trafficability thresholds are engine models; the UI reads published values (`field-desk.tsx:1192-1326`).
- Tile drainage, outlet retention and blowout probability are engine rules (`water-desk.tsx:1817-1901`).
- Compaction uplift and yield drag are engine models; the UI never turns them into prices and currently has no compaction projection to show.
- Work-window assessment, machine wear and fuel are engine/Night authority (`work-window.ts` is pure arithmetic over a published spec).
- A compaction band and override wear/fuel are engine projections not currently published to the dashboard; until they are, those lines show honest unavailable states.
