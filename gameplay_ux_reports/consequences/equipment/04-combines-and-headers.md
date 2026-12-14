# Combines and headers - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/consequences/equipment/04-combines-and-headers.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - harvest is a real guided action, the crop desk shows readiness, lots, bins and holding risk, and the Equipment dossier has a header/loss readout and a dryer card, but there is no pairing verdict card, no combine settings panel, no harvest dashboard or unload flow, and no wet-holding clock on a lot card.

## What the prompt asks for

- A combine/header pairing card with a crop-scope verdict and a plain reason when mismatched.
- A settings panel for concave, fan, rotor, sieve and speed, with loss and dockage per setting and balanced / aggressive / gentle presets.
- A harvest dashboard showing field progress, tank fill against 350/420 bu, truck positions, bin space and a pause banner naming the blocking cause.
- An unload action moving grain from combine to truck or bin.
- A grain lot card with quantity, moisture, grade, cracked-kernel dockage, contamination chips, storage location and wet-holding clock.
- A storage and drying desk with bin capacity, moisture per lot, heating risk, dryer batch capacity and cost.
- Warnings for tank nearly full, truck unavailable, bin full, header mismatch, wet grain, rock strike, service and calibration overdue.
- A repair shop for combine and header, a rock-strike record, and a combine/header sale with condition deductions.
- Manual harvest, unloading and machinery tool groups with combine, header and truck pickers; the AI cockpit with the harvest call, tank and lot deltas and rejected header/unload codes.
- Accessibility: keyboard path, icon-plus-text loss/moisture/dockage, bu/%/kph units, reduced motion, plain-language tooltips.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Harvest a field | yes | yes | yes | `harvest` action (`action-catalog.ts:135-143`, `harvest_field`) with `machine_id`/`operator` |
| Header crop-scope verdict | no | partial | partial | The engine refuses a mismatch; no UI pairing card. `headerLoss` (`machine-dossier.ts:1117-1145`) reads settings only |
| Combine settings panel | no | partial | partial | `headerLoss` displays existing concave/fan/rotor/sieve keys (`machine-dossier.ts:949-950`); no sliders, presets or expected loss |
| Header & loss readout | partial | partial | no | Section `equipment-desk.tsx:850-864`; empty note unless a record carries width/loss/settings |
| Tank fill gauge | partial | partial | partial | `grainTankBu`/`grainTankCapacityBu` in `MachineView` (`protocol.ts:1047-1048`); rendered only as raw fields in the selected-asset list (`equipment-desk.tsx:735`) |
| Truck positions and bin space | partial | partial | no | Storage structure capacity in `protocol.ts:824-833`; no truck slots or dashboard |
| Unload action | no | no | no | No unload entry in `action-catalog.ts`; the harvest table lists harvest only |
| Pause banner with blocking cause | no | no | no | No harvest pause surface; work-order status appears only in the booking board (`equipment-desk.tsx:1145-1191`) |
| Grain lot card | partial | partial | partial | `LotPassportPanel` (`storage-desk.tsx:102-160`); `StorageLotView` moisture/grade/wet holding (`protocol.ts:867-883`); holding/wet badges `storage-desk.tsx:378-439` |
| Storage and drying desk | partial | partial | no | Dryer card `equipment-desk.tsx:1440-1486`; bins and dryer `crop-desk.tsx:1183-1222`; "Batch queue is not persisted yet" `equipment-desk.tsx:1482-1484` |
| Harvest readiness | yes | yes | partial | `crop-desk.tsx:1095-1142` readiness card with reasons |
| Loss and dockage attribution | partial | partial | partial | `crop-desk.tsx:569-660` `FieldPerformanceCard`; `:1148-1177` loss explanations; `dockage` glossary `glossary.ts:106` |
| Rock strike record | no | no | partial | Engine header breakage hazard (`machinery.ts:399-425`); no UI record |
| Repair and sale of combine/header | partial | partial | no | `repair-machine` (`action-catalog.ts:520-526`); auction check `equipment-desk.tsx:1281-1322`; `auctionImpact` (`machine-dossier.ts:639-696`) |

Legend: yes = shipped and reachable; partial = a readout or one path exists but the flow is incomplete; no = absent from the dashboard.

## Gaps

