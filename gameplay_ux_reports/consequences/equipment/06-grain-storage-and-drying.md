# Grain storage and drying - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/consequences/equipment/06-grain-storage-and-drying.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Storage desk is a real keeper's board with structure health, lot passports, wet-holding and heating flags, prep freshness and an alert list, but drying is a single generic action, the dryer is an asset readout with no batch planner, and aeration, bin entry and inspection exist only as uncurated tool-form options.

<!-- test-run-evidence:start -->
## Test run evidence

> 2026-12-16 · `ux_playwright/specs/consequences/equipment/06-grain-storage-and-drying.e2e.ts` · 11 expected · 2 unexpected · 0 flaky · 198 s · seed per test, Guided Farm, slot 1

| Test | Outcome | Evidence |
|---|---|---|
| the Guided Farm reads as plain language, with no JSON or tool names | verified | passed end to end; probe annotation: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS |
| an expensive or irreversible action shows a preview before it is confirmed | verified | passed end to end |
| a turn result is visible in the farm journal and can be inspected | verified | passed end to end |
| The lot card shows the wet-holding clock and heating risk from the first wet bushel | gap holds | gap: wet-holding hours and heating gates render only once a lot is already flagged; nothing shows the clock from the first wet bushel (report; V4 proves advanceWetHoldingClocks runs every phase and gate 6 publishes WET_HOLDING_LIMIT and SILO_HEATING) [assertion: Error: expect(locator).toBeVisible() failed] |
| Drying shows bushels in and out, fuel, fee and heat-damage risk before the batch runs | gap holds | gap: the dryer section shows only the asset (throughput, L/bu rate, condition, fuel) and says the batch queue is not persisted; no batch preview shows bushels in -> out, shrink, fee or heat-damage risk (report; V13/V14 prove the batch is capacity-limited, once-keyed and clears the wet clock, and P6-05 notes the plan reports litres while settlement uses gallons) [assertion: Error: expect(locator).toBeVisible() failed] |
| Mixing past the spread limit is previewed and its spoilage share is recorded on both… | gap holds | gap: mixing is explained after the fact by guidance; no transfer preview compares the receiving lot moisture against a spread limit and no spoilage share is written to both lots (report; V7 proves binMixingSpreadPct is priced and docked, with BIN_MOISTURE_SPREAD_LIMIT_PCT = 2) [assertion: Error: expect(locator).toBeVisible() failed] |
| Bin inspection due days are visible independently for `grain_bin` and `silo`, and a… | gap holds | gap: StorageStructureView carries no due day, so no inspection calendar can show grain_bin and silo independently, and no failed-bin spoilage step is itemised - only a status chip (report; V2 proves the assets are due on day 160/210 and V6 that a failed bin raises spoilage and refuses new stores) [assertion: Error: expect(locator).toBeVisible() failed] |
| Bin entry refusal names the reason and the authorised path | gap holds | gap: there is no bin-safety or entry card - enter_bin is an uncurated engine action - so a refusal never names crust, oxygen or the authorised procedure (report; V17 proves performBinEntry enforces entry safety from state, but P6-01 leaves a dust-refused bin with no cleanup action) [assertion: Error: expect(locator).toBeVisible() failed] |
| Spoilage, fees, fuel and sales reconcile once in the ledger | UNEXPECTED FAIL | Error: expect(locator).toBeVisible() failed · Locator: getByRole('dialog', { name: 'Farm office' }).getByText('Year boundary') · Expected: visible · Error: strict mode violation: getByRole('dialog', { name: 'Farm office' }).getByText('Year boundary') resolved to 2 elements: (artifact: ux_playwright/.campaign/artifacts/chunk-011/consequences-equipment-06--991aa-concile-once-in-the-ledger-/test-failed-1.png, ux_playwright/.campaign/artifacts/chunk-011/consequences-equipment-06--991aa-concile-once-in-the-ledger-/error-context.md) |
| No raw structure id, tool name or JSON appears on the storage desk; a lot or bin is… | gap holds | gap: structures are named in words, but their raw ids also print inline (row, detail and meter labels) outside any disclosure [assertion: Error: expect(locator).toBeVisible() failed] |
| Air temperature is bounded to the 60 °C ceiling, target moisture is unit-labelled and… | gap holds | gap: there is no air-temperature or target-moisture input at all - DryerAssetView.airTemperatureC is projected but never rendered - so the 60 °C ceiling and the unpublished-value rule are not applied (report; V18 confirms the ceiling is a guard-only path, P6-06) [assertion: Error: expect(locator).toBeVisible() failed] |
| The drying desk shows bushels in → out, fuel, fee and cash before → after before… | gap holds | gap: no batch can be planned, so there is no bushels-in -> out, fuel, fee, round cost or cash-before -> after block and no in-dialog receipt with "Do another" (report; the fee and fuel legs are once-keyed engine-side, but P6-05 mixes litres in the plan with gallons at settlement) [assertion: Error: expect(locator).toBeVisible() failed] |
| The drying dialog is 360 px overflow-free and axe serious/critical clean, and the… | UNEXPECTED FAIL | Error: no serious or critical axe violations · expect(received).toEqual(expected) // deep equality · - Expected - 1 · + Received + 3 (artifact: ux_playwright/.campaign/artifacts/chunk-011/consequences-equipment-06--0d027-is-readable-without-colour-/test-failed-1.png, ux_playwright/.campaign/artifacts/chunk-011/consequences-equipment-06--0d027-is-readable-without-colour-/error-context.md) |

