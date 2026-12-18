# Grain storage and drying - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/consequences/equipment/06-grain-storage-and-drying.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Storage desk is a real keeper's board with structure health, lot passports, wet-holding and heating flags, prep freshness and an alert list, and the generic storage form now carries a bounded target-moisture field with a settled-line receipt. But drying is still a single generic action, the dryer is an asset readout with no batch planner, air temperature is projected and never shown, and aeration, bin entry and inspection exist only as uncurated tool-form options.

## Since the last report

Previous findings re-checked statically against the current tree; no tests were run this pass.

- **Fixed** - "there is no target-moisture input at all". `manage_storage` now exposes `targetMoisturePct` bounded 8-25%, step 0.5, unit `%`, default 15 (`action-fields.ts:751-763`), reached through the curated `Dry stored grain` action (`action-catalog.ts:833-840`).
- **Partly fixed** - the in-dialog receipt: the shared receipt stage now derives settled lines from the tool's details, including moisture/bushel/quantity-shaped keys (`action-dialog.tsx:1006`, `settlement-preview.ts:37-50`, `:63-71`), and keeps "Do another" (`action-dialog.tsx:1127-1131`). There is still no drying-specific block of bushels in -> out and no batch identity on the receipt.
- **Partly fixed** - the heating band: `structureStatus` returns word labels Healthy / Watch / Heating / Failed with a reason (`storage-desk.tsx:97-150`) and the detail prints the reason (`:469-471`). The implicated lot ids and a one-click action are still missing.
- **Remains** - no batch planner preview (`equipment-desk.tsx:2657-2702`); `DryerAssetView.airTemperatureC` unrendered (`protocol.ts:3427`; no frontend reads it); aeration a raw option (`action-fields.ts:193`); bin entry a dead end (`action-fields.ts:191`, `storage.ts:2382`); no inspection calendar (`protocol.ts:1531-1548`); mixing only explained after the fact (`lot-quality.ts:136-139`); dryer card mixes gallons and L/bu (`equipment-desk.tsx:2671-2691`); `binDustRisk` unread (`protocol.ts:2327-2330`); no calm/watch/heating band with lot ids and an action (`storage-desk.tsx:97-150`).
- **Remains** - the previous pass's raw-id finding: structure ids print inline in rows, detail headings and meter labels (`storage-desk.tsx:456`, `:476`, `:682`, `:701`).
- **Remains** - the previous pass's axe failure on the drying dialog (`label-content-name-mismatch`) is consistent with the raw-id labels above; not re-tested this pass.
- **Newly found** - the structure detail's "Enabling tool" row prints the raw tool name as a value (`storage-desk.tsx:443`).
- **Newly found** - the alert list prints the raw alert code and, when no action matches, "Next step: {enablingTool}" (`storage-desk.tsx:777-809`), the same tool-name leak the probe annotated as `get_elevator_slots`.

## What the prompt asks for

- Bin and silo cards: capacity used, condition, due day, failed flag, contents and an air/aeration indicator.
- A lot card: moisture, temperature, grade, bushels, wet-holding clock, prep stamp and co-stored neighbours.
- A drying desk: batch planner at 500 bu/h, per-call maximum, target moisture, air temperature against the 60 C ceiling, fuel, fee and expected shrink, each labelled estimated until settled.
- A heating-risk readout as a simple band - calm, watch, heating - with the silo or lot ids involved.
- A bin safety and entry card: crust, oxygen, temperature, and a clear "entry not allowed" state with the reason.
- An inspection calendar: `grain_bin` on day 160, `silo` on day 210, each with overdue days.
- Store, dry, aerate, transfer, clean/prep, bait, inspect/repair, commercial dry and dispose actions with bounded inputs and units.
- Before/after numbers: moisture in and out, bushels lost to shrink, fuel, fee, heat-damage risk and post-batch grade risk.
- Warnings for the wet clock, heating, safe-moisture breach, full bin, mixing past the spread limit, overdue inspection, failed structure, unsafe entry and an over-limit batch.
- A deal block before Confirm and an in-dialog receipt with "Do another".
- Accessibility: keyboard path, icon-plus-text risk, C/F and % units, reduced motion, tooltips, 360 px fit and a colour-independent heating band.

## Current UX support

