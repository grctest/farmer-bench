# Cut flowers - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/consequences/crops/16-cut-flowers.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the field stand card already reports cuts taken, GDD to the next cut and the cut tool, and the florist bench carries grade mix, vase life, cooler readings, demand headroom, the sale gate and the grade ladder, but the four cut windows, bloom readiness, hive and pollination on the flower card, a per-shelf cooler board, a lot-level hold and settle flow, and a grade estimate before the cut are missing.

<!-- test-run-evidence:start -->
## Test run evidence

> 2026-12-16 · `ux_playwright/specs/consequences/crops/16-cut-flowers.e2e.ts` · 14 expected · 0 unexpected · 0 flaky · 241 s · seed per test, Guided Farm, slot 1

| Test | Outcome | Evidence |
|---|---|---|
| the Guided Farm reads as plain language, with no JSON or tool names | verified | passed end to end; probe annotation: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS |
| an expensive or irreversible action shows a preview before it is confirmed | verified | passed end to end |
| a turn result is visible in the farm journal and can be inspected | verified | passed end to end |
| All four cut windows are gated; a cut outside the window is rejected or priced | gap holds | gap: CF-05 - the cutting windows are catalog truth enforced at harvest but never projected, so no window can be shown or refused with the next one named, and the deadline is not observable before it closes. [assertion: Error: expect(locator).toBeVisible() failed] |
| Pollination, water and nitrogen stress reach the grade, not just the display | gap holds | gap: Gate 4 (Partially met) - pollination is keyed to hives, never to the flower field, and no stress reading is tied to a grade decision. [assertion: Error: expect(locator).toBeVisible() failed] |
| The cooler temperature, capacity and vase life are visible before a sale | gap holds | gap: the cooler is an aggregate on the florist bench with no capacity against the season's cuts and no per-shelf warm-hold warning; the hold is only a storage-action option, not a lot-level Hold. [assertion: Error: expect(locator).toBeVisible() failed] |
| A cull bunch lot is refused at every outlet and disposes once | gap holds | gap: CF-03 and Gate 8 (Met with one settlement-truth defect) - the bench has no Dispose entry for a cull lot and no outlet list repeats the refusal, and a partial settlement force-culls the untouched remainder while a zero-priced settlement still records and blocks retry. [assertion: Error: expect(locator).toBeVisible() failed] |
| The four-cut counter, cull grades and florist demand settlements survive the year… | gap holds | gap: CF-01 and Gate 5 (Met, with one year-boundary defect) - no year-boundary carry line shows the four-cut counter, cull grades or demand settlements, and a one-year stand is not expired while its cut allowance renews. [assertion: Error: expect(locator).toBeVisible() failed] |
| No raw tool name, JSON or id appears on a player surface; `hold_flowers` and… | gap holds | gap: the desk still prints raw tool names (get_nutrient_status, get_nitrogen_balance) and machine ids; hold_flowers and settle_florist_demand are only reachable inside generic storage and florist forms. [assertion: Error: no snake_case engine identifiers outside the allowed set] |
| Plant's date is bounded to days 91-140 and defaulted inside the window; water,… | gap holds | gap: the plant form has no date control, and no water, nitrogen, temperature or vase-life readout is unit-labelled or marked an estimate. [assertion: Error: expect(locator).toBeVisible() failed] |
| The sale gate shows demand headroom, the cooler hold and the grade next to the choice… | gap holds | gap: the florist bench has a gate, but no flower sale gate is visible on the desk - headroom, cooler hold and grade are not shown beside the choice before confirm. [assertion: Error: expect(locator).toBeVisible() failed] |
| The settlement ends in an in-dialog receipt with the excluded culls and the cash line | gap holds | gap: CF-03 - the settlement receipt carries money lines only, with no excluded-cull section and no in-dialog grade summary. [assertion: Error: expect(locator).toBeVisible() failed] |
| A disabled Cut or Sell names its reason in text; a test names the reason and the next… | gap holds | gap: CF-05 - no Cut or Sell control on the flower surface carries a disabled reason, and no next action is named beside it. [assertion: Error: expect(locator).toBeDisabled() failed] |
| At 360 px the cooler board has no horizontal overflow and axe is clean of serious or… | gap holds | gap: there is no cooler board and no flower sale gate dialog on the Crops desk to open. [assertion: Error: expect(locator).toBeVisible() failed] |