- **New truth** - Probe annotation on `the Guided Farm reads as plain language, with no JSON or tool names`: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS
- **New truth** - `Spoilage, fees, fuel and sales reconcile once in the ledger` fails before its gap marker: Error: expect(locator).toBeVisible() failed · Locator: getByRole('dialog', { name: 'Farm office' }).getByText('Year boundary') · Expected: visible · Error: strict mode violation: getByRole('dialog', { name: 'Farm office' }).getByText('Year boundary') resolved to 2 elements:.
- **New truth** - `The drying dialog is 360 px overflow-free and axe serious/critical clean, and the…` fails before its gap marker: Error: no serious or critical axe violations · expect(received).toEqual(expected) // deep equality · - Expected - 1 · + Received + 3.



### Notes

- Axe on the drying dialog reports `label-content-name-mismatch`.
- `getByText('Year boundary')` is a strict-mode violation: 2 elements match - the `Year boundary` heading and the `No carryover is reported yet; it appears after the first crop-year boundary.` paragraph.
<!-- test-run-evidence:end -->

## What the prompt asks for

- Bin and silo cards: capacity used, condition, due day, failed flag, contents and an air/aeration indicator.
- A lot card: moisture, temperature, grade, bushels, wet-holding clock, prep stamp and co-stored neighbours.
- A drying desk: batch planner at 500 bu/h, per-call maximum, target moisture, air temperature against the 60 °C ceiling, fuel, fee and expected shrink, each labelled estimated until settled.
- A heating-risk readout as a simple band - calm, watch, heating - with the silo or lot ids involved.
- A bin safety and entry card: crust, oxygen, temperature, and a clear "entry not allowed" state with the reason.
- An inspection calendar: `grain_bin` on day 160, `silo` on day 210, each with overdue days.
- Store, dry, aerate, transfer, clean/prep, bait, inspect/repair, commercial dry and dispose actions with bounded inputs and units.
- Before/after numbers: moisture in and out, bushels lost to shrink, fuel, fee, heat-damage risk and post-batch grade risk.
- Warnings for the wet clock, heating, safe-moisture breach, full bin, mixing past the spread limit, overdue inspection, failed structure, unsafe entry and an over-limit batch.
- A deal block before Confirm and an in-dialog receipt with "Do another".
- Accessibility: keyboard path, icon-plus-text risk, °C/°F and % units, reduced motion, tooltips, 360 px fit and a colour-independent heating band.

## Current UX support

Legend: yes = the dashboard does this today; partial = some of it exists; no = nothing in the dashboard does this.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Bin and silo cards with capacity, condition and status | yes | yes | partial | Structure list with capacity meter and status chip (`storage-desk.tsx:658-764`); status from published flags (`storage-desk.tsx:96-150`); `StorageStructureView` (`protocol.ts:1455-1472`) |
| Lot card with moisture, temperature, grade and clocks | yes | yes | partial | Lot passport (`storage-desk.tsx:168-227`); hints with wet hold, heating gate and holds (`storage-desk.tsx:241-366`); `StorageLotView` (`protocol.ts:1474-1522`) |
| Heating-risk band | yes | yes | partial | `structureStatus` Heating/Watch/Healthy (`storage-desk.tsx:96-150`); risk table (`storage-desk.tsx:814-885`); `SILO_HEATING` copy (`language.ts:313`) |
| Drying batch planner with bu in/out, fuel, fee and shrink | no | partial | no | Dryer asset card shows throughput, L/bu, condition and fuel (`equipment-desk.tsx:2488-2534`); `DryerAssetView` (`protocol.ts:2946-2955`); `dry_batch` is one storage option (`action-fields.ts:189`) behind `dry-grain` (`action-catalog.ts:830-836`) |
| Air temperature against the ceiling | no | no | no | `DryerAssetView.airTemperatureC` is projected (`protocol.ts:2952`, `observation.ts:3291-3293`) and never shown |
| Aeration control | partial | partial | no | `aerate` is a storage option (`action-fields.ts:189`); no card, no structure hours input, no air-availability readout |
| Bin safety and entry card | no | partial | no | `enter_bin` exists in the engine action list (`storage.ts:2103-2110`, `:2374`); no crust/oxygen card in the dashboard |
| Inspection calendar per structure | no | no | no | `StorageStructureView` carries no due day (`protocol.ts:1455-1472`); Infrastructure assets have one (`protocol.ts:2164-2174`) but bins are structures |
| Mixing preview on transfer | partial | partial | no | `move` is a storage option (`action-fields.ts:192`); guidance explains mixing (`lot-quality.ts:1035-1057`); no receiving-lot moisture or spread check in the dialog |
| Prep and bait | partial | partial | no | `prepAction` and `protectAction` buttons in the structure detail (`storage-desk.tsx:447-518`); `prep_bin` and `bait` options (`action-fields.ts:183-185`); prep freshness chip (`storage-desk.tsx:712-722`) |
| Commercial drying | no | no | no | Only the elevator moisture dock sentence in the haul estimate (`haul-plan.ts:64-71`); the elevator matrix is not projected (`haul-plan.ts:129-142`) |
| Dispose a lot | yes | yes | partial | `dispose` action (`action-catalog.ts:822-828`) |
| Alerts with a next action | yes | yes | partial | Alert list with the enabling action button (`storage-desk.tsx:780-813`); storage codes (`language.ts:304-320`) |
| In-dialog receipt for drying, aeration, transfer | partial | partial | partial | Shared receipt stage with money lines only (`action-dialog.tsx:883-981`); no settled moisture, bushels or grade lines |

