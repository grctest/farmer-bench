# Cut flowers - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/consequences/crops/16-cut-flowers.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the stand card now names the cut counter, the expected cuts, GDD to the next cut and the cut tool, and the florist bench has grown a cull tray, a shelf-by-grade line, the grade ladder and the demand budget, but the four cut windows, bloom readiness, field-tied pollination, a lot-level hold, a settle preview, a per-shelf cooler board and an in-dialog settlement receipt are still missing, and the settle form offers fields the tool schema does not accept.

## Since the last report

> Static reading only this pass: no tests, build or type-check were run (compute constraint), so each classification cites the current tree rather than a fresh run.

- **Partly fixed - flower header with cuts taken and GDD to next cut.** The stand card now reads `N of M this year · next cut after X GDD` with the cut tool (`field-stand-card.tsx:575-596`), projected from the persisted cut ledger (`observe-views.ts:3395-3412`), but it still carries no pollination chip, water/N, frost risk or next-window line.
- **Remains - four cut windows and bloom readiness.** The catalog plan (four June-September windows, `cut_flowers.json:6-15`) still never reaches `context.crops`; the crop projection publishes planting and harvest windows only (`observation.ts:5877-5930`). The window gate is real at booking (`flower-contract.ts:113-142`, `registry-work-order-harvest.ts:279-297`) and bloom stage is still honestly "Not published" (`field-stand-card.tsx:591-594`).
- **Remains - pollination and hive on the flower card.** The Apiary desk now has a Pollination tab with the `Pollination overlap` heading (`apiary-desk.tsx:660-733`), but rows are colony-keyed (`apiary-plan.ts:517-543`) and nothing joins a hive to a flower field, so the published `light` pollination effect (`cut_flowers.json:51`) never appears beside a cut.
- **Remains - cooler board with capacity and shelf state.** The bench still aggregates holding temperatures into one min-max line and lists lots flat (`florist-bench.tsx:90-99,377-442`); the new Shelf by grade line gives a minimum vase life per grade (`florist-bench.tsx:443-452`) but there is no occupancy against the season's four cuts and no warm-hold threshold or per-shelf warning.
- **Remains - `hold_flowers` is buried.** It is still only one option in the generic storage-action select (`action-fields.ts:185-198`) inside `manage_storage` (`action-fields.ts:751-764`); there is no lot-level Hold button, no cooler picker and no vase-life cost preview.
- **Remains - settle form versus engine.** The Guided form still asks only for a flower crop and a bunch count (`action-fields.ts:943-946`). The engine settles saleable lots in inventory order, not by age (`flower-enterprise.ts:552-574`), force-culls the untouched remainder of a partly taken lot (`flower-enterprise.ts:583-612`), and records a settlement even when nothing priced, which blocks a retry for the rest of the day (`flower-enterprise.ts:496-500,645-656`).
- **Remains - cut dialog context.** Cut is the generic `harvest_field` (`action-catalog.ts:263-272`); its dialog shows no window state, cooler space, demand headroom or grade estimate, and the cut counter lives on a different card.
- **Remains - demand panel and season settlement summary.** The panel is still the strongest flower surface - cap, settled, headroom, cull share and cost stack render per crop (`florist-bench.tsx:177-216`, `protocol.ts:3575-3619`) - but its `byCrop` rows show `cutCount` and this year's budget only (`florist-bench.tsx:195-209`); no per-cut or prior-year history ties the four cuts, grades, culls and settlements together.
- **Partly fixed - no Dispose entry for a cull lot.** A cull tray now lists cull lots with a value, the last disposal cost read from ledger postings, and cull/disposal/sale actions with lot prefill (`florist-bench.tsx:315-376`, `flower-cull-tray.ts:49-141`). It still cannot promise a dispose action: with none open it only names `sell_direct (cull buyer) or collect_waste` in text (`florist-bench.tsx:341-345`) and no outlet list repeats the refusal.
- **Partly fixed - raw tool names on player surfaces.** `get_nutrient_status` no longer appears in the frontend source, but the engine alert message still says `call get_nutrient_status and get_nitrogen_balance` (`observe-alerts.ts:1271-1272`) and alert messages render verbatim (`evidence-lists.tsx:183`); the flower card prints `cut with harvest_field` (`field-stand-card.tsx:587-589`), and the sale gate prints the cooler code plus its raw remedy (`flower-plan.ts:46-47`, `sale-gate-banner.tsx:118`). `get_elevator_slots` is still a tracked leak (`ux_playwright/support/probes.ts:70`).
- **Remains - plant date bounded to days 91-140.** `plant_field` creates a work order for the current clock day and has no planting-date argument (`field-work.ts:291-302`), so the UI cannot offer a bounded, defaulted day picker; the catalog window is only enforced later by the engine.
- **Remains - sale gate visibility and unit labels.** The gate exists per lot but is folded inside a `<details>` (`florist-bench.tsx:300-309`); the price is "market price not published" or a per-unit quote (`florist-bench.tsx:269-273`); vase life, temperature and RH are labelled but no price is marked as an estimate.
- **Remains - 360 px and axe checks.** There is still no cooler board or sale-gate dialog as the prompt describes, so that acceptance test has no target; the bench's grade mix is a coloured bar backed by a text list (`florist-bench.tsx:160-176`) and the lot rows are text, but no lot drawer exists to check for focus return.
- **Newly found - the settle form can produce a `TURN_INVALID`.** The published schema for `settle_florist_demand` has `additionalProperties: false` and exposes neither `cropId` nor `quantity` (`docs/reference/tools/markets-18.json:13-51`), while the handler reads both aliases (`src/farmbench/tools/registry/diversification.ts:608-618`) and the form offers exactly those two fields (`action-fields.ts:943-946`).
- **Newly found - a zero-revenue settlement is still a settlement.** When every taken lot is refused by `settledLotPriceCents`, the call returns `ok: true` with zero sold bunches and still writes the once-per-day settlement key (`flower-enterprise.ts:552-574,645-656`), so the player sees a success receipt and cannot retry that day.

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
| Flower header with cuts taken and GDD to next cut | partial | no | no | `FieldStandCard` `field-stand-card.tsx:575-596`; projection `observe-views.ts:3395-3412` |
| Four cut windows and bloom readiness | no | no | no | Windows gate `flowerHarvestReady` `flower-contract.ts:130-142`, but `cutting` is not projected (`observation.ts:5877-5930`); bloom "Not published" `field-stand-card.tsx:591-594` |
| Pollination and hive on the flower card | partial | partial | no | Apiary Pollination tab `apiary-desk.tsx:660-733`, colony-keyed rows `apiary-plan.ts:517-543`; `manage_bees` `action-catalog.ts:1098-1103` |
| Cooler board with capacity and shelf state | partial | no | no | Aggregate holding line `florist-bench.tsx:90-99,377-442`; shelf by grade `443-452`; no capacity against four cuts |
| Demand panel with cap and headroom | yes | no | no | `florist-bench.tsx:177-216`; `FlowerEnterpriseView` `protocol.ts:3575-3619` |
| Sale gate per lot | yes | partial | no | `flowerSaleGate` `flower-plan.ts:28-115` inside `<details>` `florist-bench.tsx:300-309`; `SaleGateBanner` |
| Hold flowers at 3.5 °C / 92.5% RH | no | partial | no | `storageAction` option `action-fields.ts:194` inside `manage_storage` `action-fields.ts:751-764`; no lot drawer |
| Settle florist demand | partial | yes | no | Guided `florist` `action-catalog.ts:1326-1331` with only crop and quantity `action-fields.ts:943-946`; schema mismatch `docs/reference/tools/markets-18.json:13-51` |
| Cut with window, crew and grade estimate | partial | yes | no | Generic `harvest_field` `action-catalog.ts:263-272`; flower window gate `registry-work-order-harvest.ts:279-297`; no window or grade beside confirm |
| Cull refusal and disposal | partial | partial | no | Cull tray `florist-bench.tsx:315-376`; buyer rule `527-531`; no outlet list |
| Warnings with the enabling tool | partial | partial | no | Flower codes `language.ts:84-101`; cooler alerts `observe-alerts.ts:2672-2700` |
| Settlement receipt in the dialog | partial | partial | no | Generic receipt lines `action-dialog.tsx:1043-1133`; details filtered by settlement keys `settlement-preview.ts:37-50,63-65` |

