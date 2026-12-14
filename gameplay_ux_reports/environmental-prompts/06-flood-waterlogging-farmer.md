# Flooded fields, blocked work and the replant decision - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/environmental-prompts/06-flood-waterlogging-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - pond depth, pore space, tile state, drainage rate, trafficability and flood incidents are all computed and mostly projected, and the Water desk lists drainage assets, but there is no pond card, no blocked-order view, no flood incident card with a playbook, and no replant-versus-write-off comparison.

## What the prompt asks for

- Pond depth, tile capacity and trafficability per field, with the reason a field is blocked.
- Prolonged rain visibly closing fields and pausing work orders, with the wait shown on the queue.
- Drainage visibly lowering the water and reopening the field, with an expected reopen day labelled as an estimate.
- A flood incident card exposing real response options with their effects on ponding, crop and cost.
- Replant or write off with seed, labour, window and expected stand side by side.
- A recap comparing drainage cost, replant cost and write-off loss.
- Brief Manual field-status, drainage and emergency forms with field pickers and mm.
- AI cockpit field, drainage and incident calls with state changes and rejected codes.
- Never hide the write-off loss, the replant cost, or the window cost of waiting.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Pond depth and blocked reason | partial | partial | no | `pondDepthMm`, `pondedMm`, `waterFilledPoreSpace` and `trafficabilityReason` are projected (`observe-views.ts:2925-2952`); Field desk prints hints and capped live scalars (`field-desk.tsx:172-195`), with no gauge, days-underwater count or crop-tolerance band |
| Drainage card and reopen estimate | partial | partial | no | `tileInstalled`, `tileConditionPct`, `effectiveDrainageMmPerDay`, outlet state and retention are projected (`observe-views.ts:3006-3030`); Water desk renders drainage records and assets (`water-desk.tsx:1145-1213`) but never beside a pond, and no reopen estimate exists |
| Queue drainage work | partial | partial | no | Water desk quick actions filter water tools (`water-desk.tsx:305-330`); `get_drainage_risk` exists (`observability.ts:2454-2510`) but is not a curated chore (`action-catalog.ts`) |
| Flood incident card and playbook | partial | partial | partial | Incidents are projected with kind, status, remaining actions, deadline, loss per day and response score (`observe-views.ts:1718-1737`), but `TurnContext`/`DeskViews` does not type them; `open_incident` / `respond_to_incident` / `get_incident_status` exist (`emergency-response.ts:23-100`) and are uncurated; only the raw log shows them |
| Replant vs write-off comparison | partial | partial | no | `Terminate a crop` is curated (`action-catalog.ts:145-151`), `get_replant_advice` exists (`observability.ts:2744`), and a prevented-planting claim is catalogued (`action-catalog.ts:917-919`); no dialog compares the paths |
| Blocked orders in one place | no | no | no | `PlanTray` lists chores and rounds only (`plan-tray.tsx:38-91`) |
| Recap flood panel | no | no | no | `buildSeasonRecap` has no flood or drainage section (`season-recap.ts:295-303`) |
| Empty state | no | n/a | n/a | No flood surface owns one |

Legend: yes = dedicated player-facing surface; partial = reachable through a generic form, list or log; no = absent.

## Gaps

- **No Water tab on the Field desk.** The water workspace is a separate Office tab (`office-dialog.tsx:114-119` -> `WaterDesk`), while the field detail has only records, live scalars, hints and quick actions (`field-desk.tsx:345-399`).
- **Pond depth is a bare number.** `pondDepthMm` can be computed from pore space even without drainage (`observe-views.ts:2928-2936`), yet `pondedMm` only exists when a drainage record exists, so the two numbers disagree in coverage and nothing explains the difference.
- **No days underwater.** The engine does not persist a ponded-day counter; the crop-drowning gate reads depth (`crop-kill-gates.ts:222-223`, `DROWN_POND_MM`) but the UI cannot show how long a field has been wet.
- **No reopen estimate.** `effectiveDrainageMmPerDay` is available but no surface divides depth by rate or labels the result `est.`.
- **The incident is invisible.** The projection exists but is not in the typed context and no component reads it; the playbook's actions and previews are only reachable as raw tools.
- **No recovery comparison.** Terminate, replant and prevented planting are separate actions with no shared cost, window and expected-stand view.
- **The wait has no price.** Blocked work is scattered across machine status and alerts; the queue shows nothing.

