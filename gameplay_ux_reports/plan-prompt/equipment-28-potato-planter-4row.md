# Potato planter (4-row) - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/equipment-28-potato-planter-4row.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - the planter is a real catalog machine with buy, lease, attach, calibrate, plant, service, repair, lay-up and sale tools behind the Equipment desk, but Guided Farm has no planter shop card, no delivery-versus-potato-window tracker, no calibration due state or population-error preview, no planting pass card with seed hopper and stand, and no numeric journal, so the specialist-machine story is still mostly a schema form.

## What the prompt asks for

- A complete machine: buy or lease, attach, calibrate, plant, maintain, store for winter, keep or sell.
- Planning 28 days ahead so the planter arrives before the potato planting window.
- Concrete seed, nitrogen and soil numbers before a field is committed.
- A late, cold, crusted or miscalibrated planting that produces a visible, explainable stand and quality result, never a silent one.
- The real trade-off between an expensive specialist machine and hiring the work done.
- A shop card with a 4-row badge, 3 m width, potato-only chip, 150 hp, 3 ac/h, three labelled prices and a 28-day delivery pill.
- A delivery tracker with an amber warning when arrival falls after the potato window.
- A machine detail panel with condition, hours, service due, calibration meter, attachment, operator, last field and next best action.
- A planting dialog with field soil/seedbed/stone/frost summary, seed and N requirement, expected population, pass time and cost preview, gated on valid seed, tractor and operator.
- A live pass card (acres, seed hopper, stand estimate, stop at the last boundary) and a journal entry with an expandable numbers block.
- Specific non-destructive refusals, a calibration-lapse banner with stand-loss estimate, a 200 lb/ac N recommendation, and no hidden germination fudge in the stand.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Planter shop card with price triad, 28-day pill, potato scope, 150 hp, 3 ac/h | no | no | no | `shop-dialog.tsx:124-133` renders one "Buy machinery" button; catalog figures live in `equipment.json:837-862` |
| Buy / lease with arrival date | partial | partial | no | `buy_machine` (`machinery.ts:848`), `lease_machine` (`machinery.ts:1689`) as generic forms; `MachineView.leadTimeDays/availableDay` (`protocol.ts:1037-1039`) |
| Order-late warning against the potato window | partial | partial | no | server refusal `LEAD_TIME_AFTER_PLANTING_WINDOW` (`machinery.ts:519-553`); no pre-order warning; refusal reaches the UI through `OutcomeBanner` (`outcome-banner.tsx:206-229`) |
| Attach planter and check tractor power | partial | partial | no | `configure_machine` (`machinery-configure.ts:37`); machine picker from `entity-options.ts:53`; power check `equipment-desk.tsx:809-848` |
| Operator assignment and crew hours | partial | partial | no | `operator` is a free-text extra input on the plant form (`action-catalog.ts:51`); no operator panel |
| Calibration status, due/overdue, population error | partial | partial | no | `calibrate_equipment` (`machinery-logistics.ts:115`); calibration table `equipment-desk.tsx:979-1039` via `machine-dossier.ts:730` shows only last day and days since |
| Seed requirement before planting | partial | partial | no | `seed_units` suggested from acres × seed rate (`action-catalog.ts:1317-1365`); potato 2,200 lb/ac (`potato.json:33-38`) |
| Nitrogen recommendation | no | no | no | no N line in the plant form; nutrients are a separate `fertilise_field` tool |
| Plant with live pass, hopper, stand | partial | partial | no | plant action (`action-catalog.ts:44-52`); work orders in `equipment-desk.tsx:1145-1191`; no pass card |
| Journal numeric block | no | partial | no | `journal-panel.tsx` shows code and lines; numeric previews only in `action-dialog.tsx:264-299` |
| Service / repair / lay-up / sell / auction | partial | partial | no | `machinery.ts:1477,1620`, `machinery-repair.ts:55`, `machinery-auction.ts:30`; workshop buttons `equipment-desk.tsx:1266-1330` |
| AI trace of order → deliver → attach → calibrate → plant | partial | n/a | partial | `DecisionTracePanel` (`decision-trace-panel.tsx:163`) groups tool calls and rejected calls; no planter economics |
| Suggest ordering the planter ahead of the window | no | no | no | `suggestions.ts:115-140` covers harvest and plant only; no equipment-lead suggestion |

