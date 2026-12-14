# Flower cooler - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/infrastructure-09-flower-cooler.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - the flower cooler is a real $4,000 structure with a 2,400-bunch cold chain, nightly grade decay, capacity and sale gates, build/repair tools and failure alerts, but the dashboard shows it as a generic structure row: no cooler card, no setpoints (none exist as a tool), no grade forecast, no bunch shelves and no settlement line.

## What the prompt asks for

- Make the cooler a real building the player chooses to build, place and pay for, with capacity measured in bunches.
- Give temperature and humidity setpoints whose effect on stored bunch grade is visible.
- Show nightly decay honestly: a warm, crowded or failed cooler loses grade; a cool, humid one holds it.
- Connect decay to money: the florist price follows the stored grade.
- Make the cooler an enabling tool: grading and selling flowers asks for a working cooler and explains why.
- Include running cost, failure, repair and resale so the asset feels owned, not conjured.
- Guided Farm: a `Flower cooler` card under `Buildings & works`, a `Store in cooler` verb on the flower harvest, a `Cold storage` chip on flower lots and a `Cooler needed` gate on the florist sale dialog.
- Manual: More tools -> Buildings -> build/inspect/repair, `Hold flowers`, a setpoint form and a storage panel with bunch counts.
- AI cockpit: a `Cold chain` monitor with capacity, setpoints, nights held, grade forecast, condition and the model's decisions.
- Core loop: notice `Grade A - 0 nights held - warm` -> build or open -> store -> watch the night -> sell or rescue.
- Actions: build, set temperature, set humidity, hold, take out, inspect, repair, sell from cooler.
- Screens: cooler card with dials, capacity, condition, `Energy $/day`, nights and status chip; bunch lot list; grade forecast strip; build dialog; empty state; sale gate.
- Feedback: cost and capacity before building; space and forecast before storing; a nightly line per lot; an Inbox alert and `Repair` on failure; a settlement line with grade, discount and final price.
- Progression: unlock with the first flower harvest, three tutorials, then backup power, a second cooler and a cold-chain mastery badge.
- Failure: full cooler, power out, failed cooler, no bunches selected, cull refused - each specific and non-destructive.
- Accessibility: numbers and units on every dial, grade as letter plus word, typed/stepped dials, focus trap, static forecast under reduced motion, stacked cards on narrow screens.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Cooler as a buildable, owned asset | partial | partial | no | `build_structure` kind `flower_cooler` (`registry/structures.ts:345-420`); $4,000, 24 owner hours, 2,400 bunches, 3.5 °C / 92.5% RH (`infrastructure-assets.ts:370-385`); no guided build action (`action-catalog.ts` has no structure entry) |
| Capacity, condition and status visible | partial | partial | no | Storage desk renders generic structure rows with free/capacity and condition (`storage-desk.tsx:319-361`); `StorageStructureView` has no temperature, humidity or energy (`protocol.ts:819-836`) |
| Temperature and humidity setpoints | no | no | no | they do not exist as inputs: values are fixed at build (`structures.ts:416-417`) and silently ignored by `hold_flowers` (`storage.ts:1808-1810`) |
| Store flowers in the cooler | no | partial | no | `manage_storage action:hold_flowers` (`storage.ts:1751-1855`, dispatch `:2383`); no guided verb, and the visible `Store grain` action maps to a grain/oilseed-only tool (`action-catalog.ts:502-508`, `storage.ts:2402-2407`) |
| Capacity refusal with a next step | partial | partial | no | the gate returns `COOLER_FULL` with held/remaining bunches and `enablingTool: sell_product` (`infrastructure-assets.ts:506-560`); the form shows the code, not the bunch math |
| Nightly decay and grade per lot | no | partial | no | `advanceFlowerQuality` (`flower-quality.ts:153-210`); the storage slice projects `flowerGrade`, vase life, turgor, damage (`observe-views-slices.ts:199-226`) but the protocol type drops them (`protocol.ts:838-858`) and no component shows them |
| Grade-based sale gate | no | partial | no | `settle_florist_demand` (`diversification.ts:600-639`); cooling gate (`market-channels.ts:765-780`); the Guided `florist` action has no inputs (`action-catalog.ts:886-893`) |
| Energy and operating cost | no | no | no | `flowerCoolerOperatingCostCents` (`infrastructure-assets.ts:650-706`) posts nightly; no UI reads it |
| Failure alert and repair path | partial | partial | no | cooler alerts (`observe-alerts.ts:2441-2480`), `cooler_failure` event (`events-breadth.ts:41`), `repair_structure` (`machinery-repair.ts:500`); no cooler-specific banner |
| Build cost preview | no | partial | no | `build_structure` returns cost, owner hours and capacity in details (`structures.ts:390-420`); the generic form shows only `structureKind` |
| AI cold-chain monitor | no | no | no | the AI cockpit is a log stream (`AIScreen.tsx:160-213`); grouped traces live only on RunDetail (`RunDetail.tsx:553`) |