Legend: yes = the dashboard does this today; partial = some of it exists; no = nothing in the dashboard does this.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Bin and silo cards with capacity, condition and status | yes | yes | partial | Structure list with capacity meter and status chip `storage-desk.tsx:650-762`; status from published flags `:97-150`; `StorageStructureView` `protocol.ts:1531-1548` |
| Lot card with moisture, temperature, grade and clocks | yes | yes | partial | Lot passport `storage-desk.tsx:168-227`; hints with wet hold, heating gate and holds `:241-366`; `StorageLotView` `protocol.ts:1550-1592` |
| Heating-risk band | partial | partial | partial | Word band `storage-desk.tsx:97-150`, reason `:469-471`; risk table `:811-885`; no lot ids or action in the band |
| Drying batch planner with bu in/out, fuel, fee and shrink | no | partial | no | Dryer asset card `equipment-desk.tsx:2657-2702`; `DryerAssetView` `protocol.ts:3421-3430`; `dry_batch` is one storage option `action-fields.ts:185-198` behind `action-catalog.ts:833-840` |
| Air temperature against the ceiling | no | no | no | `DryerAssetView.airTemperatureC` projected `protocol.ts:3427` and never rendered; ceiling `drying.ts:1893`, guard `storage.ts:2307` |
| Aeration control | partial | partial | no | `aerate` is a storage option `action-fields.ts:193`; engine `storage.ts:2388-2389`; no card, hours default or air-availability readout |
| Bin safety and entry card | no | partial | no | `enter_bin` option `action-fields.ts:191`; engine `storage.ts:2110`, `:2382`; no crust/oxygen card in the dashboard |
| Inspection calendar per structure | no | no | no | `StorageStructureView` has no due day `protocol.ts:1531-1548`; `InfrastructureDeskView.structures` has none either `:2296-2307`, though `assets` carry `dueDay` `:2312` |
| Mixing preview on transfer | partial | partial | no | `move` is a storage option `action-fields.ts:197`; mixing appears only after the fact `lot-quality.ts:136-139`, `:264-266`; spread limit `storage-logistics.ts:1153` |
| Prep and bait | partial | partial | no | `prepAction`, `protectAction`, `repairAction` in the structure detail `storage-desk.tsx:445-516`; options `action-fields.ts:185-198` |
| Commercial drying | no | no | no | Only the elevator moisture dock sentence in the haul estimate `haul-plan.ts:66-70`; the elevator matrix is not projected `haul-plan.ts:131-147` |
| Dispose a lot | yes | yes | partial | `dispose` action `action-catalog.ts:825-832` |
| Alerts with a next action | partial | partial | partial | Alert list with the enabling action button `storage-desk.tsx:777-809`; raw codes and raw tool fallback |
| In-dialog receipt for drying, aeration, transfer | partial | partial | partial | Shared receipt stage `action-dialog.tsx:1043-1134`; settled lines from details `:1006`; no drying-specific lines |

## Gaps

- The drying desk does not exist. `dry_batch` opens a generic tool form, and the dryer card itself says "Batch queue is not persisted yet, so only the asset is shown" (`equipment-desk.tsx:2699-2701`).
- No batch planner preview: bushels in -> out, shrink, fuel litres x price, the drying fee, heat-damage risk and the post-batch grade risk are never shown together before Confirm.
- `DryerAssetView.airTemperatureC` (`protocol.ts:3427`) is published but never rendered, so the 60 C ceiling cannot be taught or checked even though the engine guards it (`drying.ts:1893`, `storage.ts:2307`).
- Aeration is a raw option (`action-fields.ts:193`) with no structure picker, hours default, air-availability state or outcome readout; the engine does return `airTemperatureC` from an aeration (`storage.ts:1705-1727`).
- Bin entry is a dead end in the dashboard: `enter_bin` is an engine action (`storage.ts:2110`, `:2382`) with no safety card, no crust/oxygen/temperature text and no authorised-procedure path.
- There is no inspection calendar for `grain_bin` (day 160) or `silo` (day 210); the structure projection has no due day, so the prompt's dates cannot be shown even as text (`protocol.ts:1531-1548`).
- Mixing is explained after the fact (`lot-quality.ts:136-139`, `:264-266`), not previewed at the transfer dialog with the receiving lot's moisture and the spread against the 2% limit (`storage-logistics.ts:1153`).
- The dryer card shows fuel in gallons (`equipment-desk.tsx:2684-2691`) while the engine rate is L/bu (`:2671-2673`), so units are mixed on one card.
- Bin dust risk is projected (`protocol.ts:2327-2330`, `observation.ts:2562`) and read by no frontend component.
- The heating alert is a badge and a table row; there is no calm/watch/heating band with the implicated lot ids and one action, and no aeration action beside the heating flag.
- Raw structure ids and tool names appear outside a disclosure (`storage-desk.tsx:443`, `:456`, `:476`, `:682`, `:701`, `:789`, `:793`).

