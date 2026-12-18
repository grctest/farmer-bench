# Sprayers and application - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/consequences/equipment/03-sprayers-and-application.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the sprayer care card is the strongest surface of the three modes: per-machine tank residue, stored product with expiry and efficacy, pollinator notices, legal versus illegal rinsate costs, contamination debits and boom spills, each with honest "Not published" states. A shared clock now renders PHI, REI, plant-back and withdrawal, and the crop and pest desks show PHI/REI intervals and resistance risk. What is still missing is the planner itself: no product picker that disables an illegal or expired product with its reason, no label-bounded rate or carrier default, no tank-mix verdict, no drift gauge with buffers and neighbours, no earliest re-entry or sale countdown before dispatch, and no field residue card.

## Since the last report

- **Partly fixed - label pre-flight.** The sprayer card's pre-flight now shows crop stage, product, rate and annual applied, buffer required plus distance to the sensitive site, pending harvest day, hours since application, plant-back elapsed/required and mode of action (`sprayer-hygiene-card.tsx:163-254`, buffer `:184-192`, plant-back `:210-238`). It is still first-field only by its own protocol comment (`protocol.ts:4511-4512`), and there is no earliest re-entry date or earliest sale date with a countdown.
- **Remains - no spray planner.** `spray` is a generic catalog action (`action-catalog.ts:234-243`) with only rate, water volume and nozzle fields (`action-fields.ts:565-577`); the shared dialog dry-runs and prints engine preview details (`action-dialog.tsx:483-555`, settlement lines `:1136-1158`) but there is no single deal view of acres, product, carrier, efficacy, drift, REI/PHI, cost and remaining tank residue.
- **Remains - the product picker is generic.** Product options are a bare label (`entity-options.ts:193-195`), while stored-product expiry and efficacy live on the hygiene card (`sprayer-hygiene-card.tsx:256-285`). Nothing disables an illegal or expired product before submission.
- **Remains - rate is not bounded to the label.** `rate_l_ac` has minimum 0 (`action-fields.ts:566`) and `waterVolumeLPerAc` minimum 0 with no tank-derived default (`:567-572`); there is no product-needed-versus-store line.
- **Partly fixed - REI/PHI clocks.** A shared `Clock` renders `phi`, `rei`, `plant-back`, `withdrawal`, `margin-call` and `insurance-window` (`game-ui.tsx:723-739`, `:752-809`), the sale gate uses PHI (`sale-gate-banner.tsx:17-21`), the crop desk shows PHI/REI intervals and buffer (`crop-desk.tsx:1200-1221`) and the pest desk shows PHI/REI and REI entry modes (`pest-desk.tsx:1996-1997`, `:2081`). The spray surface still does not show the earliest re-entry or sale date before dispatch.
- **Remains - no tank-mix compatibility verdict.** Outside the glossary's mode-of-action explanation (`glossary.ts:672`) there is no tank-mix surface anywhere in the dashboard.
- **Partly fixed - drift gauge.** Wind now gets a numeric warning against the spray guideline on the machine dossier (`machine-dossier.ts:1324-1332`) and the weather strip names the spray work window (`weather-strip.tsx:155-157`). There is no buffer distance, sensitive neighbour / water / pollinator icons, or deposition readout.
- **Partly fixed - resistance.** The field risk strip includes same-mode spray resistance (`crop-plan.ts:263-272`), and the pest desk shows resistance history and risk (`pest-desk.tsx:206`, `:242`), with the triage wizard filtering it (`pest-triage-wizard.tsx:120`). There is no resistance counter tied to a spray record and no field residue card.
- **Partly fixed - cleanout is per machine.** Each registered machine has its own residue row and its own Clean button with the shared cost (`sprayer-hygiene-card.tsx:104-161`). The card never states in words that cleaning one sprayer leaves the other's residue, and no second sprayer is demonstrated.
- **Partly fixed - the empty state is actionable.** It now offers "Register a sprayer" when the tool is available (`sprayer-hygiene-card.tsx:40-52`), so the rinsate drawer is no longer permanently unreachable; before registration the drawer still cannot be used.
- **Remains - rinsate volume is not published.** The card says so honestly ("Litres on hand: Not published", `sprayer-hygiene-card.tsx:356-359`) and lists legal/illegal records with cost and fine (`:371-393`).
- **Remains - no operator certification or PPE line on the spray card.** Worker certifications render in the workforce panel (`workforce-panel.tsx:112-152`), not beside the spray action, although `operator` is an input (`action-catalog.ts:242`).
- **Partly fixed - contaminated output at the outlets.** The grain wizard now shows the shared sale gate (`grain-sale-wizard.tsx:165-169`) and lot-quality flags (`lot-quality.ts:826-827`), and `SaleGateBanner` is documented as shared by every sale family (`sale-gate-banner.tsx:40-46`). The price board still carries no residue refusal or discount column.
- **Partly fixed - reconcile once.** The settlement desk renders a ToolReceipt for the selected ticket (`settlement-desk.tsx:565-572`) and the journal prints the dedupe outcome (`journal-panel.tsx:354-356`). The spray receipt itself does not repeat the product delta.
- **Remains - no drift complaint card and no field residue card.** Complaints surface only as alerts if the engine raises one (`journal-panel.tsx:741-796`); the field residue surface does not exist.
- **Remains - no post-year residue or resistance card.** Finance carryover rows are the only year-boundary panel (`finance-desk.tsx:1467-1572`).
- **Newly found - disposal always binds the first sprayer.** Both rinsate buttons pass `sprayer.machines[0]?.machineId` (`sprayer-hygiene-card.tsx:396-405`, `:412-419`), so with two registered machines the player cannot choose whose rinsate is disposed of.
- **Newly found - bloom alerts are found by regex over id and message.** The card filters `context.alerts` with `/bloom|pollinator|apiary/` on the id and message text (`sprayer-hygiene-card.tsx:64-75`) instead of reading a structured alert kind, so a renamed message loses the alert and an unrelated message can match it.
- **Newly found - axe contrast was previously reported and is not re-verified here.** No axe run was allowed this pass. Statically, the card mixes `text-muted-foreground` on card surfaces (`sprayer-hygiene-card.tsx:11`, `:126-130`, `:138-142`) and `text-destructive` on tinted backgrounds (`:249-251`, `:363-366`); these are the plausible contrast candidates, but the violation itself is not confirmed.
- **New truth not reproduced - `get_elevator_slots` shown to the player.** The only reference is a route table entry (`info-desk.tsx:617`) rendered as the plain label "Inspect the elevator" with a disabled state and reason (`:850-859`). Raw tool names still reach the player elsewhere: the deadline and notice rows print the tool id (`journal-panel.tsx:872-885`, `:958-971`).

