# Sprayers and application - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/consequences/equipment/03-sprayers-and-application.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the pest desk already weighs pressure against threshold, shows resistance history and treatment-window facts, the crop desk lists spray label checks and the equipment dossier warns on wind, but there is no spray planner, no label-check verdict card, no drift gauge with neighbours and buffers, and no sprayer hygiene desk anywhere in the dashboard.

## What the prompt asks for

- Sprayer tiles for `sprayer_self_propelled` and `sprayer_pull_60ft` with condition, hours, calibration chip, registered hygiene chip, tank residue summary and a winter freeze-risk chip.
- A spray planner: field growth stage and pest pressure, product picker with legal labels and expiry, rate against the label rate, tank-mix compatibility, and a weather strip with wind, temperature, rain and inversion risk.
- A label-check card with a plain verdict or the exact violation and the crop or stage that blocks it.
- A drift gauge with wind against the drift minimum, buffer distance and sensitive neighbour / water / pollinator icons.
- An REI/PHI strip with the earliest re-entry and sale dates and a countdown.
- A hygiene desk: per-machine residue list, cleanout quote, rinsate litres, disposal fee and pollinator notices.
- A field residue card: last products, residue stamps, resistance counters per mode and following crops.
- Warnings for incompatible tank mix, expired product, inside REI, residue from another mode, calibration overdue and freeze risk.
- Manual spraying and hygiene tool groups with sprayer, product and field pickers; the AI cockpit with the application call, label/REI checks and rejected codes.
- Accessibility: keyboard path, icon-plus-text label/REI/PHI/drift, numeric drift readout, L/ha and mph metric toggle, reduced motion, plain-language tooltips.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Spray a field | yes | yes | yes | `spray` action (`action-catalog.ts:106-114`, `spray_field`) with `machine_id`/`operator` |
| Pest pressure vs threshold | yes | yes | partial | `pest-desk.tsx:120-133` `pressureOutlook`; `ThresholdMeter` `:759`; `pest-triage-wizard.tsx:108` `thresholdStatus`, `:250-256` threshold line |
| Treatment window (PHI/REI) facts | partial | partial | partial | `pest-desk.tsx:54-55` groups window/PHI/REI facts; `StageWindowStrip` `:958-967`; only when records report them |
| Resistance history per mode | yes | yes | partial | `pest-desk.tsx:720-727` Resistance history; `ResistanceHistory` `:859-877`; `pest-plan.ts:407` high-resistance advice |
| Spray label checks | partial | partial | no | `crop-desk.tsx:507-562` lists PHI, REI, buffer and resistance mode per label record; no verdict |
| Wind before spray | partial | partial | partial | `pest-triage-wizard.tsx:126-135` wind line; `fieldConditions` wind warning `machine-dossier.ts:1232-1244`; shown in `equipment-desk.tsx:866-899` |
| Weather strip with inversion risk | no | no | no | Only the pest wizard's single wind line; no temperature, rain or inversion readout in one place |
| Sprayer hygiene state | no | no | no | Engine has `sprayer-hygiene.ts:138-192` register and `hygieneFor`; no UI component reads it |
| Tank residue summary | no | no | no | No "last product: X" chip on a machine tile (`equipment-desk.tsx:233-274`) |
| Cleanout quote and rinsate disposal | no | partial | no | Engine costs exist (`sprayer-hygiene.ts:39-46`); no catalog action for cleanout or rinsate in `action-catalog.ts` |
| Pollinator notice | no | no | no | Engine `POLLINATOR_NOTICE_VALID_DAYS` (`sprayer-hygiene.ts:47`); no UI |
| Field residue card | partial | partial | no | `crop-desk.tsx:1183-1222` bins and dryer; `pest-desk.tsx:396` harvest attribution; no per-field residue stamp card |
| Drift gauge and buffer distance | no | no | no | `input-plan.ts:577` reads buffer/setback fields if present; no gauge, no neighbour icons |
| Calibration consequence | partial | partial | no | Calibration table `equipment-desk.tsx:979-1039`; `info-desk.tsx:46` groups calibration facts |
| Expired product / storage efficacy | partial | partial | no | Seed/product expiry rows in `crop-desk.tsx:441-463`; engine storage half-life `sprayer-hygiene.ts:43` not surfaced |

Legend: yes = shipped and reachable; partial = a readout or one path exists but the flow is incomplete; no = absent from the dashboard.

## Gaps

