# Tile drainage and water operations - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/63-tile-drainage-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Water & Energy desk has a Drainage card that lists drainage records with an outlet-blocked badge and infrastructure assets with condition, failure and due day, and the engine ships install, repair, outlet control and a full drainage status read, but the field drainage card, water-ops panel, install design dialog, repair queue and season payoff view are missing.

## What the prompt asks for

- **See the water:** waterlogging, outlet state, blowouts, asset condition and inspections in one place.
- **Install with judgment:** tile spacing, depth and coefficient within bounds, with the cost and expected trafficability gain.
- **Control the outlet:** retain water when the crop needs it, release it when the field needs to work.
- **Recover fast:** notice a blowout, repair it, and know the cost beforehand.
- **Maintain the edges:** ditches, culverts, lanes and entrances inspected and repaired before they block work.
- **Count the payoff:** workable days, yield, maintenance cash and NAV across tiled versus neglected fields.
- Screens: drainage card, water-ops panel, install dialog, repair queue, infrastructure list, payoff view and empty state.
- Estimate versus settled: expected drainage gain is an estimate; actual soil-water change settles after the next weather tick.
- Never hide the blowout state, the outlet mode, or a repair that is queued but not done.
- Accessibility: keyboard path, no colour-only state, units (ft, mm/day, %, $, days), a text list for the drainage map, reduced motion and explained jargon.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Field drainage card: waterlogging, days unworkable, outlet chip, blowout, coefficient, inspection | partial | partial | no | Drainage card (`water-desk.tsx:1143-1214`); field tile projection exists (`observe-views.ts:3006-3025`) but no waterlogging band or days-unworkable readout |
| Install tile with bounds, cost and expected gain | partial | yes | partial | `install_tile` (`field-work.ts:1381-1500`); appears only as a specialist quick action (`action-catalog.ts:1327-1352`); design inputs are ignored (`field-work.ts:1421-1432`) |
| Water-ops panel: outlet level, blocked, unblocked with consequence | partial | yes | partial | `manage_water_ops` (`water-operations.ts:89-100`, actions at `:39-41`); the generic dialog is the only surface; soil water in zone factors (`water-desk.tsx:1015-1081`) |
| Repair queue with cost, no duplicates | no | partial | no | `repair_tile` (`infrastructure.ts:1002-1065`) is a quick action; it completes a bound order but there is no queue view |
| Infrastructure list with condition, inspection and what it blocks | partial | partial | no | Asset rows (`water-desk.tsx:1169-1210`) from `infrastructure.assets` (`observe-views.ts:2288-2297`); no "blocks this work" text |
| Payoff view: workable days, yield, repair cash, capital | no | no | no | No drainage comparison; season recap is generic (`season-recap.tsx:50`) |
| Warnings: frozen ground, cash short, outlet blocked, blowout, asset failed | partial | partial | no | Frozen and cash rejections (`field-work.ts:1417-1422`, `:1452-1463`); outlet badge (`water-desk.tsx:1160-1164`); burst alert (`:466-482`) |
| Estimate versus settled labelling | no | no | no | No UI label; install always uses the default system (`field-work.ts:1424-1432`) |
| Empty state | yes | n/a | n/a | "No drainage records reported." (`water-desk.tsx:1146-1149`) |

Legend: yes = the requirement is fully available in that surface; partial = a named piece is available but the core of the requirement is missing; no = nothing in that surface supports it.

## Gaps

- There is no field drainage card. The Water desk lists records and assets, but waterlogging, ponded depth, days unworkable, tile coefficient and next inspection never appear together.
- `get_drainage_status` publishes install state, blowout, condition, effective mm/day, outlet control, retention, blowout probability and the enabling tool (`infrastructure.ts:914-990`), but no component calls it or renders it.
- The field projection already carries `tileInstalled`, `tileBlowout`, `tileConditionPct`, `effectiveDrainageMmPerDay`, `outletBlocked` and `outletControl` (`observe-views.ts:3006-3025`), and the Water desk's hint groups never surface them.
- `install_tile` accepts no design: spacing, depth and coefficient are listed as ignored args and `DEFAULT_TILE_SYSTEM` is always applied (`field-work.ts:1421-1432`; `tile-drainage.ts:70-75`), even though `TILE_DESIGN_BOUNDS` and validation exist (`:84-141`).
- There is no water-ops panel that names the three outlet modes and their one-line consequence; the action dialog is the only path.
- There is no repair queue and no separation of "queued" from "repaired"; the blowout badge can disappear from the asset list while a work order is still pending.
- The infrastructure list does not say which field work a failed ditch, culvert, lane or entrance blocks.
- There is no payoff view, so the money spent on tile is never reconciled against workable days or yield.
- Expected drainage gain versus settled soil-water change is never labelled; the game shows neither number.
- The winter burst alert is the only proactive drainage warning, and it is about pipes, not tile blowouts.
- Glossary has no entry for tile, outlet, blowout, coefficient or controlled drainage.

