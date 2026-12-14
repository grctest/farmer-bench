# Sorghum (millet) - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/crops-06-sorghum.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - field soil-water and soil-temperature readings are visible, but there is no heat ceiling, no drought-response confidence label, no corn-versus-sorghum comparison and no header-compatibility check.

## What the prompt asks for

- Teach sorghum as a drought hedge: a higher heat ceiling and a flatter stress response, honestly presented.
- Make the corn comparison a first-class decision on a hot, dry field, not a catalog paragraph.
- Be honest about confidence: if the drought response is a generic fallback, label it "estimated" rather than promising a precise advantage.
- Cover the full loop: warm planting, N at 100 lb/ac, harvest at 56 lb/bu, storage and 450¢/bu sale.
- Confirm the corn header works on sorghum without a mismatch penalty.
- Provide a drought-hedge guide, field-fit comparison, Field card chips, harvest panel with header check, lot card and market desk.
- Explain heat events differently inside and above the 38 °C ceiling, and mark non-specific drought responses as estimates.
- Repeat the corn comparison after harvest in the season review with the actual winner.
- Never charge twice for a header mismatch and never settle sorghum at corn's price.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Read the sorghum guide | partial | partial | no | The `Crop guide` card shows name, category, maturity, seed rate and stand life only (`crop-desk.tsx:864-913`, `crop-plan.ts:257-285`); no heat ceiling, drought chart or corn comparison. |
| Compare sorghum vs corn on this field | no | no | no | The Crop desk lists separate guide cards with no cross-crop view (`crop-desk.tsx:877-911`); field data is not joined to the comparison. |
| Heat chip with a ceiling | no | no | no | `fieldStress` emits rain, crust, access, GDD, soil temp, soil water, compaction, tillage and stage - no heat chip (`crop-plan.ts:71-174`); the stand has `baseTempC`/`upperTempC` in the observation (`observe-views.ts:2755-2758`). |
| Drought chip with a confidence note | partial | partial | no | `soilWaterMm` is shown with a low/high status against a band (`crop-plan.ts:133-147`); no confidence label or "estimated" marker exists anywhere. |
| Plant in the May 15 - Jul 5 window | partial | partial | no | The `Guided season` preview lists field, acres, stage, soil temp and water (`crop-season-wizard.tsx:34-82`); no crop window or warm-soil guidance. |
| Fertilize with N timing | partial | partial | no | `fertilize` is a generic form (`action-catalog.ts:97-104`); hints give spray/fertilizer safety text (`hints.ts:3-32`); no crop N target. |
| Harvest with header check | partial | partial | no | `harvest` is a generic form with machine and operator (`action-catalog.ts:135-143`); `MachineView` carries a `headerId` (`protocol.ts:1035`) but nothing checks it against the crop. |
| Store and sell at the sorghum reference | partial | partial | no | Bin strip and storage passport (`crop-desk.tsx:1180-1222`, `storage-desk.tsx:364-440`); the price board shows product quotes (`market-desk.tsx:606-640`) with no crop reference card. |
| Season review repeats the corn comparison | no | no | no | The season recap is money, score and decision counts (`season-recap.ts:295-304`); it never names a crop. |

Legend: yes = the surface supports the requirement end to end; partial = some projection or control exists but the decision is incomplete; no = absent.

## Gaps

- No heat-ceiling concept: the observation has temperature bounds per stand (`observe-views.ts:2755-2758`) and the weather has daily maxima (`protocol.ts:1152-1166`), but no surface joins them into "within sorghum's tolerance".
- No confidence vocabulary: nothing in the dashboard distinguishes a crop-specific curve from a generic fallback, which the prompt treats as the central honesty requirement.
- No field-fit comparison: the corn and sorghum guide cards are separate, unlinked, and carry only maturity/seed rate.
- Header compatibility is unchecked: the harvest form accepts any machine and the header id is only a machine attribute.
- Harvest readiness uses a generic 15% gate; sorghum's 13-14% market band, 13-13.5% storage band and 18% severe gate are absent.
- The market desk never states which crop reference price a settlement used; the price board is product-id based.
- No empty state or drought-hedge lesson, and no season-review comparison.

## Proposed UX

- **Drought-hedge hero card** in the sorghum guide: a heat-ceiling dial (38 °C) and a water-response chart plotting sorghum beside corn, with an `estimated` annotation wherever the response is not crop-specific and a one-line plain reason.
- **Field-fit comparison** on the selected field: soil, expected water stress, corn vs sorghum projected yield bands, input cost and net comparison, using this field's soil class and weather.
- **Field card chips**: heat chip (inside/above ceiling with the °C value), drought chip repeating the confidence note, N/water stress and disease pressure - with agronomy ordered ahead of routine rain.
- **Harvest panel**: moisture against the market and storage bands, an 18% severe gate, and a header check ("Corn header covers sorghum: OK") before booking; a mismatch is refused with the correct header named and no charge.
- **Lot card and market desk**: 56 lb/bu test weight, grade, dockage, the sorghum reference price and a channel comparison that never shows corn's quote for a sorghum lot.
- **Season review**: a corn-vs-sorghum card with the two actual yields and a reason line, phrased neutrally when corn wins.
- Primary flow: hot/dry field summary → sorghum suggestion → comparison → plant → heat/drought chips → fertilize → harvest with header check → store → sell → season comparison.
- Empty state: "No sorghum yet" offers a "try the drought hedge" lesson.

## Data and server needs

