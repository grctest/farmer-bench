# Sprayers and application - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/consequences/equipment/03-sprayers-and-application.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the sprayer care card is already strong (per-machine tank residue, label pre-flight, stored-product expiry, pollinator notices, legal versus illegal rinsate costs, contamination and boom spills, with honest not-published states), and the spray form plus weather strip cover the basic inputs, but there is no planner that disables illegal or expired products, no drift gauge with buffers and neighbours, no REI/PHI countdown strip, no tank-mix verdict and no resistance record.

<!-- test-run-evidence:start -->
## Test run evidence

> 2026-12-16 · `ux_playwright/specs/consequences/equipment/03-sprayers-and-application.e2e.ts` · 12 expected · 1 unexpected · 0 flaky · 219 s · seed per test, Guided Farm, slot 1

| Test | Outcome | Evidence |
|---|---|---|
| the Guided Farm reads as plain language, with no JSON or tool names | verified | passed end to end; probe annotation: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS |
| an expensive or irreversible action shows a preview before it is confirmed | verified | passed end to end |
| a turn result is visible in the farm journal and can be inspected | verified | passed end to end |
| The label, REI and PHI gates are shown in plain language before dispatch, and a… | gap holds | gap: the pre-flight names label block reasons but no REI or PHI dates or countdowns are stated before dispatch, it covers only the first field, and no violation names the crop, stage and product together (report; V5 proves the label gate refuses at booking, but P3-03: a never-calibrated sprayer skips the over-apply notice) [assertion: Error: expect(locator).toBeVisible() failed] |
| Contamination is tracked per sprayer and per field, and cleaning one does not clear… | gap holds | gap: residue is tracked per registered machine, but no surface states in words that a cleanout leaves the sibling sprayer or the contaminated field untouched (report; V14 proves cleanSprayer clears only the named machine, gate 3 keeps the field maximum from the remaining machines) [assertion: Error: expect(locator).toBeVisible() failed] |
| Drift, buffer and neighbour exposure are visible before the pass and the complaint… | gap holds | gap: there is no drift gauge with a numeric readout, buffer distance or sensitive neighbour, water and pollinator icons, and no drift complaint record persists after a pass; wind is one warning line on the machine dossier (report; V6 proves the complaint reaches neighbour standing engine-side) [assertion: Error: expect(locator).toBeVisible() failed] |
| Rinsate disposal posts a waste fee once and keeps the record | gap holds | gap: no sprayer is registered at the start, so the rinsate drawer is unreachable; once registered the card quotes legal disposal and the illegal-dump fine, but keeps no per-record receipt proving the waste fee posted once (report; V15 proves the RINSE-<year>-<day>-<machine> id is idempotent) [assertion: Error: expect(locator).toBeVisible() failed] |
| Contaminated output is refused or discounted consistently at every outlet | gap holds | gap: the price board lists outlets and prices but carries no residue refusal or discount consistently across every outlet; the sale gate lives in the grain wizard (report; P3-01: sprayResidueRefusal is consumed by no outlet, so residue-stamped grain sells normally) [assertion: Error: expect(locator).toBeVisible() failed] |
| Product and field are pickers; an illegal or expired product is disabled with the crop,… | gap holds | gap: stored product rows can show an expiry badge, but there is no product picker in a spray planner and nothing is disabled with a crop, stage or date reason before submission (report; P3-06: applied expiry is only a lot-id substring, not persisted lot truth) [assertion: Error: expect(locator).toBeVisible() failed] |
| Rate is bounded to the label range and defaults inside it, carrier defaults from the… | gap holds | gap: rate_l_ac has a minimum of 0 only - no label range, no carrier default from the tank and no product-needed-versus-store line exists in the UI (report; gate 3 bounds over-apply at UNCALIBRATED_SPRAY_OVERAPPLY_PCT = 15% and overlap waste at 7.5%) [assertion: Error: expect(locator).toBeVisible() failed] |
| The planner shows efficacy, drift, REI/PHI and cost before confirm, and the receipt… | gap holds | gap: no spray planner preview combines efficacy, drift, REI/PHI and cost, and no receipt repeats them with a settled product delta; the engine dry run is the only preview (report; gate 2 settles REI, plant-back, carryover and residue on completion) [assertion: Error: expect(locator).toBeVisible() failed] |
| The planner and cleanout dialog fit 360 px without horizontal overflow; axe reports no… | UNEXPECTED FAIL | Error: no serious or critical axe violations · expect(received).toEqual(expected) // deep equality · - Expected - 1 · + Received + 3 (artifact: ux_playwright/.campaign/artifacts/chunk-011/consequences-equipment-03--6b85e-ous-or-critical-violations-/test-failed-1.png, ux_playwright/.campaign/artifacts/chunk-011/consequences-equipment-03--6b85e-ous-or-critical-violations-/error-context.md) |
| Cleaning one sprayer leaves another sprayer's residue visible | gap holds | gap: the card tracks residue per registered machine, but no second sprayer is ever registered and nothing demonstrates that a cleanout on one leaves another sprayer's residue on screen (report; V14 passes cleanSprayer isolation, but P3-04: an unclean override rewrites the residue record and erases the prior mode) [assertion: Error: expect(locator).toBeVisible() failed] |

