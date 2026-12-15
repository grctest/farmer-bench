# Sorghum - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/consequences/crops/06-sorghum.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the field card shows stage, GDD progress, soil water against field capacity, pest pressure and compaction, the harvest card labels its moisture estimate, and the sale wizard prices each lot from its own engine quote; but the drought-hedge comparison, the 38 °C heat ceiling, the frost-tail calendar, the header-scope check and the 450¢/bu stamp have no surface, and sorghum's Sep 15-Oct 31 harvest window is unread.

## What the prompt asks for

- Baseline: field id, stand GDD and stage, plant date, site heat and drought exposure, soil and weeds, header scope and opening NAV.
- Trigger in the player's words: a Jul 5 planting that cannot mature before frost, drought on the explicit 0.65 curve, heat above the 38 °C ceiling, a wet October harvest, no harvest, or a damp bin.
- Immediate damage: stand or frost loss, stress or infection pressure, compaction, or a lot graded on sorghum's own moisture profile.
- Delayed degradation under visible bounds: late-planting and frost loss, the drought response, shatter and lodging, grain-moisture dock and night spoilage.
- Spread: pressure on neighbouring fields, the following rotation crop, shared machines including the corn header, bins and buyers.
- Persistence across the year boundary: failed stands, seedbank, pathogen pressure, lot condition and debts.
- Observation: a late window, frost tail, drought stress, drydown forecast or wet bin, each with the resolving action.
- Recovery priced once: replant, spray, drying and aeration, with residual damage kept.
- Refusal and valuation: the lot at 450¢/bu - not corn's 460¢/bu - with wet, frost-damaged and sample-grade lots at the same truth.
- Settlement: seed, N, fuel, drying, inventory, cash and NAV reconciled exactly once.

## Current UX support

Legend: yes = a dedicated surface exists today; partial = reachable through a generic form, record dump or single-value gauge; no = nothing in the dashboard reads it.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Field header: stage, GDD to 1,300, stand, soil moisture, heat exposure, N, weeds | partial | partial | no | Stress chips `crop-plan.ts:71-174`; risk strip `crop-plan.ts:201-433`; GDD only as a percent `crop-plan.ts:111-119`; N planner `crop-desk.tsx:1245-1374` |
| Drought-hedge card: sorghum 0.65 against corn 1.3, with the yield gap | no | no | no | No crop comparison surface; the Water desk reads a drought band from field keys `water-plan.ts:897-905` |
| Heat card: the 38 °C ceiling and that loss begins above it | no | no | no | Forecast lives in the weather strip; the catalog upper bound `sorghum.json` is not projected to any card |
| Frost-tail calendar: Sep 15-Oct 31 with projected maturity | no | no | no | Harvest window is catalog truth and unread for grain (`observation.ts:4892`); the season wizard shows planting windows only `season-plan.ts:106-126` |
| Header-scope note at harvest | no | partial | no | Machine picker categories include combine `action-fields.ts:133`; harvest takes machine and operator only `action-catalog.ts:260-268`; no mismatch check |
| Irrigation bounded in acre-inches with live fuel cost | partial | partial | no | `irrigate_field` takes `mm` `action-catalog.ts:249-258`; generic bounded input `action-inputs.ts:35-45`; water desk is separate |
| Sale gate: 450¢/bu, grade, moisture discount, refusal codes | partial | yes | yes | Estimate `sale-estimate.ts:35-143`; moisture gate for bu lots `sale-estimate.ts:235-277`; no commodity stamp; lot crop id only in the list `grain-sale-wizard.tsx:191-201` |
| Bin page: moisture, mould risk, heat, days held | partial | partial | no | Bin strip `crop-plan.ts:963-988`; lot passport `lot-quality.ts:375-541` |
| Warnings: late window, frost tail, heat, wet grain, wrong header, bin heat | partial | partial | partial | Frost and heat suggestions `suggestions.ts:159-198`; alerts-to-loss lines `crop-plan.ts:928-952`; no late-window or header warning |
| Estimates labelled, settled values stamped | partial | partial | no | Estimate tag `game-ui.tsx:136-196`; no settled stamp |
| History: events with cause and magnitude | partial | no | no | Rotation timeline seasons only `crop-desk.tsx:1917-2031` |
| Year-boundary persistence | partial | partial | no | Prior seasons `crop-plan.ts:1018-1087`; no seedbank or frost-loss carry line |

## Gaps

- No drought-hedge comparison: the catalog gives sorghum a boot water peak and corn its own (`sorghum.json`, `corn.json`), but no screen puts the two on the same site; the only drought readout is the Water desk's generic band (`water-plan.ts:897-905`).
- No heat ceiling: the 38 °C upper bound is in the catalog but no card names it or says loss begins above it; a heat alert reaches the suggestion board (`suggestions.ts:159-198`) without the threshold.
- No frost-tail calendar: the harvest window is projected in the crop slice (`observation.ts:4892`) and read only for produce (`crop-desk.tsx:296-353`); the projected maturity date is not computed anywhere in the client.
- No header-scope check: the harvest action takes a machine and operator (`action-catalog.ts:260-268`), the machine categories include combine (`action-fields.ts:133`), but nothing compares an owned header to the crop before commit.
- Irrigation is unit-ambiguous for this fantasy: the form field is in millimetres (`action-catalog.ts:249-258`), not acre-inches, and the fuel cost is only in the preview, not live beside the field.
- Sorghum is not stamped as its own commodity: the sale ticket shows the lot's quote (`grain-sale-wizard.tsx:199-201`) and the crop id in the lot list (`grain-sale-wizard.tsx:192`), but the 450¢/bu reference and the difference from corn's 460¢/bu (`corn.json:64-67`) never appear.
- The moisture gate applies to bushel lots only (`sale-estimate.ts:235-241`); a sorghum lot in a non-bushel unit would silently lose its moisture row.
- The bin strip shows no mycotoxin index or days held (`crop-plan.ts:963-988`); the passport has them on another desk (`lot-quality.ts:375-541`).
- No late-planting warning: planting windows exist only inside the season wizard (`season-plan.ts:106-126`), and the field card never projects maturity against frost.

