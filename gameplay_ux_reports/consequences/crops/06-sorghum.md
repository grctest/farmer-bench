# Sorghum - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/consequences/crops/06-sorghum.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - sorghum plants, stresses, harvests and sells through the generic Crop desk, field and market views, and the engine already publishes the Ky water-stress diagnostics, heat days and header-scope constraints, but there is no sorghum field page, drought-hedge comparison, 38 °C heat card, frost-tail calendar or header check in the UI.

## What the prompt asks for

- A sorghum field page: stage, GDD of 1,300, stand near 0.85, soil moisture, heat exposure, N and weed pressure.
- A drought-hedge card that prices the same dry week through sorghum's 0.65 curve and corn's 1.3, with the yield gap labelled as an estimate.
- A heat card: the 38 °C ceiling, the forecast, and a note that heat loss only begins above it.
- A frost-tail calendar: Sep 15-Oct 31 with the maturity date projected from the plant date.
- A header note: "This crop wants its own header", with the mismatch consequence.
- A grain bin page: moisture, mould risk, heat and days held.
- A sale gate: 450¢/bu, grade, moisture discount and refusal codes - never corn's 460¢/bu.
- Warnings: planting too late to mature, frost tail approaching, heat above the ceiling, wet grain, wrong header, bin heating.
- Honest labels: projected maturity and the corn comparison are estimates; the settled lot is not.
- A sorghum empty state: "No sorghum yet. Plant the drought-hedge crop from the Crops desk."
- Every refusal keeps the lot selected and names the next valid outlet.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Sorghum field page: stage, GDD of 1,300, stand, moisture, heat, N, weeds | partial | partial | no | `fieldStress` shows stage, GDD%, soil temp/water, compaction and rain as at most seven chips (`src/_astro/src/game/crop-plan.ts:71-174`; `src/_astro/src/components/game/crop-desk.tsx:984-1029`). No stand, heat exposure, N or weed pressure; the 1,300 GDD target is not named. |
| Drought-hedge card: sorghum 0.65 vs corn 1.3, estimated gap | no | no | no | The engine computes Ky water-stress diagnostics per stand (`src/farmbench/engine/observe-views.ts:3265-3274`) and ET demand, actual and deficit (`:3275-3289`). No component compares two crops on one site; the crop desk groups fields only by planted crop (`crop-desk.tsx:755-759`, `:929-964`). |
| Heat card: 38 °C ceiling, forecast, loss only above it | no | no | partial | The catalog sets `upper_c = 38` (`src/farmbench/catalog/data/crops/sorghum.json`) and the field projects `upperTempC` (`observe-views.ts:2756-2758`) plus `floweringHotDays` (`:3256-3258`). The weather card shows a general forecast band (`field-stand-card.tsx:133-154`), but no crop-specific ceiling card exists. |
| Frost-tail calendar with projected maturity | no | no | no | The catalog harvest window Sep 15-Oct 31 is not projected (`observation.ts:1150-1167` lacks windows); the desk shows no calendar and no maturity date. |
| Header note with the mismatch consequence | no | partial | no | Machines carry `headerId` and `installedFieldId` (`src/_elysia/app/src/protocol.ts:1035-1038`) and the engine checks header scope (`src/farmbench/engine/application-constraints.ts:1453-1467`) and stamps a mismatch at order time (`src/farmbench/engine/harvest.ts:479-483`). The harvest action has no header input (`src/_astro/src/game/action-catalog.ts:135-143`) and the UI never reads the stamp.
| Grain bin page: moisture, mould risk, heat, days held | partial | partial | partial | The storage passport shows moisture, grade, holding temp/RH, held days, wet holding and mycotoxin (`src/_astro/src/game/lot-quality.ts:354-452`; `src/_astro/src/components/game/storage-desk.tsx:82-141`). Guidance uses sorghum's 13.5% safe band (`lot-quality.ts:648-658`). No heat-risk action. |
| Sale gate: 450¢/bu, grade, moisture discount, refusal codes | partial | partial | partial | Saleable lots show grade, net/unit, haircut, moisture and mycotoxin (`protocol.ts:647-677`; `src/_astro/src/components/game/market-depth.tsx:100-212`). There is no stamped 450 reference and no refusal code list; the channel buttons are generic (`src/_astro/src/components/game/grain-sale-wizard.tsx:126-149`). |
| Warnings: late planting, frost tail, heat, wet grain, wrong header, bin heating | partial | partial | no | The Guided season preview warns on soil below 10 °C and trafficability (`src/_astro/src/game/season-plan.ts:82-93`); alerts appear as journal text (`crop-plan.ts:365-389`). No frost-tail, heat-ceiling or header warning. |
| Preview before commit for plant and harvest | partial | partial | partial | `ActionDialog` previews the engine dry-run and settlement ticket (`src/_astro/src/components/game/action-dialog.tsx:133-151`, `:251-354`). The plant preview does not compare maturity with the frost tail, and the harvest preview does not check the header. |
| Estimates labelled apart from settled values | no | no | no | Stress chips print raw numbers (`crop-plan.ts:71-174`); only the market footer distinguishes final settlement (`market-depth.tsx:207-212`). |
| Sorghum empty state | no | no | no | "No fields reported." (`crop-desk.tsx:978-980`), not the sorghum copy. |

