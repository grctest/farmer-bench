# Potato harvester (2-row trailed) - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/equipment-29-potato-harvester-2row.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the harvester, root-storage tools, clamp handling and lot passports exist, but there is no pre-lift dialog, no root-storage capacity preflight, no grade/cure panel and no bruise or damage feedback, so storage stays an invisible bottleneck rather than the drama the prompt wants.

## What the prompt asks for

- A shop card with the 2-row trailed badge, 1.8 m width, 2 ac/h, potato-only scope, 150 hp, three labelled prices, a 35-day delivery pill and a "Compare with hiring" button.
- A pre-lift dialog: acres, expected tonnes/cwt, soil moisture, stone class, frost forecast, bruise-risk meter, storage destination with free capacity, pass hours and a cost preview.
- A pass card (tonnes, storage fill, slow-pass note, boundary-respecting stop) and a cure/grade panel (cure stage, temperature band, grade chips, damage reasons, projected value).
- A storage handoff that checks capacity and blocks lifting with an explained reason when the cellar is full.
- A journal entry with acres, tonnes, grade, damage, fuel, hours, condition and cash, plus an in-dialog receipt.
- Warnings for stones, frost, mud and a worn machine that reduce pace or raise breakdown risk.
- The full lifecycle: acquire, lift, cure, store, service, repair, winter lay-up, resell.
- An AI trace showing the planned lift, chosen pass, refusals and final cure/grade outcome.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Shop card: prices, 35-day lead, hp | partial | yes | no | `shop-dialog.tsx:246-308`; lead from `equipment.json:887`; `2 ac/h` is in `DealerMachineView.acresPerHour` (`protocol.ts:2904`) but not rendered |
| Compare own vs lease vs hire | partial | partial | no | `shop-dialog.tsx:324-425` compares new/used/lease; hire lives in the separate contractor desk and is not linked from the card |
| Pre-lift dialog with risk and cost | no | partial | no | Harvest readiness shows moisture only (`crop-desk.tsx:2060-2148`); field conditions add frost/compaction (`machine-dossier.ts:1253-1351`) |
| Storage destination with free capacity | partial | partial | no | `structureId` options are bare "Structure <id>" labels (`entity-options.ts:376-385`); `StorageDesk` shows free capacity separately (`storage-desk.tsx:404-446`) |
| Storage-full blocks lifting | partial | partial | no | `BIN_FULL` preflight covers bushel lots only (`crop-completion-harvest.ts:679-737`); root lots are cwt so no preflight runs |
| Pass card with tonnes and fill | partial | partial | partial | Work-order progress bar (`work-orders-desk.tsx:92-150`); no storage fill bar |
| Cure/grade panel with damage reasons | partial | partial | no | Potato curing copy (`lot-quality.ts:858-860`), grade in the lot passport (`lot-quality.ts:441-447`); no damage reasons or projected value |
| Root store: temperature, RH, clamp | partial | yes | no | `store_root_crop` (`storage.ts:2790-2798`), `configure_root_store` (`storage.ts:3198-3206`), clamp shown in `storage-desk.tsx:263,290` |
| Journal entry with tonnes/grade/cash | partial | yes | partial | `ReceiptStage` (`action-dialog.tsx:883-981`), `OutcomeBanner`, `journal-panel.tsx:77-166` |
| Stone/frost/mud/bruise warnings | partial | partial | no | Stone survey (`field-ops-plan.ts:35`), frost/wind in `machine-dossier.ts:1322-1349`; no bruise estimate |
| Service/repair/lay-up/sale | partial | yes | no | `equipment-desk.tsx:1758-1791,1983-2047`; workshop groups `equipment-desk.tsx:65-73` |
| AI trace of lift and outcome | no | no | partial | `DecisionTracePanel` only in `RunDetail.tsx:580`; rounds of tool calls, no grade outcome |
| No raw store/machine/worker ids | no | no | no | `equipment-desk.tsx:271` prints the machine id; `Copy id` at `1349-1357`; lot and structure ids on every row |

Legend: `yes` = the whole requirement is visible and operable; `partial` = some of it is visible or it is buried; `no` = absent. Paths are relative to `src/_astro/src/` unless they name another package.

## Gaps

