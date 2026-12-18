# Ornamental sunflower - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/consequences/crops/17-ornamental-sunflower.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the shared flower surfaces (cut counter with expected cuts on the stand card, florist bench with grade mix, vase life, cooler readings, demand headroom, sale gate and a new cull tray) already serve ornamental sunflower lots, and bunch-only sale gates protect the lot, but nothing on the dashboard distinguishes the ornamental sunflower from the oilseed one, and the hive card, three cut windows, sclerotinia rotation note, per-lot cooler flow and in-dialog settlement receipt are missing.

## Since the last report

> Static reading only this pass: no tests, build or type-check were run (compute constraint), so each classification cites the current tree rather than a fresh run.

- **Partly fixed - cut counter and GDD to next cut.** The stand card now prints `N of 3 this year · next cut after X GDD · cut with …` (`field-stand-card.tsx:575-596`) from the persisted ledger (`observe-views.ts:3395-3412`); the catalog's expected cuts are therefore visible once a stand exists, but there is still no sunflower card, no hive chip and no window.
- **Remains - three cut windows and bloom readiness.** The July/August/September 5-25 windows (`sunflower_flowers.json:6-14`) are enforced at booking (`flower-contract.ts:113-142`, `registry-work-order-harvest.ts:279-297`) but never projected (`observation.ts:5877-5930` publishes planting and harvest only); bloom stage is still "Not published" (`field-stand-card.tsx:591-594`).
- **Fixed - the `Pollination overlap` heading is present.** It now renders on the Apiary desk's Pollination tab (`apiary-desk.tsx:679`) after being absent in the last run.
- **Remains - hive card tied to this crop.** The heading exists, but rows are colony-keyed (`apiary-plan.ts:517-543`) and no row names the sunflower field, its overlap days or the grade gap left by a missing hive; the `fs25_boosted` sensitivity is engine-side only (`bees.ts:638`, `sunflower_flowers.json:50`).
- **Remains - cooler board with capacity and heavy-head ordering.** The bench is still an aggregate holding line plus a flat lot list (`florist-bench.tsx:90-99,377-442`); the new shelf-by-grade line (`florist-bench.tsx:443-452`) does not order wilting heads first, show capacity against the three cuts, or flag a warm shelf.
- **Remains - sclerotinia rotation note.** The host map still lists `sunflower_flowers: 'sclerotinia'` (`crop-quality.ts:1666`), but the desk's rotation hint only knows continuous crop, soybean N and legumes (`crop-plan.ts:516-558`, rendered at `crop-desk.tsx:1818-1822`), so a sunflower-after-dry-bean planting shows no warning.
- **Remains - ornamental identity versus oilseed.** The crop guide still lists `Sunflowers` (`sunflower.json:3`) and `Ornamental sunflowers (cut stems)` (`sunflower_flowers.json:3`) side by side with no "sold by the bunch" card (`crop-desk.tsx:1693-1740`); the bunch-only guard exists (`market-sale-paths.ts:260-317`) but a refusal is not pre-explained, and the cull tray labels the lot by `titleCase(productId)` (`florist-bench.tsx:325`).
- **Remains - sale gate and demand headroom.** The gate is present per lot but folded in a `<details>` (`florist-bench.tsx:300-309`); the demand budget renders cap, settled, headroom and cull share per crop (`florist-bench.tsx:177-216`) but has no per-cut or prior-year history.
- **Remains - settle florist demand.** The Guided form still offers only crop and quantity (`action-fields.ts:943-946`), the schema exposes neither (`docs/reference/tools/markets-18.json:13-51`), and the engine settles saleable lots in inventory order, force-culls a partly taken lot's remainder and records zero-revenue settlements (`flower-enterprise.ts:496-500,552-612,645-656`).
- **Remains - hold flowers in the cooler.** Only a `storageAction` option (`action-fields.ts:194`) inside `manage_storage` (`action-fields.ts:751-764`).
- **Remains - cut with crew, window and grade estimate.** The generic `harvest_field` (`action-catalog.ts:263-272`) carries no window state, hive status, cooler space or grade beside the confirm.
- **Remains - warnings with enabling tools.** Flower codes exist (`language.ts:84-101`) and cooler alerts exist (`observe-alerts.ts:2672-2700`), but the desk does not show window, bloom, hive or heat warnings, and the engine messages still contain raw tool names.
- **Remains - settlement receipt.** The generic receipt shows settlement-shaped details only (`action-dialog.tsx:1043-1133`, `settlement-preview.ts:37-50,63-65`); no in-dialog ticket keeps the stem bunches, grade, excluded culls and cash together.
- **Remains - OS-01 year boundary.** An annual flower stand still never expires: expiry requires `stand.valuation?.kind === 'perennial'` (`crop-completion.ts:1871-1879`) while `stand_life_years` is 1 (`sunflower_flowers.json:5`) and the cut allowance is renewed at the year boundary instead (`crop-completion.ts:1883-1895`).
- **Remains - raw tool names on a player surface.** `get_nutrient_status` is gone from the frontend source but still appears in an engine alert message rendered verbatim (`observe-alerts.ts:1271-1272`, `evidence-lists.tsx:183`); the flower card prints `cut with harvest_field` (`field-stand-card.tsx:587-589`); `get_elevator_slots` remains a tracked leak (`ux_playwright/support/probes.ts:70`).
- **Remains - plant date bounded to days 121-166.** `plant_field` has no planting-date argument (`field-work.ts:291-302`), so the window cannot be shown or bounded in the form; it is enforced by the engine later.
- **Newly found - the settle form fields are not in the tool schema.** `cropId` and `quantity` are offered by the form and read by the handler (`action-fields.ts:943-946`, `src/farmbench/tools/registry/diversification.ts:608-618`), yet the published schema forbids extra properties and declares neither (`docs/reference/tools/markets-18.json:13-51`).
- **Newly found - the ornamental bunch has no own identity on the cull tray.** The tray prints `Sunflower Flowers` from the product id (`florist-bench.tsx:325`) instead of the catalog name `Ornamental sunflowers (cut stems)`, which is exactly the oilseed confusion the prompt warns about.

