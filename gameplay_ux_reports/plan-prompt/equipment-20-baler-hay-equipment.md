# Baler + hay equipment - gameplay UX analysis

> Re-audited 2026-12-18 against the current FarmBench dashboard for `gameplay_ux_prompts/plan-prompt/equipment-20-baler-hay-equipment.md`, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`. Every reference below was relocated this run; older line numbers are retired.

## Verdict

**Partially supported** - the Forage planner is one of the strongest machinery surfaces in the dashboard: per-windrow moisture and quality gauges, rain hits and rain-risk days, cure advice, bale-window estimate and early-cut/rain multipliers, plus lots with quality and value (`equipment-desk.tsx:2705-2881`). But the moisture bands the server already publishes are undrawn, storage capacity is not attached to a bale lot, a heating lot has only a badge - no alert with open/move/discard actions - and the straw path has no player action, so the combustion lesson has no recovery path and half the hay story is read-only.

## What the prompt asks for

- Make moisture the star: cut at 20-30%, bale at 15-18%, and a clear danger zone above that.
- Make spontaneous combustion an understandable, preventable Night risk with a visible consequence.
- Make the contractor alternative an honest economic comparison, not a hidden default.
- Make bale quality, storage capacity and feed value visible downstream.
- Keep the baler's wear, service, breakdown, repair and lay-up on one asset page.
- Trace every bale job by field, moisture and lot quality.
- Guided Farm: a "Hay is ready?" card with a moisture gauge and a bale-now/wait verdict, a Baling Planner, a combustion-risk alert, a contractor compare card and a bale-lot quality card.
- Manual: the baler in the roster, `bale_straw` and `bale_forage` forms, a moisture test, storage panel, repair and lay-up forms.
- AI cockpit: a baling job view with moisture at decision time, forecast, bales made, lot quality and combustion outcome.
- Failure recovery: underpowered tractor, wet/rained-on windrow warning with wait/bale options (never a silent loss), untrafficable field, missing operator, combustion-risk lot with actions and their costs, grounded baler, full storage with clear/sell actions, and a retry with no double bales or diesel.
- Accessibility: ordered keyboard path, text verdict on the gauge, labels and patterns not red/green alone, persistent non-colour combustion alerts, reduced motion, units, a sortable storage table, and a gauge name carrying the verdict.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Baler purchasable with real prices and capabilities | partial | partial | no | Catalog row: 75 hp, 1.5 m, $35,000 new, `bale_straw` + `bale_forage`, 7-day lead (`equipment.json:384-411`); dealer list and buy buttons (`shop-dialog.tsx:139-174`, `:543-573`) |
| Windrow moisture gauge with safe target | partial | no | no | Moisture gauge with `safeMoistureMaxPct` target and a quality gauge (`equipment-desk.tsx:2772-2793`); bands come from `ForageWindrowView` (`protocol.ts:3656-3676`) |
| Three labelled bands and a plain verdict | partial | no | no | `moistureBandReason` and min/max are projected (`protocol.ts:3667-3670`) but never rendered; only `cureAdvice` and the bale-window estimate show (`equipment-desk.tsx:2794-2799`) |
| Moisture test as a verb | no | no | no | No test action in the catalog; moisture is read from the windrow record only |
| Bale action per windrow | partial | partial | no | `bale-forage` action (`action-catalog.ts:305-316`) prefilled from the windrow row (`equipment-desk.tsx:2800-2829`); no `bale_straw` action even though the engine has that operation (`scheduler/work-orders.ts:84`; `crop-operations.ts:2316`) |
| Bale-now vs wait vs contractor choice | partial | partial | no | Cut-window verdict (`equipment-desk.tsx:2728-2737`); rain risk days (`:2762-2766`); contractor baling quote in the booking wizard (`contractor-booking-wizard.tsx:18-28`, `:44-65`) but no own-cost compare |
| Combustion risk shown before and after | partial | partial | no | Risk badges on lots (`equipment-desk.tsx:2865-2873`); nightly draw and notices are engine-side (`forage.ts:794-902`, `:1118-1181`); preview shows no risk badge |
| Storage capacity and full-storage handling | partial | no | no | `ForageLotView` has no storage id or capacity (`protocol.ts:3642-3654`); the Storage desk draws structure capacity bars (`storage-desk.tsx:391-413`, `:478-480`, `:658-696`) but bale lots are not linked to a store, so the bale decision cannot see remaining space |
| Lot quality, feed value and downstream use | partial | partial | no | Quality and value per kg on the lot row (`equipment-desk.tsx:2860-2876`); `sell_forage` action (`action-catalog.ts:1318-1324`); no feed-value or feed action |
| Combustion alert with open/move/discard | no | no | no | Only a badge; `manage_forage` is an engine tool with no UI surface (`registry-work-order-forage.ts:39-41`); the combustion notice exists engine-side (`forage.ts:1715-1720`) |
| Bale log per field and lot | no | no | no | Work orders listed generically (`work-orders-desk.tsx:226-320`) |
| Baler wear, service, repair, lay-up | partial | partial | no | Dossier, service marker, calibration (baler consequence), repair quote, auction (`equipment-desk.tsx:1420-1970`; `machine-dossier.ts:449`, `:783-858`) |
| Retry guard (no double bales or diesel) | no | partial | no | Engine settles once; the plan tray shows staged entries with no retry state (`plan-tray.tsx:36-127`) |

Legend: yes = the mode exposes the task end to end; partial = an action or readout exists but the information, preview or recovery is incomplete; no = absent from that mode.

## Gaps

- The moisture story is half drawn. The gauge shows one value against one target (`equipment-desk.tsx:2772-2793`) while the projection already carries `targetMoisturePct`, `safeMoistureMinPct`, `safeMoistureMaxPct` and `moistureBandReason` (`protocol.ts:3656-3676`). The harvest range (20-30%) is never shown beside the bale band (15-18%), so the two-number lesson is absent.
- No moisture test verb and no way to re-read the windrow after rain; the row is a passive projection.
- Bale is a bare form. The action takes machine and operator only (`action-catalog.ts:305-316`); there is no operation selector (forage vs straw), bale size or density, and no combustion-risk badge in the preview.
- The straw path is engine-only. `bale_straw` is a work-order operation (`scheduler/work-orders.ts:84`) settled in `crop-operations.ts:2316`, but no action exposes it.
- Storage is only half visible. The Storage desk shows structure capacity (`storage-desk.tsx:391-413`), but `ForageLotView` omits storage and capacity (`protocol.ts:3642-3654`), so a full barn cannot be seen from the baling decision and there is no clear/sell next step in context.
- A heating lot has no recovery. The badge appears (`equipment-desk.tsx:2865-2873`) but `manage_forage` has no UI (`registry-work-order-forage.ts:39-41`), so the player cannot open, move or discard; only selling through `sell_forage` exists (`action-catalog.ts:1318-1324`).
- The contractor alternative is not a comparison. The baling quote lives in the booking wizard (`contractor-booking-wizard.tsx:18-28`, `:44-65`), with no own-cost (diesel, hours, wear) beside it.
- The early-cut premium and rain haircut are shown as multipliers with an honesty line (`equipment-desk.tsx:2834-2842`) - good - but no weather forecast sits beside them; the windrow row shows rain-risk days (`:2762-2766`), not the 7-day outlook.
- No bale log and no feed-value downstream link; the lot row stops at value per kg (`equipment-desk.tsx:2860-2876`).
- (new) The combustion risk is published as a percentage (`protocol.ts:3652`) but the lot row renders only icon badges (`equipment-desk.tsx:2865-2873`), so the player sees "risky" with no number, and `heatingRisk` and `combustionRiskPct` are visually indistinguishable.
- (new) The `bale-forage` description promises "wet or unfinished windrows are refused" (`action-catalog.ts:309-310`), but the windrow row does not show which band applies before the player presses Bale.

## Proposed UX

- **Hay is ready? card (Guided Farm, forage desk)**: one windrow at a time - "Cut 2 days ago · moisture 22% · rain tomorrow" with a three-band gauge and one verdict (`Bale now: safe`, `Wait: curing`, `Too wet: risk`) plus `Bale`, `Wait`, `Hire it`.
- **Moisture gauge**: a single horizontal gauge with three labelled bands - too wet (above 20%), curing (18-20%), safe (15-18%) - the harvest range drawn as a separate lighter band, the needle at the current value, and a text verdict repeated below. "Lower is drier" in one line.
- **Baling Planner sheet**: windrow picker (crop, field, moisture, quality, rain hits, days curing, cure advice), operation selector (Forage / Straw), bale size and density selects only if the engine models them, weather forecast strip, and a live preview.
- **Deal block before Bale**: bales, acres, moisture verdict, diesel, hours, cost, expected grade and a combustion-risk badge with its percentage for wet windrows. Wet baling is a priced choice with a face, not an accident.
- **Rained-on windrow**: "Rain hit this windrow - quality x0.8. Wait for it to dry or bale at a loss." with the choice recorded in the log.
- **Contractor compare**: own cost (diesel, hours, wear) versus the contractor fee, one recommendation that explains itself ("Hire: saves 6 h and 41 L for $180 more").
- **Bale lot card**: bales, average moisture, grade, feed value, storage location and remaining capacity, combustion-risk badge with percentage, and `Feed`, `Sell`, `Discard` with the cost of each.
- **Combustion alert**: "Lot A is heating - 41 °C. Open the stack or move it before it smolders." with `Open`, `Move`, `Discard` and their costs; it persists until resolved.
- **Storage panel**: a table of lots with sortable columns (crop, kg, moisture, grade, storage, risk) and a capacity bar per store; a full store disables Bale with `Clear storage` and `Sell bales` as exits.
- **Receipt stage in the planner**: seal, settled bales, acres, fuel, hours, cost, grade and risk badge, with `Bale another lot` and `Done`.
- **Bale log**: per field and lot, with day, moisture at baling, bales, grade, rain, risk and outcome.
- Primary flow: windrow card -> moisture verdict -> planner -> operation -> preview -> Bale -> receipt -> lot card -> Night risk check -> feed/sell.

## Data and server needs

- Render the existing bands and `moistureBandReason` (`protocol.ts:3656-3676`) instead of a single target.
- Add `storageId`, store capacity and remaining capacity to `ForageLotView` so the lot card and storage panel are real.
- Project the combustion risk percentage, lot temperature (if modelled) and the nightly draw history so the alert can state a cause; today the lot carries a boolean and a percentage (`protocol.ts:3642-3654`).
- Surface `manage_forage` in the action catalog with open/move/discard actions and their costs, or project equivalent desk actions.
- Add a `bale_straw` action for the straw path (`scheduler/work-orders.ts:84`).
- Add a moisture test/read action if the engine supports a re-read; otherwise keep the gauge read-only and say so.
- Add a typed bale preview payload: bales, acres, moisture verdict, grade estimate, diesel, hours, cost and combustion risk.
- Publish a weather forecast slice next to the windrow so bale-now versus wait has its input, reusing the existing forecast rows.
- Project a bale history slice for the log.

## Accessibility

- The gauge has a text verdict in its accessible name ("Moisture 22 percent - wait, too wet"), not just a number; bands are labelled and patterned, not red/green alone.
- The moisture test and bale actions are reachable in order; the preview precedes the Bale button.
- Combustion alerts use icon + text and persist until resolved.
- Reduced motion removes windrow and gauge animation; the numbers carry meaning.
- Units shown (%, bales, ac, h, L, hp, m); "lower is drier" in plain words.
- The storage table has sortable columns with headers; at 360 px gauge, planner fields and table wrap with no horizontal overflow, actions are 44 px, and axe is clean with the planner and alert open.

## Player mental model and learnability

- **Prerequisites:** the student knows hay is cut, dried and baled, and that bales feed the herd.
- **Likely misconception:** dry-looking hay is safe to bale. The gauge must separate the safe band from the curing zone, and the lot card must show that wet bales can heat and burn at Night.
- **First success:** read moisture, bale inside the safe band, and see a graded lot card.
- **Teaching order:** moisture reading -> safe band -> bale now vs wait -> storage capacity -> combustion risk -> contractor compare.
- **Safe practice:** the guided first job uses a safe window, and a rained-on windrow warns rather than silently losing quality.

## Usability risks

- **Baling above the safe band** - prevention: the preview shows the expected quality drop and combustion risk before confirm; recovery: the lot carries the badge and the alert offers open/move/discard with costs.
- **Missing that storage is full** - prevention: the storage panel shows capacity before the job; recovery: the job queues with `Clear storage` or `Sell bales`.
- **Ignoring a rained-on windrow** - prevention: the quality haircut is shown with "wait or bale at a loss"; recovery: the log records the choice.
- **Assuming the contractor fee is pure loss** - prevention: the compare shows hours and wear avoided beside the fee; recovery: the recommendation explains itself.
- **A windrow greyed out with no reason** - prevention: disabled rows say why ("still curing", "rained on", "no windrow"); recovery: the row links to wait or rake.
- **A missing moisture reading treated as safe** - prevention: an untested windrow shows "moisture unknown - test first" and Bale stays amber; recovery: the test is one click from the row.
- **Combustion risk buried after confirm** - prevention: the badge repeats on the receipt and lot card with its percentage, and the Night alert persists; recovery: open/move/discard with costs.

## Emotional experience and pacing

- **Before:** weather tension - the windrow is dry but the sky is deciding.
- **During:** race-like focus testing, deciding and baling.
- **After:** satisfaction of bales in the barn; a sharp, fair lesson if a wet lot heats.
- **Peak and ending:** the lot grade settling is the peak; the Night combustion check is the ending. Remove the smugness of baling wet and the panic of an unresolvable alert.

## Juice and feedback moments

- **Moisture verdict** (level 1): the needle settles in its labelled band with a plain verdict; reduced motion: numeric verdict; sound: none.
- **Baling pass** (level 2): bales drop behind the baler and the storage count rises; reduced motion: counter update; sound: baler thump, opt-in.
- **Combustion alert** (level 1): the alert card enters with the lot temperature and actions; reduced motion: same; sound: none.
- **Bale lot graded** (level 2): the grade stamps onto the lot card; reduced motion: instant; sound: stamp, opt-in.

## Open questions

- Do students understand the difference between the harvest range (20-30%) and the bale band (15-18%)?
- Is the Night combustion consequence dramatic enough to teach without being punishing?
- When is hiring the contractor actually the better deal, and does the compare say so honestly?

## Acceptance criteria

- [ ] A student can bale a field and understand the moisture verdict without reading JSON or a tool name.
- [ ] The safe band (15-18%) and the harvest range (20-30%) are explained in the UI.
- [ ] Baling above the safe band previews a quality drop and a combustion risk.
- [ ] A wet lot produces a visible Night consequence with recovery actions.
- [ ] The contractor alternative shows its fee and the costs it avoids.
- [ ] Bales, quality, storage and cash each change exactly once.
- [ ] Full storage blocks the job with a clear next step.
- [ ] The bale log is inspectable per field and lot.
- [ ] No raw tool name, JSON or id appears; the gauge shows the safe bale band and the harvest range as distinct labelled bands.
- [ ] An untested windrow cannot read as safe: it shows "moisture unknown - test first" and Bale stays amber.
- [ ] The deal (bales, acres, moisture verdict, diesel, hours, cost, expected grade, risk badge) is visible before Bale, and the receipt keeps the grade and risk.
- [ ] At 360 px the planner and storage table have no horizontal overflow and axe is clean with the combustion alert open.
- [ ] A test names the wet-baling path: baling above the band previews the quality drop and risk, and the resulting lot carries the badge.

## Core dependencies (out of scope)

- The exact moisture-to-quality, combustion probability, feed value and contractor pricing math are engine-owned.
- Working width, tractor requirement and bale sizes come from the catalog/engine.
- A baler calibration control should exist only if the engine consumes it; otherwise show moisture and density as read-only feedback.
- Repair quotes, downtime and auction economics are engine numbers.