## Gaps

- The drying desk does not exist. `dry_batch` opens a generic tool form, and the dryer card itself says "Batch queue is not persisted yet, so only the asset is shown" (`equipment-desk.tsx:2530-2532`).
- No batch planner preview: bushels in -> out, shrink, fuel litres x price, the drying fee, heat-damage risk and the post-batch grade risk are never shown together before Confirm.
- `DryerAssetView.airTemperatureC` (`protocol.ts:2952`) is published but never rendered, so the 60 °C ceiling cannot be taught or checked.
- Aeration is a raw option (`action-fields.ts:189`) with no structure picker, hours default, air-availability state or outcome readout.
- Bin entry is a dead end in the dashboard: `enter_bin` is an engine action (`storage.ts:2374`) with no safety card, no crust/oxygen/temperature text and no authorised-procedure path.
- There is no inspection calendar for `grain_bin` (day 160) or `silo` (day 210); the structure projection has no due day, so the prompt's dates cannot be shown even as text.
- Mixing is explained after the fact by guidance (`lot-quality.ts:1035-1057`), not previewed at the transfer dialog with the receiving lot's moisture and the spread against the limit.
- The dryer card shows fuel in gallons (`equipment-desk.tsx:2515-2523`) while the engine rate is L/bu (`protocol.ts:2949`), so units are mixed on one card.
- Bin dust risk is projected (`protocol.ts:2195-2200`) and read by no frontend component.
- The heating alert is a badge and a table row; there is no calm/watch/heating band with the implicated lot ids and one action, and no aeration action beside the heating flag.
- The generic receipt shows cents fields only (`action-dialog.tsx:905-933`); settled moisture, bushels and grade for a drying batch are not part of it.

## Proposed UX

- **Storage board** (Storage desk): one card per structure with a fill meter, condition, prep chip, storm/flood chips and a Status chip whose words are the band (Healthy / Watch / Heating / Failed). Clicking a card opens its detail inline, never a second panel.
- **Lot card** as the unit of truth: product name, bushels, moisture, temperature, grade, wet clock "6h of 24h", prep stamp, co-stored lot count and a plain heating line ("watch - silo 2, 18 °C, 19%"). Each number carries a unit and "not published - sensor has no value" when absent.
- **Drying desk** (Equipment desk, replacing the read-only dryer section): a batch planner with lot picker, target moisture slider bounded to the safe band, air temperature field bounded to 60 °C, and a live block: bushels in -> estimated out, shrink, fuel L x price, drying fee, round cost and cash before -> after, with heat-damage risk as a word band. Confirm opens the engine action; the receipt keeps the settled numbers.
- **Aeration control**: structure picker, hours defaulted to one night, a one-line air state ("cool night, low humidity" or "air not available - not published"), and the expected temperature move labelled as an estimate.
- **Bin safety card**: when a lot is heating or a structure has failed, the entry action is disabled with the reason in words ("entry not allowed: crust and low oxygen") and the authorised procedure beside it; Escape returns focus to the bin card.
- **Inspection strip**: `grain_bin` and `silo` rows with due day and overdue days, a "book inspection" action, and the spoilage consequence text when overdue.
- **Transfer dialog** with the receiving structure's free space, the receiving lot's moisture and the spread against the limit, and a mixing verdict before Confirm.
- **Primary flow**: notice a Watch/Heating card -> open the lot -> choose dry, aerate, move or inspect -> see the deal -> Confirm -> read the receipt -> the card returns to its settled band.
- **Progressive disclosure**: the board shows status only; lot detail opens one lot; the drying planner is one drawer with three fields; inspection and prep live in the structure detail.