Legend: yes = the mode has a working surface today; partial = reachable but missing the decision-critical piece; no = absent.

## Gaps

- The cooler is invisible as a cooler: the structure row shows its id, capacity and condition but not temperature, humidity, energy, nights held or which lots are inside (`storage-desk.tsx:319-361`, `protocol.ts:819-836`).
- Setpoints do not exist. The prompt's dials and drag-to-forecast interaction need an engine/tool way to change holding temperature and RH; today they are constants stamped at build (`structures.ts:416-417`) and are discarded if a caller supplies them (`storage.ts:1808-1810`). Until then the card can only display them.
- No `Store in cooler` verb: `hold_flowers` hides inside `manage_storage` among its optional args (`storage.ts:2383`, `action-catalog.ts:1249-1265`), while the visible `Store grain` action is grain-only (`action-catalog.ts:502-508`, `storage.ts:2402-2407`).
- No bunch shelves: rows are generic lots, and `flowerGrade`, `vaseLifeDaysRemaining`, `turgorPct` and `damagePct` are computed and projected but dropped from the protocol type (`observe-views-slices.ts:199-226`, `protocol.ts:838-858`).
- No grade forecast: `advanceFlowerQuality` has the decay math (`flower-quality.ts:153-210`), but no projection of `A -> B in N nights` exists and no surface recomputes it on failure.
- No Cooler-needed gate in the sale dialog: the `florist` action has no inputs and no precondition copy (`action-catalog.ts:886-893`); the engine refuses with `COOLING_REQUIRED` and `enablingTool: hold_flowers` only after submit (`market-channels.ts:765-780`).
- Energy is invisible: the nightly operating posting (`infrastructure-assets.ts:650-706`) appears neither on the storage desk nor in the flower enterprise panel, which shows only revenue/cost/margin (`finance-desk.tsx:727-771`).
- The prompt's `400 bunches` and `$14/day` are illustrative: the live spec is 2,400 bunches and roughly `$11/day` at default setpoints (`infrastructure-assets.ts:372-388`). The UI must show live values, never the prompt's.
- No build card, no cooler empty state, no repair banner and no resale line exist in the frontend.
- There is no thermostat automation for the cooler; the only automation is the generic `set_automation` rule engine, so the prompt's thermostat idea is not available.

## Proposed UX

- **Storage desk > Cold storage section:** one dedicated cooler card above the generic structure list. Header `Flower cooler · Cooling` with a status chip (`Sellable`, `Warm`, `Failed`), a capacity bar `1,860 / 2,400 bunches`, `3.5 °C · 92.5% RH` with an `in band` word, `Condition 100%`, `Energy $11/day` and `Nights this season`.
- **Setpoint row:** two steppers, `Temperature 3.5 °C` and `Humidity 92.5%`, with keyboard step buttons and `Reset to safe band (2-5 °C, 90-95%)`. Because no setpoint tool exists today, ship the row read-only as `Fixed at build` with a short reason until the engine supports it - never a fake dial.
- **Bunch shelves:** one row per flower lot - crop/variety, bunches, grade chip `A - premium`, `Nights held 3`, `Decay -0.4/night`, vase life, `Take out`, `Sell`. Sort by grade risk so the fragile lot is first.
- **Grade forecast strip:** `A now -> B in 2 nights -> C in 5` labelled `Forecast`, recomputed when the cooler fails or a setpoint changes, with `At the current setpoints` and the reason beneath.
- **Store flow:** from a flower lot, `Store in cooler` opens a small sheet with remaining bunches, current temperature, forecast loss and a confirm; on success the row appears in the shelves at `Nights held 0`.
- **Sale gate:** the florist dialog shows `Grade A - premium · 1,200 bunches · $X`; when the lot is warm or uncooled it reads `The florist buys graded bunches. Store and cool first.` with `Store and cool` as the primary action.
- **Failure banner:** `Power out - cooler warming. Grade forecast sliding to C.` with `Open power panel` and `Repair`.
- **Build card under Buildings & works:** `Flower cooler · $4,000 · 2,400 bunches · 3.5 °C / 92.5% RH · about $11/day`, with `Build` and a resale line `Resale $5,000 at full condition`.
- **Empty state:** `No cooler yet. Cut flowers lose a grade on warm nights. Build a cooler or sell fresh.`
- **Nightly line:** `Day 42 - Zinnia lot 7: A -> A, 3 nights, RH low (-0.2)` in the journal, compact and attributed to the lot and the cause.