- The 2-row harvester is indistinguishable from every other machine in the UI: no potatoes anywhere in `src/_astro/src` except storage curing copy (`lot-quality.ts:623-624,838-859`).
- The pacing number (2 ac/h) and the 35-day lead never meet the frost window; the delivery `DateWindow` (`equipment-desk.tsx:1584-1614`) shows arrival but not "after your lift window".
- There is no pre-lift deal: the harvest dialog exposes machine and operator only (`action-catalog.ts:260-268`), and every risk input (`frostOverride`, `trafficOverride`, zone scope) is buried under "More arguments" (`action-dialog.tsx:623-692`).
- The destination picker cannot tell a full cellar from an empty one: structure options carry no capacity (`entity-options.ts:376-385`) while the capacity is already on the storage desk.
- Root lots have no storage preflight, so a full cellar surfaces as a late refusal or a stored-in-inventory lot rather than a block before the pass (the prompt itself lists this as a core dependency; `crop-completion-harvest.ts:679-737` confirms only bushel lots are checked).
- Grade and damage are not money anywhere: the passport shows a grade string, but sugar/quality value factors and damage reasons are engine-only (`engine/crop-quality.ts`).
- Cure is a sentence of guidance, not a stage with a temperature band and a countdown (`lot-quality.ts:858-860`).

## Proposed UX

- **Shop card:** 2-row trailed badge, `1.8 m`, `2 ac/h`, `Potato only`, `150 hp`, and the three prices on labelled rows with the 35-day lead as a pill. "Compare with hiring" opens a small own/lease/hire table with cost per acre; if no potato-lift contractor exists the row says "not available yet" instead of inventing one.
- **Lift plan card** for a mature potato field: one panel that answers "can I lift, where will it go, what will it cost?" - acres, expected cwt (with a band), storage destination and free capacity after the load, frost and stone chips, pass hours and a fuel/labour/wear total. Confirm is disabled with each unmet line named above it.
- **Cellar handoff:** the destination picker lists every root store with free cwt and current moisture, disables a full or too-wet one with the reason written out, and links "Sell, move or expand storage".
- **Pass card:** lifted tonnes counting up, storage fill rising, a "slow pass - 2 ac/h" note and a stop that respects the field boundary.
- **Cure and grade panel:** cure stage (curing / holding), temperature band against the catalog 4-10 °C / 90-95% RH band, grade chips, damage reasons (stones, bruise, frost, disease) and projected sale value, labelled "projected from grade and days".
- **Receipt:** field, acres, tonnes, grade chips, damage reasons, fuel, hours, condition and cash, with "Lift another field" and "Sell at grade".
- **Suggestion:** "Book the lift before the frost window" appears only when a potato field is near maturity, with the harvester lead counted backwards.

## Data and server needs

- The lift plan needs a joined projection: field acres, expected root yield and moisture, stone class, frost forecast, root-store free capacity and clamp state, machine condition and fuel. Much of it exists separately (`FieldDeskView`, `StorageDeskView`, `EquipmentDeskView`, `MachineView`), but no single response serves it.
- `store_root_crop` already accepts `temperatureC`, `relativeHumidityPct`, `ventilationOn`, `clampCondition` and `clampHoldDays` (`storage.ts:2797-2798`); the frontend needs a curated form that surfaces them instead of raw arguments.
- The structure picker needs capacity and moisture in `EntityOption.detail` (`entity-options.ts:376-385`); the storage desk already computes free space (`storage-desk.tsx:404-446`).
- Root-storage capacity preflight at harvest is engine work (the prompt says so; the bushel-only check is `crop-completion-harvest.ts:679-737`).
- The grade panel needs sugar-beet-style root quality fields published on the lot: grade, damage reasons, cure stage and days, and a projected value factor, not just a grade string (`protocol.ts:1474-1514`).

## Accessibility

- Keyboard path field -> action -> storage -> confirm; the action dialog traps and restores focus (`action-dialog.tsx:137,229-235`).
- Grade and damage must use text plus colour; the passport's tone classes (`lot-quality.ts:1058`) cannot be the only signal.
- Units on every figure: `ac`, `cwt`, `t`, `%`, `h`, `L`, `°C`; tabular numbers in the receipt (`action-dialog.tsx:711-723`).
- The storage fill bar needs an accessible label in the form "Cellar: 820 of 1,000 cwt" - the storage desk already does this with `role="meter"` (`storage-desk.tsx:476-489`).
- Reduced motion is global (`styles/global.css:216,263-274`); the tonne count-up must end on the settled value and be skippable.
- At 360 px the pre-lift panel and handoff stack in one column; the two-column `dl` in `FieldList` (`equipment-desk.tsx:206-216`) must collapse rather than overflow.