## Proposed UX

- **Drainage sub-tab** inside Water & Energy, beside sources, rights, pivot and winterisation, with a header strip: fields tiled, blowouts open, outlet modes, next inspection and cash queued in repairs.
- **Field drainage card** (one per field): waterlogging band with a word and icon, days unworkable this season, outlet chip (free, controlled, blocked), blowout badge, tile coefficient mm/day, condition bar, next inspection and one primary verb chosen by state - Install, Set outlet, Unblock, Repair or Inspect.
- **Water-ops panel** for the selected field: three modes as a segmented control (free flow, controlled retention, blocked) each with a one-line consequence, the current soil-water readout, retention percent and the day the outlet was set; an outlet change is instant and reversible.
- **Install dialog**: a design form with spacing, depth and coefficient sliders that show the allowed ranges (`TILE_DESIGN_BOUNDS`), the per-acre and total cost, the expected trafficability gain labelled as an estimate, a cash check and the frozen-ground check with the next thaw window. The field's current waterlogging sits beside it.
- **Repair queue**: one row per blowout or failed asset with field, engine cost, state (queued, working, repaired) and a direct Repair button; a queued repair keeps the throttled state visible.
- **Infrastructure list**: kind, condition, last inspection, due day and the field work it blocks; a failed row links to Repair.
- **Payoff view at season end**: workable days, yield, repair cash and capital value per field, tiled versus untouched, with a plain text summary.
- **Primary flow:** map -> office -> Water & Energy -> Drainage -> pick field -> read the card -> Install -> design with ranges and estimate -> preview cost -> confirm -> the field reopens and the journal posts -> storm -> blowout badge -> Repair queue -> cost preview -> repair -> asset list shows inspection due -> payoff view at season end.
- Empty state: "No drainage records. Install tile or register an asset to begin." with both verbs inline.

## Data and server needs

- Type the `infrastructure` desk slice (`protocol.ts:935`) or add a dedicated `drainage` slice so the client stops reading `assets` through `asRecord` (`water-desk.tsx:366-373`).
- A bounded drainage desk projection from `get_drainage_status` (`infrastructure.ts:914-990`): per field install, blowout, condition, effective mm/day, outlet mode and set day, retention, waterway condition, blowout probability labelled estimate, next inspection and enabling tool.
- Waterlogging and days-unworkable values from the shared work-window model (`work-windows.ts`) rather than a client guess.
- Install design inputs need the engine to accept spacing, depth and coefficient (`field-work.ts:1421-1432`) before a dialog can offer them; until then the dialog shows the fixed default and its cost.
- Repair cost and queue state from `tileBlowoutRepairCostCents` (`tile-drainage.ts:559-566`) and the bound work order, exposed as a row rather than inferred.
- Payoff aggregates (workable days, yield, maintenance cash, capital value) from engine scoring; the UI must not compute them.
- Extend `PreviewResult.details` for install, outlet changes and repair with cost, drainage change, reopening days and estimate labels.

## Accessibility

- Keyboard path: office dialog -> Water & Energy -> Drainage -> field list -> card -> panel -> dialog -> review -> confirm; focus is trapped by `useFocusTrap` (`office-dialog.tsx:305`; `action-dialog.tsx:64`) and restored on close.
- No colour-only state: waterlogging, outlet and blowout each carry a word and an icon; the existing metric gauges already carry text labels (`water-desk.tsx:1195-1207`).
- Units everywhere: ft, mm/day, %, $, days, with metric conversions shown beside imperial.
- The drainage map has a text list of fields and states; the timeline and payoff tables have captions and headers.
- Reduced motion stops the water-level animation; final values and the settled band appear instantly. Sound is opt-in.
- 8th-grade copy with first-use explanations for tile, outlet, blowout, coefficient and controlled drainage.

## Player mental model and learnability

- **Prerequisites:** water makes soil soft, drains carry water away, fields can be too wet to work, and repairs cost money.
- **Likely misconception:** tile means the field is always dry. The card must show that outlet state and blowouts change drainage, and that a storm can undo it.
- **First success:** a soggy field that reopens a day earlier after the install.
- **Teaching order:** read the water -> install -> control the outlet -> recover from a blowout -> maintain the edges.
- **Safe practice:** practice mode with one field; an install is previewed with cost and bounds, and an outlet change is instantly reversible.

## Usability risks