## Gaps

- No cut-window card. The four catalog windows are enforced at booking (`registry-work-order-harvest.ts:279-297`) but never published; `WorkWindowStrip` (`work-window-strip.tsx:43-70`) exists and is used only by the perennial desk (`perennial-desk.tsx:480-487`).
- Bloom readiness cannot be shown because the engine does not project the bloom stage; the card says so honestly, but the player still has no "cut now" signal beyond GDD to the next cut.
- Pollination is not connected to the flower field: the apiary tab is colony-keyed and the hive cost, overlap days and expected grade gap never sit beside the cut.
- The cooler is an aggregate, not a board: one temperature range, a flat lot list and a shelf line by grade, with no occupancy out of capacity against the season's cuts, no per-shelf warm-hold state and no re-cool action per lot.
- `hold_flowers` has no lot-level entry: a player with a warm lot must find the storage tool, pick the action from a long select and re-enter the lot.
- The settle form asks for a crop and a count while the engine takes saleable lots in inventory order; the player cannot see which lot will be taken, its grade, the cash, the shortfall or the culled remainder before confirming. The form also offers arguments the published schema rejects.
- The cut dialog (`harvest_field`) shows no window state, no cooler space, no demand headroom and no grade estimate; the four-cut counter lives on a different card.
- There is no season settlement summary that ties the four cuts, grades, culls and demand together; the `byCrop` rows show a cut count but no per-cut history.
- The cull tray has no guaranteed disposal path and no cross-outlet refusal list; the buyer rule is prose, not a per-lot check.
- The florist bench has no empty state: it returns `null` when there are no flower lots and no enterprise rows (`florist-bench.tsx:72-74`), so a new grower never sees the plant-cool-sell chain.

