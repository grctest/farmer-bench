# Sorghum (millet) - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/crops-06-sorghum.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - sorghum grows through the same generic crop loop with its warm window, 56 lb/bu handling and corn-header scope already in the catalog, but the drought-hedge decision has no field-fit comparison, no heat-ceiling chip and no confidence note, and the engine's own generic-stage fallback flag (`kyStageFallback`) is projected and then never shown - which is exactly the honesty the prompt demands.

## What the prompt asks for

- Teach sorghum as a drought hedge: a higher heat ceiling and a flatter stress response, honestly presented.
- Make the corn comparison a first-class decision on a hot, dry field, not a catalog paragraph.
- Be honest about confidence: if the drought response is a generic fallback, the UI says "estimated" rather than promising a precise advantage.
- Cover the full crop loop: warm planting, N at 100 lb/ac, harvest at 56 lb/bu, storage and the 450¢/bu sale.
- Confirm the corn header really works on sorghum without a mismatch penalty.
- Guided Farm: a hot-field plan board suggestion, Field-card heat/drought chips, a Harvest banner and the Market desk.
- Manual: the corn comparison table, Field drawer, header picker and the full action palette.
- An AI cockpit Sorghum job card with heat ceiling, drought-response estimate and crop-choice reasoning.
- A comparison run against a chosen field, never a generic default, with estimated bands drawn as ranges.
- Accessibility: a table alternative for the comparison chart, "estimated" as plain words, icon+text heat chips, units everywhere and 360 px stacking.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Sorghum guide with heat dial and water chart | partial | partial | no | The guide shows name, category, maturity, seed rate and stand life (`crop-desk.tsx:1698-1739`); no heat dial or response chart; the water-stage chip reads the irrigation advice (`crop-plan.ts:395-416`) |
| Field-fit comparison: corn vs sorghum on a chosen field | no | no | no | No comparison component exists; `get_crop_guide` returns one requested crop at a time (`observability.ts:1677-1900`) |
| Field card heat and drought chips with confidence | partial | partial | no | The risk strip carries pest, water, weed, residue and water-stage chips (`crop-plan.ts:201-433`); `floweringHotDays`, `waterStressKy` and `kyStageFallback` are projected (`observe-views.ts:3874-3902`) but no component renders them |
| Warm planting window and 12 °C soil gate | partial | partial | no | The guided season prints the window and a hardcoded 10 °C gate for every spring crop (`season-plan.ts:110-160`); sorghum's calibrated minimum is 12 °C (`timing-curves.ts:375-380`) |
| Header compatibility check | partial | partial | no | The equipment catalog scopes the corn header to sorghum (`equipment.json:828`); machine crop scope is projected (`observation.ts:3347`) and printed in the shop (`shop-dialog.tsx:304-306`); the harvest tool prices a mismatch (`field-work.ts:648-652`); no check appears in the harvest panel |
| Heat event inside vs above the 38 °C ceiling | no | no | no | The 38 °C value exists only as the GDD upper cutoff (`sorghum.json`); `floweringHotDays` is projected but not rendered (`observe-views.ts:3874-3879`) |
| Drought response labeled "estimated" when generic | partial | no | no | `waterStressKy` and `kyStageFallback` are computed per field (`observe-views.ts:3886-3902`, `agronomy.ts:205-216`); the water-stage chip carries no confidence note (`crop-plan.ts:395-416`) |
| Cost, yield band and net comparison | partial | partial | no | The varieties table has the sorghum variety row (`crop-desk.tsx:1109-1170`); nutrient gauges, MRTN and N price (`crop-desk.tsx:802-966`, `:1245-1373`); no projected net or band |
| Storage at 13-13.5% and 56 lb/bu | partial | partial | no | Handling bands are published (`grain-handling.json`) and read by the readiness card (`crop-plan.ts:758-914`); lot passport prints test weight (`lot-quality.ts:117-145`, `storage-desk.tsx:168-235`) |
| Sale at the sorghum reference, not corn's | partial | partial | no | Price board and buyer board (`market-desk.tsx:827-906`, `:998-1009`); the sale wizard shows grade and net quote (`grain-sale-wizard.tsx:119-166`); no reference-price label or provenance line on the crop |
| Season review: which crop won and why | no | no | no | Variety performance is not reported (`season-recap.ts:527-533`); field history shows crop and yield per season (`crop-desk.tsx:1959-1978`) |
| Cold snap, late planting, header mismatch recovery | partial | no | no | `CROP_NOT_MATURE` copy (`language.ts:143`); window warnings (`registry-work-order-planting.ts:1360-1400`); the mismatch override is described in the tool text (`field-work.ts:648-652`); no recovery panel |
| AI job card with heat ceiling and reasoning | no | no | partial | The cockpit is a generic launcher plus log/timeline (`AIScreen.tsx:780-895`, `live-output.tsx:145-190`) |
| Accessible comparison chart | no | no | no | No chart exists, so no table alternative exists |

