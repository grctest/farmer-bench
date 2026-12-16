# Nitrogen in a wet spring - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/environmental-prompts/04-wet-soil-nitrogen-loss-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Crop inputs card now renders a Nitrogen planner with the soil pool, mineralization, denitrification, leaching, uptake, MRTN and credits, and the Water desk shows drainage beside pore space and ponding; but there is no Nitrogen tab, no saturation band in words, no wet-spell card, no balance receipt with a residual, no wet-spring retention note at application, and no season N ledger that connects the losses to yield or profit.

<!-- test-run-evidence:start -->
## Test run evidence

> 2026-12-16 · `ux_playwright/specs/environmental-prompts/04-wet-soil-nitrogen-loss-farmer.e2e.ts` · 14 expected · 0 unexpected · 0 flaky · 241 s · seed per test, Guided Farm, slot 1

| Test | Outcome | Evidence |
|---|---|---|
| the Guided Farm reads as plain language, with no JSON or tool names | verified | passed end to end; probe annotation: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS |
| an expensive or irreversible action shows a preview before it is confirmed | verified | passed end to end |
| a turn result is visible in the farm journal and can be inspected | verified | passed end to end |
| The pool card shows mineral N and saturation before any application | gap holds | gap: there is no pool card - the Nitrogen planner prints one "Soil pool kg/ha" sentence and a saturation word or reason exists nowhere; get_nitrogen_balance reads daily-rate estimates while the tick applies them four times a day, so the orientation number is a quarter of the settled flux (M-1) [assertion: Error: expect(locator).toBeVisible() failed] |
| A saturated spell visibly removes N, split into denitrification and leaching | gap holds | gap: denitrification and leaching appear at most as one lowercase "Daily N flux" sentence - there is no wet-spell card and no separate signed rows per pathway; both daily rates are applied on every quarter-day tick, so a wet day loses roughly four times the published rate (H-1) [assertion: Error: expect(locator).toBeVisible() failed] |
| Tile drainage is shown as an influence on saturation and loss timing | gap holds | gap: tile state, retention and ponding are tabled, but nothing ties drainage to saturation or to the timing of N loss (the leaching formula uses them invisibly); tile drainage is also called without the quarter-day hours, so up to four times the design drainage is available per day (H-2) [assertion: Error: expect(locator).toBeVisible() failed] |
| The balance receipt reconciles applied, uptake, export and losses against the pool… | gap holds | gap: no N balance receipt exists - there is no added/removed ledger, no pool change and no residual line; conservation is asserted inside updateSoilWithFlux but no tool publishes opening pool + applied - uptake - losses = closing pool (M-4) [assertion: Error: expect(locator).toBeVisible() failed] |
| The wet-spring retention state is shown honestly, including "not applied" when the… | gap holds | gap: the engine settles a retention factor at completion, but no surface reads it and the fertilize form shows neither the factor nor "retention not applied"; springPrecipMm is caller-asserted (default 0) and the wet_spring_loss warning is dropped at booking (H-3) [assertion: Error: expect(locator).toBeVisible() failed] |
| Any N flux the engine does not publish shows an unavailable state rather than a zero | gap holds | gap: unpublished N fluxes are omitted from the planner (its flux sentence drops undefined rows), which reads as no flux rather than "not published"; the readout and the ledger also disagree because the readout evaluates one daily rate while the ledger records four ticks (M-1) [assertion: Error: expect(locator).toBeVisible() failed] |
| No raw tool name, JSON or field id appears on the pool card, flux list or fertilize… | gap holds | gap: the Crop desk labels the field by its raw engine id F-001, and there is no pool card, flux list or fertilize wizard that names it [assertion: Error: the tool name "get_nutrient_status" must not appear] |
| The rate is bounded and unit-labelled (kg product/ha) with nutrient units itemized, and… | gap holds | gap: rate_lb_ac is bounded only by min 0 with no maximum, carries a lb/ac unit rather than kg product/ha, has no itemized N-P-K units and no defensible default [assertion: Error: expect(locator).toBeVisible() failed] |
| The wizard shows pool, saturation, cost and the wet-spring state before Confirm, and… | gap holds | gap: the fertilize form shows neither pool, saturation nor wet-spring state before Confirm, and its receipt does not repeat them; the retention factor reaches the application (L-1) but the wet-spring state is never surfaced to the player (H-3) [assertion: Error: expect(locator).toBeVisible() failed] |
| The balance receipt shows its residual rather than forcing it to zero, and an… | gap holds | gap: there is no balance receipt to show a residual, and an unpublished flux is silently omitted instead of saying "not published"; the engine asserts the mass balance internally (residual above 1e-6 kg/ha fails closed) but the residual is never published (M-4) [assertion: Error: expect(locator).toBeVisible() failed] |
| A test names the behaviour: a saturated spell posts denitrification and leaching as… | gap holds | gap: a saturated spell cannot be driven from the UI, the pathways have no separate rows, and there is no receipt that balances against a pool change; the engine does debit both pathways from nitrate through applyNutrientFlux, but at roughly four times the published daily rate (H-1) [assertion: Error: expect(locator).toBeVisible() failed] |