## What the prompt asks for

- Baseline: sprayer condition, hours, service, calibration, tank and fuel, registered hygiene state, product inventory and expiry, field weather, buffer, REI and PHI, operator certification.
- The trigger named: uncalibrated boom, unclean changeover, incompatible tank mix, spraying in wind or inside REI, expired product, boom or pump failure.
- The first effect: overapply or underapply, a residue stamp, a drift complaint, a worker-entry warning - on the sprayer card and the field card.
- Compounding: efficacy loss, resistance from repeated same-mode passes, contamination carried to the next field, wear, fuel and storage spoilage.
- The spread: residue to the next crop, drift to neighbour and pollinators, rinsate to water, a contaminated load to the grain buyer.
- After the year boundary: residue, contamination, resistance, carryover, REI/PHI and spill liability.
- First warnings: a label refusal, a hygiene alert, a wind warning - cause, ids, deadline and enabling action.
- Recovery at a real cost: recalibrate, clean tank and boom, dispose rinsate legally, repair, mitigate or dispose - once, bounded, history kept.
- A contaminated grain lot is refused or discounted at every outlet; a contaminated sprayer sells low.
- Product removal, cash, waste fees, repair and NAV settle exactly once.
- A spray planner with field, product, rate, carrier and tank mix; a label-check card; a drift gauge; a hygiene desk; a product store; and a field residue card.
- Product picker filtered by crop and stage with expiry, disabling an illegal product with its reason and showing the label rate range.
- Rate bounded to the label, carrier defaulted from the tank, product needed against the store.
- Manual spraying and hygiene tool groups with pickers; AI cockpit with the application call, label/REI checks, hygiene state used and rejected code.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Baseline sprayer, tank, hygiene, product, weather | partial | partial | partial | `SprayerHygieneView` `protocol.ts:4504-4523`; label pre-flight `sprayer-hygiene-card.tsx:163-254`; calibration `equipment-desk.tsx:1656-1748`; spray window `weather-strip.tsx:155-157`; no operator certification readout |
| Trigger named | partial | partial | partial | Label block reasons `sprayer-hygiene-card.tsx:248-252`; changeover `:131-137`; expired stock `:256-285`; wind warning `machine-dossier.ts:1324-1332` |
| First effect | partial | partial | partial | Residue, expiry, contamination `sprayer-hygiene-card.tsx:104-161`, `:256-285`, `:431-451`; pass outcome in the journal receipt `journal-panel.tsx:298-390` |
| Compounding (resistance, carryover, spoilage) | partial | partial | no | Efficacy debit `sprayer-hygiene-card.tsx:431-451`; storage efficacy `:279-281`; resistance risk `pest-desk.tsx:206`, `:242`; no field residue card |
| Spread to crop, neighbour, pollinators, water, buyer | partial | partial | partial | Notices `sprayer-hygiene-card.tsx:298-347`; rinsate `:349-429`; residue test `action-catalog.ts:908-912`; grain sale gate `grain-sale-wizard.tsx:165-169` |
| After the year boundary | partial | partial | partial | Finance carryover `finance-desk.tsx:1467-1572`; no residue or resistance card |
| First warning | partial | partial | partial | Alerts `journal-panel.tsx:741-796`; sprayer suggestions `suggestions.ts:327-340` |
| Recover at a real cost | yes | partial | partial | Per-machine Clean with cost `sprayer-hygiene-card.tsx:138-156`; rinsate disposal `:396-425`; repair via the workshop actions |
| Face the buyer | partial | partial | partial | Shared sale gate `grain-sale-wizard.tsx:165-169`; lot quality `lot-quality.ts:826-827`; no residue column on the price board |
| Reconcile once | partial | partial | partial | Settlement receipt `settlement-desk.tsx:565-572`; dedupe line `journal-panel.tsx:354-356` |
| Product illegal/expired disabled with reason | no | partial | no | Options generic `entity-options.ts:193-195`; expiry badge only on the hygiene card `sprayer-hygiene-card.tsx:272-278`; the engine refuses only at call time |
| Rate bounded to label, product vs store | partial | no | no | `rate_l_ac` min 0 `action-fields.ts:566`; water volume min 0 `:567-572`; no label range, carrier default or store check |
| Drift gauge with buffer and neighbours | partial | partial | no | One wind warning `machine-dossier.ts:1324-1332`; spray window `weather-strip.tsx:155-157`; buffer only for the first field `sprayer-hygiene-card.tsx:184-192`; no neighbour icons |
| REI/PHI strip with countdown | partial | partial | no | Shared Clock `game-ui.tsx:723-739`; PHI on the sale gate `sale-gate-banner.tsx:17-21`; PHI/REI intervals `crop-desk.tsx:1200-1221`; harvest day and hours since application `sprayer-hygiene-card.tsx:193-209` |
| Planner shows efficacy, drift, REI/PHI, cost | partial | partial | no | Engine dry run `action-dialog.tsx:483-555`; no dedicated planner or receipt repeating the gates |