- **The field is assumed drained when the outlet is blocked** - prevention: the outlet chip is always on the card and the soil-water readout reflects it; recovery: unblock in one action.
- **A blowout repair is trusted but the order is unbound** - prevention: the repair queue shows queued versus repaired and the throttled state stays visible; recovery: a direct `repair_tile` action with the cost.
- **Install cost is read as final** - prevention: the dialog shows spacing, depth, coefficient and total cost together; recovery: the ledger line links to the design.
- **Trust risk: capital is confused with maintenance** - prevention: the payoff view separates install capital from repair cash; recovery: NAV shows the asset value.

## Emotional experience and pacing

- **Before:** mild frustration - the field is wet and the clock is running.
- **During:** purposeful engineering - choosing a design, setting an outlet, watching the water fall.
- **After:** satisfaction when the field works sooner; vigilance after a storm.
- **Peak and ending:** the peak is a field reopened early because of the design; the ending is the season payoff. Remove the bottomless-money-pit feeling: every repair has a reason and a receipt.

## Juice and feedback moments

- **Field reopens** (level 2): the water band drops into workable and the unworkable-days counter stops; reduced motion: static states; sound: none.
- **Outlet set** (level 1): the mode chip changes with its one-line consequence; reduced motion: static chip; sound: none.
- **Blowout repaired** (level 2): the badge clears and the drainage chip returns to active; reduced motion: static badge; sound: a short water gurgle, opt-in.
- **Season payoff** (level 3): workable days and repair cash settle side by side; reduced motion: final table; sound: none.

## Open questions

- Should controlled drainage be taught with a visible crop-benefit line, or only as a water level?
- How much of the infrastructure list belongs in the drainage view versus a general farm-maintenance desk?
- Is the blowout the right first failure to teach, or should a blocked outlet come first?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Outlet mode and blowout state are always visible on the field card.
- [ ] Tile design inputs are validated against bounds with the range shown, or the fixed default is stated plainly.
- [ ] Install and repair show cost before posting and reconcile to the ledger after.
- [ ] A storm-queued repair is distinguishable from a completed repair.
- [ ] The payoff view separates capital, maintenance and workable days.

## Core dependencies (out of scope)

- Tile drainage, controlled-drainage retention and blowout probability are engine models (`tile-drainage.ts`); the UI displays their outputs.
- Soil water, trafficability and work windows are engine rules shared with other systems.
- Infrastructure failure draws, repair costs and inspection cadence are engine/Night authority.
- Capital value and maintenance accounting are engine scoring truth.
- Accepting a player-designed tile system (spacing, depth, coefficient) is an engine change; the UI may not fake it with ignored args.

## Progress (2026-12-13)

- **Ledger:** Partially supported - open (`gameplay_ux_reports/LEDGER.json`).
- **Delivered since the report** (from `gameplay_ux_reports/_rerun/partials/partial_plan_of_attack-14-scenario-personas-enterprises.md`): field-card primitive; workspace tabs; ~75 code sentences.
- **Still open:**
  - There is no field drainage card. The Water desk lists records and assets, but waterlogging, ponded depth, days unworkable, tile coefficient and next inspection never appear together.
  - `get_drainage_status` publishes install state, blowout, condition, effective mm/day, outlet control, retention, blowout probability and the enabling tool (`infrastructure.ts:914-990`), but no component calls it or renders it.
  - The field projection already carries `tileInstalled`, `tileBlowout`, `tileConditionPct`, `effectiveDrainageMmPerDay`, `outletBlocked` and `outletControl` (`observe-views.ts:3006-3025`), and the Water desk's hint groups never surface them.
  - `install_tile` accepts no design: spacing, depth and coefficient are listed as ignored args and `DEFAULT_TILE_SYSTEM` is always applied (`field-work.ts:1421-1432`; `tile-drainage.ts:70-75`), even though `TILE_DESIGN_BOUNDS` and validation exist (`:84-141`).
  - There is no water-ops panel that names the three outlet modes and their one-line consequence; the action dialog is the only path.
  - There is no repair queue and no separation of "queued" from "repaired"; the blowout badge can disappear from the asset list while a work order is still pending.
  - The infrastructure list does not say which field work a failed ditch, culvert, lane or entrance blocks.
  - There is no payoff view, so the money spent on tile is never reconciled against workable days or yield.
  - Expected drainage gain versus settled soil-water change is never labelled; the game shows neither number.
  - The winter burst alert is the only proactive drainage warning, and it is about pipes, not tile blowouts.
  - Glossary has no entry for tile, outlet, blowout, coefficient or controlled drainage.
- **Verification:** wave audit only; this doc was not re-checked against source in this pass.
