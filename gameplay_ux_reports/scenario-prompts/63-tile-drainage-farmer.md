# Tile drainage and water operations - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/63-tile-drainage-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Water desk publishes per-field drainage facts (pore space, ponding, tile, effective mm/day, retention, outlet, trafficability), lists drainage records and assets, and its quick actions reach install, repair and outlet control, but the install design inputs are ignored by the engine, there is no waterlogging word, repair queue, inspection clock, blowout probability or season payoff.

## What the prompt asks for

- **See the water:** waterlogging, outlet state, blowouts, asset condition and inspections in one place.
- **Install with judgment:** tile spacing, depth and coefficient within bounds, with the cost and expected trafficability gain.
- **Control the outlet:** retain water when the crop needs it, release it when the field needs to work.
- **Recover fast:** notice a blowout, repair it, and know the cost beforehand.
- **Maintain the edges:** ditches, culverts, lanes and entrances inspected and repaired before they block work.
- **Count the payoff:** workable days, yield, maintenance cash and NAV across tiled versus neglected fields.
- Screens: drainage card, Water-ops panel, repair queue, infrastructure list, suggestion cards, journal and inbox.
- Never hide the blowout state, the outlet mode, or a repair that is queued but not done.
- Estimates are labelled until the next weather tick settles them; a missing soil-water value is "not published", never dry.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Per-field drainage status in one card | partial | partial | partial | Table `water-desk.tsx:1770-1900`; records and assets `:1909-1975`; `get_drainage_status` `infrastructure.ts:955-1044`; trace grouping `decision-trace.ts:66-70` |
| Waterlogging band with a word | no | no | no | WFPS and ponding only, with an explicit "Waterlogging band: Not published" note (`water-desk.tsx:1852-1861`, `:1901-1906`) |
| Outlet state and retention | yes | partial | partial | Outlet and retention columns (`water-desk.tsx:1872-1886`); retention basis is a title tooltip only; `manage_water_ops` outlet/block/unblock (`water-operations.ts:281-345`) |
| Blowout state visible | yes | partial | partial | Badge on the field row and record (`water-desk.tsx:1846-1850`, `:1923-1927`); alert `observe-alerts.ts:1242-1250` |
| Blowout probability and next inspection | no | partial | no | Computed in `get_drainage_status`/`get_drainage_risk` (`infrastructure.ts:1014-1015`; `observability.ts:2455-2530`) but not projected to the desk; `lastTileInspectionDay` exists in `tile-drainage.ts:64-66` |
| Tile design inputs validated against bounds | no | partial | no | The engine has bounds and validation (`tile-drainage.ts:84-131`) but `install_tile` ignores spacing/depth/coefficient (`field-work.ts:1423-1431`) |
| Install preview: cost, capacity, expected gain, frozen ground | partial | partial | no | Generic dialog only; the engine checks frozen ground (`field-work.ts:1413-1419`) and cash (`:1450-1460`) and returns `ignoredArgs` |
| Repair with cost shown beforehand | partial | partial | no | `repair_tile` posts an engine cost (`infrastructure.ts:1047-1120`) but the dialog summary has no drainage lines (`action-summary.ts:449-489`) |
| Repair queue with duplicates impossible | no | no | no | No queue surface; repairs are one alert plus a quick action (`water-desk.tsx:2216-2236`) |
| Storm-queued versus completed repair | no | no | partial | Work orders are generic (`work-orders-desk.tsx`); the desk does not separate them |
| Infrastructure list with condition and blocked work | yes | partial | no | Assets `water-desk.tsx:1932-1973`; Infrastructure watch with repair buttons `:1979-2040` |
| Season payoff: workable days, yield, repair cash, NAV | no | no | no | No drainage section in `season-recap.tsx:105-195` |
| Receipt with ft, coefficient, cost, reopen date | partial | partial | partial | Generic receipt (`action-dialog.tsx:883-981`); no reopen date or queued label |
| Estimates versus settled drainage change | no | no | no | The gain estimate is not shown at all |

Legend: yes = a named dashboard surface fully covers it; partial = a named piece covers part of it; no = nothing in the dashboard covers it.

## Gaps