## Proposed UX

- **Entry:** Crops desk -> Flower stand card -> Cut sheet / Cooler / Florist. The card header carries `2 of 4 cuts`, a pollination chip (`hive overlap 12 d` or `no hive`), water and N, and the next window in words and days.
- **Cut window card:** "Window open day 152-171 · closes in 3 days"; bloom readiness as far as published (stage plus GDD), crew hours needed against available, a grade estimate marked "(estimate)", and "cutting after the window: refused" rather than a silent failure.
- **Cooler board:** one row per lot with grade chip, vase-life bar, hold °C/RH and a warm-hold flag; a header line "38 of 60 bunches · 2 cuts to come" so capacity is read against the season, not just today.
- **Demand panel:** cap, settled, headroom, cull share, and this season's settlements with day and bunches; the cull exclusion is one sentence with the route to `sell_direct` or disposal.
- **Sale gate:** promote it from `<details>` to a visible three-line banner on the selected lot - grade, headroom, price or "price not published" - with Sell and Dispose buttons.
- **Hold sheet:** lot picker by grade and vase life, cooler picker with occupancy and temperature, and the expected vase-life cost of the hold.
- **Settle dialog:** crop picker, the lots that will be taken in the engine's order (grade and bunches), headroom left, an estimated cash and the culled remainder; after settlement the ticket stays with bunches in cap, excluded culls, grade and cash. The form must send only schema-declared arguments.
- **Empty state:** "No flowers yet. Plant in the spring window; a cooler and a florist outlet make the bunches worth cutting." with Plant and Build cooler entries.
- **Primary flow:** flower card -> cut in window -> lots appear on the cooler board -> hold or sell -> settlement ticket -> the demand panel steps down.

## Data and server needs

- Publish the catalog `cutting` plan (expected cuts, windows) on `context.crops` (`observation.ts:5877-5930` publishes planting and harvest only) so the frontend can draw the four windows without a constant.
- Project the bloom/readiness stage if the engine can expose it; otherwise keep the honest "not published" and lean on GDD to the next cut.
- Join pollination to the field: a hive-overlap row per crop/field, reusing `bloomOverlapDays` (`apiary-plan.ts:517-543`).
- Extend the bench's cooler view with capacity and per-shelf grouping from the storage slice (`StorageLotView` `protocol.ts:1550-1592` already carries `holdingTempC`, `vaseLifeDaysRemaining`, `cutNumber`).
- Prefill the settle dialog from `FlowerEnterpriseView` (`protocol.ts:3575-3619`) and render the settlement data returned by the tool in the receipt.
- Align the `settle_florist_demand` input schema with the handler (crop and quantity aliases), or remove the fields from the form (`action-fields.ts:943-946`).
- Keep the cut windows, grading, demand cap and cull rules engine truth; the UI only names them.

## Accessibility

- Keyboard path: field list -> flower card -> Cut -> Cooler -> Florist -> settle; focus returns to the flower card after each dialog.
- Grades, bunch counts, temperature and vase life render as text plus icon with units and `tabular-nums`.
- Warm-hold, cull and cap-reached states are icon plus words, never colour alone; the grade-mix bar already repeats its values as text (`florist-bench.tsx:160-176`).
- Reduced motion: the vase-life bar jumps to its value; no flash when the demand cap is reached.
- Plain copy for vase life, bunch, cool chain and demand cap, with first-use tooltips (`glossary.ts:855-885`); turgor has no glossary entry.
- At 360 px the cooler board stacks one column per shelf with no horizontal overflow; grade chips, the vase-life bar and Sell/Dispose stay 44 px targets, and axe is clean with the sale gate open.

## Player mental model and learnability

- **Prerequisites:** flowers are cut in windows, cooled quickly and sold into a limited market; pollination affects bloom set.
- **Likely misconception:** "more cuts always means more money." The card must show that an out-of-window cut or a thin bloom lowers the grade and may not fit the demand.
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
- **Trust risk: a partial settle silently culls the rest** - prevention: the settle preview lists the taken lots and the remainder that will be stamped cull; recovery: the receipt repeats the culled bunches and the demand headroom actually used.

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
- How much demand cap should a new player have before the florist becomes a real constraint?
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
- [ ] The settle dialog shows the lots to be taken, their grades, demand headroom and an estimated cash before confirm, and sends only schema-declared arguments.
- [ ] The settlement ends in an in-dialog receipt with the excluded culls, the culled remainder and the cash line.
- [ ] A disabled Cut or Sell names its reason in text; a test names the reason and the next action.
- [ ] At 360 px the cooler board has no horizontal overflow and axe is clean of serious or critical violations with the sale gate open.

## Core dependencies (out of scope)

- The 650 °C·d per-cut cycle, bloom, flower-quality and vase-life models are engine calibration; the UI displays them.
- Cooler capacity and the demand cap are engine truth.
- Florist A/B/C/cull grades, the demand cap and settlement are engine and catalog truth; the UI never recomputes them.
