# Corn - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/consequences/crops/01-corn.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported. The dashboard publishes the pieces of a corn season - stand emergence and a replant verdict (`src/_astro/src/components/game/field-stand-card.tsx:440-541`), a harvest-moisture readout that labels estimates and prints safe-storage and severe gates (`src/_astro/src/components/game/crop-desk.tsx:2086-2123`), storage heating and wet-holding flags (`src/_astro/src/components/game/storage-desk.tsx:297-313`), and grade, dockage and mycotoxin discounts (`src/_astro/src/game/lot-quality.ts:57-182`). The verbs exist (`plant`, `spray`, `irrigate`, `harvest`, `dry-grain`, `sell-spot` in `src/_astro/src/game/action-catalog.ts:159`, `:235`, `:254`, `:264`, `:834`, `:713`). What is missing is the player's causal chain: no V6-VT-R1-R6 stage ribbon, no planting-date control with the optimum marked, no tassel-stress card and no field-level history that carries weed seedbank or compaction across the year boundary.

## What the prompt asks for

- Baseline: field id, stand GDD/stage, plant date vs the Apr 25-May 20 optimum, soil moisture, compaction, weed seedbank, N sufficiency, seed/fertiliser stock, queued work and opening NAV in one place.
- Trigger in player words: planted past the window, frost at V6-VT, no spray at high leaf wetness, no harvest by Nov 10, or a wet lot binned warm.
- Immediate damage: a failed/thinned stand, infection pressure, compacted ground or a lot with moisture, grade and dockage.
- Delayed degradation: planting-date loss, frost, crusting, hail/green-snap, water and N stress at tassel, shatter/lodging and wet-holding shrink under visible bounds.
- Spread: next field, shared combine/crew, common bin, buyer and next year's continuous-corn penalty.
- Persistence: thin stand, compaction, weed seedbank, pathogen pressure, wet lot and receivable survive the year boundary.
- Observation: cause, severity, field and lot ids, deadline and enabling action while loss is reversible.
- Recovery: price replant, spray, drying, aeration and disposal once, with residual damage kept.
- Refusal and valuation: every outlet consumes the same grade, moisture and mycotoxin truth, including contract fallback.
- Settlement: reconcile seed, fuel, drying, inventory, cash and NAV exactly once.
- Keep hybrid/field/header/lot/outlet as pickers; no SKU, lot id or outlet id typed.
- Keep estimates labelled and missing measurements as "not measured"/"not tested", never dry or clean.

## Current UX support

Legend: yes = dedicated player surface; partial = generic form, read-only gauge or shared component; no = nothing in the dashboard reads or lets the player do it.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Field header: crop, stage, GDD, stand, moisture, N | partial | partial | no | `FieldDesk` GDD `src/_astro/src/components/game/field-desk.tsx:225-233`; `StandCard` `src/_astro/src/components/game/field-stand-card.tsx:440-541` |
| Planting window / optimum / date factor / frost band | partial | no | no | `plantingWindows` `src/_astro/src/game/crop-plan.ts:642`; frost pocket `field-desk.tsx:1098`, `:1290`; date not bounded in `plant` `action-catalog.ts:159-167` |
| Stand emergence, crust loss, replant verdict | yes | partial | no | `StandCard` `field-stand-card.tsx:440-541`; population vs target gauge `:504-540` |
| Weed seedbank / compaction readout | partial | partial | no | pest pressure vs threshold `field-stand-card.tsx:383-393`; no named seedbank or compaction row |
| Tassel water and N stress at R1 | no | no | no | no tassel surface in `crop-desk.tsx` or `field-desk.tsx`; generic `irrigate`/`fertilize` `action-catalog.ts:225-262` |
| Harvest readiness: moisture estimate, safe band, window | yes | partial | no | `readiness.moisture` `crop-desk.tsx:2086-2123`; `grainMoistureGates` `src/_astro/src/components/game/market-desk.tsx:1246` |
| Grain bin: moisture, heat, spoilage, days held | yes | partial | no | `storage-desk.tsx:251-313`, lot table `:847-869` |
| Mycotoxin / grade / dockage on a lot | yes | partial | no | `lot-quality.ts:57-182`; sample grade `:182-184` |
| Plant / spray / irrigate / harvest / dry verbs | partial | yes | no | `action-catalog.ts:159`, `:235`, `:254`, `:264`, `:834` |
| Sale gate: price, moisture discount, refusal, release | yes | partial | no | `SaleGateBanner` `src/_astro/src/components/game/sale-gate-banner.tsx:48-140`; `buyerComparison` `lot-quality.ts:345` |
| Work orders / crew / machine / missed aeration duty | partial | partial | no | `WorkOrdersDesk` `src/_astro/src/components/game/work-orders-desk.tsx:77`, capacity `:184-200` |
| Estimate vs settled distinction on readouts | yes | partial | no | forecast line `field-stand-card.tsx:286-295`; readiness estimate `crop-desk.tsx:2089-2101` |
| History: cause, magnitude, field/lot chain | partial | partial | no | `HistoryDesk` `src/_astro/src/components/game/history-desk.tsx`; `JournalPanel` `journal-panel.tsx:129` |
| Year-boundary carry-over of weed/pathogen/compaction | no | no | partial | History tab lists current records `animals-desk.tsx:2130-2135`; `carryover-plan.ts` |
| Preview + receipt with delta and cost | yes | yes | no | `Stage` `src/_astro/src/components/game/action-dialog.tsx:115`; receipt `:1043-1085` |