- No spray planner: the spray action is a generic form (`action-catalog.ts:106-114`); there is no field stage summary, product legality picker, rate-against-label input or tank-mix compatibility check.
- No label-check verdict: `crop-desk.tsx:507-562` lists raw label facts but never says "legal for this crop and stage" or which crop/stage blocks it.
- No drift gauge: wind appears as a single line in the pest wizard (`pest-triage-wizard.tsx:126-135`) and a post-hoc warning in the machine dossier (`machine-dossier.ts:1232-1244`); there is no buffer distance, no neighbour/water/pollinator map and no numeric deposition readout.
- No REI/PHI countdown strip: PHI and REI are listed as facts only when a record happens to report them.
- No sprayer hygiene desk even though the engine models registration, cleanout cost, rinsate records, pollinator notices and contamination caps (`sprayer-hygiene.ts:32-50`, `:138-192`); `storage-desk.tsx` and `equipment-desk.tsx` never read it.
- No tank residue summary or freeze-risk chip on the sprayer tile; `MachineRow` shows condition, down and repair days only (`equipment-desk.tsx:233-274`).
- No cleanout or rinsate disposal action in the catalog (`action-catalog.ts` has spray but no clean/rinse verbs).
- No field residue card with last products, stamps and following crops; resistance is shown farm-wide in `pest-desk.tsx:859-877`, not per field.
- No expired-product or storage-efficacy warning in any form; product expiry is a plain row (`crop-desk.tsx:441-463`).
- No calibration overdue consequence on the sprayer card; the table shows days since only (`equipment-desk.tsx:979-1039`).

## Proposed UX

- **Sprayer tiles** in the Equipment fleet board: condition, hours, calibration chip, registered hygiene chip, "last product: X" residue line and a freeze-risk chip in winter.
- **Spray planner** from a field or a sprayer: field summary (growth stage, pest pressure against threshold), product picker with legal-label and expiry chips, rate input with the label range and expected efficacy, tank-mix compatibility check, and a weather strip with wind, temperature, rain forecast and inversion risk.
- **Label-check card:** a plain verdict - "Legal for this crop and stage" - or the exact violation and the crop or stage that blocks it, with a link to the label record.
- **Drift gauge:** wind against the drift minimum, buffer distance, sensitive neighbour / water / pollinator icons within range, and a numeric deposition estimate. The plume never animates; the numbers do the work.
- **REI/PHI strip:** earliest re-entry date and earliest sale date with a countdown in days.
- **Hygiene desk:** per-machine residue list, cleanout quote (water, labour, cost), rinsate litres and disposal fee, pollinator notices.
- **Field residue card:** last products, residue stamps, resistance counters per mode and the crops that follow.
- **Primary flow:** notice the spray card -> choose product, rate and field (or clean the tank first) -> confirm treated acres, litres, efficacy estimate, drift/buffer, REI/PHI -> see the field stamp, product drop and any neighbour exposure -> follow up and reconcile the product and waste ledger.
- **Manual:** the same fields as a dense form with sprayer, product and field pickers.
- **AI cockpit:** the application call, the label/REI checks used and any rejected code.

## Data and server needs

- The sprayer hygiene engine already holds the state (`sprayer-hygiene.ts:138-192`); a `SprayerHygieneView` projection (residue per machine, rinsate litres, notices, registered flag) is needed on `TurnContext.desks`.
- `MachineView` carries fuel, calibration and condition (`protocol.ts:1018-1052`); it needs the tank residue summary and freeze-risk flag exposed rather than inferred.
- Label legality, REI/PHI clocks, drift deposition and resistance are engine models; the planner must display them, with an honest "not published" state where absent.
- `TurnContext.alerts` and `.deadlines` are `unknown[]` (`protocol.ts:1197-1198`); typed label/wind/hygiene alerts would let the planner bind to the same rows that settle.
- Buffer and setback fields are read opportunistically today (`input-plan.ts:577`); the gauge needs a published buffer distance and neighbour geometry, or it must say the value is unavailable.
- Product inventory and expiry belong to the product store; the UI needs expiry and storage-efficacy fields, not a text row.
- No UI-side efficacy, deposition or residue computation.

## Accessibility

- Keyboard path: spray card -> planner -> product -> field -> confirm; focus stays on the field after a refusal.
- Label, REI, PHI and drift are icon plus text; the drift gauge has a numeric readout, not just colour.
- Rates in L/ha, product in L, carrier in L, wind in m/s or mph with a toggle.
- Reduced motion: the drift plume does not animate; distance and deposition factor are shown as numbers.
- REI, PHI, buffer, tank mix and resistance get plain-language tooltips on first use.

## Player mental model and learnability