## Proposed UX

- **Storage board** (Storage desk): one card per structure with a fill meter, condition, prep chip, storm/flood chips and a Status chip whose words are the band (Healthy / Watch / Heating / Failed). Clicking a card opens its detail inline, never a second panel.
- **Lot card** as the unit of truth: product name, bushels, moisture, temperature, grade, wet clock "6h of 24h", prep stamp, co-stored lot count and a plain heating line ("watch - silo 2, 18 C, 19%"). Each number carries a unit and "not published - sensor has no value" when absent.
- **Drying desk** (Equipment desk, replacing the read-only dryer section): a batch planner with lot picker, target moisture slider bounded to the safe band, air temperature field bounded to 60 C, and a live block: bushels in -> estimated out, shrink, fuel L x price, drying fee, round cost and cash before -> after, with heat-damage risk as a word band. Confirm opens the engine action; the receipt keeps the settled numbers.
- **Aeration control**: structure picker, hours defaulted to one night, a one-line air state ("cool night, low humidity" or "air not available - not published"), and the expected temperature move labelled as an estimate.
- **Bin safety card**: when a lot is heating or a structure has failed, the entry action is disabled with the reason in words ("entry not allowed: crust and low oxygen") and the authorised procedure beside it; Escape returns focus to the bin card.
- **Inspection strip**: `grain_bin` and `silo` rows with due day and overdue days, a "book inspection" action, and the spoilage consequence text when overdue.
- **Transfer dialog** with the receiving structure's free space, the receiving lot's moisture and the spread against the limit, and a mixing verdict before Confirm.
- **Primary flow**: notice a Watch/Heating card -> open the lot -> choose dry, aerate, move or inspect -> see the deal -> Confirm -> read the receipt -> the card returns to its settled band.
- **Progressive disclosure**: the board shows status only; lot detail opens one lot; the drying planner is one drawer with three fields; inspection and prep live in the structure detail.

## Data and server needs

- Add `dueDay`, `overdueDays`, `failed` and an aeration/air state to `StorageStructureView` (`protocol.ts:1531-1548`), or publish the inspection rows as their own typed slice.
- Surface the dryer batch limits (per-call maximum, hours per call) and the air temperature from `DryerAssetView` (`protocol.ts:3421-3430`); the engine already has the provisional operating window (`storage.ts:115-116`, `:564-590`).
- Expose the bin-entry safety readout (crust, oxygen, temperature, allowed) from the engine (`bin-entry.ts`), or mark it "not published" so the card is honest.
- Add a transfer preview with the receiving lot's moisture and the spread verdict; `StorageLotView` already carries moisture (`protocol.ts:1557`) and the engine has `binMixingSpreadPct` (`storage-logistics.ts:1265-1278`).
- Carry the drying batch identity and its settled lines (bushels in/out, moisture, grade, fuel, fee) into the receipt; the engine comment around `storage.ts:1117` notes the batch ledger id.
- Read `binDustRisk` (`protocol.ts:2327-2330`) on the storage board or drop it from the wire contract.
- Publish commercial drying as a priced elevator service in the destination board, or keep it explicitly "not published" (`haul-plan.ts:131-147`).

## Accessibility

- Keyboard path: Storage desk -> structure card -> lot passport -> action -> Confirm -> receipt; Escape closes one layer and returns focus to the card that opened it.
- Heating, moisture, entry safety and failure are icon plus text; the band is words and numbers ("watch - silo 2, 18 C, 19%"), never amber alone.
- Bushels, moisture %, temperature C or F, fuel L and money with tabular figures; the dryer card uses one unit system at a time.
- Reduced motion: gauges settle instantly; the risk band changes without pulsing (`juice.ts:11-16` sets the mode levels, `:30-32` only pulses attention at level 2 and above).
- Tooltips for wet holding, mycotoxin, co-storage, aeration and entry safety from `glossary.ts`.
- The drying drawer and lot card fit 360 px with no horizontal overflow; steppers, the air-temperature field and Confirm are 44 px targets.
- Accessible names must not mix a visible word with a hidden raw id - the `label-content-name-mismatch` axe finding on the drying dialog is consistent with the id-bearing meter labels (`storage-desk.tsx:476`, `:701`).

## Player mental model and learnability