## Player mental model and learnability

- **Prerequisites:** the student has grown potatoes, knows they are stored before sale, and knows a harvester is potato-only.
- **Likely misconception:** the harvester is the bottleneck. Storage is: a full cellar blocks lifting, and the 35-day lead means the machine must be planned before the frost window closes.
- **First success:** lift one field with storage space free, watch the cure/grade panel, and find the stored lot with its grade and value on the storage desk.
- **Teaching order:** own vs lease vs hire -> storage capacity -> pre-lift risks -> the pass -> cure and grade, matching the prompt's chain.
- **Safe practice:** every refusal is non-destructive (no half-lifted potatoes, no cash moved), and the pass stops at a field boundary; the mud/frost force is an explicit override.

## Usability risks

- **Lifting into a nearly full cellar** - prevention: the lift plan shows destination and free capacity after the load, and a full store blocks with "Sell, move or expand storage first"; recovery: the enabling tool is linked (`storage-desk.tsx:780-813` already links alerts to their tool).
- **Ignoring stone or frost risk** - prevention: chips state the effect ("stones can bruise tubers", "frost tonight") before confirm; recovery: wait, pick another field, or accept with an explicit damage warning.
- **Treating the grade as a flag rather than money** - prevention: grade chips carry cwt and dollars; recovery: the sale estimate reconciles the projected value (`sale-estimate.ts:35-143`).
- **Trusting a contractor option that does not exist** - prevention: an honest "not available yet" state; recovery: own or lease is offered.
- **A storage option disabled with no reason** - prevention: every cellar stays listed with free capacity and a written "full" or "too wet" reason; recovery: the refusal links to sell, move or expand.
- **Reading a projected lot value as the settled price** - prevention: label it "projected from grade and days" and keep it apart from the sale ticket; recovery: the journal reconciles projection and actual.

## Emotional experience and pacing

- **Before:** protective tension - the crop you grew is at risk, and the frost clock is running.
- **During:** a slow, careful pass with the storage bar in view, so pace reads as weight rather than lag.
- **After:** pride at a good grade; candid loss at damage, never a scolding interface.
- **Peak and ending:** the cure/grade panel settling is the peak; the stored lot and its value are the ending. Remove the surprise of a rejected load.

## Juice and feedback moments

- **Lift pass** (level 2): tonnes count up while the storage fill rises; reduced motion: discrete updates; sound: opt-in harvester chain (`lib/sfx.ts:43-48`).
- **Grade panel** (level 2): grade chips settle with damage reasons attached; reduced motion: instant; sound: none.
- **Storage-full block** (level 1): the reason and next tool appear in the dialog; reduced motion: same; sound: none.
- **Frost warning** (level 1): the forecast chip turns amber with "lift now or protect"; reduced motion: same; sound: none.

## Open questions

- Is 2 ac/h too slow to play, or does it sell the weight of harvest?
- Do students understand the cure window, or is it just a waiting timer?
- How should the game show that storage is not free - shrink, loss rate, or a dollar figure?

## Acceptance criteria

- [ ] A student can compare owning versus hiring before buying.
- [ ] The 35-day lead and the price/residual/lease figures are clearly distinct.
- [ ] Potato-only scope, 150 hp and 2 ac/h are shown before the pass.
- [ ] Storage capacity is checked before lifting, and a full store blocks with a next step.
- [ ] Stone, frost, mud and bruise risk are visible before commitment.
- [ ] The cure and grade outcome, including damage reasons, is visible afterwards in the journal and on the lot.
- [ ] A bad lift is visibly worth less at sale, not just flagged.
- [ ] Refused actions leave cash, crop and storage unchanged.
- [ ] The AI trace can show the same lift decision and its outcome.
- [ ] No raw store, machine or worker id appears in the lift dialog; all are pickers with human labels and current state.

## Core dependencies (out of scope)

- Potato cure and grade modelling, stone ingestion and bruise math live in the engine; the UI can only display their results.
- A potato-lift contractor service may not exist in the core catalog; the frontend must show an honest unavailable state rather than invent one.
- Full-store preflight currently covers bushel lots only; root-store capacity checks are a core dependency, though the UI should still show cellar capacity from the root-store numbers it can read.