## Gaps

- There is no stage ribbon. `FieldDesk` prints `standStage` as a plain table cell (`field-desk.tsx:783-827`) and `StandCard` prints emergence/crust/replant (`field-stand-card.tsx:440-541`); no V6/VT/R1/R6 marker or GDD-to-1,425 progress appears.
- Planting date is not a bounded control with the optimum marked. `plantingWindows` exists in `crop-plan.ts:642`, but the `plant` verb (`action-catalog.ts:159-167`) exposes only `machine_id` and `operator` extras, so the date factor and frost band are never shown before commit.
- No tassel card exists. Water stress and nitrogen sufficiency are not projected on the field page; `irrigate` and `fertilize` are generic amount verbs (`action-catalog.ts:225-262`) with no `lb/ac` default against a 148 reference.
- The field card does not separate canopy colour from stand/water/N stress - the misconception the prompt names - because no such rows exist (`field-desk.tsx:225-233`, `field-stand-card.tsx:322-396`).
- Weed seedbank and compaction are named in the prompt but absent: `ConditionList` shows pH, soil water, WFPS, trafficability, drainage and pest pressure (`field-stand-card.tsx:322-396`), not seedbank or compaction.
- The bin entry check is not visible: `storage-desk.tsx:251-313` shows moisture and heating flags, but there is no "not measured" gate before a wet lot is binned.
- Drying has no bounded target control: `dry-grain` is `manage_storage` with `fixedArgs: { action: 'dry_batch' }` (`action-catalog.ts:834-839`), so the safe-storage default and points-removed receipt are not designed.
- History does not cross the year boundary; the tab lists linked current-session records (`animals-desk.tsx:2130-2135`).
- Raw ids print as labels (`lot.lotId` `storage-desk.tsx:190`, `herd.id` `animals-desk.tsx:1985`) and the inbox renders `entry.tool` (`journal-panel.tsx:533`) despite `toolLabel` (`tool-labels.ts:66`).
- Buttons are 28 px (`button.tsx:25`), below 44 px.

## Proposed UX

**Mode presentation.** Guided Farm shows the field and bin pages at level 2, with a level-3 harvest ticket and a calm level-2 bin-heat warning; the stage ribbon and gauges freeze under reduced motion and the receipt is always ARIA-live (`src/_astro/src/components/game/action-dialog.tsx:1065`). Manual keeps plant, spray, irrigate, harvest and dry in schema forms at level 1 (`src/_astro/src/game/action-catalog.ts:159`, `:235`, `:254`, `:264`, `:834`), with bounded numbers and no animation behind the form. The AI cockpit presents field jobs as status, tool-call chips and deltas in the log/timeline (`src/_astro/src/islands/AIScreen.tsx:87`, `:253`, `:636`) with cancel (`:406`), at juice 0-1. The autonomy label stays visible (`src/_astro/src/components/game/farm-summary.tsx:299`, `:303`).