Legend: yes = shipped and reachable; partial = a readout or one path exists but the flow is incomplete; no = absent from the dashboard.

## Gaps

- The product picker is generic: inventory options carry a product-and-quantity detail (`entity-options.ts:193-195`) but no crop/stage legality or expiry, so an illegal or expired product stays selectable and is refused only after submission.
- No drift gauge: wind appears as one warning line (`machine-dossier.ts:1324-1332`) and the weather strip names the spray window (`weather-strip.tsx:155-157`), but there is no buffer distance, no sensitive neighbour, water or pollinator icons, and no numeric deposition readout.
- No REI/PHI strip: the label pre-flight shows the pending harvest day and hours since application (`sprayer-hygiene-card.tsx:193-209`), not the earliest re-entry date, the earliest sale date or a countdown - even though the shared Clock supports both (`game-ui.tsx:723-739`).
- No tank-mix compatibility verdict in the UI, though the prompt treats it as a core gate.
- No field residue card or resistance counter card; resistance is shown only in the pest desk and a field chip (`pest-desk.tsx:206`, `:242`, `crop-plan.ts:263-272`).
- The label pre-flight covers only the first field, as the projection itself notes (`protocol.ts:4511-4512`); a player spraying a second field sees the wrong pre-flight or none.
- No operator certification or PPE line on the spray card (`workforce-panel.tsx:112-152` is elsewhere), though an uncertified operator is refused by the engine.
- Cleanout is per machine (`sprayer-hygiene-card.tsx:104-161`), but the section heading does not state in words that cleaning one sprayer leaves the other's residue; the sibling list is simply elsewhere on the card.
- No spray planner: the pass is the generic action dialog; there is no single deal view of acres, product, carrier, efficacy, drift, REI/PHI, cost and remaining tank residue.
- No drift complaint card and no field residue card; complaints surface only as alerts if the engine raises one.
- Rinsate litres are honestly not published (`sprayer-hygiene-card.tsx:356-359`), so the disposal card cannot show a volume - a real gap against the prompt's "litres on hand".
- The rinsate disposal buttons always target the first registered machine (`sprayer-hygiene-card.tsx:396-405`, `:412-419`).

