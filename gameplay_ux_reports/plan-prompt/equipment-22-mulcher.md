# Mulcher - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/equipment-22-mulcher.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - cover termination is reachable through the generic "Terminate a crop" action and the cover-mix row already publishes biomass, the termination window, the service credit and the next tool, but there is no `mulch` verb anywhere in the dashboard, no N/residue/establishment preview or receipt, and the order bonus is only mentioned after the fact in an inbox alert.

## What the prompt asks for

- Cover-crop termination as a meaningful timing decision: when to terminate, biomass N on the table, residue left.
- The order effect taught: mulch before tillage earns the establishment leg; mulch after the window does not.
- `mulch` and `terminate_cover` presented as distinct operations with distinct results.
- Mulcher wear, service, breakdown, repair and lay-up on one asset page, and calibration shown only where the engine consumes it.
- A Guided "Terminate cover" card, a Cover Termination Planner (biomass N and residue preview), a mulch-order tip and a next-crop benefit card.
- Manual: mulcher in the roster; `mulch` and `terminate_cover` forms; calibration, repair, lay-up, cover panel.
- AI cockpit: a termination job view with the model's timing, biomass N booked, residue and the following crop's establishment bonus.
- Before-commit preview: biomass N, residue, establishment bonus or its absence, fuel, hours, cost, trafficability.
- After-commit feedback: cover ends, N credit in the nutrient panel, residue rises, next planting card shows the bonus.
- Honest wrong-order message ("No establishment bonus - residue came too late") and an immature-cover warning with a wait option.
- Failure recovery: underpowered tractor, untrafficable field, missing operator, grounded mulcher, immature cover, retry without double termination/N/fuel.
- Accessibility: operable toggle and picker, N and residue as number plus bar (never colour alone), reduced motion, units, a cover text summary, 360 px stacking, 44 px targets, axe clean, distinct announced verbs.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Mulcher purchasable with price, width, power, lead | partial | partial | no | Catalog row 75 hp, 4.6 m, 8 ac/h (`equipment.json:582-608`); dealer list and buy buttons (`shop-dialog.tsx:245-311,400-423`) |
| Attach mulcher to a 75 hp tractor | partial | partial | no | Implement section and configure action (`equipment-desk.tsx:2060-2140`); power check lives in the engine pairing |
| `mulch` operation offered anywhere | no | no | no | No mulch entry in `action-catalog.ts`; the operation exists only engine-side (`crop-operations.ts:2092-2148`) |
| `terminate_cover` reachable by the player | partial | partial | no | Generic "Terminate a crop" over `terminate_crop` (`action-catalog.ts:270-277`) books a `terminate_cover` order (`registry-work-orders.ts:2473-2485`) |
| Cover panel with biomass, window, next tool | yes | partial | no | Cover-mix rows with kg/ha biomass, service credit and termination window (`field-pass-planner.tsx:173-199,246-256`; `field-ops-plan.ts:189-217`) |
| N credit preview before committing | no | no | no | Termination banks N through the nutrient flux (`crop-operations.ts:1440-1470`); no UI reads it |
| Residue preview | no | no | no | Termination raises residue (`crop-operations.ts:1485-1496`); the UI shows only standing residue (`crop-desk.tsx:1284-1286`) |
| Establishment bonus preview and order tip | no | no | no | Engine order leg (`crop-completion.ts:965-998`; `yield.ts:494-529`); only a post-hoc inbox alert mentions it (`observe-alerts.ts:1211-1233`) |
| Establishment credit visible after settlement | partial | no | no | Stand card prints the persisted credit (`field-stand-card.tsx:542-560`) |
| Mulch vs terminate as distinct verbs | partial | no | no | One label, "Terminate a crop" (`action-catalog.ts:270-277`); no mulch verb to contrast it with |
| Mulcher asset page: condition, hours, service, calibration | partial | partial | no | Dossier metrics and calibration board (`equipment-desk.tsx:1410-1480,1662-1730`; `machine-dossier.ts:450,795-873`) |
| Repair, winter lay-up, auction | partial | partial | no | Repair and resume section, cold watch with `lay_up_machine` (`equipment-desk.tsx:405-410,1082-1240,1755-1830`) |
| Termination log | no | no | no | Work orders grouped by engine status only (`work-orders-desk.tsx:90-140`) |
| Retry guard (no double credit/fuel) | partial | no | no | The engine settles once per order and watermarks the cover credit (`crop-operations.ts:1471-1530`); no UI retry state |
| AI termination job view | no | no | no | Generic decision trace only (`decision-trace-panel.tsx:163-230`) |

Legend: yes = the mode exposes the task end to end; partial = an action or readout exists but the information, preview or recovery is incomplete; no = absent from that mode.

## Gaps

