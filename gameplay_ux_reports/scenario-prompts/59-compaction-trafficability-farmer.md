# Compaction and trafficability - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/59-compaction-trafficability-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - trafficability with a reason, a compaction chip, drainage records on the Water desk and work windows in Manual exist, but there is no ground card with a moisture diamond, no wait-or-go dialog, no override as a first-class control, no drainage panel per field and no per-operation window strip in Guided Farm.

## What the prompt asks for

- A Field desk with a ground card, a Wait-or-go dialog, a Drainage panel, a Tillage planner and a Work-windows strip.
- Ground card: trafficability with a reason, texture, WFPS, compaction band, drainage chip and today's window, drawn as a moisture diamond with a text equivalent.
- A deliberate wait-or-go choice: which operations are gated, what an override costs in wear and fuel, and when the next window opens.
- Drainage as a lever: install tile, set the outlet, block or repair, and see whether the field reopens sooner.
- A tillage planner with system consequences (residue, erosion, relief) and a pass preview.
- Compaction priced honestly: a yield effect shown separately from real operation costs.
- A 7-day windows strip for spray, harvest and outdoor work, each with a word and icon.
- Warnings for too wet, frozen ground, a blocked outlet, an unrepaired blowout and a pass that would compact a marginal field.
- Keyboard path, non-colour state, units, a text diamond equivalent, reduced motion and 8th-grade copy.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Trafficability with a reason | partial | partial | no | `field-desk.tsx:172-182`; `crop-plan.ts:99-109`; reason from `observe-views.ts:2939` |
| WFPS and field capacity shown | no | partial | no | published `observe-views.ts:2926`, `:3045`; no component reads them |
| Moisture diamond (dry/workable/marginal/wet) | no | no | no | no component in `src/_astro` |
| Compaction band with drivers | partial | partial | no | chip `crop-plan.ts:149-159`; published `observe-views.ts:2820-2828`; no drivers or yield note |
| Drainage chip and per-field state | no | partial | no | `tileInstalled`/`tileBlowout`/`outletBlocked` published `observe-views.ts:3009-3028`; Water desk lists records only `water-desk.tsx:1143-1205` |
| Install tile | no | yes | partial | `install_tile` `field-work.ts:1381-1440`; specialist action in the tool index |
| Set outlet, block, repair | no | partial | partial | `manage_water_ops` `water-operations.ts:89`; `repair_tile` `infrastructure.ts:1002` |
| Wait-or-go dialog with override cost | no | partial | no | override is an optional arg hidden from the form `action-catalog.ts:1157-1186`; raw JSON only `action-dialog.tsx:200-210` |
| Tillage planner with consequences | no | partial | no | set tillage action `action-catalog.ts:190`; `set_tillage_system` `field-work.ts:1692`; chip `crop-plan.ts:161-164` |
| Work-window strip per operation | no | partial | no | WeatherCard today only `weather-card.tsx:137-160`; Guided HUD shows high/low only `farm-summary.tsx:85` |
| 7-day outlook | partial | yes | no | `weather.days` `observation.ts:1118-1135`; 7-day grid in `weather-card.tsx:105-135` |
| Compaction as a yield effect, not a price | no | no | no | not projected; engine factor `soil-grading.ts:528-560` |
| Warnings and paused work rows | partial | partial | partial | `OutcomeBanner` `outcome-banner.tsx:196-260`; alerts tab `journal-panel.tsx:346-361` |
| Suggestion for an unworkable field | no | no | no | `suggestions.ts:97-341` has no trafficability nudge |

Legend: yes = a named dashboard surface covers it; partial = a raw record, generic form or read tool covers part of it; no = nothing in the dashboard covers it.

## Gaps

- There is no ground card. Trafficability is a single hint row in the record details (`field-desk.tsx:172-182`) and a chip only when blocked (`crop-plan.ts:99-109`); WFPS (`observe-views.ts:2926`) and the reason (`observe-views.ts:2939`) are never combined into a moisture state.
- The engine publishes a weather-level trafficability read per field (`trafficabilityByFieldId`, `worstCase`) and per-operation work windows (`observe.ts:2572-2610`), but no Guided component reads either; only the Manual weather card shows today's spray/harvest/outdoor statuses (`weather-card.tsx:137-160`).
- The override is not a control. `trafficOverride` and `frostOverride` are optional args (`field-work.ts:295`, `:650`) and `deriveInputs` hides optional args for mapped actions (`action-catalog.ts:1157-1186`), so a player can only force a pass through the raw JSON editor (`action-dialog.tsx:200-210`) or the Manual form.
- The drainage state of a field is published but not shown: `tileInstalled`, `tileBlowout`, `outletBlocked`, `outletControl`, `effectiveDrainageMmPerDay` and `waterwayConditionPct` (`observe-views.ts:3009-3028`) have no card. The Water desk card lists drainage records and infrastructure assets (`water-desk.tsx:1143-1205`), but the field drainage object has no id and is not collected as a record (`records.ts:178-231`).
- There is no drainage action flow: `install_tile` (`field-work.ts:1381`), `manage_water_ops` (`water-operations.ts:89`) and `repair_tile` (`infrastructure.ts:1002`) are specialist actions buried in More tools.
- There is no tillage planner. `Set tillage system` is one form (`action-catalog.ts:190`) and the current system is one muted chip (`crop-plan.ts:161-164`); no residue, erosion or relief consequence is shown.
- Compaction is a bare number chip (`crop-plan.ts:149-159`); the yield effect (`soil-grading.ts:528-560`) is never projected, so the player cannot separate effect from cost.
- `hints.ts:3-32` has a tillage hint but nothing for waiting, drainage or compaction; `suggestions.ts:97-341` never suggests draining or waiting; `tutorial.ts:70-107` has no trafficability objective.
- The glossary defines Trafficable (`glossary.ts:71-76`) but not WFPS, compaction, controlled drainage or a work window.