- The field projection already exposes soil water, soil temperature and per-stand temperature bounds (`observe-views.ts:2739-2758`); add a typed `HeatToleranceView` and a confidence flag on stress responses.
- Add a `CropComparisonView` to `CropDeskView` (`protocol.ts:964-966`) fed by the crop catalog's heat/water traits; today only id/name/category/seed rate/maturity/stand life are projected (`observation.ts:1150-1167`).
- Header crop-scope needs to be readable from the equipment catalog in `MachineView` (`protocol.ts:1018-1053`); the header id exists but not its crop scope.
- Project `qualitySplit.testWeight` (`observe.ts:850-854`) into the lot card; `StorageLotView` has grade but no test weight (`protocol.ts:838-858`).
- The market reference price needs a per-crop field in the market projection (`MarketPriceView`, `protocol.ts:1011-1015`) or in the sales desk terms (`protocol.ts:800-804`).
- Season review needs a per-field settled yield line; field history already carries `yieldPerAcre` (`protocol.ts:1063-1067`).

## Accessibility

- The comparison chart has a table alternative and a text summary.
- `estimated` and confidence labels are plain words, not just faded styling.
- Heat and drought chips use icon + text + color.
- Numbers always carry their unit (bu/ac, lb/ac, °C, $/bu), and the header check is announced as text.

## Player mental model and learnability

- **Prerequisites:** the student has grown corn and can read a stress chip, a yield projection and a $/bu price.
- **Likely misconception:** sorghum is simply drought-proof. The heat-ceiling dial and the `estimated` labels must show a tolerance advantage, not immunity.
- **First success:** compare corn and sorghum on the same hot field, plant in the window, and see the field stay green through a heat wave at 38 °C.
- **Teaching order:** what sorghum is, the heat ceiling, the drought hedge with its confidence note, header compatibility, 56 lb/bu storage, then the reference price.
- **Safe practice:** the split-field trial lets the student plant both crops and compare at the season review, and the field-fit card previews the trade before any seed is bought.

## Usability risks

- **Trusting the drought chart as sorghum-specific** - prevention: the chart is annotated `estimated` wherever the curve is generic; recovery: the stress chip repeats the confidence note in plain words.
- **Ignoring the header scope** - prevention: the harvest panel confirms "Corn header covers sorghum: OK" before booking; recovery: a refused work order names the correct header and charges nothing.
- **Comparing on a generic field** - prevention: the comparison uses this field's soil and weather; recovery: the season review repeats the result with the actual yield.
- **Reading the lower price as a penalty** - prevention: the reference price is shown beside corn's with the yield advantage that can offset it; recovery: the season-review net line reconciles both.

## Emotional experience and pacing

- **Before:** a contrarian's interest - the field everyone else writes off.
- **During:** quiet vindication during heat, with an honest wobble during drought.
- **After:** a fair verdict, even when corn wins.
- **Peak and ending:** the green field in a heat wave is the peak; the post-harvest corn-versus-sorghum review is the ending. Remove any sense of a guaranteed win.

## Juice and feedback moments

- **Heat wave passes** (level 2): the heat chip holds green while the corn field beside it wilts; reduced motion: static chip text with the °C value; sound: none.
- **Header check passes** (level 1): the harvest panel ticks "Corn header covers sorghum: OK"; reduced motion: same; sound: none.
- **Season review compares crops** (level 2): the two yield bars settle and the reason line appears, ending on the settled yields; reduced motion: numbers with the reason; sound: none.
- **Manual and AI cockpit:** level 1 or 0 - the header check and heat tolerance appear as plain status text; no comparison animation.

## Open questions

- Is the "estimated" label enough for a student to distrust a precise-looking drought chart?
- How do we make a corn loss on the neighbouring half visible without shaming the choice?
- Does the 450¢/bu reference need a side-by-side with corn's price to make the lower price honest?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can explain the sorghum drought hedge and when it should beat corn.
- [ ] The comparison screen uses this field's soil and weather, not a generic claim.
- [ ] Any non-crop-specific drought response is visibly labeled as an estimate.
- [ ] A heat event inside the ceiling is explained differently from one above it.
- [ ] The corn header is accepted for sorghum harvest without a mismatch penalty.
- [ ] Sorghum settles at its own reference price, not corn's.

## Core dependencies (out of scope)

- The actual water-stress fallback curve and the heat-ceiling yield model.
- The 56 lb/bu grain-handling profile and the storage spoilage model.
- Market pricing for sorghum and the corn comparison.
- Header crop-scope data in the equipment catalog.

## Progress (2026-12-13)

- **Ledger:** Partially supported · in-progress (`LEDGER.json`).
- **Delivered since the report** (relevant wave highlights, `_rerun/partials/partial_plan_of_attack-06-crops-pests-and-perennials.md`):
  - handling profile
- **Still open** (this report's own Gaps):
  - No heat-ceiling concept: the observation has temperature bounds per stand (`observe-views.ts:2755-2758`) and the weather has daily maxima (`protocol.ts:1152-1166`), but no surface joins them into "within sorghum's tolerance". - still open
  - No confidence vocabulary: nothing in the dashboard distinguishes a crop-specific curve from a generic fallback, which the prompt treats as the central honesty requirement. - still open
  - No field-fit comparison: the corn and sorghum guide cards are separate, unlinked, and carry only maturity/seed rate. - still open
  - Header compatibility is unchecked: the harvest form accepts any machine and the header id is only a machine attribute. - still open
  - Harvest readiness uses a generic 15% gate; sorghum's 13-14% market band, 13-13.5% storage band and 18% severe gate are absent. - still open
  - The market desk never states which crop reference price a settlement used; the price board is product-id based. - still open
  - No empty state or drought-hedge lesson, and no season-review comparison. - still open
- **Verification:** 2026-12-13 wave audit; not spot-checked in source.