## Data and server needs

- Extend `StorageStructureView` with `holdingTempC`, `holdingRhPct`, `bunchCapacity`, `heldBunches`, `energyCentsPerDay`, `failed` and `infrastructureAssetId` (`protocol.ts:819-836`).
- Extend `StorageLotView` with `flowerGrade`, `vaseLifeDaysRemaining`, `turgorPct`, `damagePct`, `nightsHeld` and `decayPerNight`; the engine already computes most of them (`observe-views-slices.ts:199-226`).
- Add a setpoint tool (`set_cooler_setpoint`) or a structure configuration action; without it the dials are display-only (`structures.ts:416-417`).
- Project a `FlowerCoolerView` into `DeskViews` with capacity, setpoints, forecast, condition, energy and lots, so one source feeds the card and the sale gate (`protocol.ts:931-962`).
- Surface cooler energy and holding cost in `FlowerEnterpriseView` or a cooler line in the finance panel (`protocol.ts:1106-1132`).
- Add catalog actions `flower-cooler-build`, `flower-hold` and `flower-take-out` with lot and structure prefills.

## Accessibility

- Temperature, humidity, capacity and energy always carry a number and a unit, not just dial colour.
- Grade chips are letters plus a word (`A - premium`), never colour alone.
- The setpoint steppers accept typed values and arrow keys; the sheet traps focus and returns it to the lot row.
- The forecast strip is an ordered text list (`A now; B in 2 nights; C in 5`) with a `title` fallback.
- Reduced motion keeps the forecast static and the fan icon still; no information is carried by the fan.
- On narrow screens the shelf table collapses into stacked cards with labelled fields.

## Player mental model and learnability

- **Prerequisites:** the student knows cut flowers are graded and sold, and that heat speeds spoilage.
- **Likely misconception:** a cooler is a freezer, so colder must be better. The card shows the safe band against the forecast, and capacity is a hard limit in bunches.
- **First success:** store one lot and see `A, 1 night held, decay -0.4` the next morning.
- **Teaching order:** build the cooler -> store a lot -> read the forecast -> change a setpoint (when possible) -> repair a failure -> sell by grade.
- **Safe practice:** a starter cooler with spare capacity so the first lot can be stored, taken out and re-stored without a cull.

## Usability risks

- **Overfilling at 2,400/2,400 bunches** - prevention: the store sheet shows remaining bunches and disables above it; recovery: the refusal lists the lots to sell or move and keeps the lot intact (`infrastructure-assets.ts:506-560`).
- **Missing a power failure overnight** - prevention: Inbox alert, red chip and the forecast sliding; recovery: the banner links to the power panel and offers `Repair` (`observe-alerts.ts:2441-2480`).
- **Trust risk: treating the forecast as a promise** - prevention: a `Forecast` label and a recompute when setpoints change or the cooler fails; recovery: the sale dialog shows the actual stored grade and discount before the sale.

## Emotional experience and pacing

- **Before:** pride at the armful of zinnias and the humming cold room.
- **During:** caretaker attention - dials, capacity, the nightly line.
- **After:** satisfaction at a premium sale, or a fair sting when a warm night slips a lot from A to B.
- **Peak and ending:** the nightly grade hold is quiet drama; the florist settlement line is the ending that connects the cooler to the check. Remove the feeling that flowers vanish into generic inventory.

## Juice and feedback moments