Legend: yes = the surface covers it; partial = some data or step exists but the crop-specific decision is missing; no = nothing today. Evidence cites the current source.

## Gaps

- The drought hedge has no surface: Ky diagnostics and ET deficit are projected per field (`observe-views.ts:3265-3289`) but nothing in `src/_astro/src` reads them, and no view puts sorghum beside corn on the same site.
- The heat ceiling is implicit: `upperTempC` is projected (`observe-views.ts:2756-2758`) and hot flowering days are counted (`:3256-3258`), but no card says "loss begins above 38 °C".
- Frost timing is invisible: the harvest window lives in the catalog (`sorghum.json`) and is not projected (`observation.ts:1150-1167`), so a Jul 5 planting shows no maturity-versus-frost conflict.
- Header scope is engine-only UX: the mismatch is priced (`harvest.ts:454-470`) and stamped at order (`:479-483`), yet the harvest form (`action-catalog.ts:135-143`) has no header picker and `OutcomeBanner` has no header-mismatch vocabulary (`src/_astro/src/game/language.ts:3-38`).
- Price identity is not asserted: nothing stamps the sorghum reference at 450¢/bu or warns that corn's 460 does not apply; the sale view uses the live market quote (`market-depth.tsx:100-212`).
- No Ky vocabulary exists in the glossary (`src/_astro/src/game/glossary.ts:18-422` has no Ky, drought, frost-tail or header terms), so the "flatter curve" cannot be explained in words.
- `TurnContext.fields` is `readonly unknown[]` (`protocol.ts:1199`), so the desk guesses keys (`crop-desk.tsx:78-98`) and cannot read heat or Ky fields.
- Bin heat is a badge without an action: `siloHeatingRisk` renders a destructive badge (`crop-desk.tsx:1213-1215`) but there is no aeration action or cost preview from it.
- The Guided season wizard never mentions the drought hedge or the frost tail (`crop-season-wizard.tsx:43-152`).

## Proposed UX