- No pairing card: header compatibility is enforced by the engine but the dashboard never shows the crop scope or the reason before dispatch; `headerLoss` (`machine-dossier.ts:1117-1145`) reads width/loss/settings keys only.
- No combine settings panel: the dossier prints whatever settings a record carries, with no concave/fan/rotor/sieve controls, no loss-per-setting estimate and no presets.
- No harvest dashboard: tank level (`protocol.ts:1047-1048`), truck availability and bin space are never shown together, and there is no pause banner naming the blocking cause.
- No unload action anywhere in the catalog, so grain cannot move from combine to truck or bin through the UI.
- The grain lot card is split across the storage passport (`storage-desk.tsx:102-160`) and holding badges (`:378-439`); cracked-kernel dockage and contamination chips are not grouped on one card, and the wet-holding clock is a badge, not a countdown.
- The dryer is asset metadata only: the batch queue is explicitly not persisted (`equipment-desk.tsx:1482-1484`), so capacity and cost cannot be planned.
- No rock-strike record: `machinery.ts:399-425` prices header breakage but the journal shows only a generic result line.
- No header/combine sale deductions by reason; the auction check names dependent orders only (`machine-dossier.ts:617-631`).
- No rejected header/unload code in the cockpit; the receipt (`journal-panel.tsx:160-197`) shows the code through `explainCode`.
- No wet-grain or tank-nearly-full warning surface; storage flags are post-hoc (`storage-desk.tsx:193-203`).

## Proposed UX

- **Pairing card** at the top of the combine section: combine and header names, a crop-scope verdict ("Grain header - covers wheat, corn, soy; not potatoes"), and a plain reason when mismatched with the compatible alternative.
- **Settings panel:** four sliders (concave, fan, rotor, sieve) plus speed, each with the expected loss and dockage as a labelled estimate, and three presets (balanced / aggressive / gentle) that show their trade-off before applying. The panel is calm; no animation while dragging.
- **Harvest dashboard:** field progress, tank fill against capacity, truck positions, bin space and a pause banner ("Tank full - unload to Truck 2 or Bin 3"). One glance answers "what is stopping me?".
- **Unload action:** pick a combine and a destination; the destination shows its receiving moisture and free capacity; grain moves with a drain readout.
- **Grain lot card:** quantity, moisture, grade, cracked-kernel dockage, contamination chips, storage location and a wet-holding clock with its limit.
- **Storage and drying desk:** bin capacity, moisture per lot, heating risk, dryer batch capacity (bu/h) and cost per batch.
- **Primary flow:** notice the harvest card -> pick header and settings -> harvest -> unload before the tank fills -> dry before the grain heats -> see the lot and journal line.
- **Manual:** dense harvest/unload forms with combine, header and truck pickers; no prose.
- **AI cockpit:** the harvest call, tank and lot deltas, and rejected header or unload codes, one line each.

## Data and server needs

- `MachineView` already carries `grainTankBu`, `grainTankCapacityBu`, `headerId`, condition, hours, service and calibration (`protocol.ts:1018-1052`); a tank gauge and pairing verdict can read these directly.
- Combine settings are not projected; a bounded settings view (concave, fan, rotor, sieve, speed, expected loss, expected dockage) is needed from the engine rather than parsed from arbitrary record keys (`machine-dossier.ts:949-950`).
- Truck slots, receiving lots and bin free space come from storage structures and lots (`protocol.ts:824-883`); the dashboard needs them in one projection.
- Wet-holding hours and limit already exist per lot (`StorageLotView`, `protocol.ts:872-883`); the card needs them beside grade and dockage.
- Dryer batch capacity and cost exist as asset fields; the queue needs persistence before a drying plan can be shown (`equipment-desk.tsx:1482-1484` says it is not).
- Loss, dockage, moisture, heating and mycotoxin are engine models; the UI displays them and never recomputes them.
- `TurnContext.alerts` is `unknown[]` (`protocol.ts:1197`); a typed harvest alert (tank, truck, bin, header, moisture, rock) would feed the pause banner.

## Accessibility

- Keyboard path: dashboard -> field -> settings -> harvest -> unload; focus returns to the dashboard row after each action.
- Loss, moisture, dockage and heating are icon plus text with numeric readouts.
- Bushels, moisture in percent, loss in percent, speed in km/h or mph with a toggle.
- Reduced motion: the tank gauge snaps to its value and a rock strike never shakes the screen.
- Concave, sieve, dockage, wet holding and mycotoxin get plain-language tooltips on first use.

## Player mental model and learnability

- **Prerequisites:** a combine cuts and threshes; a header must match the crop; grain quality depends on moisture and handling; the tank must be emptied.
- **Likely misconception:** "harvest is just driving the combine." The dashboard must show the three-way race - field, tank, truck - so the player sees that a truck delay stops the combine as surely as a breakdown.
- **First success:** harvesting a field at low loss, unloading in time and seeing a clean lot in the bin.
- **Teaching order:** pairing -> settings and loss -> unload -> moisture and drying -> rocks and repair -> shared capacity -> lot contamination.
- **Safe practice:** practice mode; settings show expected loss before dispatch; unload and dry are reversible before sale.