- **New truth** - Probe annotation on `the Guided Farm reads as plain language, with no JSON or tool names`: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS
- **New truth** - `The planner and cleanout dialog fit 360 px without horizontal overflow; axe reports no…` fails before its gap marker: Error: no serious or critical axe violations · expect(received).toEqual(expected) // deep equality · - Expected - 1 · + Received + 3.



### Notes

- Axe reports `color-contrast` violations on the planner/cleanout dialog at 360 px.
<!-- test-run-evidence:end -->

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
- A spray planner with field, product, rate, carrier and tank mix; a label-check card; a drift gauge; a hygiene desk; a product store; a field residue card.
- Product picker filtered by crop and stage with expiry, disabling an illegal product with its reason and showing the label rate range.
- Rate bounded to the label, carrier defaulted from the tank, product needed against the store.
- Manual spraying and hygiene tool groups with pickers; AI cockpit with the application call, label/REI checks, hygiene state used and rejected code.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Baseline sprayer, tank, hygiene, product, weather | partial | partial | partial | `SprayerHygieneView` `protocol.ts:3952-3971`; label check `sprayer-hygiene-card.tsx:161-226`; calibration `equipment-desk.tsx:1469-1563`; spray window `weather-strip.tsx:144-155`; no operator certification readout |
| Trigger named | partial | partial | partial | Label block reasons `sprayer-hygiene-card.tsx:220-224`; changeover `:129-135`; expired stock `:233-257`; wind warning `machine-dossier.ts:1338-1349` |
| First effect | partial | partial | partial | Residue/expiry/contamination `sprayer-hygiene-card.tsx:102-158`, `:403-423`; pass outcome in the journal receipt `journal-panel.tsx:194-251` |
| Compounding (resistance, carryover, spoilage) | partial | partial | no | Efficacy debit `sprayer-hygiene-card.tsx:403-423`; storage efficacy `:251-253`; no resistance counters |
| Spread to crop, neighbour, pollinators, water, buyer | partial | partial | partial | Notices `:270-319`; rinsate `:321-401`; residue test `action-catalog.ts:904-910`; sale gate `grain-sale-wizard.tsx:156-166` |
| After the year boundary | partial | partial | partial | Carryover `finance-desk.tsx:1332-1437`; no residue or resistance card |
| First warning | partial | partial | partial | Alerts `journal-panel.tsx:487-542`; sprayer suggestion `suggestions.ts:321-334` |
| Recover at a real cost | yes | partial | partial | Per-machine Clean with cost `sprayer-hygiene-card.tsx:136-154`; rinsate disposal `:368-398`; repair via the workshop actions |
| Face the buyer | partial | partial | partial | Sale gate and estimate `grain-sale-wizard.tsx:120-166` |
| Reconcile once | partial | partial | partial | Settlement receipt `settlement-desk.tsx:542-601`; dedupe line `journal-panel.tsx:204-208` |
| Product illegal/expired disabled with reason | no | partial | no | Options are generic `entity-options.ts:193`; the engine refuses only at call time |
| Rate bounded to label, product vs store | partial | no | no | `rate_l_ac` has min 0 only `action-fields.ts:544-556`; no label range, carrier default or store check in the UI |
| Drift gauge with buffer and neighbours | partial | partial | no | A single wind warning when a field is linked `machine-dossier.ts:1338-1349`; spray window `weather-strip.tsx:144-155`; no buffer or neighbour icons |
| REI/PHI strip with countdown | partial | partial | no | Label check has harvest day and hours since application `sprayer-hygiene-card.tsx:191-210`; no re-entry date or countdown |
| Planner shows efficacy, drift, REI/PHI, cost | partial | partial | no | Engine dry run `action-dialog.tsx:457-511`; no dedicated planner or receipt repeating the gates |