## What the prompt asks for

- A sunflower header: crop, stage, GDD, cuts out of three, hive chip, water and nitrogen, heat and frost risk, next window.
- A cut window card for the Jul/Aug/Sep 5-25 windows with bloom readiness, crew hours, grade estimate and late-cut cost.
- A hive card: pollination strength, cost, and what bloom set looks like without it.
- A cooler board with capacity against three heavy-headed cuts, temperature and humidity, per-lot grade and vase life, warm-hold warnings.
- A rotation note when the predecessor was sunflower or dry bean (sclerotinia).
- The ornamental identity stated on the card - "cut stems - sold by the bunch" - with no bushel, test weight or oilseed price anywhere.
- Bounded controls: plant date clamped to May 1-Jun 15, water and N against the 95 lb/ac reference, crew picker with qualified hands, hive booking as a day select.
- Warnings before loss: window closing, bloom not ready, hive missing, water or N stress, heat or hail, cooler full, warm hold, vase life low, demand nearly used.
- Honest failure: a cull stem lot is refused and disposes once; re-cooling never restores lost vase life.
- A receipt in the dialog after settlement, and an empty state that teaches the plant-hive-cool-sell chain.

## Current UX support

Legend: yes = a dedicated surface exists today; partial = reachable through a generic form, record dump or single-value gauge; no = nothing in the dashboard reads it.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Cut counter and GDD to next cut | partial | no | no | `field-stand-card.tsx:575-596`; `observe-views.ts:3395-3412` |
| Three cut windows and bloom readiness | no | no | no | Windows gate `flower-contract.ts:130-142`; `cutting` not projected (`observation.ts:5877-5930`); bloom not published `field-stand-card.tsx:591-594` |
| Hive card tied to this crop | partial | partial | no | Apiary Pollination tab `apiary-desk.tsx:660-733`; `pollinationRows` `apiary-plan.ts:517-543`; `manage_bees` `action-catalog.ts:1098-1103` |
| Cooler board with capacity and shelves | partial | no | no | Aggregate `florist-bench.tsx:90-99,377-442`; shelf by grade `443-452` |
| Rotation note for sclerotinia | no | no | no | Host map `crop-quality.ts:1666`; `rotationHint` `crop-plan.ts:516-558` ignores it |
| Ornamental identity vs oilseed | partial | partial | no | Crop guide `crop-desk.tsx:1693-1740`; bunch-only gate `market-sale-paths.ts:260-317`; cull label `florist-bench.tsx:325` |
| Sale gate and demand headroom | yes | partial | no | `flowerSaleGate` `flower-plan.ts:28-115`; `florist-bench.tsx:177-216,300-309` |
| Settle florist demand | partial | yes | no | Guided `florist` `action-catalog.ts:1326-1331`, fields `action-fields.ts:943-946` |
| Hold flowers in the cooler | no | partial | no | `action-fields.ts:185-198,751-764` |
| Cut with crew, window and grade estimate | partial | yes | no | `harvest_field` `action-catalog.ts:263-272`; window gate `registry-work-order-harvest.ts:279-297` |
| Warnings with enabling tools | partial | partial | no | Flower codes `language.ts:84-101`; cooler alerts `observe-alerts.ts:2672-2700` |
| Settlement receipt | partial | partial | no | `action-dialog.tsx:1043-1133`; `settlement-preview.ts:37-50,63-65` |