- **New truth** - Probe annotation on `the Guided Farm reads as plain language, with no JSON or tool names`: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS

<!-- test-run-evidence:end -->

## What the prompt asks for

- A flower header: crop, stage, GDD, cuts this year out of four, pollination chip, water and nitrogen, frost risk, next window.
- A cut window card: open and close days, bloom readiness, crew hours, grade estimate, and the cost of cutting late.
- A cooler board: capacity against the season's four cuts, temperature and humidity, each bunch lot with grade and vase life, a warm-hold warning per shelf.
- A demand panel: florist cap in bunches, headroom used, this season's settlements, cull exclusion.
- A sale gate: grade, headroom, price estimate, refusal reason, and the dispose action.
- Actions with bounded controls: plant date clamped to days 91-140 (catalog day window), irrigation and nitrogen against the 130 lb N/ac reference, hive booking, in-window cut, hold at 3.5 °C / 92.5% RH, settle within the cap, dispose once.
- Warnings before loss: window closing, bloom not ready, low pollination, water or N stress, cooler full, hold too warm, vase life low, demand nearly used.
- Honesty: the grade is the persisted engine grade, a cull is refused at every outlet, re-cooling never restores lost vase life.
- A settlement receipt in the dialog (bunches in cap, excluded culls, grade, cash) with "Do another".
- An empty state that explains the plant-cool-sell chain.

## Current UX support

Legend: yes = a dedicated surface exists today; partial = reachable through a generic form, record dump or single-value gauge; no = nothing in the dashboard reads it.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Flower header with cuts taken and GDD to next cut | partial | no | no | `FieldStandCard` `field-stand-card.tsx:225-249,573-590`; projection `observe-views.ts:3419-3434` |
| Four cut windows and bloom readiness | no | no | no | Windows exist in the catalog and gate `flowerCutWindowAllows` `flower-contract.ts:113-140`, but `cutting` is not projected (`observation.ts:4880-4910`); bloom stage is explicitly "Not published" `field-stand-card.tsx:585-588` |
| Pollination and hive on the flower card | partial | partial | no | Apiary pollination tab `apiary-desk.tsx:659-730`, rows `apiary-plan.ts:527-557`; `manage_bees` `action-catalog.ts:1094-1098` - keyed to hives, never to the flower field |
| Cooler board with capacity and shelf state | partial | no | no | `FloristBench` cooler panel `florist-bench.tsx:307-372` aggregates holding °C/RH; per-lot vase life `235-252`; no capacity against four cuts, no per-shelf warning |
| Demand panel with cap and headroom | yes | no | no | `florist-bench.tsx:183-201`; `FlowerEnterpriseView` `protocol.ts:3090-3111` |
| Sale gate per lot | yes | partial | no | `flowerSaleGate` `flower-plan.ts:27-115` inside a `<details>` `florist-bench.tsx:292-301`; `SaleGateBanner` |
| Hold flowers at 3.5 °C / 92.5% RH | no | partial | no | A `storageAction` option `action-fields.ts:190` inside `manage_storage` `action-catalog.ts:834`; no lot drawer |
| Settle florist demand | partial | yes | no | Guided `florist` `action-catalog.ts:1322-1327` with only `cropId` and `quantity` `action-fields.ts:907-910` |
| Cut with window, crew and grade estimate | partial | yes | no | Generic `harvest_field` `action-catalog.ts:260-268`; crew specialty `action-fields.ts:171`; no window or grade beside the confirm |
| Cull refusal and disposal | partial | partial | no | Buyer rule `florist-bench.tsx:457-461`; gate warns on cull `flower-plan.ts:76-95`; no Dispose entry on the bench |
| Warnings with the enabling tool | partial | partial | no | Codes in `language.ts:81-96`; cooler alerts `observe-alerts.ts:2671-2700` |
| Settlement receipt in the dialog | partial | partial | no | Money lines only `action-dialog.tsx:902-933`; path label "Florist channel" `settlement-preview.ts:406` |

## Gaps