Legend: yes = shipped and reachable; partial = a readout or one path exists but the flow is incomplete; no = absent from the dashboard.

## Gaps

- The product picker is generic: inventory options carry a product-and-quantity detail (`entity-options.ts:193`) but no crop/stage legality or expiry, so an illegal or expired product stays selectable and is refused only after submission.
- No drift gauge: wind appears as one warning line (`machine-dossier.ts:1338-1349`) and the weather strip names the spray window (`weather-strip.tsx:144-155`), but there is no buffer distance, no sensitive neighbour, water or pollinator icons, and no numeric deposition readout.
- No REI/PHI strip: the label pre-flight shows the pending harvest day and hours since application (`sprayer-hygiene-card.tsx:191-210`), not the earliest re-entry date, the earliest sale date or a countdown.
- No tank-mix compatibility verdict in the UI, though the prompt treats it as a core gate.
- No resistance counter card: the field residue card does not exist as a surface; resistance is engine state the player cannot see.
- The label pre-flight covers only the first field, as the projection itself notes (`protocol.ts:3959-3960`); a player spraying a second field sees the wrong pre-flight or none.
- No operator certification or PPE line on the spray card, though an uncertified operator is refused by the engine.
- Cleanout is correctly per machine (`sprayer-hygiene-card.tsx:102-158`), but the section heading does not state in words that cleaning one sprayer leaves the other's residue; the sibling list is simply elsewhere on the card.
- No spray planner: the pass is the generic action dialog; there is no single deal view of acres, product, carrier, efficacy, drift, REI/PHI, cost and remaining tank residue.
- No drift complaint card and no field residue card; complaints surface only as alerts if the engine raises one.
- Rinsate litres are honestly not published (`sprayer-hygiene-card.tsx:328-331`), so the disposal card cannot show a volume - a real gap against the prompt's "litres on hand".

## Proposed UX

- **Spray planner card**, four blocks, one screen, decision-calm: **Field and stage** (growth stage, pest pressure, weather strip with wind, temperature, rain and inversion, buffer and neighbour icons); **Product and rate** (product picker filtered to crop and stage, an expired row disabled with its date, the label rate range, carrier defaulted from the tank, tank-mix verdict, product needed against the store); **Timing** (REI and PHI dates with countdowns, pollinator notice state); **Machine and tank** (sprayer picker, calibration chip, "last product: X", cleanout quote with "cleans this machine only" in words).
- **Review block:** treated acres, product and carrier litres, efficacy as a labelled estimate, drift/buffer estimate, REI/PHI, cost, and the tank residue that will still be there after the pass.
- **Receipt in the dialog:** field stamped, product before -> after, waste and fee lines, any neighbour exposure or complaint, the residue record, and "Spray another field" / "Done".
- **Drift gauge:** wind against the drift minimum as a number, buffer distance, and the sensitive sites in range as icon plus distance; colour is redundant.
- **Field residue card:** last products, residue stamps, resistance counters per mode and the crops that will follow, with "not published" where the engine keeps a value private.
- **Hygiene desk** stays the machine home; each machine gets its own subheading and the explicit line that a cleanout does not clear the other sprayer or the field.
- **Primary flow:** notice the spray card -> open the planner -> choose product, rate and field (or clean the tank first) -> read the gates and the deal -> confirm -> see the pass settle -> follow up in a few days and reconcile product and waste.
- **Progressive disclosure:** the planner shows gate rows first; label detail and tank mix expand on demand; the hygiene desk is one drawer below the fleet, never a wall of cards.
- **Manual:** sprayer, product and field pickers with calibration and cleanout forms, dense and quiet. **AI cockpit:** the application call, label/REI checks, hygiene state used and any rejected call with its code.