## Gaps

- The ornamental sunflower shares every surface with cut flowers and has no card of its own: no `3 of 3 cuts` header, no hive chip, no window card. The catalog's `expected_cuts_per_year: 3` and July-September windows (`sunflower_flowers.json:6-14`) never reach the dashboard; only the counter does.
- Identity confusion is real and unhelped. The crop guide lists `Sunflowers` and `Ornamental sunflowers (cut stems)` side by side (`crop-desk.tsx:1693-1740`), and no card says "sold by the bunch". The bunch-only guard (`market-sale-paths.ts:260-317`) protects the player silently, so a refusal reads as a bug.
- The hive is never connected to the stand. Pollination rows are colony-keyed (`apiary-plan.ts:517-543`), so the player cannot see the `fs25_boosted` effect, its cost, or the grade gap from a missing hive.
- No bloom, heat or lodging state is shown; the prompt's "heads wilted and stems lodged" failure has no visible precursor on any card.
- The sclerotinia rotation note is absent even though the host group is published (`crop-quality.ts:1666`); a sunflower-after-dry-bean planting shows no warning.
- The cooler is aggregate-only (`florist-bench.tsx:90-99,377-442`), with no "heavy heads wilt first" prioritisation and no per-shelf warm-hold state.
- `hold_flowers` is buried in a storage-action select (`action-fields.ts:194`); there is no lot-level hold with a cooler target.
- The settle form takes crop and bunch count (`action-fields.ts:943-946`) while the engine takes saleable lots in inventory order (`flower-enterprise.ts:552-574`): no lot, grade or cash preview before the commit, and the form can send schema-rejected arguments.
- The cut dialog carries no window state, hive status, cooler space or demand headroom, and the three-cut counter lives on a different card.
- No empty state: a player with no flower stand sees nothing that says "plant, hire a hive, cool, sell" (`florist-bench.tsx:72-74` returns null; the stand card only appears once a stand exists).

## Proposed UX

- **Entry:** Crops desk -> Ornamental sunflower card -> Cut sheet / Hive / Cooler / Florist. The card header reads "Ornamental sunflower - cut stems, sold by the bunch", with `2 of 3 cuts`, a hive chip (`hive overlap 9 d` or `no hive - bloom set thin`) and heat/frost chips.
- **Cut window card:** the three windows as a month strip with the open one lit; bloom readiness as stage plus GDD; crew hours needed versus qualified flower cutters; grade estimate labelled "(estimate)"; late-cut cost.
- **Hive card:** booked hive, cost, overlap days with this bloom, and the grade gap sentence "without a hive the last cut graded C" taken from persisted history only.
- **Cooler board:** per-lot rows with grade, vase life, °C/RH and a warm-hold flag, plus "24 of 54 bunches · 1 cut to come"; the heaviest heads are ordered first when wilting.
- **Rotation note:** a one-line amber note on the card when the predecessor was sunflower, dry bean or cut flowers: "Sclerotinia host last year - rotate or expect lower stand health."
- **Settle dialog:** lots to be taken with grades and bunch counts, headroom, estimated cash and the culled remainder; the receipt keeps the ticket.
- **Empty state:** "No sunflowers yet. Plant in the late-spring window; a hive and a cooler make the stems worth cutting." with Plant, Hive and Build cooler actions.
- **Primary flow:** plant -> hive -> window lights -> cut -> cooler board -> settle -> demand steps down.

## Data and server needs

- Publish the catalog `cutting` plan on `context.crops` so the three windows and expected cuts can be drawn (`observation.ts:5877-5930` publishes planting and harvest only).
- Join hive overlap to the flower field row, reusing `bloomOverlapDays` (`apiary-plan.ts:517-543`).
- Project the sclerotinia rotation pressure already computed at planting (`crop-quality.ts:1666`) onto the field view so the rotation note is engine-derived.
- Group cooler lots by shelf and expose capacity; `StorageLotView` (`protocol.ts:1550-1592`) already carries the per-lot fields.
- Prefill settle from `FlowerEnterpriseView` (`protocol.ts:3575-3619`) and render the settlement details in the receipt.
- Align the `settle_florist_demand` schema with the form or remove the fields (`docs/reference/tools/markets-18.json:13-51`).
- Keep windows, hive response, grades and demand cap engine truth; the UI names them.

## Accessibility

- Keyboard path: field list -> sunflower card -> hive -> cut -> cooler -> settle; Escape closes each dialog and focus returns to the card.
- Stem grades, bunch counts, temperature and vase life render as text plus icon with units.
- Heat, frost and warm-hold states are never colour alone.
- Reduced motion: the vase-life bar jumps; no flash when the cap is reached.
- Plain copy for pollination, lodging and cull, with first-use tooltips (`glossary.ts:203-207,855-885` covers cull, vase life and the demand cap; turgor has no entry).
- At 360 px the cooler board and hive card stack in one column with no horizontal overflow; Cut, Hold, Sell and Dispose stay 44 px targets, and axe is clean with the sale gate open.