- No cut-window card. The catalog's four windows (`cut_flowers.json` `cutting.windows`) and expected cuts are enforced at harvest (`flower-contract.ts:130-140`) but never published; `WorkWindowStrip` (`work-window-strip.tsx`) exists and is used only by `perennial-desk.tsx:482`.
- Bloom readiness cannot be shown because the engine does not project the bloom stage; the card says so honestly (`field-stand-card.tsx:585-588`), but the player still has no "cut now" readiness signal beyond GDD to the next cut.
- Pollination is not connected to the flower field. The apiary list is colony-keyed (`apiary-plan.ts:527-557`), so a player cannot see which hive covers which bloom, and the hive cost and expected grade gap never sit beside the cut.
- The cooler is an aggregate, not a board: one min-max temperature line and a flat lot list (`florist-bench.tsx:119-128,228-305`), with no capacity against the season's cuts and no shelf-level warm-hold state.
- `hold_flowers` is hidden inside a generic storage-action select (`action-fields.ts:190`); a player with a warm lot has no lot-level Hold button and no target cooler picker.
- The guided settle form asks for a crop and a bunch count (`action-fields.ts:907-910`) while the engine settles saleable lots oldest-first (`flower-enterprise.ts:510-560`): the player cannot see which lot will be taken, its grade, or the cash before confirming. Demand headroom is on the bench, not in the dialog.
- The cut dialog (`harvest_field`) shows no window state, no cooler space, no demand headroom and no grade estimate; the four-cut counter lives on a different card.
- There is no season settlement summary that ties the four cuts, grades, culls and demand together; `byCrop` rows (`florist-bench.tsx:187-201`) show `cutCount` but no per-cut history.
- The bench has no Dispose entry for a cull lot, so the prompt's "dispose once, with a cost" is only findable through the general tool index.

## Proposed UX

- **Entry:** Crops desk -> Flower card (one per flower stand) -> Cut sheet / Cooler / Florist. The card header carries `2 of 4 cuts`, a pollination chip (`hive overlap 12 d` or `no hive`), water and N, and the next window in words and days.
- **Cut window card:** "Window open day 152-171 · closes in 3 days"; bloom readiness as far as published (stage plus GDD), crew hours needed against available, a grade estimate marked "(estimate)", and "cutting after the window: refused" rather than a silent failure.
- **Cooler board:** one row per lot with grade chip, vase-life bar, hold °C/RH and a warm-hold flag; a header line "38 of 60 bunches · 2 cuts to come" so capacity is read against the season, not just today.
- **Demand panel:** cap, settled, headroom, cull share, and this season's settlements with day and bunches; the cull exclusion is one sentence with the route to `sell_direct` or disposal.
- **Sale gate:** promote it from `<details>` to a visible three-line banner on the selected lot - grade, headroom, price or "price not published" - with Sell and Dispose buttons.
- **Hold sheet:** lot picker by grade and vase life, cooler picker with occupancy and temperature, and the expected vase-life cost of the hold.
- **Settle dialog:** crop picker, the lots that will be taken (oldest first, grade and bunches), headroom left, and an estimated cash; after settlement the ticket stays with bunches in cap, excluded culls, grade and cash.
- **Empty state:** "No flowers yet. Plant in the spring window; a cooler and a florist outlet make the bunches worth cutting." with Plant and Build cooler entries.
- **Primary flow:** flower card -> cut in window -> lots appear on the cooler board -> hold or sell -> settlement ticket -> the demand panel steps down.

## Data and server needs

- Publish the catalog `cutting` plan (expected cuts, windows) on `context.crops` (`observation.ts:4880-4910` publishes `harvestWindow` only) so the frontend can draw the four windows without a constant.
- Project the bloom/readiness stage if the engine can expose it; otherwise keep the honest "not published" and lean on GDS-to-next-cut.
- Join pollination to the field: a hive-overlap row per crop/field, reusing `bloomOverlapDays` (`apiary-plan.ts:527-557`), so the flower card can name its hive.
- Extend `FloristBench`'s cooler view with capacity and per-shelf grouping from the storage slice (`StorageLotView` `protocol.ts:1469-1495` already carries `holdingTempC`, `vaseLifeDaysRemaining`, `cutNumber`).
- Prefill the settle dialog with the saleable lots and headroom from `FlowerEnterpriseView` (`protocol.ts:3090-3111`), and render the settlement data returned by the tool in the receipt.
- Keep the cut windows, grading, demand cap and cull rules engine truth; the UI only names them.

## Accessibility

- Keyboard path: field list -> flower card -> Cut -> Cooler -> Florist -> settle; focus returns to the flower card after each dialog.
- Grades, bunch counts, temperature and vase life render as text plus icon with units and `tabular-nums`.
- Warm-hold, cull and cap-reached states are icon plus words, never colour alone.
- Reduced motion: the vase-life bar jumps to its value; no flash when the demand cap is reached.
- Plain copy for turgor, cull and demand cap, with first-use tooltips (`glossary.ts:859-882`).
- At 360 px the cooler board stacks one column per shelf with no horizontal overflow; grade chips, the vase-life bar and Sell/Dispose stay 44 px targets, and axe is clean with the sale gate open.