- **New truth** - Probe annotation on `the Guided Farm reads as plain language, with no JSON or tool names`: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS

<!-- test-run-evidence:end -->

## What the prompt asks for

- A Nitrogen tab on the Field desk with the mineral-N pool and a saturation band with its reason.
- A flux list separating mineralization, denitrification, leaching and drainage removal, each signed and attributed to a day or spell.
- A balance receipt: added versus removed, ending in the measured pool change and an honest residual.
- The tile-drainage interaction with waterlogging and the timing of loss.
- A wet-spring timing note in the Fertilize wizard that says "retention not applied" when the engine does not pass it, never an implied discount.
- A wet-spell card, warnings for a long saturated spell, a high leaching rate and a pool below stage demand, and an N ledger in the season recap.
- Brief Manual forms with field pickers, product and rate; AI cockpit calls with flux deltas and rejected codes.
- Never hide which pathway removed N, the residual, or the fact that retention was unavailable rather than zero.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Mineral-N pool card | partial | partial | no | Nitrate, ammonium and active organic N are projected (`src/farmbench/engine/observe-views.ts:3450-3454`) and the Nitrogen planner prints `Soil pool kg/ha · nitrate · ammonium · organic · residue` (`src/_astro/src/components/game/crop-desk.tsx:1273-1286,1320-1324` from `src/_astro/src/game/input-plan.ts:565-650`); no dedicated card, no trend |
| Saturation chip | no | no | no | `waterFilledPoreSpace` is projected (`observe-views.ts:3547-3548`); the Water desk prints it as `Pore space` (`components/game/water-desk.tsx:1813,1852-1856`) and states "Waterlogging band: Not published" (`water-desk.tsx:1901-1905`); no saturation word or reason exists |
| Flux list (mineralized, denitrified, leached, drained) | partial | partial | no | `nitrogenProcessFlux` and `leachingKgHa` are projected (`observe-views.ts:3682-3719`) and printed as one inline sentence (`crop-desk.tsx:1262-1272,1340-1353`); drainage is not in that list, and no day or spell is attributed |
| Balance receipt with residual | no | no | no | Uptake is projected (`observe-views.ts:3921-3929`); applied N lives only in work-order history; nothing computes or shows a residual |
| Drainage interaction | partial | partial | no | Tile state, effective drainage, retention and outlet are projected (`observe-views.ts:3630-3649`) and tabled on the Water desk (`water-desk.tsx:1770-1907`); they are never beside N loss |
| Wet-spring retention note | no | partial | no | Retention is settled in the engine (`src/farmbench/engine/crop-operations.ts:474-528`; `fertilizer.ts:31-47`), and the rate field is `min: 0, unit: lb/ac` with no max (`src/_astro/src/game/action-fields.ts:558`); no UI reads the retention factor |
| Wet spell card | no | no | no | No surface groups saturated days, mm and loss by pathway |
| Season N ledger | partial | no | no | The recap's inputs section lists nutrition advisories, amendments and irrigation (`src/_astro/src/game/season-recap.ts:423-582`) but no denitrification, leaching or wet-spring outcome |
| Empty state | no | n/a | n/a | The planner returns nothing when no row exists (`crop-desk.tsx:1245-1246`) |

Legend: yes = a dedicated, labeled player-facing surface; partial = the value is reachable only through a generic list, form or log; no = absent.

## Gaps