## Proposed UX

- **Water tab in the Field desk detail** with the field list as the picker. One card, three sections:
  - **Pond header:** a filled water gauge in `mm` over a tiny field outline, `Days ponded 4` (or `not tracked`), crop stage, and a tolerance chip `Drowning risk rising` with icon and word. Depth is tagged `settled` and any derived value `est.`.
  - **Drainage row:** `Tiles 6 mm/day · condition 78% · outlet free`, the pond trend arrow, and `Expected trafficable in about 3 days (est.)` with a range only when the engine publishes one; `not tiled` when there is no system, with the drainage order offered.
  - **Trafficability strip:** one sentence `Not trafficable: 34 mm standing water` plus the machine and operator waiting.
- **Blocked queue:** `PlanTray` groups entries under `Waiting on water` with the field and the pond depth, so the cost of waiting is in one place.
- **Flood incident card** when an incident is active: kind, severity, affected fields and assets, deadline, loss per day, and the remaining playbook actions as rows with a preview of pond change, crop effect, hands, hours and cost. Each action opens its normal form; the card never recommends one.
- **Replant or write off dialog** with two columns: replant (seed, labour, fuel, new window, expected stand) and write off (insurance or not, loss, freed field). A comparison sentence sits below, and no button is styled as the answer. Write-off can be undone before confirmation.
- **Recap flood panel:** ponded field-days, drainage spend, replant outcomes and write-off loss in one compact table.
- **Empty state:** `No flooding this season. Low fields without drainage are the first to watch.` with a link to the drainage view.

## Data and server needs

- Type and project the incident slice (`observe-views.ts:1718-1737`) into `TurnContext` or `DeskViews`, including per-action cost and effect previews from `respond_to_incident`.
- Add a `water` projection per field: pond depth, a pond band, days ponded (needs a persisted counter or bounded history - not available today), tile installed and capacity, drained mm/day, reopen estimate with basis, tolerance band by stage. Most values exist at `observe-views.ts:2925-2952,3006-3030`; the days and reopen estimate do not.
- Add `replantQuote` (seed, labour, fuel, window, expected stand) and a write-off quote (loss, freed acres, insurance) as engine or preview outputs; the dialog must compare engine numbers, not client arithmetic.
- Add `waitingOn` to plan entries by joining a submitted work order's status and block code.
- Land incident and replant results in `InboxEntryView` (`protocol.ts:1160-1168`), not only in the localStorage journal (`language.ts:132-152`).
- Keep `redactSeeds` unchanged (`observation.ts:69`); pond and drainage values are not seeds.

## Accessibility

- Keyboard path: Field desk -> Water tab -> pond card -> incident -> replant dialog -> confirm, with focus trapped in the dialog and restored on close.
- Water depth uses a filled gauge plus the `mm` number; `ponded` and `trafficable` carry text and icon, never colour alone.
- Costs in the farm's currency with tabular figures; expected reopen days marked `est.`; depth in `mm` consistently.
- Reduced motion: the water animation is replaced by a static gauge and the incident card never flashes (`global.css:216-231`).
- Plain copy: "trafficability" is "can a machine safely cross the field" and "tile drainage" is "underground pipes that carry water away".
- Reopen and incident outcomes are announced once in an `aria-live="polite"` region.

## Player mental model and learnability

- **Prerequisites:** water pools in low ground, drains move it, and crops can drown.
- **Likely misconception:** a pond disappears when the rain stops. The pond card keeps the depth after the sun returns and shows the tile rate, so drainage is visibly the reason it falls.
- **First success:** watching a ponded field reopen after a drainage task and seeing a blocked order resume.
- **Teaching order:** pond depth -> trafficability -> drainage rate -> incident playbook -> replant or write off -> recap.
- **Safe practice:** Practice mode; the first flood is small, replant is previewed, and the write-off can be undone before confirmation.

## Usability risks