- **Prerequisites:** grain spoils when wet or warm; drying costs fuel; a bin is a structure that can fail; some risks continue after the grain looks dry.
- **Likely misconception:** "dry grain is safe grain." The lot card keeps mycotoxin risk and grade history beside moisture so the player sees that drying stops some clocks but not all damage.
- **First success:** drying a wet lot to safe moisture and watching its band fall to calm.
- **Teaching order:** moisture and safe storage -> aeration and temperature -> drying cost -> mixing -> prep and inspection -> heating and mycotoxin -> failure and repair -> disposal.
- **Safe practice:** practice mode; batches are previewed; aeration and transfer are reversible before sale, and a bin that is unsafe to enter says so instead of failing silently.

## Usability risks

- **A student believes a dried lot is fully recovered** - prevention: the lot card keeps mycotoxin risk and grade history beside moisture; recovery: the receipt and journal show what drying did and did not fix.
- **Mixing happens silently during a transfer** - prevention: the transfer dialog shows the receiving lot's moisture and the spread against the limit; recovery: the mixing decision and spoilage share are recorded on both lots.
- **The wet-holding clock is invisible until the grain is refused** - prevention: the clock is on the lot card from the first wet bushel (`protocol.ts:1187-1188`); recovery: a buyer refusal names the moisture and grade.
- **Dryer capacity is believed higher than it is** - prevention: the planner shows the provisional bu/h and the per-call maximum, labelled provisional; recovery: split the batch.
- **A bin with an empty moisture probe reads as dry grain** - prevention: a missing reading shows "not published - sensor has no value", never 0% or a green band; recovery: a manual reading or inspection fills it in.
- **The entry card is a dead end when entry is refused** - prevention: the refusal names crust, oxygen or temperature in text and offers the authorised procedure; recovery: the structure stays selected so the next valid action is one click.
- **A raw id or tool name is mistaken for the action** - prevention: every id lives in a disclosure and every tool chip uses `toolLabel`; recovery: the row still names the human action.

## Emotional experience and pacing

- **Before:** the quiet satisfaction of a full bin and the low hum of responsibility.
- **During:** attentive check-ins - aeration nights, drying runs, a storm warning.
- **After:** calm when the lots are stable; a real sting when a bin heats or fails.
- **Peak and ending:** the peak is opening a bin in spring to find sound grain; the ending is the sale grade and the year's storage ledger. Remove anxiety without removing vigilance: the band informs, it does not nag.

## Juice and feedback moments

- **Drying batch completes** (level 2): the moisture number counts down to the settled value and the band relaxes; reduced motion: final numbers; sound: a low fan tone fading out, opt-in.
- **Bin prep stamped** (level 2): a fresh-year stamp rolls onto the bin card and the spoilage multiplier dims; reduced motion: static stamp; sound: a broom sweep, opt-in.
- **Heating alert** (level 3): the silo card warms to amber with the affected lot ids and one action; reduced motion: static amber card; sound: one low note, opt-in.
- **Structure fails** (level 3): the bin card cracks to a failed state and the contained lots dim; reduced motion: static failed card; sound: a heavy creak, opt-in.

## Open questions

- Should the player see the inside of the grain (temperature probes) or only a risk band?
- How much of the mycotoxin chain should be visible before the buyer discounts it?
- Is commercial drying a good teaching contrast or a shortcut that avoids the lesson?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The lot card shows the wet-holding clock and heating risk from the first wet bushel.
- [ ] Drying shows bushels in and out, fuel, fee and heat-damage risk before the batch runs.
- [ ] Mixing past the spread limit is previewed and its spoilage share is recorded on both lots.
- [ ] Bin inspection due days are visible independently for `grain_bin` and `silo`, and a failed bin's spoilage step is shown.
- [ ] Bin entry refusal names the reason and the authorised path.
- [ ] Spoilage, fees, fuel and sales reconcile once in the ledger.
- [ ] No raw structure id, tool name or JSON appears on the storage desk; a lot or bin is named in words with its id only in a disclosure.
- [ ] Air temperature is bounded to the 60 C ceiling, target moisture is unit-labelled and defaulted, and an unpublished number reads "not published", not 0.
- [ ] The drying desk shows bushels in -> out, fuel, fee and cash before -> after before Confirm, and the batch ends in a receipt with "Do another".
- [ ] The drying dialog is 360 px overflow-free and axe serious/critical clean, and the heating band is readable without colour.

## Core dependencies (out of scope)

- Drying is an engine procedure with provisional capacity (`storage.ts:115-116`, `:564-590`); there is no dryer machine id, and no UI should invent one.
- Wet-holding clocks, heating, spoilage, grade decay, structure failure, bin-entry safety and settlement are engine models; the UI displays them (`storage.ts:2348-2389`).
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.