- **Sorghum field page:** header with stage, GDD of 1,300, stand, soil water band, heat exposure, N and weeds; tabs Home, Plant, Weather, Harvest, Bin, History.
- **Drought-hedge card:** two bars for the same week and site - "Sorghum (0.65 curve): 82% yield kept" and "Corn (1.3 curve): 61% kept" - with the gap as an estimate chip and a one-line reading: "sorghum loses less in drought, not nothing". Words carry the curve, numbers give the scale.
- **Heat card:** a thermometer strip with a 38 °C ceiling marked, the forecast band, and the line "No heat loss below the ceiling" or "3 hot flowering days: heat loss applied".
- **Frost-tail calendar:** a horizontal Sep 15-Oct 31 band with the projected maturity date pinned from the plant date; a late planting shows the maturity marker past the tail in amber with "replant earlier or accept frost risk".
- **Header note on the harvest card:** "This crop wants its own header" with the installed header's scope read back; a mismatch blocks the Harvest button with "Fit the sorghum header" and offers the machine desk link.
- **Bin page:** lot rows with moisture against the 13.5% line, heat risk, days held and an Aerate action with cost preview.
- **Sale gate:** 450¢/bu reference stamped on the ticket, grade, moisture discount, refusal codes, and the next valid outlet.
- **Primary flow:** farm map → sorghum tile → field page → heat or frost warning → enabling action → preview (maturity vs frost tail, header check) → confirm → journal with the applied drought response → lot → gate.

## Data and server needs

- Add a typed `FieldView` (stage, gddFraction, base and upper temp, stand, soil water plus band, Ky stage and value, ET deficit, hot flowering days) instead of `readonly unknown[]` (`src/_elysia/app/src/protocol.ts:1199`).
- Project the Ky and heat diagnostics already built at `observe-views.ts:3256-3289`, plus the reference corn curve, so the comparison is engine numbers, not a UI guess.
- Extend the crop catalog projection (`src/_elysia/app/src/sessions/observation.ts:1150-1167`) with planting and harvest windows, base and upper temperatures, price and GDD target.
- Expose header scope on `MachineView` and the harvest preview (`protocol.ts:1017-1049`; `application-constraints.ts:1453-1467`).
- Add the header-mismatch code and price effect to the outcome vocabulary (`language.ts:3-38`) and to `InboxEntryView` (`protocol.ts:1179-1189`).
- Surface the sorghum reference price as a lot field so the ticket can stamp 450 and refuse a corn-priced channel.

## Accessibility

- Keyboard path: farm map field group (`src/_astro/src/components/game/farm-board.tsx:181-234`) → sorghum field page → action → `ActionDialog` (focus trap, `action-dialog.tsx:64`) → Review → Do it.
- Heat, frost and header status are icon plus text, never colour alone; the frost tail is labelled with dates, not only an amber colour.
- Numbers in bu/ac, °C, %, ¢/bu and bu, tabular; Ky is described as "flatter" or "steeper" in words, never as a bare coefficient.
- The heat-map and comparison animations freeze under `prefers-reduced-motion`; the bars end on settled values.
- Plain copy for Ky, boot, frost tail and sample grade, with first-use glossary tooltips (new terms needed in `src/_astro/src/game/glossary.ts`).

## Player mental model and learnability

- **Prerequisites:** sorghum tolerates heat and drought better than corn, but it is not invincible; late planting faces frost.
- **Likely misconception:** "sorghum cannot fail in dry weather." The comparison card must show the flatter loss, not zero loss, and the heat card must show the ceiling.
- **First success:** harvesting a decent lot on a site where corn would have stressed.
- **Teaching order:** plant window → drought curve → heat ceiling → frost tail → header → moisture and storage → sale.
- **Safe practice:** Practice mode with sorghum and corn on adjacent fields under one weather seed, so the comparison is real before a ranked run.

## Usability risks

- **The drought hedge is read as invincibility** - prevention: the card shows both curves and a non-zero loss; recovery: the post-season comparison names the actual gap.
- **A corn header is used without warning** - prevention: the harvest card checks header scope before commit; recovery: the task failure names the right header and links to the machine desk.
- **Sorghum is priced as corn** - prevention: every ticket is stamped 450¢/bu; recovery: the sale gate shows the commodity id and the correct reference.
- **The frost tail is invisible in a hot September** - prevention: the calendar always shows the projected maturity date; recovery: the drydown card recalculates it and offers replant or accept.

## Emotional experience and pacing

- **Before:** contrarian confidence - the hot field is the opportunity.
- **During:** watching the sky for rain to matter less, and for frost to matter more.
- **After:** pride if the hedge held; a sharp lesson if the frost arrived first.
- **Peak and ending:** the peak is the side-by-side yield comparison with corn; the ending is the October frost check. Remove hubris, keep the hedge.