- **Entry and header:** Crops desk → field card → field page. Header carries crop, stage chip, GDD to target, stand fraction, soil moisture, N sufficiency, weed pressure and compaction with units; the autonomy line stays (`farm-summary.tsx:303`).
- **Planting card (reuse `plantingWindows`, action dialog):** a date picker bounded to the open window with the optimum marked, showing the date factor and frost band as labelled estimates before commit; hybrid and field as pickers, acres bounded by the field.
- **Stand card (reuse `StandCard`):** emergence, crust loss, population vs target and the engine's replant verdict; "Replant" appears inside the card with seed and field-work cost and a receipt that keeps the thinned stand on record.
- **Tassel card (new):** water-stress band at R1, N top-dress action with `lb/ac` bounded and defaulted to the deficit, and heat note against the ceiling; the `irrigate`/`fertilize` verbs are reused but wrapped in a preview that names the stress.
- **Harvest and drydown card (reuse `readiness.moisture`, `grainMoistureGates`):** estimated moisture, shatter/lodging risk, the harvest window and required horizon; a lot is created with moisture, grade and combine loss.
- **Grain bin page (reuse `StorageDesk`):** moisture with "not measured" distinct from a low reading, safe-storage line, mycotoxin risk index, heat risk, days held and spoilage to date; Dry/Aerate actions are one-tap priced actions ending on a receipt with points removed and shrink.
- **Sale gate (reuse `SaleGateBanner`, `buyerComparison`, `lot-quality`):** bushels × price, moisture discount, dockage, mycotoxin reason and cash after; a refused lot keeps the reason and the next valid outlet.
- **Records and plan queue:** stage scout → spray → harvest → dry; a skipped aeration duty appears as a missed task in `WorkOrdersDesk`; keep the history expander for field and lot causes. No new desk is required.

## Data and server needs

- Session GET publishes `session.view()`, `latestTurnContext()` and `currentInbox()` (`src/_elysia/app/src/routes/sessions.ts:58-65`); preview and history routes exist (`:144-159`, `:182`). The UI needs per-field projection of: GDD/stage, plant date and date factor, frost band, soil moisture, compaction, weed seedbank, N sufficiency, tassel water stress, shatter/lodging risk, harvest horizon, and per-lot moisture, grade, dockage, mycotoxin index, heat and days held.
- Publish the bounded plant date and hybrid choice through the tools endpoint (`sessions.ts:163`) and the action schema; the client must not invent a date factor.
- Publish the drying result (points removed, shrink) on the receipt; `dry-grain` currently carries no target (`action-catalog.ts:834-839`).
- Keep raw ids in technical details; use `toolDisplayName` (`tool-labels.ts:80`) for inbox rows instead of `entry.tool` (`journal-panel.tsx:533`).
- Server redaction covers provider keys and provenance (`src/_elysia/app/src/redact.ts:26-45`, `:47-74`); preserve autonomy label (`farm-summary.tsx:299`, `:303`).

## Accessibility

- Keyboard: Crops desk → field → tab/action → confirm; dialog focus trap and Escape discard (`action-dialog.tsx:76`, `:264`).
- Stage, stress, frost and mycotoxin are icon + text, never colour alone; estimates carry a text label (`crop-desk.tsx:2089`).
- Numbers carry bu/ac, %, lb/ac, ¢/bu and bu in tabular figures (`field-stand-card.tsx:325-396`, `action-dialog.tsx:769`).
- 44 px targets are not met by `size="sm"` (28 px, `button.tsx:25`); plant and harvest need 44 px.
- At 360 px the stage ribbon and bin table must stack; `LineTable` and wide field tables need one-column fallbacks (`field-desk.tsx:783-827`).
- Reduced motion: stage ribbon and gauges settle instantly; sound opt-in; ARIA live receipt remains (`action-dialog.tsx:1065`).
- Axe-clean with planting and sale dialogs open; "Sell lot" accessible name includes bushels (`action-inputs.tsx:388` pattern).

## Player mental model and learnability