## Data and server needs

- Add `dueDay`, `overdueDays`, `failed` and an aeration/air state to `StorageStructureView` (`protocol.ts:1455-1472`), or publish the inspection rows as their own typed slice.
- Surface the dryer batch limits (per-call maximum, hours per call) and the air temperature from `DryerAssetView` (`protocol.ts:2946-2955`); the engine already has the provisional operating window (`storage.ts:115`).
- Expose the bin-entry safety readout (crust, oxygen, temperature, allowed) from the engine, or mark it "not published" so the card is honest.
- Add a transfer preview with the receiving lot's moisture and the spread verdict; `StorageLotView` already carries moisture and storage loss (`protocol.ts:1474-1522`).
- Carry the drying batch identity and its settled lines (bushels in/out, moisture, grade, fuel, fee) into the receipt (`storage.ts:1109-1115` notes the batch ledger id).
- Read `binDustRisk` (`protocol.ts:2195-2200`) on the storage board or drop it from the wire contract.
- Publish commercial drying as a priced elevator service in the destination board, or keep it explicitly "not published" (`haul-plan.ts:129-142`).

## Accessibility

- Keyboard path: Storage desk -> structure card -> lot passport -> action -> Confirm -> receipt; Escape closes one layer and returns focus to the card that opened it.
- Heating, moisture, entry safety and failure are icon plus text; the band is words and numbers ("watch - silo 2, 18 °C, 19%"), never amber alone.
- Bushels, moisture %, temperature °C or °F, fuel L and money with tabular figures; the dryer card uses one unit system at a time.
- Reduced motion: gauges settle instantly; the risk band changes without pulsing (`juice.ts:14-22` caps attention effects at level 2).
- Tooltips for wet holding, mycotoxin, co-storage, aeration and entry safety from `glossary.ts` (`:109`, `:158`, `:573`, `:580`).
- The drying drawer and lot card fit 360 px with no horizontal overflow; steppers, the air-temperature field and Confirm are 44 px targets.

## Player mental model and learnability

- **Prerequisites:** grain spoils when wet or warm; drying costs fuel; a bin is a structure that can fail; some risks continue after the grain looks dry.
- **Likely misconception:** "dry grain is safe grain." The lot card keeps mycotoxin risk and grade history beside moisture so the player sees that drying stops some clocks but not all damage.
- **First success:** drying a wet lot to safe moisture and watching its band fall to calm.
- **Teaching order:** moisture and safe storage -> aeration and temperature -> drying cost -> mixing -> prep and inspection -> heating and mycotoxin -> failure and repair -> disposal.
- **Safe practice:** practice mode; batches are previewed; aeration and transfer are reversible before sale, and a bin that is unsafe to enter says so instead of failing silently.

## Usability risks

- **A student believes a dried lot is fully recovered** - prevention: the lot card keeps mycotoxin risk and grade history beside moisture; recovery: the receipt and journal show what drying did and did not fix.
- **Mixing happens silently during a transfer** - prevention: the transfer dialog shows the receiving lot's moisture and the spread against the limit; recovery: the mixing decision and spoilage share are recorded on both lots.
- **The wet-holding clock is invisible until the grain is refused** - prevention: the clock is on the lot card from the first wet bushel (`protocol.ts:1116`); recovery: a buyer refusal names the moisture and grade.
- **Dryer capacity is believed higher than it is** - prevention: the planner shows the provisional bu/h and the per-call maximum, labelled provisional; recovery: split the batch.
- **A bin with an empty moisture probe reads as dry grain** - prevention: a missing reading shows "not published - sensor has no value", never 0% or a green band; recovery: a manual reading or inspection fills it in.
- **The entry card is a dead end when entry is refused** - prevention: the refusal names crust, oxygen or temperature in text and offers the authorised procedure; recovery: the structure stays selected so the next valid action is one click.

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
- [ ] Air temperature is bounded to the 60 °C ceiling, target moisture is unit-labelled and defaulted, and an unpublished number reads "not published", not 0.
- [ ] The drying desk shows bushels in -> out, fuel, fee and cash before -> after before Confirm, and the batch ends in a receipt with "Do another".
- [ ] The drying dialog is 360 px overflow-free and axe serious/critical clean, and the heating band is readable without colour.

## Core dependencies (out of scope)

- Drying is an engine procedure with provisional capacity; there is no dryer machine id, and no UI should invent one.
- Wet-holding clocks, heating, spoilage, grade decay, structure failure, bin-entry safety and settlement are engine models; the UI displays them (`storage.ts:115`, `:1109-1115`, `:2374`).
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.