## Proposed UX

- **Spray planner card**, four blocks, one screen, decision-calm: **Field and stage** (growth stage, pest pressure, weather strip with wind, temperature, rain and inversion, buffer and neighbour icons); **Product and rate** (product picker filtered to crop and stage, an expired row disabled with its date, the label rate range, carrier defaulted from the tank, tank-mix verdict, product needed against the store); **Timing** (REI and PHI dates with countdowns, pollinator notice state); **Machine and tank** (sprayer picker, calibration chip, "last product: X", cleanout quote with "cleans this machine only" in words).
- **Review block:** treated acres, product and carrier litres, efficacy as a labelled estimate, drift/buffer estimate, REI/PHI, cost, and the tank residue that will still be there after the pass.
- **Receipt in the dialog:** field stamped, product before -> after, waste and fee lines, any neighbour exposure or complaint, the residue record, and "Spray another field" / "Done".
- **Drift gauge:** wind against the drift minimum as a number, buffer distance, and the sensitive sites in range as icon plus distance; colour is redundant.
- **Field residue card:** last products, residue stamps, resistance counters per mode and the crops that will follow, with "not published" where the engine keeps a value private.
- **Hygiene desk** stays the machine home; each machine gets its own subheading and the explicit line that a cleanout does not clear the other sprayer or the field, plus a machine picker on the rinsate buttons.
- **Primary flow:** notice the spray card -> open the planner -> choose product, rate and field (or clean the tank first) -> read the gates and the deal -> confirm -> see the pass settle -> follow up in a few days and reconcile product and waste.
- **Progressive disclosure:** the planner shows gate rows first; label detail and tank mix expand on demand; the hygiene desk is one drawer below the fleet, never a wall of cards.
- **Manual:** sprayer, product and field pickers with calibration and cleanout forms, dense and quiet. **AI cockpit:** the application call, label/REI checks, hygiene state used and any rejected call with its code.

## Data and server needs

- `SprayerHygieneView` and `SprayLabelCheckView` already publish residue, storage, notices, rinsate, contamination, boom spills, cleanout cost, labour and water, disposal cost, fine, detection probability, buffer, harvest day, plant-back and block reasons (`protocol.ts:4504-4541`); the planner should read them rather than re-parse records.
- The label check is first-field only (`protocol.ts:4511-4512`); it needs the selected field's inputs, or the card must say which field it describes.
- Product legality, label rate range and expiry come from the crop-protection catalog and the engine's label rules; the picker should disable with the reason before submission.
- REI and PHI clocks are engine settlement; project the earliest re-entry date and earliest sale date with their countdowns into the existing Clock component (`game-ui.tsx:723-739`).
- Drift needs wind, buffer and sensitive-site distance from the observation; if a value is not projected, the gauge says "not published" rather than estimating.
- Resistance counters and field residue records need an engine projection; the UI must not infer resistance from repeated sprays, even though it already shows a same-mode chip (`crop-plan.ts:263-272`).
- Operator certification and PPE come from the labour/worker views (`workforce-panel.tsx:112-152`).
- Product removal, waste fees and NAV settle once; the receipt shows the delta and the journal keeps the dedupe line (`journal-panel.tsx:354-356`).

## Accessibility

- Keyboard path: spray card -> planner -> product -> field -> confirm; focus returns to the spray card.
- Label, REI, PHI and drift are icon plus text; the drift gauge has a numeric readout, not just a colour.
- Rates in L/ha, product in L, carrier in L, wind in mph with a metric toggle; all numbers tabular and unit-labelled.
- Reduced motion: the drift plume does not animate; distance and deposition factor are shown as numbers.
- Plain-language tooltips for REI, PHI, buffer, tank mix and resistance via `glossary.ts`.
- At 360 px the drift gauge becomes a numeric row with the neighbour icons listed, and the planner stacks one gate per row; no horizontal scroll.
- Product and field pickers and Confirm spray are at least 44 px; axe should report no serious or critical violations on the planner and the cleanout dialog. The previous pass reported color-contrast violations at 360 px; this pass could not re-run axe (no test execution allowed), and the static candidates are the muted and destructive text noted above.