- No mulch verb. The catalog has no entry that books `operation: 'mulch'`, so the mulcher's residue work cannot be ordered from the dashboard at all, only from the raw tool form in Manual.
- Termination is a generic crop action. The label and description ("End a stand early", `action-catalog.ts:270-277`) say nothing about cover crops, N credit or the mulcher; the machine is not chosen on the form and is auto-bound by the scheduler (`registry-work-order-zones.ts:269-330`).
- No N or residue preview. The engine already computes biomass fraction, the nitrogen credit and the residue addition at settlement (`crop-operations.ts:1440-1496`), but the preview is the generic dry run (`action-dialog.tsx:427-530`).
- The order bonus is invisible at decision time. `mulchBeforeTill` is derived from persisted `lastMulchDay`/`lastTillageDay` (`crop-completion.ts:965-998`), and the only player-facing mention is an inbox sentence after the fact (`observe-alerts.ts:1219-1233`).
- No mulch-order tip card and no plan-order shortcut; the plan tray lists chores but does not know their order semantics (`plan-tray.tsx:22-127`).
- The cover row is buried in the crop desk's "Stone and weed pass planner" card (`crop-desk.tsx:2042`), next to stone and weed rows, rather than on a cover/termination surface.
- No immature-cover warning. Biomass is shown but nothing compares it with the N it would bank, and nothing offers "wait" beside "terminate".
- Calibration is only a generic row with a consequence sentence (`machine-dossier.ts:450`); there is no mulcher-specific note on what the overdue debit costs the residue mat beyond that line.
- No termination receipt. The settled N credit, residue and whether the bonus was earned are not kept anywhere the player can re-read.
- No AI view of timing choice, N booked or downstream bonus.

## Proposed UX

- **Terminate cover card** (Guided, field-scoped, only while a cover stand is mature): a cover glyph, "Cover: 82% biomass - terminate before planting", the N estimate in kg/ha and lb/ac, a residue chip and one primary verb `Plan termination`; a secondary `Wait`.
- **Cover Termination Planner sheet** (one sheet, three layers):
  - Header: field name, cover species, biomass meter, days to planting, trafficability with its reason.
  - Operation toggle as the first control: `Terminate cover` and `Mulch residue`, each with a one-line outcome ("ends the cover and banks N" vs "chops residue, keeps the cover"). The toggle drives which preview lines appear.
  - Mulcher row: owned unit, condition, attached tractor with hp check; `Attach` inline if unbound.
  - Preview block: operation, acres, biomass N credit (labelled estimate), residue cover after, establishment bonus `+2.5%` or "No establishment bonus - residue came too late" with the order reason, litres, hours and dollars in one block.
- **Order tip strip** above the preview when tillage is planned after the cover: "Mulch before tillage earns the +2.5% establishment leg" with a `Put mulch first` button that reorders the plan entries.
- **Immature-cover state**: "Biomass still building - terminating now banks about 8 kg N/ha" with `Wait 5 days` and `Terminate anyway`; the low estimate is attached to the button, not discovered later.
- **Deal wording**: every estimate carries "est." and the settled receipt carries none; the N bar and the residue bar are simple, labelled and never colour-only.
- **Receipt stage**: seal, settled operation, acres, N booked, residue after, bonus earned yes/no with the reason, litres, hours and cost; `Plan planting` and `Done`.
- **Mulcher asset section** (machinery desk, selected mulcher): condition ring, hours, service due, calibration row with its consequence, attached tractor, repair and lay-up; a line "No live settings - the mulcher only chops residue" when the engine exposes no depth control.
- **Termination log**: one row per termination in Records: field, day, operation, biomass N, residue, bonus earned and the following crop.
- Primary flow: cover matures -> Terminate card -> planner -> operation toggle -> preview with order tip -> confirm -> receipt -> planting card.

## Data and server needs

- Project into `TurnContext.fields` the cover's biomass fraction (the row already carries `forageKgHa` and stage, `observe-views.ts:3467-3480`), the estimated N credit and residue after termination, the termination window and the trafficability reason.
- Add a typed termination preview payload (operation, acres, N estimate, residue, establishment bonus or missed reason, litres, hours, cost) so the dialog prints a deal block instead of the generic dry run.
- Expose the persisted `lastMulchDay`, `lastTillageDay` and `establishmentBonusPct` on the field projection so the order verdict is computed from state, not guessed.
- Add a catalog action for `mulch` with `fixedArgs: { operation: 'mulch' }`, machine and operator inputs, and a matching `terminate` entry that names the mulcher and the cover.
- Project the mulcher calibration debit (overdue flag and disclosed loss) into the machine view beside the existing calibration stamps.
- Project a termination-history slice (field, day, operation, N, residue, bonus) for the log.
- For the AI cockpit, tag termination steps in the decision trace with the timing choice, N booked and the downstream establishment outcome.

## Accessibility