## Data and server needs

- `SprayerHygieneView` and `SprayLabelCheckView` already publish residue, storage, notices, rinsate, contamination, boom spills, cleanout cost, labour and water, disposal cost, fine and detection probability, buffer, harvest day, plant-back and block reasons (`protocol.ts:3952-3989`); the planner should read them rather than re-parse records.
- The label check is first-field only (`protocol.ts:3959-3960`); it needs the selected field's inputs, or the card must say which field it describes.
- Product legality, label rate range and expiry come from the crop-protection catalog and the engine's label rules; the picker should disable with the reason before submission.
- REI and PHI clocks are engine settlement; project the earliest re-entry date and earliest sale date with their countdowns.
- Drift needs wind, buffer and sensitive-site distance from the observation; if a value is not projected, the gauge says "not published" rather than estimating.
- Resistance counters and field residue records need an engine projection; the UI must not infer resistance from repeated sprays.
- Operator certification and PPE come from the labour/worker views.
- Product removal, waste fees and NAV settle once; the receipt shows the delta and the journal keeps the dedupe line (`journal-panel.tsx:204-208`).

## Accessibility

- Keyboard path: spray card -> planner -> product -> field -> confirm; focus returns to the spray card.
- Label, REI, PHI and drift are icon plus text; the drift gauge has a numeric readout, not just a colour.
- Rates in L/ha, product in L, carrier in L, wind in mph with a metric toggle; all numbers tabular and unit-labelled.
- Reduced motion: the drift plume does not animate; distance and deposition factor are shown as numbers.
- Plain-language tooltips for REI, PHI, buffer, tank mix and resistance via `glossary.ts`.
- At 360 px the drift gauge becomes a numeric row with the neighbour icons listed, and the planner stacks one gate per row; no horizontal scroll.
- Product and field pickers and Confirm spray are at least 44 px; axe should report no serious or critical violations on the planner and the cleanout dialog.

## Player mental model and learnability

- **Prerequisites:** products have rules (label, rate, REI, PHI), weather affects where the spray goes, and a tank carries what it last held.
- **Likely misconception:** "if it is the right product, the pass is fine." The label-check card and hygiene chip must show that legality and cleanliness are separate gates from product choice.
- **First success:** a legal, low-wind application that visibly reduces the field's pest or weed pressure.
- **Teaching order:** rate and wind -> label and REI -> calibration -> changeover and cleanout -> resistance -> drift complaints -> rinsate disposal.
- **Safe practice:** practice mode; the planner previews every gate; cleaning and disposal are reversible in simulation before any real cost is learned.

## Usability risks

- **A student sprays legally but with the wrong rate** - prevention: the rate input shows the label range and expected efficacy; recovery: the field card shows the applied rate against the label.
- **Contamination is assumed cleared because the sprayer was cleaned once** - prevention: residue is per machine and the hygiene desk says what remains; recovery: a second cleanout with its own cost.
- **A drift complaint arrives with no visible cause** - prevention: the gauge shows wind, buffer and neighbours before dispatch; recovery: the complaint card names the field, date and product.
- **Product costs are trusted without a ledger check** - prevention: the planner's product and carrier lines reconcile to the store and the journal after commit; recovery: open the receipt.
- **An expired product stays selectable** - prevention: the product row shows expiry and is disabled past it with the date; recovery: the store lists the expired lot and its disposal.
- **A cleanout is read as clearing every machine** - prevention: the hygiene desk is per machine and says so in its heading; recovery: the other sprayer's residue list stays visible.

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