- **Lot stored** (level 2): the capacity bar fills and the shelf row appears with `Nights held 0`; reduced motion: instant rows; sound: none.
- **Nightly decay line** (level 1): a compact `A -> B` line with the reason per lot; reduced motion: same; sound: none.
- **Cooler failure** (level 2): the status chip turns red and the forecast slides toward C; reduced motion: static red chip and values; sound: optional alert with a visual equivalent.
- **Premium sale** (level 3, milestone): the settlement line shows grade, discount and final price as the count settles; reduced motion: final price highlighted; sound: none.

## Open questions

- Is capacity in bunches readable to a student, or should the card also show an acre or stem equivalent?
- Should the forecast update live while a setpoint is dragged, or only on release - and does that matter while setpoints are fixed?
- How many nights of decay make a grade drop feel earned rather than arbitrary?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can build a cooler, store a flower lot and explain why the lot has the grade it does.
- [ ] Capacity in bunches is enforced, and a full cooler refuses with a specific next step.
- [ ] Changing temperature or humidity visibly changes the grade forecast.
- [ ] A failed cooler both blocks selling and speeds spoilage, and repair restores both.
- [ ] The sale price reflects the stored grade and is shown before the sale.
- [ ] Energy cost appears in the journal and the season summary.
- [ ] No path silently discards bunches or mints a cooler for free.

## Core dependencies (out of scope)

- The decay curve, grade discounts, bunch capacity, energy formula and enabling gate are engine-owned (`flower-quality.ts:153-210`, `infrastructure-assets.ts:370-706`); the UI surfaces their outcomes.
- Temperature and humidity setpoints are not a player input at all today: the structure has fixed values (`structures.ts:416-417`) and no tool writes them; that is an engine data-model decision.
- Whether a cooled lot is a separate storage entity or a field on the lot is engine data-model (`storage.ts:1751-1855`).
- Florist demand and market price curves belong to the sales and marketing features (`flower-enterprise.ts`, `diversification.ts:600-639`).

## Progress (2026-12-13)

- **Ledger:** Partially supported · in-progress (`LEDGER.json`).
- **Delivered since the report** (relevant wave highlights, `_rerun/partials/partial_plan_of_attack-09-automation-infrastructure-energy.md`):
  - power & backup card
- **Still open** (this report's own Gaps):
  - The cooler is invisible as a cooler: the structure row shows its id, capacity and condition but not temperature, humidity, energy, nights held or which lots are inside (`storage-desk.tsx:319-361`, `protocol.ts:819-836`). - still open
  - Setpoints do not exist. The prompt's dials and drag-to-forecast interaction need an engine/tool way to change holding temperature and RH; today they are constants stamped at build (`structures.ts:416-417`) and are discarded if a caller supplies them (`storage.ts:1808-1810`). Until then the card can only display them. - still open
  - No `Store in cooler` verb: `hold_flowers` hides inside `manage_storage` among its optional args (`storage.ts:2383`, `action-catalog.ts:1249-1265`), while the visible `Store grain` action is grain-only (`action-catalog.ts:502-508`, `storage.ts:2402-2407`). - still open
  - No bunch shelves: rows are generic lots, and `flowerGrade`, `vaseLifeDaysRemaining`, `turgorPct` and `damagePct` are computed and projected but dropped from the protocol type (`observe-views-slices.ts:199-226`, `protocol.ts:838-858`). - still open
  - No grade forecast: `advanceFlowerQuality` has the decay math (`flower-quality.ts:153-210`), but no projection of `A -> B in N nights` exists and no surface recomputes it on failure. - still open
  - No Cooler-needed gate in the sale dialog: the `florist` action has no inputs and no precondition copy (`action-catalog.ts:886-893`); the engine refuses with `COOLING_REQUIRED` and `enablingTool: hold_flowers` only after submit (`market-channels.ts:765-780`). - still open
  - Energy is invisible: the nightly operating posting (`infrastructure-assets.ts:650-706`) appears neither on the storage desk nor in the flower enterprise panel, which shows only revenue/cost/margin (`finance-desk.tsx:727-771`). - still open
  - The prompt's `400 bunches` and `$14/day` are illustrative: the live spec is 2,400 bunches and roughly `$11/day` at default setpoints (`infrastructure-assets.ts:372-388`). The UI must show live values, never the prompt's. - still open
  - No build card, no cooler empty state, no repair banner and no resale line exist in the frontend. - still open
  - There is no thermostat automation for the cooler; the only automation is the generic `set_automation` rule engine, so the prompt's thermostat idea is not available. - still open
- **Verification:** 2026-12-13 wave audit; not spot-checked in source.