- The operation toggle is a real radio group with visible labels `Terminate cover` and `Mulch residue`; the accessible name matches the visible text.
- N and residue use a number plus a labelled bar and a text summary ("about 34 kg N/ha, residue 2.1 t/ha"), never colour alone.
- The planner is fully keyboard operable: toggle, field picker, mulcher row, preview, primary action in DOM order; Escape closes with a discard guard and returns focus to the cover card.
- Reduced motion collapses the residue/cover animation to the instant final state; the N count-up ends on the settled value and can be skipped.
- Units are always shown (ac, kg N/ha, lb/ac, %, t/ha, h, L, hp, m); money uses separators.
- At 360 px the toggle, picker and preview lines stack without horizontal overflow, targets are 44 px, and axe is clean with the planner open.
- The cover panel has a plain-text summary for screen readers, and the two operations are announced as distinct verbs.

## Player mental model and learnability

- **Prerequisites:** the student has a cover crop growing and knows it will be ended before the next cash crop.
- **Likely misconception:** mulch and terminate are the same action, or the order does not matter. `mulch` manages residue and keeps the cover; `terminate_cover` ends it and banks N, and mulching before tillage earns the establishment leg.
- **First success:** terminate a mature cover with the guided timing and watch the N credit and residue land on the field.
- **Teaching order:** cover maturity -> the two operations -> the N and residue preview -> order with tillage -> calibration honesty.
- **Safe practice:** a rejected job does not double-terminate or double-charge; an immature cover warns with a wait option; the credit is watermarked once per field-year.

## Usability risks

- **Mulching after tillage and losing the bonus** - prevention: the order tip and preview say "No establishment bonus - residue came too late"; recovery: `Put mulch first` reorders the plan.
- **Terminating an immature cover** - prevention: "Biomass still building" with the low-N estimate and a wait option; recovery: wait or terminate with the estimate in view.
- **Confusing mulch with terminate** - prevention: distinct verbs, icons and result lines; recovery: the log records which operation ran.
- **Assuming calibration is live** - prevention: calibration shows as a status row with its consequence, never a dial the engine ignores; recovery: the asset section explains the status.
- **A greyed field with no reason** - prevention: disabled rows say "no cover", "cover immature" or "not trafficable"; recovery: the row offers wait or survey.
- **A missing biomass estimate read as zero N** - prevention: "biomass not measured" instead of 0 kg N; recovery: a biomass check action.
- **The establishment bonus quietly not applying** - prevention: the preview names the bonus or its absence with the order reason, and the receipt repeats it; recovery: the reorder shortcut.

## Emotional experience and pacing

- **Before:** timing judgment - is the cover ready, and is the order right?
- **During:** decisive, mechanical work with a visible trade-off.
- **After:** the pleasant sense of free fertility when the N credit lands.
- **Peak and ending:** the N credit appearing in the nutrient panel is the peak; the next planting card showing the bonus is the ending. Remove the silent loss of a mistimed termination.

## Juice and feedback moments

- **Termination pass** (level 2): the cover stand collapses on the farm map and the residue meter rises; reduced motion: instant state; sound: chopper hum, opt-in.
- **N credit posts** (level 2): the nutrient panel counts up to the settled credit; reduced motion: final value; sound: none.
- **Order warning** (level 1): the late-order note appears with the bonus at stake; reduced motion: same; sound: none.
- **Establishment bonus shown** (level 1): the next planting card prints `+2.5%` with its reason; reduced motion: same; sound: none.

## Open questions

- Do students naturally mulch before tillage, or must the plan queue enforce the order?
- How much N does a cover actually return in this simulation, and is the timing fuss worth it at that magnitude?
- Should the two operations be merged for beginners and split once the order lesson has landed?

## Acceptance criteria

- [ ] A student can terminate a cover crop and see the N and residue result without reading JSON or a tool name.
- [ ] `mulch` and `terminate_cover` are distinct actions with distinct results and receipts, never aliases.
- [ ] The establishment bonus is previewed when mulch precedes tillage and named as missed when the order is wrong, with "No establishment bonus - residue came too late" on the face.
- [ ] Terminating an immature cover warns about low N and offers to wait.
- [ ] Fuel, hours, condition and cash change exactly once.
- [ ] Calibration appears only as a live control if the engine consumes it; otherwise it is a read-only status with its consequence.
- [ ] The termination log persists and is inspectable by field and day.
- [ ] Retrying a rejected job does not double-charge, double-terminate or double-bank N.
- [ ] An unmeasured cover shows "biomass not measured", not 0 kg N.
- [ ] The deal (operation, acres, N credit, residue, bonus, litres, hours, dollars) is visible before commit, and the receipt records which operation ran and whether the bonus applied.
- [ ] At 360 px the planner has no horizontal overflow and axe is clean; a test names the mulch-then-till order effect.

## Core dependencies (out of scope)

- The exact biomass-N, residue, establishment-bonus and yield math, fuel burn and cover growth are engine-owned.
- Working width, tractor requirement and the mulch/terminate capabilities come from the catalog (`equipment.json:582-608`).
- Whether a mulcher calibration debit has a settlement consumer is engine-dependent; if not, show calibration as read-only status rather than a live dial.
- Repair quotes, downtime and auction economics are engine numbers.