## Proposed UX

- **Field desk, top card:** a field selector and a ground card. A moisture diamond (dry, workable, marginal, too wet) with WFPS %, the reason in words, compaction band, drainage chip and today's window; a text equivalent line under the diamond.
- **Wait-or-go dialog:** opened from any gated operation button. It names the operation, whether it is gated today, the next dry window from the 7-day outlook, and two calm choices: "Wait - plan for day X" and "Go anyway", with the override's extra wear and fuel listed beside it and a second confirm. Override is never pre-selected.
- **Drainage panel (field-scoped):** tile present, coefficient, outlet level, blocked state, blowout badge, waterway condition and effective drainage, with Install, Set outlet, Block/Unblock and Repair verbs and their catalog costs.
- **Tillage planner:** system choices with one-line consequences (residue, erosion, soil relief), a pass preview and a conflict note when a pass fights the policy.
- **Windows strip:** a 7-day band with spray, harvest and outdoor cells, each with a word and icon, plus the per-field trafficability row; clicking a day shows why it is closed.
- **Compaction view:** current band, drivers (implement weight, tyre pressure, lane, wetness when published) and a yield-factor note labelled "effect, not a price", with the operation cost shown in the ledger separately.
- **Primary flow:** notice the field is blocked -> read the ground card -> open a pass -> choose wait or override -> plan for the window -> run the pass -> see the window and compaction change.
- **Empty state:** "No field selected. Pick a field to see its ground state and window."

## Data and server needs

- Add a typed `GroundDeskView` per field combining `trafficable`, `trafficabilityReason`, `waterFilledPoreSpace`, `fieldCapacityMm`, `compaction`, `deepCompaction`, `rootingDepthCm`, `tillageSystem` and drainage fields (`observe-views.ts:2820-3046`) into `DeskViews` (`protocol.ts:931-962`).
- Project the weather-level `workWindow` and `trafficabilityByFieldId` (`observe.ts:2572-2610`) into Guided Farm, not only the Manual weather card.
- Expose override cost: the harvest and planting previews should return the extra mud wear, fuel and any quality risk from `closedWindowBlock` (`field-work.ts:187-210`) and the override branches (`:682-700`).
- Map `install_tile`, `manage_water_ops`, `repair_tile`, `set_tillage_system` and `manage_work_windows` (`work-windows.ts:22`) into field-scoped catalog verbs with prefilled targets.
- Publish the compaction yield factor (or state that it is not reported) so the effect and the cost can be shown separately.
- Add paused work orders with their reason and resume day to the field view; `workOrders` already exist in the context (`protocol.ts:1201`).
- Keep `redactSeeds` (`observation.ts:64-91`): moisture, compaction and costs survive redaction.

## Accessibility

- Keyboard path: map -> Field desk -> ground card -> action -> dialog -> confirm; focus is trapped and restored.
- No colour-only state: each trafficability band has a word and a texture, and the diamond has a text equivalent.
- Units and tabular figures everywhere: %, kPa, mm, psi, L, $.
- The 7-day strip has a table alternative with a caption per day.
- Reduced motion stops the diamond transition; values are final.
- Copy is 8th-grade; trafficability, WFPS, compaction and controlled drainage open the Handbook on first use.

## Player mental model and learnability

- **Prerequisites:** wet soil is soft; heavy machines squeeze it; water drains downhill; some work needs dry ground.
- **Likely misconception:** a field that looks dry is workable - the card must show WFPS and the reason, and the override must teach the cost.
- **First success:** a pass correctly postponed and then run in the next window without extra wear.
- **Teaching order:** read the ground, wait or go, then drainage, then tillage, then windows.
- **Safe practice:** practice mode with a marginal field; an override is previewed with its cost and can be cancelled before it runs.

## Usability risks