## Player mental model and learnability

- **Prerequisites:** sunflowers are pollinated, cut in windows, cooled quickly and sold into a limited market; the ornamental crop is not the oilseed crop.
- **Likely misconception:** "a sunflower is a sunflower - it can be crushed like the oilseed one." The card names the bunch sale and the florist outlet, and no bushel or test-weight appears on its lots.
- **First success:** one hive-backed, in-window cut, cooled immediately and sold at florist A.
- **Teaching order:** planting window -> hive and bloom -> cut window -> cooling -> vase life -> grade -> demand cap -> cull disposal.
- **Safe practice:** practice field with a hive and a small cooler; the oilseed confusion is corrected in the first tooltip.

## Usability risks

- **The ornamental crop is confused with the oilseed crop** - prevention: the header says "cut stems - sold by the bunch" and no bushel price appears; recovery: the sale gate shows the florist grade and the correct outlet.
- **A missed hive looks like a cosmetic loss** - prevention: the hive card shows the expected grade gap before cutting; recovery: hire a hive and see the next cut's grade improve.
- **A warm hold looks like storage** - prevention: temperature and vase life are continuous on the cooler board; recovery: re-cool or sell at the true grade.
- **A cull stem is expected to pass as a short-stemmed A** - prevention: the persisted stem grade follows the lot from cut to sale; recovery: disposal clears the lot with its cost shown.
- **Hire hive is disabled with an invisible reason** - prevention: the Hive control says "no hive booked for this window" with its cost and next booking day; recovery: the offer names the action and the grade gap it closes.
- **Trust risk: the grade estimate is read as the sale price** - prevention: the estimate carries "(estimate)" and a dotted underline distinct from the settled ticket; recovery: the ticket shows the settled grade and cash.
- **Trust risk: a partial settle silently culls the rest** - prevention: the preview lists the remainder that will be stamped cull; recovery: the receipt repeats the culled bunches.

## Emotional experience and pacing

- **Before:** sunny optimism at planting.
- **During:** watchful, weather-sensitive work - a big bloom is also a fragile one.
- **After:** satisfaction at a straight, high-grade stem; a sharp lesson at a lodged crop.
- **Peak and ending:** the first florist settlement is the peak; the last window closing is the ending. Remove the feeling that the crop failed for invisible reasons.

## Juice and feedback moments

- **Heads turn to face the sun** (level 2): the stand card brightens as the bloom stage opens; reduced motion: static bloom card; sound: none.
- **Heavy heads enter the cooler** (level 2): the stem bunch count settles and the vase-life bar starts; reduced motion: static bar; sound: a soft cooler hum, opt-in.
- **Florist settlement** (level 3): the stem grade, bunch count and cash land on one ticket; reduced motion: final ticket; sound: a light chime, opt-in.
- **Lodging warning** (level 2): the stand card tilts and names the wind risk; reduced motion: static amber card; sound: one low note, opt-in.

## Open questions

- Should the hive be a one-time season purchase or a per-cut cost?
- How visible should sclerotinia rotation risk be before the next planting?
- Is the three-cut rhythm short enough to teach, or does it need a second season?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] All three cut windows are gated, and a cut outside them is refused with the next window named.
- [ ] Pollination, water and nitrogen stress reach the stem grade.
- [ ] No screen shows a bushel, test weight or oilseed price for this crop.
- [ ] A cull stem lot is refused at every outlet and disposes once.
- [ ] The three-cut counter, sclerotinia history, cull grades and demand settlements survive the year boundary.
- [ ] No raw tool name, JSON or id appears on a player surface; `fs25_boosted` and `hold_flowers` stay in a title.
- [ ] The plant date is bounded to the catalog window with a default inside it; water, nitrogen, temperature and vase life carry units, and the price is an estimate until settled.
- [ ] The cut and settle dialogs show window state, cooler space and demand headroom beside the choice, and end in an in-dialog receipt.
- [ ] The hive control, when disabled, states why in text; a test names the visible reason.
- [ ] At 360 px there is no horizontal overflow, and axe is clean of serious or critical violations with the sale gate open.

## Core dependencies (out of scope)

- The 720 °C·d per-cut cycle, bloom, flower-quality and vase-life models are engine calibration; the UI displays them.
- The `fs25_boosted` hive response, sclerotinia host groups and cooler capacity are engine truth.
- Florist A/B/C/cull grades, the demand cap and settlement are engine and catalog truth; the UI never recomputes them.