## Player mental model and learnability

- **Prerequisites:** flowers are cut in windows, cooled quickly and sold into a limited market; pollination affects bloom set.
- **Likely misconception:** "more cuts always means more money." The card shows that an out-of-window cut or a thin bloom lowers the grade and may not fit the demand.
- **First success:** one in-window cut, cooled immediately, sold at florist A within the cap.
- **Teaching order:** planting window -> bloom and cut window -> pollination and water -> cooling -> vase life -> grade -> demand cap -> cull disposal.
- **Safe practice:** practice field with a small cooler; a cut can be held again and a sale is previewed before settling.

## Usability risks

- **A warm hold looks like storage** - prevention: the cooler board shows temperature, humidity and vase life continuously; recovery: re-cool immediately or sell at the true grade.
- **Demand is assumed infinite** - prevention: the demand panel and the settle dialog show remaining bunches; recovery: hold or use another outlet.
- **A cull bunch is expected to sell at the florist** - prevention: the grade chip reads `cull` and the gate excludes it; recovery: dispose once and watch the lot leave inventory.
- **The grade is trusted from a label** - prevention: the lot card shows the persisted engine grade and the ticket repeats it; recovery: the settlement ticket is the authority.
- **A cut is disabled with an invisible reason** - prevention: the Cut button keeps its place with the reason under it ("window closed - opens day 152" or "cooler full"); recovery: the message names the enabling action.
- **Trust risk: vase life missing and read as fine** - prevention: an unmeasured state reads "not yet measured", never a full green bar; recovery: the lot card shows the last measurement day.

## Emotional experience and pacing

- **Before:** anticipation as the first buds colour.
- **During:** brisk, timed work through each cut and the cool room.
- **After:** pride at a high-grade bunch; a sharp lesson at a cull.
- **Peak and ending:** the first florist settlement is the peak; the last window closing is the ending. Remove the feeling that the flowers spoiled without warning.

## Juice and feedback moments

- **First bloom** (level 2): the stand card opens into colour and the cut window lights; reduced motion: static bloom card; sound: none.
- **Cut bunches enter the cooler** (level 2): the bunch count settles and the vase-life bar starts; reduced motion: static bar; sound: a soft cooler hum, opt-in.
- **Florist settlement** (level 3): the four-cut tally, the grade and the cash land on one ticket; reduced motion: final ticket; sound: a light chime, opt-in.
- **Cull disposal** (level 1): the lot clears and the disposal cost posts; reduced motion: static line; sound: none.

## Open questions

- Should vase life be a number, a band, or a colour with words?
- How much demand cap should a new player have before the florist is a real constraint?
- Is the four-cut season too long for a first experience, or exactly the right rhythm?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] All four cut windows are gated, and a cut outside the window is refused with the next window named.
- [ ] Pollination, water and nitrogen stress reach the grade, not just the display.
- [ ] Cooler temperature, capacity and vase life are visible before a sale.
- [ ] A cull bunch lot is refused at every outlet and disposes once.
- [ ] The four-cut counter, cull grades and demand settlements survive the year boundary.
- [ ] No raw tool name, JSON or id appears on a player surface; `hold_flowers` and `settle_florist_demand` live only in a title.
- [ ] The plant date is bounded to the catalog window and defaulted inside it; water, nitrogen, temperature and vase life are unit-labelled, and the price is marked an estimate until settled.
- [ ] The settle dialog shows the lots to be taken, their grades, demand headroom and an estimated cash before confirm.
- [ ] The settlement ends in an in-dialog receipt with the excluded culls and the cash line.
- [ ] A disabled Cut or Sell names its reason in text; a test names the reason and the next action.
- [ ] At 360 px the cooler board has no horizontal overflow and axe is clean of serious or critical violations with the sale gate open.

## Core dependencies (out of scope)

- The 650 °C·d per-cut cycle, bloom, flower-quality and vase-life models are engine calibration; the UI displays them.
- Cooler capacity and the demand cap are engine truth.
- Florist A/B/C/cull grades, the demand cap and settlement are engine and catalog truth; the UI never recomputes them.