- The Drainage card is a wide table of raw engine keys (`water-desk.tsx:1776-1803`), not a per-field card with a waterlogging word, the next inspection and one enabling verb.
- The waterlogging band is honestly absent (`water-desk.tsx:1901-1906`); pore space and pond depth are the only proxies and neither is named as wetness.
- `outletSetDay`, `blowoutProbability`, `lastTileInspectionDay` and days-unworkable are never projected, though the tools compute them (`infrastructure.ts:1005-1015`, `observability.ts:2470-2520`).
- No repair queue: a blowout is one alert and one quick-action button; the repair cost is not shown before the dialog opens.
- The install dialog is the generic form; design inputs are accepted by the schema but ignored by the handler (`field-work.ts:1423-1431`), so the player's judgment is discarded without a visible note.
- No frozen-ground state or next install window on the card; the refusal appears only after Review.
- The table is `overflow-auto` (`water-desk.tsx:1774`), so at 360 px it scrolls horizontally instead of stacking.
- Retention is a percentage with the basis hidden in a `title` (`water-desk.tsx:1876-1878`), which is unreachable on touch and to some screen readers.
- The outlet chip does not explain the consequence of each mode; only the tool description does (`water-operations.ts:94`).
- No suggestion card for an expiring inspection, a blocked outlet or an unrepaired blowout (`suggestions.ts` has no drainage entry).
- No payoff view separating install capital from repair cash; `season-recap.tsx` has no drainage section.

## Proposed UX

- **Drainage desk section on the Water desk:** a season strip (fields tiled 2 of 4, blowouts open, assets due, days unworkable this week) above a list of per-field drainage cards.
- **Field drainage card:** field name, wetness word with pore space and ponded mm, days unworkable, outlet chip with its one-line consequence, blowout badge, tile condition, next inspection, and one primary verb chosen by state - Install, Repair, Set outlet or Inspect.
- **Water-ops panel:** three modes (outlet level, blocked, unblocked) with the current retention, the soil-water readout and its set day; a change is instantly reversible.
- **Install dialog:** field picker, bounded steppers for spacing (m), depth (m) and coefficient (mm/day) with their ranges from `TILE_DESIGN_BOUNDS`, expected drainage gain labelled an estimate, cost, cash after and the frozen-ground check; when the engine ignores a design input, say so on the control.
- **Repair queue:** one row per blowout or failed asset with field, engine cost and a repair button; a queued work order reads "queued for day X", never "repaired".
- **Infrastructure list:** kind, condition, last inspection and the field work it blocks; the watch list keeps its repair buttons (`water-desk.tsx:1979-2040`).
- **Payoff view at season end:** workable days, yield, repair cash and capital value per field, tiled versus untouched.
- **Primary flow:** map -> Water desk -> field card -> read wetness and outlet -> Install (bounds, cost, frozen check) -> preview -> confirm -> tile appears -> storm -> blowout badge -> repair queue -> repair with cost -> outlet set -> season payoff.
- **Empty state:** "No drainage records. Install tile or register an asset to begin." with the Install verb inline.

## Data and server needs

- Project `outletSetDay`, `blowoutProbability`, `lastTileInspectionDay`, `daysUnworkable`, pond depth and the retention basis into the field observation (today `observe-views.ts:3630-3649` carries the rest).
- Type the drainage readouts in `protocol.ts` instead of re-reading a generic record in the component.
- Return the blowout repair cost and the install cost from a preview path so the dialog can show them before commitment.
- Honour `spacingM`, `depthM` and `drainageCoefficientMmPerDay` in `install_tile` (`field-work.ts:1423-1431`) or explicitly reject them rather than echoing `ignoredArgs`.
- Project a next-inspection due day from the asset and tile inspection clocks (`tile-drainage.ts:64-66`).
- Project season aggregates (workable days, yield, repair cash, capital value) from engine scoring; they are not inferable in the UI.
- Keep hidden storm draws and future blowout outcomes out of the UI; show the published probability with its basis instead.

## Accessibility

- Keyboard path: map -> Water desk -> field row -> card -> dialog -> confirm; focus is trapped and restored by the action dialog (`action-dialog.tsx:137`, `:225-228`).
- No colour-only state: wetness, outlet and blowout each carry a word and an icon (`water-desk.tsx:1846-1850`, `:1882-1886`).
- Units everywhere: ft/m, mm/day, %, $ and days, with metric conversions beside imperial where the prompt asks.
- The drainage table already has `scope` headers (`water-desk.tsx:1777-1803`); a card list needs the same semantics and a text summary.
- Retention basis must be visible text, not a `title` (`water-desk.tsx:1876-1878`).
- Reduced motion stops the water-level animation; final values appear.
- 8th-grade copy; tile, outlet, blowout, coefficient and controlled drainage explained on first use - three are already in the glossary (`glossary.ts:495-545`).
- At 360 px the install dialog stacks spacing, depth and coefficient as full-width rows with their ranges, no horizontal scroll, and Confirm is a 44 px sticky target.
- Axe serious/critical clean on the drainage section and the install dialog; the blowout badge's accessible name reads "blowout - drainage throttled", matching the visible badge.