Legend: yes = the surface supports the step today; partial = data or a generic tool form exists but the player-facing step is missing; no = not supported.

## Gaps

- **No planter identity in the shop.** `shop-dialog.tsx:124-133` is one button, and `equipmentId` is a free-text field because `entity-options.ts:30-62` maps machines but never the equipment catalog; a student must already know the id `potato_planter_4row`.
- **No delivery tracker against the potato window.** The Equipment desk renders a Delivery section from `availableDay` (`equipment-desk.tsx:901-931`) but nothing compares it to the potato planting window in `potato.json:12-31`; the amber "arrives after the window" moment only exists as a server refusal after the order is attempted.
- **Calibration is a stamp table, not a state.** `calibrationBoard` (`machine-dossier.ts:730-760`) has no interval, due day, overdue tone or population-error estimate, so the amber "calibration overdue" banner and one-click Calibrate cannot be built from what is shown.
- **No planter-specific planting dialog.** The plant action (`action-catalog.ts:44-52`) offers every field (`targetsFor` does not filter by the selected machine's potato scope), shows no seedbed, soil temperature, stone class or frost summary, and has no N recommendation.
- **No pass feedback.** There is no live acres/hopper/stand card and no pause/stop at the last boundary; the work order appears only as a booking row after submission.
- **Journal cannot reconcile.** The journal entry carries a code and a sentence, not seed used, acres, population %, fuel, hours, condition and cash deltas with units.
- **No next-best-action line.** `machinePlan` (`machine-plan.ts:42-112`) produces warnings and a next step, but only inside the guided Machine care wizard (`machine-care-wizard.tsx:12`), not on the selected machine.
- **Potato-specific lay-up card absent.** Winter lay-up exists as a workshop tool, with no $85/shed/protected-from-frost presentation.

## Proposed UX

- **Shop → Equipment catalog.** Replace the single button with a searchable card grid fed by a catalog projection. The planter card shows the 4-row badge, 3 m width, a "Potato only" chip, 150 hp, 3 ac/h, three separately labelled rows (Buy $26,000 / Resale value $13,650 / Lease $585 per month), a "28-day delivery" pill, and two actions: "What can it plant?" (expands to potatoes only) and "Compare with hire".
- **Compare sheet.** Own vs lease vs hire side by side for the entered acres: purchase cash and residual, lease per month, custom planting quote from the contractor market (`get_contractor_market`, `machinery.ts:1957`), and a plain sentence for the smallest potato acreage where hiring wins.
- **Order dialog.** Cash or dealer financing, a timeline preview ("Order today → arrives day N → potato window day A-B"), and an inline amber row when the arrival is late, with "Hire the planting" and "Plan next window" as buttons. The receipt repeats the chosen price, cash down and arrival day; the 7-day used path is labelled separately.
- **Delivery tracker.** A Holdings card per ordered machine: ordered day → arrives day → "ready to plant" countdown, reusing the `rollingWindow` facts (`machine-dossier.ts:1247-1272`) but keyed to the crop window, with a warm amber warning state.
- **Machine dossier.** Keep the existing dossier card (`equipment-desk.tsx:758-1263`) and add a calibration meter with OK / due / overdue, the population-error estimate, the mounted planter, current operator, last field, and a "Next best action" line promoted from `machine-plan.ts:103-110`.
- **Planting wizard.** Step 1: potato fields only, with acres, soil temperature, seedbed status, stone class and frost risk from the projected field facts plus `fieldConditions` (`machine-dossier.ts:1147`). Step 2: seed (acres × 2,200 lb/ac) and N recommendation (200 lb/ac) with "Buy seed" and "Buy nitrogen" shortcuts, never an auto-purchase. Step 3: planter, tractor and operator with auto-bind suggestions and override. Step 4: preview of population, pass time and cost with the Review ticket (`action-dialog.tsx:133-151`), Confirm disabled until seed, tractor and operator are valid.
- **Pass card.** Acres progress, seed hopper remaining, estimated stand with its source, weather/wear multiplier, and Pause/Stop that stops at the last completed boundary; it survives refresh by reading the work order.
- **Journal.** One plain sentence plus a "Numbers" disclosure: seed used, acres, population %, fuel litres, engine hours, condition change, cash change, each with units and tabular figures.
- **Winter lay-up card.** Cost, shed, hours, and a "protected from frost" badge after the lay-up tool settles.
- **Mode and autonomy label.** Guided Farm shows `Human` for a dispatched pass, `Human` in the plan queue, `AI` in a cockpit replay, and `Practice, unranked` in a sandbox run.

## Data and server needs

- Project the equipment catalog (id, name, kind, tier, width, speed, acres/hour, power requirement, crop scope, new/used/lease prices, lead time, provenance) into `TurnContext` or a shop desk; today only `MachineView` is projected (`protocol.ts:1018-1053`) and `equipmentId` stays free text.
- Expose the calibration interval and a due/overdue verdict, plus the population-error estimate, in `MachineView` or a new machinery desk projection; `MachineCalibrationView` (`protocol.ts:1055-1058`) currently carries only kind and last day.
- Surface work-order progress, seed hopper and stand estimate from engine observations so the pass card can be honest about settled versus estimated values.
- Surface the potato planting window and the arrival day together so the amber warning is client-side, not only a refusal; `LEAD_TIME_AFTER_PLANTING_WINDOW` already returns `finalPlantingDay`, `availableDay` and `window` (`machinery.ts:541-553`).
- Keep previews: `plant_field` and `buy_machine` are in dry-run domains (`registry.ts:218-230`) and `manager.preview` returns details (`manager.ts:698-760`).
- Filter the field picker by the selected machine's `crop_scope`; this needs `crop_scope`/capability in the machine projection.
- Keep `redactSeeds` and never leak hidden weather or seed values into the planter preview.

## Accessibility

- `ActionDialog` already traps focus and restores it on close; the planting wizard must keep that trap, support Enter to advance, and announce the step change.
- Calibration meter and seed hopper as labelled `meter` elements with `aria-valuetext` that includes value and unit, plus a text status (OK / due / overdue), never colour alone.
- Numbers use tabular figures with explicit units (ac, lb, L, h, %), and the journal numbers block is a real table with a caption.
- `fb-rise` honours `prefers-reduced-motion` in `global.css`; the pass progress bar must update discretely under that setting.
- Price rows are labelled in text, and the compare sheet keeps a header row so screen readers do not read three dollars as one figure.

## Player mental model and learnability

- **Prerequisites:** a potato field or contract, the idea that a planter needs a tractor and seed, and the ability to read Holdings and the Equipment desk.
- **Likely misconception:** ordering when the window opens is early enough. The 28-day lead means ordering roughly a month before the potato window; the delivery tracker and the amber warning must state the arithmetic, not just the refusal.
- **First success:** order in time, attach to a 150 hp tractor, calibrate, plant one field, and read the journal numbers against the field.
- **Teaching order:** order timing, attach and configure, calibration, seed and N needs, the planting dialog, the journal, then service and winter lay-up.
- **Safe practice:** refusals change nothing (cash, seed and field stay put), and the mud/frost "force pass" choice is explicit with its wear multiplier before anything runs.

## Usability risks

- **Reading the three price figures as one number** - prevention: Buy, Resale value and Lease per month sit on separate labelled rows and never share a label; recovery: the compare sheet places own, lease and hire side by side with the acres they assume.
- **Planting with an overdue calibration** - prevention: the amber calibration banner carries the estimated stand loss and a one-click Calibrate; recovery: the journal reports the population error after the pass.
- **Planting after the window** - prevention: the delivery tracker turns amber when arrival falls after the window; recovery: hire the planting or plan the next window, both linked from the warning.
- **Trusting a stand percentage that hides a germination fudge** - prevention: the stand equals planted population minus named losses and shows its source; recovery: the journal breaks the losses out.

## Emotional experience and pacing

- **Before:** anticipation plus planning pressure - the order has to happen before the window, not when it opens.
- **During:** precise setup (attach, calibrate, seed, N) and an absorbed pass.
- **After:** satisfaction reading a clean journal entry, or an honest explanation when the stand is short.
- **Peak and ending:** the planter arriving and the first pass are the peak; the journal review is the ending. Remove the confusion of numbers that do not reconcile.

## Juice and feedback moments

- **Delivery arrives** (level 2): the tracker flips from countdown to "ready to plant" with a single pulse; reduced motion: instant swap; sound: soft chime, opt-in.
- **Planting pass** (level 2): acres fill and the hopper drains in discrete steps; reduced motion: stepped text updates; sound: planter rhythm, opt-in.
- **Calibration meter** (level 1): OK / due / overdue with the population-error line; reduced motion: same; sound: none.
- **Journal entry** (level 2): delta chips settle (`Population 96%`, `-220 lb seed`, `-$310`); reduced motion: final chips; sound: none.

## Open questions

- Does the 28-day lead teach planning, or does it frustrate students who did not know the window is month-based?
- Is the calibration meter understandable as a cause of population error without a lesson?
- For a small potato acreage, when should the game recommend hiring instead of owning?

## Acceptance criteria

- [ ] A student can order, receive, attach, calibrate and plant a potato field without reading JSON or a tool name.
- [ ] The three price figures are labelled distinctly and never appear as interchangeable aliases.
- [ ] The 28-day lead is shown before ordering and the arrival date is visible afterwards.
- [ ] Potato-only scope is enforced and explained; a corn or beet field cannot be planted.
- [ ] Seed at 2,200 lb/ac and the 200 lb/ac N recommendation are shown before planting.
- [ ] Calibration status and its population-error consequence are visible before and after a pass.
- [ ] Weather, condition, service hours and fuel each visibly affect the pass and its cost.
- [ ] A refused planting changes nothing and offers a next action.
- [ ] Service, repair, lay-up, sale and auction are reachable from the machine detail and settle once.
- [ ] The journal entry can be inspected and matches Holdings and Finance.
- [ ] The AI cockpit can replay the same sequence and show where the plan succeeded or was refused.

## Core dependencies (out of scope)

- Exact potato emergence and stand modelling (soil temperature, crusting, frost) lives in the engine; the UI can only present what the engine exposes.
- Published order rate versus condition-scaled actual rate can differ because condition scaling happens in the scheduler; the UI must label estimates as estimates until the pass settles.
- Custom-hire availability for potato planting is a catalog/contractor question; the frontend can only offer what exists.

## Progress (2026-12-13)

- **Ledger:** Partially supported · in-progress (`LEDGER.json`).
- **Delivered since the report** (relevant wave highlights, `_rerun/partials/partial_plan_of_attack-08-equipment-fleet.md`):
  - dealer browser/compare
  - machine identity page
  - calibration state
- **Still open** (this report's own Gaps):
  - **No planter identity in the shop.** `shop-dialog.tsx:124-133` is one button, and `equipmentId` is a free-text field because `entity-options.ts:30-62` maps machines but never the equipment catalog; a student must already know the id `potato_planter_4row`. - still open
  - **No delivery tracker against the potato window.** The Equipment desk renders a Delivery section from `availableDay` (`equipment-desk.tsx:901-931`) but nothing compares it to the potato planting window in `potato.json:12-31`; the amber "arrives after the window" moment only exists as a server refusal after the order is attempted. - _likely addressed - verify_ (wave: "dealer browser/compare")
  - **Calibration is a stamp table, not a state.** `calibrationBoard` (`machine-dossier.ts:730-760`) has no interval, due day, overdue tone or population-error estimate, so the amber "calibration overdue" banner and one-click Calibrate cannot be built from what is shown. - _likely addressed - verify_ (wave: "calibration state")
  - **No planter-specific planting dialog.** The plant action (`action-catalog.ts:44-52`) offers every field (`targetsFor` does not filter by the selected machine's potato scope), shows no seedbed, soil temperature, stone class or frost summary, and has no N recommendation. - still open
  - **No pass feedback.** There is no live acres/hopper/stand card and no pause/stop at the last boundary; the work order appears only as a booking row after submission. - still open
  - **Journal cannot reconcile.** The journal entry carries a code and a sentence, not seed used, acres, population %, fuel, hours, condition and cash deltas with units. - still open
  - **No next-best-action line.** `machinePlan` (`machine-plan.ts:42-112`) produces warnings and a next step, but only inside the guided Machine care wizard (`machine-care-wizard.tsx:12`), not on the selected machine. - still open
  - **Potato-specific lay-up card absent.** Winter lay-up exists as a workshop tool, with no $85/shed/protected-from-frost presentation. - still open
- **Verification:** 2026-12-13 wave audit; not spot-checked in source.