## Juice and feedback moments

- **Drought comparison settles** (level 2): sorghum and corn bars land side by side at their settled values; reduced motion: final bars; sound: none.
- **Frost tail warning** (level 2): the calendar's tail turns amber with the maturity date pinned; reduced motion: static amber tail; sound: one low note, opt-in.
- **Grain ticket at 450** (level 3): the ticket settles with the sorghum price clearly stamped; reduced motion: final ticket; sound: a dry rattle, opt-in.

## Open questions

- Is the drought comparison best as side-by-side fields or as a post-season card?
- How can the 0.65 curve be taught without turning the screen into a graph?
- Should a frost-lost sorghum stand still be cut for forage, and does the engine support it?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The drought-hedge card shows sorghum's 0.65 curve against corn's 1.3 in words and numbers.
- [ ] The heat card shows the 38 °C ceiling and that loss begins above it.
- [ ] A late planting shows the projected maturity against the frost tail.
- [ ] A header mismatch is caught before harvest.
- [ ] Sorghum lots settle at 450¢/bu, never corn's price.

## Core dependencies (out of scope)

- The explicit water-stress curve and heat ceiling are engine calibration (`src/farmbench/engine/agronomy.ts` and the Ky diagnostics); the UI displays them.
- Header scope and grain-handling profile are engine and catalog truth (`application-constraints.ts`, `grain-handling.json`).
- Grade discounts and settlement are engine settlement; the UI reconciles the ticket.
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.

## Progress (2026-12-13)

- **Ledger:** **Partially supported** · status `open` (`gameplay_ux_reports/LEDGER.json`).
- **Area plan:** `_rerun/partials/partial_plan_of_attack-01-consequence-chains.md`.
- **Delivered since the report** (wave run, per the area plan): work-window strip with wrap-around, alert ranking/dedupe/critical floor, HUD deadline pin, herd care-due card.
- **Still open:**
  - The drought hedge has no surface: Ky diagnostics and ET deficit are projected per field (`observe-views.ts:3265-3289`) but nothing in `src/_astro/src` reads them, and no view puts sorghum beside corn on the same site.
  - The heat ceiling is implicit: `upperTempC` is projected (`observe-views.ts:2756-2758`) and hot flowering days are counted (`:3256-3258`), but no card says "loss begins above 38 °C".
  - Frost timing is invisible: the harvest window lives in the catalog (`sorghum.json`) and is not projected (`observation.ts:1150-1167`), so a Jul 5 planting shows no maturity-versus-frost conflict.
  - Header scope is engine-only UX: the mismatch is priced (`harvest.ts:454-470`) and stamped at order (`:479-483`), yet the harvest form (`action-catalog.ts:135-143`) has no header picker and `OutcomeBanner` has no header-mismatch vocabulary (`src/_astro/src/game/language.ts:3-38`).
  - Price identity is not asserted: nothing stamps the sorghum reference at 450¢/bu or warns that corn's 460 does not apply; the sale view uses the live market quote (`market-depth.tsx:100-212`).
  - No Ky vocabulary exists in the glossary (`src/_astro/src/game/glossary.ts:18-422` has no Ky, drought, frost-tail or header terms), so the "flatter curve" cannot be explained in words.
  - `TurnContext.fields` is `readonly unknown[]` (`protocol.ts:1199`), so the desk guesses keys (`crop-desk.tsx:78-98`) and cannot read heat or Ky fields.
  - Bin heat is a badge without an action: `siloHeatingRisk` renders a destructive badge (`crop-desk.tsx:1213-1215`) but there is no aeration action or cost preview from it.
  - The Guided season wizard never mentions the drought hedge or the frost tail (`crop-season-wizard.tsx:43-152`).
- **Verification:** 2026-12-13 wave audit (area plan wave status); not spot-checked in source in this pass.