- **Replant is chosen reflexively** - prevention: the dialog shows both columns with expected stand and cost; recovery: the recap compares the paths after the season.
- **The reopen estimate is read as a promise** - prevention: it is labelled `est.` with a range when available; recovery: the drainage card shows the actual reopen day.
- **The write-off loss is buried** - prevention: the write-off column shows the loss and what it frees; recovery: the journal keeps the record.
- **Trust risk:** pond depth can look exact while the drainage estimate is a model - prevention: depth is tagged settled or estimated and an unavailable reopen estimate is stated in words; recovery: the drained rate stays visible when the estimate cannot be made.

## Emotional experience and pacing

- **Before:** dread at standing water, mixed with the calm of having a plan.
- **During:** focus while comparing drainage, replant and write-off.
- **After:** relief when the field reopens, or resolve when the write-off is the honest call.
- **Peak and ending:** the reopen day is the peak; the recap's flood panel is the ending. Remove panic: no flashing water, no automatic replant.

## Juice and feedback moments

- **Field reopens** (level 2): the pond gauge drains to zero over one eased animation and the blocked order chip flips to queued; reduced motion: final gauge and chip; sound: a soft drain gurgle, opt-in.
- **Replant completes** (level 3, milestone): the stand meter fills and the field thumbnail greens; reduced motion: final meter; sound: one engine pass, opt-in.
- **Incident resolves** (level 2): the incident card folds into a resolved stamp with the final loss; reduced motion: static stamp; sound: one low note, opt-in.

## Open questions

- Should the reopen estimate be a day count, a range, or a traffic-light band?
- Does the write-off path need an insurance mechanic, or is the seed loss enough for the lesson?
- How many playbook actions are useful before the flood card becomes a menu of synonyms?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Pond depth, days ponded (or `not tracked`) and the trafficability reason are visible on a blocked field.
- [ ] Prolonged rain visibly pauses a work order, and drainage visibly reopens the field.
- [ ] A flood incident exposes response options with their effects and costs.
- [ ] Replant and write-off are compared with cost, window and expected stand before confirming.
- [ ] Any pond or reopen value the engine does not publish shows an honest unavailable state.

## Core dependencies (out of scope)

- Ponding, tile drainage, waterlogging damage, trafficability and incident magnitudes are engine systems; the UI reads their values.
- A persisted ponded-day counter and a published reopen estimate basis are engine-side additions.
- The flood playbook definitions and their effects are engine authority.
- Replant completion, write-off valuation and abandonment settlement remain engine authority.
- Crop drowning tolerance and yield settlement remain engine authority.

## Progress (2026-12-13)

- **Ledger:** Partially supported - status: open.
- **Partial plan:** `_rerun/partials/partial_plan_of_attack-02-weather-water-environment.md`.
- **Delivered since the report:** regime-aware 7-day weather strip; band gauge; field environment board; storage threshold honesty; weather recap. These are area-level wave highlights from the partial plan, not a per-report re-verdict.
- **Still open:**
  - **No Water tab on the Field desk.** The water workspace is a separate Office tab (`office-dialog.tsx:114-119` -> `WaterDesk`), while the field detail has only records, live scalars, hints and quick actions (`field-desk.tsx:345-399`).
  - **Pond depth is a bare number.** `pondDepthMm` can be computed from pore space even without drainage (`observe-views.ts:2928-2936`), yet `pondedMm` only exists when a drainage record exists, so the two numbers disagree in coverage and nothing explains the difference.
  - **No days underwater.** The engine does not persist a ponded-day counter; the crop-drowning gate reads depth (`crop-kill-gates.ts:222-223`, `DROWN_POND_MM`) but the UI cannot show how long a field has been wet.
  - **No reopen estimate.** `effectiveDrainageMmPerDay` is available but no surface divides depth by rate or labels the result `est.`.
  - **The incident is invisible.** The projection exists but is not in the typed context and no component reads it; the playbook's actions and previews are only reachable as raw tools.
  - **No recovery comparison.** Terminate, replant and prevented planting are separate actions with no shared cost, window and expected-stand view.
  - **The wait has no price.** Blocked work is scattered across machine status and alerts; the queue shows nothing.
- **Verification:** Wave audit 2026-12-13; no source spot-check in this pass.