## Player mental model and learnability

- **Prerequisites:** water makes soil soft, drains carry water away, fields can be too wet to work, and repairs cost money.
- **Likely misconception:** tile means the field is always dry. The card must show that outlet state and blowouts change drainage and that a storm can undo it.
- **First success:** a soggy field that reopens a day earlier after the install.
- **Teaching order:** read the water, install, control the outlet, recover from a blowout, maintain the edges.
- **Safe practice:** practice mode with one field; an install is previewed with cost and bounds, and an outlet change is instantly reversible.

## Usability risks

- **The field is assumed drained when the outlet is blocked** - prevention: the outlet chip is always on the card and the soil-water readout reflects it (`water-desk.tsx:1882-1886`); recovery: unblock in one action.
- **A blowout repair is trusted but the order is unbound** - prevention: the repair queue shows queued versus repaired and the throttled state stays visible; recovery: a direct `repair_tile` action with the cost.
- **Trust risk - install cost is read as final** - prevention: the dialog shows spacing, depth, coefficient and total cost together, and says when a design input is ignored; recovery: the ledger line links to the design.
- **Capital is confused with maintenance** - prevention: the payoff view separates install capital from repair cash; recovery: NAV shows the asset value.
- **A disabled Install with no visible reason** - prevention: frozen ground, cash or a pending inspection writes the reason with the blocking number on the control; recovery: the dialog shows the next install window or a smaller design.
- **A missing soil-water readout is read as dry** - prevention: "soil water not published" with the last value and its date; recovery: the next weather tick refresh.

## Emotional experience and pacing

- **Before:** mild frustration - the field is wet and the clock is running.
- **During:** purposeful engineering - choosing a design, setting an outlet, watching the water fall.
- **After:** satisfaction when the field works sooner; vigilance after a storm.
- **Peak and ending:** the peak is a field reopened early because of your design; the ending is the season payoff showing what drainage bought. Remove the bottomless-money-pit feeling: every repair has a reason and a receipt.

## Juice and feedback moments

- **Field reopens** (level 2): the water band drops into workable and the unworkable-days counter stops; reduced motion: static states; sound: none.
- **Outlet set** (level 1): the mode chip changes with its one-line consequence; reduced motion: static chip; sound: none.
- **Blowout repaired** (level 2): the badge clears and the drainage chip returns to active; reduced motion: static badge; sound: a short water gurgle, opt-in.
- **Season payoff** (level 3): workable days and repair cash settle side by side; reduced motion: final table; sound: none.

## Open questions

- Should controlled drainage be taught with a visible crop-benefit line, or only as water level?
- How much of the infrastructure list belongs here versus a general farm-maintenance desk?
- Is the blowout the right first failure to teach, or should a blocked outlet come first?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Outlet mode and blowout state are always visible on the field card.
- [ ] Tile design inputs are validated against bounds with the range shown.
- [ ] Install and repair show cost before posting and reconcile to the ledger after.
- [ ] A storm-queued repair is distinguishable from a completed repair.
- [ ] The payoff view separates capital, maintenance and workable days.
- [ ] Spacing, depth and coefficient are bounded steppers with their ranges and units shown, and the field is a picker.
- [ ] Expected drainage gain is labelled an estimate until the next weather tick settles it.
- [ ] The install/repair receipt - ft, coefficient, cost, reopen date - stays in the dialog until dismissed.
- [ ] A missing soil-water value shows "not published", never a dry reading.
- [ ] At 360 px the install dialog has no horizontal overflow, and axe reports no serious or critical violation.

## Core dependencies (out of scope)

- Tile drainage, controlled-drainage retention and blowout probability are engine models (`tile-drainage.ts:180-203`, `:513-555`).
- Soil water, trafficability and work windows are engine rules shared with other systems.
- Infrastructure failure draws, repair costs and inspection cadence are engine/Night authority (`infrastructure.ts:1047-1120`).
- Capital value and maintenance accounting are engine scoring truth.
- Honouring the design inputs at install is engine work; until it lands the UI must say which inputs are ignored.