## Player mental model and learnability

- **Prerequisites:** products have rules (label, rate, REI, PHI), weather affects where the spray goes, and a tank carries what it last held.
- **Likely misconception:** "if it is the right product, the pass is fine." The label-check card and hygiene chip must show that legality and cleanliness are separate gates from product choice.
- **First success:** a legal, low-wind application that visibly reduces the field's pest or weed pressure.
- **Teaching order:** rate and wind -> label and REI -> calibration -> changeover and cleanout -> resistance -> drift complaints -> rinsate disposal.
- **Safe practice:** practice mode; the planner previews every gate; cleaning and disposal are reversible in simulation before any real cost is learned.

## Usability risks

- **A student sprays legally but with the wrong rate** - prevention: the rate input shows the label range and the expected efficacy; recovery: the field card shows the applied rate against the label.
- **Contamination is assumed cleared because the sprayer was cleaned once** - prevention: residue is per machine and the hygiene desk says what remains; recovery: a second cleanout with its own cost.
- **A drift complaint arrives with no visible cause** - prevention: the gauge shows wind, buffer and neighbours before dispatch; recovery: the complaint card names the field, date and product.
- **Product costs are trusted without a ledger check** - prevention: the planner's product and carrier lines reconcile to the store and the journal after commit; recovery: open the receipt.
- **An expired product stays selectable** - prevention: the product row shows expiry and is disabled past it with the date; recovery: the store lists the expired lot and its disposal.
- **A cleanout is read as clearing every machine** - prevention: the hygiene desk is per machine and says so in its heading; recovery: the other sprayer's residue list stays visible.
- **Trust risk: rinsate disposal acts on a machine the player did not choose** - prevention: a machine picker; recovery: the receipt names the machine the record belongs to.

## Emotional experience and pacing

- **Before:** responsibility and attention - the label, the wind, the neighbour.
- **During:** steady care; the small satisfaction of a compatible mix and a clean tank.
- **After:** quiet relief when the field responds, or a sober moment when a complaint or a residue appears.
- **Peak and ending:** the peak is a clean, legal pass in a narrow window; the ending is the year-boundary residue record. Remove guilt without removing accountability: explain the chain plainly.

## Juice and feedback moments

- **Application pass settles** (level 2): the field strip tints and the product counter drains to the settled litres; reduced motion: final strip and number; sound: a soft pump hum, opt-in.
- **Cleanout completes** (level 3): the residue list clears line by line and a fresh-tank stamp appears; reduced motion: final list; sound: a rinse whoosh, opt-in.
- **Drift complaint** (level 2): a calm amber card with the neighbour, the distance and the product; reduced motion: static card; sound: one low note, opt-in.
- **Residue refused at the buyer** (level 3): the ticket shows the load, the detected residue and the refusal; reduced motion: final ticket; sound: none, or a quiet pen scratch.

## Open questions

- How much of the residue chain should be visible versus discovered at the buyer?
- Should resistance be shown per field, per mode, or as a single regional pressure?
- How harsh should a worker REI violation be for a student audience?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The label, REI and PHI gates are shown in plain language before dispatch, and a violation names the crop, stage and product.
- [ ] Contamination is tracked per sprayer and per field, and cleaning one does not clear another.
- [ ] Drift, buffer and neighbour exposure are visible before the pass and the complaint persists after it.
- [ ] Rinsate disposal posts a waste fee once and keeps the record.
- [ ] Contaminated output is refused or discounted consistently at every outlet.
- [ ] Product and field are pickers; an illegal or expired product is disabled with the crop, stage or date reason visible.
- [ ] Rate is bounded to the label range and defaults inside it, carrier defaults from the tank, and the planner shows product needed against the store.
- [ ] The planner shows efficacy, drift, REI/PHI and cost before confirm, and the receipt repeats them with the settled product delta.
- [ ] The planner and cleanout dialog fit 360 px without horizontal overflow; axe reports no serious or critical violations.
- [ ] Cleaning one sprayer leaves another sprayer's residue visible.

## Core dependencies (out of scope)

- Label legality, efficacy, drift deposition, resistance and contamination factors are engine models; the UI displays them.
- REI/PHI clocks, waste duty and buyer residue gates are engine settlement.
- Resistance counters and field residue records need an engine projection; the UI cannot infer them.
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.