- **The N story is a sentence, not a ledger.** Pool, flux, uptake and credits are concatenated into paragraphs; a student cannot see what went in, what the crop took and what left.
- **The saturation state has no word.** WFPS is a decimal on the Water desk while the anaerobic onset constant (`src/farmbench/engine/soil.ts:453`) and the waterlogging onset (`src/farmbench/engine/yield.ts:136`) stay in the engine; the waterlogging alert names WFPS but not kilograms of N (`src/farmbench/engine/observe-alerts.ts:1233-1240`).
- **Drainage is in another room.** Tile capacity and retention live on the Water desk, and the leaching formula uses them (`observe-views.ts:3689-3699`), but no surface shows that relationship.
- **No receipt, no residual.** The player can never answer "where did my fertilizer go?" with the UI.
- **The wet-spring retention is hidden inside the order.** The engine multiplies the applied N by the retention factor; the form shows neither the factor nor "not applied".
- **The rate is unbounded.** `min: 0` and no maximum lets a typo enter a rate the engine may clamp or reject later.
- **The recap teaches nothing about timing.** It lists inputs, not losses, so the wet-spring lesson has no ending.
- **No empty state or warning line** explains that the ledger starts with the first warm wet day.

## Proposed UX

- **Nitrogen tab in the Field desk**, one card with three stacked sections rather than three panels:
  - **Pool header:** `Mineral N 61 kg N/ha` large and tabular, a saturation chip `Saturated - 92% pore space` (icon plus word), and a reason line `18 mm standing; tiles draining 6 mm/day`. A trend sparkline only when the server publishes a series, otherwise `history not published`.
  - **Flux list:** four rows - `Mineralized +3.2`, `Denitrified -4.1`, `Leached -7.8`, `Drained -6.0` - each in `kg N/ha`, signed, with an icon and a cause (`wet spell, days 108-110`), and a total line. An unpublished row reads `not published`, never `0`.
  - **Receipt:** two columns, `Added` (fertilizer, mineralization) and `Removed` (uptake, export, denitrification, leaching), then `Pool change` and `Residual 4 kg N/ha` with `within tolerance` or `does not close`.
- **Fertilize wizard timing note** before the rate field: `Wet spring: retention not applied at completion` when the engine passes no retention, or `Retention 0.72 applied` with its basis when it does. The preview shows product, nutrient units, cost and the expected pool change labelled `estimate`.
- **Wet spell card in the journal:** `Wet spell, days 108-111. 52 mm. Peak saturation 94%. N lost: 4.1 denitrified, 7.8 leached.`
- **Drainage row in the same tab:** `Tiles 6 mm/day · condition 78% · outlet free`, or `not tiled` rather than a zero.
- **One watch line** at the top of the tab, one at a time: `Saturated 3 days - losses are running`, `Pool below the flowering demand`.
- **Empty state:** `No nitrogen fluxes recorded yet. Warm, wet days will start the ledger.` with a link to the field.
- **Primary flow:** open the Field desk -> Nitrogen tab -> read the pool and saturation -> open the flux list -> apply N from the same tab -> read the retention note and the estimate -> next wet spell posts losses -> the receipt balances or shows its residual -> the recap N ledger closes the season.

## Data and server needs

- A bounded `desks.nitrogen` or a per-field `nitrogen` sub-object carrying the pool, the saturation band and reason, a day-bounded flux series, applied/uptake/export totals, pool change and residual. The raw values exist (`observe-views.ts:3450-3454,3547-3548,3682-3719,3921-3929`); the residual and history need a projection.
- Project the saturation band from the engine constants (`soil.ts:453`, `yield.ts:136`) instead of hard-coding a UI threshold.
- Surface the retention decision (factor, basis, "not applied") in the fertilize preview details; `crop-operations.ts:474-528` already settles it.
- Add the drainage removal term to the same flux list so `leached` and `drained` are distinct (`observe-views.ts:3689-3699`).
- Bound `rate_lb_ac` to the product's engine band with a unit chip and a defensible default (`action-fields.ts:558`).
- Keep `redactSeeds` unchanged; N values are not seeds.

## Accessibility

- Keyboard path: Field desk -> Nitrogen tab -> flux row -> Fertilize wizard -> confirm, with focus restored to the tab.
- Pathways use an icon plus a word (`denitrified`, `leached`), never colour alone; gains and losses use a `+`/`-` sign as well as colour.
- Every N figure carries `kg N/ha`; the pool, receipt and journal share the unit and tabular figures.
- The saturation chip's accessible name is the visible word (`saturated`), and each signed flux is in the accessible name, not only in the sign colour.
- At 360 px the receipt's two columns become stacked `Added` and `Removed` lists, each figure with its label, with no horizontal overflow.
- Reduced motion: the pool trend and receipt render statically; count-ups snap to the final value.
- Plain copy: "denitrification" is first explained as "nitrate lost to the air in saturated soil" and "leaching" as "nitrate washed below the roots".