Legend: yes = the surface exists and shows the required information; partial = something exists but a required part is missing or generic; no = nothing player-facing exists; every evidence cell names the component, module or tool.

## Gaps

- The heat ceiling is invisible: 38 °C is only a GDD upper cutoff in the catalog (`sorghum.json`), and `floweringHotDays` is projected but unrendered (`observe-views.ts:3874-3879`).
- The drought response is invisible, and its confidence bit is dropped: `waterStressKy` and `kyStageFallback` are in every field observation (`observe-views.ts:3886-3902`) but the desk shows only a water-stage multiplier (`crop-plan.ts:395-416`). A generic stage curve and a sorghum-specific one look identical on screen.
- The guided soil-temperature gauge hardcodes 10 °C (`season-plan.ts:126-150`) while sorghum's calibrated gate is 12 °C (`timing-curves.ts:375-380`), so the player is told the soil is warm enough four degrees too early.
- No comparison exists, generic or per-field: the only cross-crop economics is a single-crop reference tool (`observability.ts:1677-1900`).
- Header compatibility lives in the shop's crop-scope text (`shop-dialog.tsx:304-306`) and a tool description (`field-work.ts:648-652`), not at the harvest decision.
- The season review cannot answer which crop won because variety and per-crop yields are not published (`season-recap.ts:527-533`).
- No number on the sorghum surfaces is labelled "estimated"; projected values read settled.

## Proposed UX

- **Field-fit comparison (Crop desk, Sorghum, field selected).** One card with this field's soil, season rain against normal and water stress so far at the top, then two columns (corn, sorghum): projected yield band drawn as a range, input cost, reference price, projected net. A band that comes from a generic curve is drawn wider and captioned "estimated - generic stage response". A verdict line: "On hot, dry ground sorghum is the lower-risk bet; on a wet year corn's ceiling wins." The field picker is required; no comparison runs on a default.
- **Heat and drought chips on the Field card.** "Heat 34 °C of 38 °C ceiling · 3 hot days" with a tone that changes only above the ceiling, and "Water stress Ky 0.85 · estimated (generic stage curve)" when `kyStageFallback` is true. Both pair icon, text and color.
- **Plant sheet.** The 12 °C gate sourced from the crop, the May 15 - Jul 5 window with the optimal band, the frost risk in the harvest tail, and the cost line. The receipt repeats the window and the round.
- **Harvest panel.** A header check in words: "Corn header covers sorghum: OK", with incompatible headers disabled and the reason visible in the picker.
- **Market desk.** A sorghum card that names its reference price and unit, then compares channels and marks a stale quote stale.
- **Season review.** A corn-versus-sorghum card with the projected band the player saw, the actual yields and one reason line; estimates are replaced by outcomes, not hidden.
- **Recovery panels.** Cold snap after planting (stand loss, replant), late planting (compressed season, frost tail) and a refused work order that names the correct header and charges nothing.
- **AI cockpit card.** Read-only: heat ceiling, drought-response estimate with its confidence, and each crop-choice call with a tool name and one-sentence reason.

## Data and server needs

- Project the heat ceiling, `floweringHotDays`, `waterStressKy` and `kyStageFallback` into the rendered field card (`observe-views.ts:3874-3902`).
- Publish per-field corn-versus-sorghum yield bands with their basis and a confidence flag, from the same water-stress model the engine uses (`agronomy.ts:205-216`); the reference tool currently returns one crop (`observability.ts:1677-1900`).
- Use the crop's calibrated minimum soil temperature in the guided plan (`timing-curves.ts:375-380`) instead of the hardcoded 10 °C (`season-plan.ts:126-150`).
- Publish header crop scope per machine with a harvest eligibility verdict (`observation.ts:3347`, `equipment.json:828`).
- Publish the sorghum reference-price identity and provenance on the market price row.
- Publish per-crop season yields so the review can compare crops (`crop-desk.tsx:1959-1978` already reads season yields).