## Proposed UX

- **Entry:** Crops desk -> Sorghum group -> field card -> active-field panel.
- **Drought-hedge card:** two thin bars on one axis for the same site - sorghum "flatter" and corn "steeper" - with the expected yield gap labelled an estimate, the current soil-water reading, and the words that explain the curve rather than a bare number. After the season, the same card shows the settled gap.
- **Heat card:** a thermometer band with the 38 °C ceiling marked, the current and forecast high, and the sentence "loss begins above 38 °C". When the forecast is missing it reads "forecast unavailable", never 0.
- **Frost-tail calendar:** the Sep 15-Oct 31 tail drawn as a band, the projected maturity date from the plant date pinned on it as an estimate, and the days of margin. The date recalculates with drydown and is labelled an estimate until a frost event records the actual date.
- **Header note at harvest:** "This crop wants its own header" with the owned-header picker, the compatible row enabled and the corn header shown disabled with its mismatch reason.
- **Irrigation control:** acre-inches with a step, the default of the soil-water shortfall, a per-round cap, and the fuel cost updating live.
- **Sale gate:** a stamped "Sorghum · 450¢/bu" header, the moisture and frost discounts itemised, and the refusal codes in plain words.
- **Primary flow:** plant with the maturity estimate against the frost tail -> heat card during the hot spell -> irrigate -> harvest card checks the header -> receipt keeps the header used -> sale stamps 450 and each discount.
- **Empty state:** "No sorghum yet. Plant the drought-hedge crop from the Crops desk."

## Data and server needs

- Publish the water-stress curve per crop (or a sorghum-versus-corn comparison readout) and the heat ceiling from the catalog/engine instead of a client-derived band.
- Project the planting date and a maturity estimate into the field block so the frost-tail calendar is engine-based, not a client guess (`observe-views.ts:3369-3437` has stage and GDD but no planting day).
- Add the header requirement and compatibility to the harvest action schema and preview (`action-catalog.ts:260-268`).
- Carry the harvest window, frost risk and drydown forecast into the field harvest projection (`observe-views.ts:3060-3120`).
- Add a commodity reference row to `grainSaleGate` so the 450¢/bu stamp comes from the engine (`sale-estimate.ts:188-298`).
- Publish the moisture gate for non-bushel lots or state explicitly why it does not apply (`sale-estimate.ts:235-241`).
- Include the mycotoxin index and days held in the crop-desk bin strip (`protocol.ts:1079` has the index on the sale row).

## Accessibility

- Keyboard path: Crops desk -> sorghum field -> action -> confirm.
- Heat, frost and header status are icon plus text, never colour alone; the comparison bars carry the crop name in text.
- Numbers in bu/ac, °C, %, ¢/bu and bu, tabular; the Ky curve is described as "flatter" or "steeper", not as a bare number.
- Reduced motion freezes the heat-map and comparison animations; sound is opt-in.
- At 360 px the comparison card and calendar reflow to one column with no horizontal overflow; the header picker and irrigation stepper keep 44 px targets.
- Axe is serious/critical clean with the comparison card and harvest dialog open; a missing forecast is announced as "unavailable", not as a zero.

## Player mental model and learnability

- **Prerequisites:** sorghum tolerates heat and drought better than corn, but it is not invincible; late planting faces frost.
- **Likely misconception:** "sorghum cannot fail in dry weather." The comparison card must show the flatter loss, not zero loss, and the heat card must show the ceiling.
- **First success:** harvesting a decent lot on a site where corn would have stressed.
- **Teaching order:** plant window -> drought curve -> heat ceiling -> frost tail -> header -> moisture and storage -> sale.
- **Safe practice:** Practice mode with sorghum and corn on adjacent fields under one weather seed.

## Usability risks

- **The drought hedge is read as invincibility** - prevention: the card shows both curves and a non-zero loss; recovery: the post-season comparison names the actual gap.
- **A corn header is used without warning** - prevention: the harvest card checks header scope before commit; recovery: the task failure names the right header.
- **Sorghum is priced as corn** - prevention: every ticket is stamped 450¢/bu; recovery: the sale gate shows the commodity id.
- **The frost tail is invisible in a hot September** - prevention: the calendar always shows the projected maturity date; recovery: the drydown card recalculates it.
- **A missing weather value reads as zero heat stress** - prevention: the heat card says "forecast unavailable" rather than 0 °C above the ceiling; recovery: the journal records the last known reading.
- **The projected maturity is read as a settled date** - prevention: the calendar labels it an estimate and updates it with each drydown; recovery: a frost event names the actual date it hit.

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
- [ ] Irrigation is bounded, labelled in acre-inches, defaulted from the soil-water shortfall and shows its fuel cost.
- [ ] The corn header appears disabled with a visible reason, never hidden or silently accepted.
- [ ] The plant dialog shows projected maturity against the frost tail before commitment.
- [ ] The sale receipt stamps sorghum's 450¢/bu and itemises each moisture and frost discount.
- [ ] At 360 px the comparison card and calendar do not overflow horizontally and axe is serious/critical clean.

## Core dependencies (out of scope)

- The explicit water-stress curve and heat ceiling are engine calibration; the UI displays them.
- Header scope and the grain-handling profile are engine and catalog truth.
- Grade discounts and settlement are engine settlement; the UI reconciles the ticket.
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.