## Player mental model and learnability

- **Prerequisites:** nitrogen feeds the crop, water moves through soil, and drainage removes water.
- **Likely misconception:** applied N stays until the crop uses it. The wet spell card shows the same field before and after saturation, split by pathway, so the pool is visibly leaky.
- **First success:** reading the receipt after a wet spell and seeing that mineralization added N while leaching removed more.
- **Teaching order:** pool -> mineralization -> saturation -> denitrification and leaching -> drainage -> timing -> the receipt.
- **Safe practice:** Practice mode; applications are previewed, and the first wet-spring loss is replayed rather than punished.

## Usability risks

- **"More fertilizer" is assumed to always help** - prevention: the receipt shows what leaves after application and the timing note warns about a wet spring; recovery: the N ledger compares the season's applications with the pool.
- **The pool number is trusted as exact** - prevention: label it `engine estimate` and show its inputs; recovery: the soil-test history shows the variation.
- **Leaching is blamed on drainage alone** - prevention: the flux list separates denitrification from leaching and shows drainage volume beside both; recovery: the wet spell card replays the sequence.
- **An unavailable retention discount is read as zero** - prevention: the note says `retention not applied` beside the rate, never a silent 0; recovery: the receipt has no retention line and the ledger explains the season.
- **A rate field accepts any number** - prevention: bound it to the product band with a `kg product/ha` chip and a default; recovery: an out-of-band entry clamps on blur with the valid range stated.
- **Trust risk:** a retention discount is implied when the engine did not apply it - prevention: explicit `not applied`; recovery: the receipt and the N ledger show no discount.

## Emotional experience and pacing

- **Before:** watchful - the forecast is wet and the pool matters.
- **During:** concentration while choosing between applying now and waiting for a dry window.
- **After:** clarity from the receipt, whether the news is good or bad.
- **Peak and ending:** the peak is the wet spell resolving and the receipt balancing; the ending is the season N ledger. Remove the feeling of a silent drain: every loss is named.

## Juice and feedback moments

- **Wet spell ends** (level 2): the saturation chip steps down and the loss rows settle; reduced motion: final rows only; sound: a soft water fade, opt-in.
- **Receipt balances** (level 2): the residual line settles with a small tick when within tolerance; reduced motion: static tick; sound: one neutral click, opt-in.
- **Application completes** (level 3, milestone): the pool counts to its new value and the receipt gains an `Added` row; reduced motion: final figures; sound: a spreader pass, opt-in.

## Open questions

- Does the residual teach more in kilograms or as a percent of applied N?
- Should the wet-spring note ever block an application, or only advise?
- How much drainage detail is useful before the Nitrogen tab becomes an engineering screen?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The pool card shows mineral N and saturation before any application.
- [ ] A saturated spell visibly removes N, split into denitrification and leaching.
- [ ] Tile drainage is shown as an influence on saturation and loss timing.
- [ ] The balance receipt reconciles applied, uptake, export and losses against the pool change, residual included.
- [ ] The wet-spring retention state is shown honestly, including `not applied` when the engine does not pass it.
- [ ] Any N flux the engine does not publish shows an unavailable state rather than a zero.
- [ ] No raw tool name, JSON or field id appears on the pool card, flux list or fertilize wizard; fields and products are named.
- [ ] The rate is bounded and unit-labelled with nutrient units itemized, and defaulted to a defensible value.
- [ ] The wizard shows pool, saturation, cost and the wet-spring state before Confirm, and the receipt repeats them after.
- [ ] A test names the behaviour: a saturated spell posts denitrification and leaching as separate rows and the receipt still balances against the pool change.

## Core dependencies (out of scope)

- Mineralization, denitrification, nitrate leaching and the nutrient mass balance are engine systems (`observe-views.ts:3682-3719`); the UI reads their values and never recomputes them.
- Tile drainage volume and its effect on saturation remain engine authority (`tile-drainage.ts:28-67`).
- Wet-spring retention application at fertilizer completion is an engine wiring concern (`crop-operations.ts:474-528`); the UI reports its state.
- Crop uptake and yield settlement remain engine authority.