## Usability risks

- **A student harvests with a mismatched header** - prevention: the pairing card refuses before dispatch with the crop scope shown; recovery: reconfigure and resume.
- **The tank overflows because the truck was late** - prevention: the dashboard shows tank fill and truck position together; recovery: pause with the blocking cause and the unload action.
- **Wet grain is blended into a dry lot** - prevention: the lot card separates moisture per lot and the unload destination shows the receiving lot's moisture; recovery: dry the wet lot and keep the lots separate.
- **Loss and dockage numbers are trusted without a source** - prevention: each readout is labelled estimate or settled lot value; recovery: the lot card and journal show the settled dockage.

## Emotional experience and pacing

- **Before:** the anticipation and pressure of a short window.
- **During:** focused flow, then the sharp interruption of a rock or a full tank.
- **After:** satisfaction from a clean lot, or the honest calculation of a wet one.
- **Peak and ending:** the peak is a full, clean harvest with every truck moving; the ending is the year's grain lots and their grades. Remove panic: a pause is explained, never a silent stall.

## Juice and feedback moments

- **Field harvested** (level 3): the field strip clears and the lot card lands with quantity and grade counting up to the settled values; reduced motion: final card; sound: a rich engine fade, opt-in.
- **Rock strike** (level 2): the combine tile holds a down badge and the repair chip appears; reduced motion: static badge; sound: one hard knock, opt-in.
- **Truck unload** (level 2): grain flows from tank to truck and the tank gauge drains; reduced motion: final gauge; sound: a soft pour, opt-in.
- **Lot sale** (level 3): grade, dockage and net settle on one ticket; reduced motion: final ticket; sound: a quiet stamp.

## Open questions

- Should combine settings be free to change at any time, or cost a brief stop?
- How much of the truck/bin logistics should be automated for beginners?
- Is wet holding best taught through a dryer or through a refused sale first?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] A header mismatch is refused before dispatch with the crop scope named.
- [ ] Combine settings show expected loss and dockage before harvest.
- [ ] The dashboard shows tank, truck and bin capacity together, and a pause names the blocking cause.
- [ ] Moisture and wet holding are per lot and reach drying cost and buyer grade.
- [ ] Rock ingestion posts damage, downtime and repair once.
- [ ] Lot creation and sale reconcile once in the ledger.

## Core dependencies (out of scope)

- Loss, dockage, moisture, heating and mycotoxin are engine harvest and drying models; the UI displays them.
- Header compatibility, grain grades and settled lot prices are engine/catalog truth.
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.

## Progress (2026-12-13)

- **Ledger:** **Partially supported** · status `open` (`gameplay_ux_reports/LEDGER.json`).
- **Area plan:** `_rerun/partials/partial_plan_of_attack-01-consequence-chains.md`.
- **Delivered since the report** (wave run, per the area plan): work-window strip with wrap-around, alert ranking/dedupe/critical floor, HUD deadline pin, herd care-due card.
- **Still open:**
  - No pairing card: header compatibility is enforced by the engine but the dashboard never shows the crop scope or the reason before dispatch; `headerLoss` (`machine-dossier.ts:1117-1145`) reads width/loss/settings keys only.
  - No combine settings panel: the dossier prints whatever settings a record carries, with no concave/fan/rotor/sieve controls, no loss-per-setting estimate and no presets.
  - No harvest dashboard: tank level (`protocol.ts:1047-1048`), truck availability and bin space are never shown together, and there is no pause banner naming the blocking cause.
  - No unload action anywhere in the catalog, so grain cannot move from combine to truck or bin through the UI.
  - The grain lot card is split across the storage passport (`storage-desk.tsx:102-160`) and holding badges (`:378-439`); cracked-kernel dockage and contamination chips are not grouped on one card, and the wet-holding clock is a badge, not a countdown.
  - The dryer is asset metadata only: the batch queue is explicitly not persisted (`equipment-desk.tsx:1482-1484`), so capacity and cost cannot be planned.
  - No rock-strike record: `machinery.ts:399-425` prices header breakage but the journal shows only a generic result line.
  - No header/combine sale deductions by reason; the auction check names dependent orders only (`machine-dossier.ts:617-631`).
  - No rejected header/unload code in the cockpit; the receipt (`journal-panel.tsx:160-197`) shows the code through `explainCode`.
  - No wet-grain or tank-nearly-full warning surface; storage flags are post-hoc (`storage-desk.tsx:193-203`).
- **Verification:** 2026-12-13 wave audit (area plan wave status); not spot-checked in source in this pass.