## Accessibility

- The comparison chart has a table alternative reachable by keyboard and a text summary; each projected band announces "estimated" as a word, not a faded style.
- Heat and drought chips use icon + text + color, and the ceiling is read as "34 of 38 °C", never color alone.
- Every number carries its unit: bu/ac, lb/ac, °C, $/bu.
- The comparison and plant dialog stack to one column at 360 px with no horizontal overflow, and header options are at least 44 px tall.

## Player mental model and learnability

- **Prerequisites:** the student has grown corn and can read a stress chip, a yield projection and a $/bu price.
- **Likely misconception:** sorghum is drought-proof. The heat-ceiling dial and the "estimated" labels show a tolerance advantage, not immunity.
- **First success:** compare corn and sorghum on the same hot field, plant in the May 15 - Jul 5 window, and watch the field stay green through a heat wave at the ceiling.
- **Teaching order:** what sorghum is, the heat ceiling, the drought hedge with its confidence note, header compatibility, 56 lb/bu storage, the 450¢/bu reference.
- **Safe practice:** the split-field trial lets the student plant both crops and compare at the season review, and the field-fit card previews the trade before seed is bought.

## Usability risks

- **Trusting the drought chart as sorghum-specific** - prevention: the band is marked "estimated" wherever the curve is generic; recovery: the stress chip repeats the confidence note in plain words.
- **Ignoring the header scope** - prevention: the harvest panel confirms the crop scope before booking; recovery: a refused work order names the correct header and charges nothing.
- **Comparing on a generic field** - prevention: the comparison requires this field's soil and weather; recovery: the season review repeats the result with the actual yield.
- **An estimated response rendered as a settled curve** - prevention: a range with the word "estimated" plus a confidence note; recovery: the review replaces the estimate with the outcome and says which was right.
- **A header that looks compatible until the work order** - prevention: the picker checks crop scope and disables incompatible headers with the reason; recovery: the refusal names the correct header and charges nothing.

## Emotional experience and pacing

- **Before:** a contrarian's interest - the field everyone else writes off.
- **During:** quiet vindication during heat, with an honest wobble during drought.
- **After:** a fair verdict, even when corn wins.
- **Peak and ending:** the green field in a heat wave is the peak; the post-harvest corn-versus-sorghum review is the ending. Remove any sense of a guaranteed win.

## Juice and feedback moments

- **Heat wave passes** (level 2): the heat chip holds its tone while a neighbouring corn tile wilts; reduced motion: static chip text with the °C value; sound: none.
- **Header check passes** (level 1): the harvest panel ticks "Corn header covers sorghum: OK"; reduced motion: same; sound: none.
- **Season review compares crops** (level 2): the two yield bars settle and the reason line appears, ending on the settled numbers; reduced motion: numbers with the reason; sound: none.

## Open questions

- Is the "estimated" label enough for a student to distrust a precise-looking drought chart?
- How do we make a corn loss on the neighbouring half visible without shaming the choice?
- Does the 450¢/bu reference need a side-by-side with corn's price to make the lower price honest?

## Acceptance criteria

- [ ] A student can explain the sorghum drought hedge and when it should beat corn.
- [ ] The comparison screen uses this field's soil and weather, not a generic claim.
- [ ] Any non-crop-specific drought response is visibly labeled as an estimate.
- [ ] A heat event inside the ceiling is explained differently from one above it.
- [ ] The corn header is accepted for sorghum harvest without a mismatch penalty.
- [ ] Sorghum settles at its own reference price, not corn's.
- [ ] Every irreversible action has a preview and a confirmation.
- [ ] No raw tool name, JSON or field/header id appears on a player surface; the header check reads in words.
- [ ] Population and depth are bounded, unit-labeled and defaulted, and an invalid value is explained at the field.
- [ ] Every projected yield band is a labelled range marked "estimated" in words, never a single settled number.
- [ ] The comparison runs against a chosen field, and the planting ends in a receipt with the window and round.
- [ ] The comparison chart is keyboard readable and has a table alternative that fits 360 px without overflow.
- [ ] A test names the behavior: a generic drought curve renders with an "estimated" label and a sorghum-specific one does not.

## Core dependencies (out of scope)

- The actual water-stress fallback curve and the heat-ceiling yield model.
- The 56 lb/bu grain-handling profile and the storage spoilage model.
- Market pricing for sorghum and the corn comparison.
- Header crop-scope data in the equipment catalog.