- **The override is taken casually** - prevention: it is never a default, it names extra wear and fuel, and it needs a second confirm; recovery: the journal and machinery card show the cost.
- **Rainfall is read as soil moisture** - prevention: the card separates rainfall from the moisture profile; recovery: the 7-day window shows drying.
- **Tile is assumed to be working after a blowout** - prevention: the blowout badge sits on the field card and the drainage chip; recovery: the repair action with its cost.
- **Compaction is assumed to have a price** - prevention: the view labels the yield factor as an effect, not a cost; recovery: the ledger shows only real operation costs.
- **Trust risk - the window is read as a guarantee** - prevention: the strip marks forecast days as estimate with the uncertainty label; recovery: the field's own trafficability read.

## Emotional experience and pacing

- **Before:** watchfulness - reading the sky and the ground.
- **During:** the discipline of patience - choosing not to act - then the satisfaction of a well-timed pass.
- **After:** calm when the field reopens without damage; a lesson when an override costs wear.
- **Peak and ending:** the peak is a field that reopens a day early because of drainage you installed; the ending is the season's compaction map. Remove helpless waiting: every wait has a next window and an option to improve it.

## Juice and feedback moments

- **Field reopens** (level 2): the moisture diamond steps into workable and the paused row turns queued; reduced motion: static states; sound: none.
- **Tile installed** (level 2): the drainage chip changes from none to active and the water line drops; reduced motion: final numbers; sound: a soft water sound, opt-in.
- **Window opens** (level 1): the strip's day cell flips to open with the operation names; reduced motion: static cell; sound: none.
- **Blowout repaired** (level 2): the blowout badge clears and the repair receipt settles; reduced motion: static badge; sound: one low note, opt-in.

## Open questions

- Should trafficability be a single gate or shown per operation from the start?
- Is the override ever a good teaching choice outside a labelled trial?
- How much drainage detail belongs to this persona versus a dedicated tile-drainage persona?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Trafficability is shown with a reason and the next dry window before any pass.
- [ ] An override shows its extra wear and fuel and is never pre-selected.
- [ ] Drainage install and repair show their cost and the field state they change.
- [ ] Compaction is shown as an effect on yield, separate from operation cost.
- [ ] Work windows are shown per operation type, not as one global status.

## Core dependencies (out of scope)

- Water-filled pore space, field capacity, infiltration and trafficability thresholds are engine models.
- Tile drainage, outlet retention and blowout probability are engine rules.
- Compaction uplift and yield drag are engine models; the UI never turns them into prices.
- Work-window assessment, machine wear and fuel are engine/Night authority.

## Progress (2026-12-13)

- **Ledger:** Partially supported - open (`gameplay_ux_reports/LEDGER.json`).
- **Delivered since the report** (from `gameplay_ux_reports/_rerun/partials/partial_plan_of_attack-14-scenario-personas-enterprises.md`): field-card primitive; workspace tabs; ~75 code sentences.
- **Still open:**
  - There is no ground card. Trafficability is a single hint row in the record details (`field-desk.tsx:172-182`) and a chip only when blocked (`crop-plan.ts:99-109`); WFPS (`observe-views.ts:2926`) and the reason (`observe-views.ts:2939`) are never combined into a moisture state.
  - The engine publishes a weather-level trafficability read per field (`trafficabilityByFieldId`, `worstCase`) and per-operation work windows (`observe.ts:2572-2610`), but no Guided component reads either; only the Manual weather card shows today's spray/harvest/outdoor statuses (`weather-card.tsx:137-160`).
  - The override is not a control. `trafficOverride` and `frostOverride` are optional args (`field-work.ts:295`, `:650`) and `deriveInputs` hides optional args for mapped actions (`action-catalog.ts:1157-1186`), so a player can only force a pass through the raw JSON editor (`action-dialog.tsx:200-210`) or the Manual form.
  - The drainage state of a field is published but not shown: `tileInstalled`, `tileBlowout`, `outletBlocked`, `outletControl`, `effectiveDrainageMmPerDay` and `waterwayConditionPct` (`observe-views.ts:3009-3028`) have no card. The Water desk card lists drainage records and infrastructure assets (`water-desk.tsx:1143-1205`), but the field drainage object has no id and is not collected as a record (`records.ts:178-231`).
  - There is no drainage action flow: `install_tile` (`field-work.ts:1381`), `manage_water_ops` (`water-operations.ts:89`) and `repair_tile` (`infrastructure.ts:1002`) are specialist actions buried in More tools.
  - There is no tillage planner. `Set tillage system` is one form (`action-catalog.ts:190`) and the current system is one muted chip (`crop-plan.ts:161-164`); no residue, erosion or relief consequence is shown.
  - Compaction is a bare number chip (`crop-plan.ts:149-159`); the yield effect (`soil-grading.ts:528-560`) is never projected, so the player cannot separate effect from cost.
  - `hints.ts:3-32` has a tillage hint but nothing for waiting, drainage or compaction; `suggestions.ts:97-341` never suggests draining or waiting; `tutorial.ts:70-107` has no trafficability objective.
  - The glossary defines Trafficable (`glossary.ts:71-76`) but not WFPS, compaction, controlled drainage or a work window.
- **Verification:** wave audit only; this doc was not re-checked against source in this pass.