- **Prerequisites:** corn needs heat, water, nitrogen and a harvest before frost; grain above safe moisture spoils.
- **Likely misconception:** "a green field is a healthy field." The field card must separate canopy colour from stand, water and N stress.
- **First success:** planting inside the optimum window and watching a clean stand come up.
- **Teaching order:** plant window → scout/spray → tassel water and N → harvest moisture → drying/storage → sale/refusal → continuous-corn legacy.
- **Safe practice:** Practice mode with a fixed seed; planting and spraying previewed; a bad lot can be fed or disposed instead of sold.

## Usability risks

- **A late planting looks fine until frost** - prevention: planting card shows date factor and frost band before commit; recovery: replant or accept, with both costs shown.
- **Wet grain is binned as if dry** - prevention: bin entry check reads safe-storage moisture and shows the gap, with "not measured" distinct; recovery: dry or aerate, spoiled share kept visible.
- **A mycotoxin refusal is read as a UI bug** - prevention: sale gate names test, threshold and release path; recovery: history shows the lot's chain.
- **Trust risk: projected yield is trusted as final** - prevention: label and style estimates differently; recovery: settled harvest replaces it with a "settled" stamp.
- **A date past the optimum is accepted without visible cost** - prevention: date control marks the optimum and prices the loss in preview; recovery: replant stays an option.
- **Disabled option with invisible reason** - prevention: keep refused outlets/hybrids listed with the gate reason under the control (`action-inputs.tsx:221-223`); recovery: dry and retry.

## Emotional experience and pacing

- **Before:** ownership and quiet optimism - the field is an investment.
- **During:** attention at tassel and harvest, with a knot when the forecast turns; decision surfaces stay calm.
- **After:** relief for a clean lot, sober acceptance for a discounted one.
- **Peak and ending:** the settled harvest ticket is the peak; the December bin review is the ending. Remove shame, keep weight.

## Juice and feedback moments

- **Stand emerges** (level 2): rows fill over a beat and stand fraction counts to the settled value; reduced motion: final rows; sound: soft rustle, opt-in.
- **Harvest ticket settles** (level 3): bushels, moisture discount and grade on one ticket; reduced motion: final ticket; sound: mechanical thrum, opt-in.
- **Bin heat warning** (level 2): calm amber card with moisture gap and aeration action; reduced motion: static card; sound: one low note, opt-in.

## Open questions

- How much of the yield-factor math should a student see before it becomes a spreadsheet?
- Should a refused lot stay in the bin view or move to a dedicated problem-lot queue?
- Does the continuous-corn penalty teach rotation better as a next-season forecast or a settled bill?
- Can a stage ribbon be useful without a crop-specific stage model in the observation?

## Acceptance criteria

- [ ] A student can plant, scout, harvest, dry and sell without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has preview and confirmation (`action-dialog.tsx:115`).
- [ ] Results appear in journal/inbox and are inspectable (`journal-panel.tsx:129`).
- [ ] A late planting shows frost risk and date factor before commit.
- [ ] Water and N stress at tassel are visible before yield is lost.
- [ ] A wet lot shows moisture, heat and spoilage before the sale.
- [ ] Every outlet consumes the same grade, moisture and mycotoxin truth.
- [ ] A recovery is charged once and leaves residual damage on the record.
- [ ] Weed seedbank, compaction and continuous-corn penalty survive the year boundary.
- [ ] Hybrid, field, header, lot and outlet are pickers; no id typed or used as label.
- [ ] Drying target bounded and defaulted to safe storage; receipt shows points removed and shrink.
- [ ] Sale preview shows bushels, price, discount, dockage and cash after; estimates labelled.
- [ ] Field page and bin table at 360 px have no horizontal overflow; axe serious/critical clean.

## Core dependencies (out of scope)

- GDD, stress, frost and disease models are engine calibration; the UI displays them and never recomputes.
- Moisture discounts, grade bands and mycotoxin thresholds are catalog/engine truth.
- Settlement, bin spoilage and NAV are engine settlement; the UI reconciles the ticket but never mints a price.
- A crop-specific stage ribbon, bounded plant-date factor and year-boundary persistence of weed/compaction need engine observation support; without it the UI keeps an honest unavailable state rather than inventing a stage or a factor.
