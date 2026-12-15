# Ornamental sunflower - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/consequences/crops/17-ornamental-sunflower.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the shared flower surfaces (cut counter on the field stand card, florist bench with grade mix, vase life, cooler readings, demand headroom and sale gate) already serve ornamental sunflower lots, and the bunch-only sale gates refuse bushel paths, but nothing on the dashboard distinguishes the ornamental sunflower from the oilseed one, and the hive card, three cut windows, sclerotinia rotation note and per-lot cooler flow are missing.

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
| Cut counter and GDD to next cut | partial | no | no | `field-stand-card.tsx:225-249,573-590`; `observe-views.ts:3419-3434` (`3` cuts comes from the catalog, not shown) |
| Three cut windows and bloom readiness | no | no | no | Windows gate `flowerCutWindowAllows` `flower-contract.ts:113-140`; `cutting` is not projected (`observation.ts:4880-4910`); bloom stage "Not published" `field-stand-card.tsx:585-588` |
| Hive card tied to this crop | partial | partial | no | Apiary pollination tab `apiary-desk.tsx:659-730`, `apiary-plan.ts:527-557`; `manage_bees` `action-catalog.ts:1094-1098` |
| Cooler board with capacity and shelves | partial | no | no | Aggregate in `florist-bench.tsx:307-372`; per-lot vase life `235-252`; no capacity against three cuts |
| Rotation note for sclerotinia | no | no | no | Host group `crop-quality.ts:1668-1671`; `rotationHint` never mentions it (`crop-plan.ts:491-531`) |
| Ornamental identity vs oilseed | partial | partial | no | Crop guide lists both crops `crop-desk.tsx:1688-1730`; buyer rule `florist-bench.tsx:457-461`; bunch-only gate `market-sale-paths.ts:283-316` |
| Sale gate and demand headroom | yes | partial | no | `flowerSaleGate` `flower-plan.ts:27-115`; `florist-bench.tsx:183-201,292-301` |
| Settle florist demand | partial | yes | no | Guided `florist` `action-catalog.ts:1322-1327`, fields `cropId` + `quantity` only `action-fields.ts:907-910` |
| Hold flowers in the cooler | no | partial | no | A `storageAction` option `action-fields.ts:190` inside `manage_storage` `action-catalog.ts:834` |
| Cut with crew, window and grade estimate | partial | yes | no | Generic `harvest_field` `action-catalog.ts:260-268`; no window or grade beside confirm |
| Warnings with enabling tools | partial | partial | no | Flower codes `language.ts:81-96`; cooler alerts `observe-alerts.ts:2671-2700` |
| Settlement receipt | partial | partial | no | Money lines only `action-dialog.tsx:902-933`; path label `settlement-preview.ts:406` |

## Gaps

- The ornamental sunflower shares every surface with cut flowers and has no card of its own: no "3 of 3 cuts", no hive chip, no window card. The catalog's `expected_cuts_per_year: 3` and Jul/Aug/Sep windows (`sunflower_flowers.json`) never reach the dashboard; only the counter (`observe-views.ts:3419-3434`) does.
- Identity confusion is real and unhelped. The crop guide lists `Sunflowers` (oilseed) and `Ornamental sunflowers (cut stems)` side by side (`crop-desk.tsx:1688-1730`), and no card says "sold by the bunch". The bunch-only guard (`market-sale-paths.ts:283-316`) protects the player silently, so a refusal reads as a bug.
- The hive is never connected to the stand. Pollination rows are colony-keyed (`apiary-plan.ts:527-557`), so the player cannot see the `fs25_boosted` effect, its cost, or the grade gap from a missing hive.
- No bloom or heat/lodging state is shown; the prompt's "heads wilted and stems lodged" failure has no visible precursor on any card.
- The sclerotinia rotation note is absent even though the host group is published (`crop-quality.ts:1668-1671`); a sunflower-after-dry-bean planting shows no warning.
- The cooler is aggregate-only (`florist-bench.tsx:307-372`), with no "heavy heads wilt first" prioritisation and no per-shelf warm-hold state.
- `hold_flowers` is buried in a storage-action select (`action-fields.ts:190`); there is no lot-level hold with a cooler target.
- The settle form takes crop and bunch count (`action-fields.ts:907-910`) while the engine takes saleable lots oldest-first (`flower-enterprise.ts:510-560`): no lot, grade or cash preview before the commit.
- The cut dialog carries no window state, hive status, cooler space or demand headroom, and the three-cut counter lives on a different card.
- No empty state: a player with no flower stand sees nothing that says "plant, hire a hive, cool, sell".

## Proposed UX

- **Entry:** Crops desk -> Ornamental sunflower card -> Cut sheet / Hive / Cooler / Florist. The card header reads "Ornamental sunflower - cut stems, sold by the bunch", with `2 of 3 cuts`, a hive chip (`hive overlap 9 d` or `no hive - bloom set thin`) and heat/frost chips.
- **Cut window card:** the three windows as a month strip with the open one lit; bloom readiness as stage plus GDD; crew hours needed versus qualified flower cutters; grade estimate labelled "(estimate)"; late-cut cost.
- **Hive card:** booked hive, cost, overlap days with this bloom, and the grade gap sentence "without a hive the last cut graded C" taken from persisted history only.
- **Cooler board:** per-lot rows with grade, vase life, °C/RH and a warm-hold flag, plus "24 of 54 bunches · 1 cut to come"; the heaviest heads are ordered first when wilting.
- **Rotation note:** a one-line amber note on the card when the predecessor was sunflower, dry bean or cut flowers: "Sclerotinia host last year - rotate or expect lower stand health."
- **Settle dialog:** lots to be taken with grades and bunch counts, headroom, estimated cash; the receipt keeps the ticket.
- **Empty state:** "No sunflowers yet. Plant in the late-spring window; a hive and a cooler make the stems worth cutting." with Plant, Hive and Build cooler actions.
- **Primary flow:** plant -> hive -> window lights -> cut -> cooler board -> settle -> demand steps down.

## Data and server needs

- Publish the catalog `cutting` plan on `context.crops` so the three windows and expected cuts can be drawn (`observation.ts:4880-4910` publishes `harvestWindow` only).
- Join hive overlap to the flower field row, reusing `bloomOverlapDays` (`apiary-plan.ts:527-557`).
- Project the sclerotinia rotation pressure already computed at planting (`crop-quality.ts` host map) onto the field view so the rotation note is engine-derived.
- Group cooler lots by shelf and expose capacity; `StorageLotView` (`protocol.ts:1469-1495`) already carries the needed per-lot fields.
- Prefill settle from `FlowerEnterpriseView` (`protocol.ts:3090-3111`) and render the settlement details in the receipt.
- Keep windows, hive response, grades and demand cap engine truth; the UI names them.

## Accessibility

- Keyboard path: field list -> sunflower card -> hive -> cut -> cooler -> settle; Escape closes each dialog and focus returns to the card.
- Stem grades, bunch counts, temperature and vase life render as text plus icon with units.
- Heat, frost and warm-hold states are never colour alone.
- Reduced motion: the vase-life bar jumps; no flash when the cap is reached.
- Plain copy for pollination, lodging and cull, with first-use tooltips.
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