- **Prerequisites:** products have rules (label, rate, REI, PHI); weather affects where the spray goes; a tank carries what it last held.
- **Likely misconception:** "if it is the right product, the pass is fine." The label-check card and hygiene chip must show that legality and cleanliness are separate gates from product choice.
- **First success:** a legal, low-wind application that visibly reduces the field's pest or weed pressure.
- **Teaching order:** rate and wind -> label and REI -> calibration -> changeover and cleanout -> resistance -> drift complaints -> rinsate disposal.
- **Safe practice:** practice mode; the planner previews every gate; cleaning and disposal are reversible in simulation before any real cost is learned.

## Usability risks

- **A student sprays legally but with the wrong rate** - prevention: the rate input shows the label range and expected efficacy; recovery: the field card shows the applied rate against the label.
- **Contamination is assumed cleared because the sprayer was cleaned once** - prevention: residue is per machine and the hygiene desk shows what remains; recovery: a second cleanout with its own cost.
- **A drift complaint arrives with no visible cause** - prevention: the gauge shows wind, buffer and neighbours before dispatch; recovery: the complaint card names the field, date and product.
- **Product costs are trusted without a ledger check** - prevention: the planner's product and carrier lines reconcile to the store and journal after commit; recovery: open the receipt.

## Emotional experience and pacing

- **Before:** responsibility and attention - the label, the wind, the neighbour.
- **During:** steady care; the small satisfaction of a compatible mix and a clean tank.
- **After:** quiet relief when the field responds, or a sober moment when a complaint or a residue appears.
- **Peak and ending:** the peak is a clean, legal pass in a narrow window; the ending is the year-boundary residue record. Remove guilt without removing accountability: explain the chain plainly.

## Juice and feedback moments

- **Application pass settles** (level 2): the field strip tints and the product counter drains to the settled litres; reduced motion: final strip and number; sound: a soft pump hum, opt-in.
- **Cleanout completes** (level 3): the residue list clears line by line and a fresh-tank stamp appears; reduced motion: final list; sound: a rinse whoosh, opt-in.
- **Drift complaint** (level 2): a calm amber card with the neighbour, distance and product; reduced motion: static card; sound: one low note, opt-in.
- **Residue refused at the buyer** (level 3): the ticket shows the load, the detected residue and the refusal; reduced motion: final ticket; sound: none or a quiet pen scratch.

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

## Core dependencies (out of scope)

- Label legality, efficacy, drift deposition, resistance and contamination factors are engine models; the UI displays them.
- REI/PHI clocks, waste duty and buyer residue gates are engine settlement.
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.

## Progress (2026-12-13)

- **Ledger:** **Partially supported** · status `open` (`gameplay_ux_reports/LEDGER.json`).
- **Area plan:** `_rerun/partials/partial_plan_of_attack-01-consequence-chains.md`.
- **Delivered since the report** (wave run, per the area plan): work-window strip with wrap-around, alert ranking/dedupe/critical floor, HUD deadline pin, herd care-due card.
- **Still open:**
  - No spray planner: the spray action is a generic form (`action-catalog.ts:106-114`); there is no field stage summary, product legality picker, rate-against-label input or tank-mix compatibility check.
  - No label-check verdict: `crop-desk.tsx:507-562` lists raw label facts but never says "legal for this crop and stage" or which crop/stage blocks it.
  - No drift gauge: wind appears as a single line in the pest wizard (`pest-triage-wizard.tsx:126-135`) and a post-hoc warning in the machine dossier (`machine-dossier.ts:1232-1244`); there is no buffer distance, no neighbour/water/pollinator map and no numeric deposition readout.
  - No REI/PHI countdown strip: PHI and REI are listed as facts only when a record happens to report them.
  - No sprayer hygiene desk even though the engine models registration, cleanout cost, rinsate records, pollinator notices and contamination caps (`sprayer-hygiene.ts:32-50`, `:138-192`); `storage-desk.tsx` and `equipment-desk.tsx` never read it.
  - No tank residue summary or freeze-risk chip on the sprayer tile; `MachineRow` shows condition, down and repair days only (`equipment-desk.tsx:233-274`).
  - No cleanout or rinsate disposal action in the catalog (`action-catalog.ts` has spray but no clean/rinse verbs).
  - No field residue card with last products, stamps and following crops; resistance is shown farm-wide in `pest-desk.tsx:859-877`, not per field.
  - No expired-product or storage-efficacy warning in any form; product expiry is a plain row (`crop-desk.tsx:441-463`).
  - No calibration overdue consequence on the sprayer card; the table shows days since only (`equipment-desk.tsx:979-1039`).
- **Verification:** 2026-12-13 wave audit (area plan wave status); not spot-checked in source in this pass.
