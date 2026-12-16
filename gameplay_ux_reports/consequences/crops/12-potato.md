# Potato - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/consequences/crops/12-potato.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the root-lot storage passport already names the 4-10 °C band, a cure sentence and the 10-30 day window, and a blight pest chip exists, but the potato field card, cure forecast, cellar 30-day loss projection, machine binding and processor/food-hub/CSA gate are missing, and the harvest gauge talks about drying tubers like grain.

## Test run evidence

> 2026-12-16 · `ux_playwright/specs/consequences/crops/12-potato.e2e.ts` · 13 expected · 0 unexpected · 0 flaky · 222 s · server default seed, Guided Farm, slot 3

| Test | Outcome | Evidence |
|---|---|---|
| Guided Farm reads as plain language | verified | passed in 2.7 s |
| Expensive action previews before confirm | verified | passed in 3.4 s |
| Turn result visible in the journal | verified | passed in 3.3 s |
| Field card shows blight pressure and frost risk | gap holds | `text /blight/i` never renders on the Crops desk - "Field conditions" is there, but a fresh farm has no blight chip and no frost row tied to tuber loss |
| Cellar card shows days held, temperature, 30-day loss | gap holds | `text /30-day loss/i` not found; the structure list and `LOT PASSPORT` render |
| Sample or bruised lot earns less at every outlet | gap holds | `region /grade matrix|outlets/i` not found on the Storage desk |
| Cure, sort and cool-cellar recovery charged once | gap holds | `text /residual damage/i` not found; no recovery record reconciles one charge |
| Rotation pressure, cellar state and plow obligation survive | gap holds | `text /plow obligation/i` not found; the Rotation timeline renders |
| Cure days bounded 10-14 with the 13-16 °C band | gap holds | `text /13-16 °C/` not found; "Bins & dryer" renders but there is no cure-days control |
| Cellar temperature and humidity bounded | gap holds | no `spinbutton /temperature/i` exists on the Storage desk |
| Machine scope reason in text | gap holds | the harvest dialog offers `Planter (8-row)` enabled - no crop-scope disable or reason |
| 30-day loss labelled estimate, settled grade | gap holds | `text /estimate/i` not found on the Storage desk |
| 360 px overflow and axe | gap holds | no horizontal overflow at 360 px, but axe reports a serious `label-content-name-mismatch` on the Storage desk |

- **New truth** - the cellar board passes the 360 px overflow check but fails axe with a serious `label-content-name-mismatch`; the report only asked for the check, not the violation.
- **New truth** - the harvest dialog lists `Planter (8-row)` as an enabled machine for potatoes, so the crop-scope mismatch is reachable from a normal harvest, not only through a generic digger.
- **New truth** - on a fresh farm the Crops desk shows "Field conditions" but no blight text at all, so the pest chip the report credits appears only once a potato field exists.

## What the prompt asks for

- See the stand honestly: field id, stage and GDD toward 1,350, seed-piece lot, hilling and spray history, bound planter and harvester, cellar lots, plow obligation and opening NAV.
- Name the trigger: planting before Mar 25 or after May 5, a skipped blight spray, tubers left past the window, a generic digger, a skipped cure, a warm cellar or a bruised delivery.
- Feel the first effect: seed-piece rot in cold soil, crusting emergence loss, blight pressure climbing, frost on unfinished tubers, bruise on the lot, a failed cure.
- Watch it compound: grade sliding from US No. 1 to No. 2 to sample, storability falling 1-12% per 30 days, shrinkage and disease in the pile, price falling at every outlet.
- See it spread: a solanaceous predecessor feeding blight, a wet lot spoiling neighbours in the same bin, a rejected lot costing cash and rotation.
- Find it again after the year boundary: failed stand, rotation pressure, cellar state, sample lots, plow obligation and receivables.
- Act on the first warning: cause, severity, affected field or lot, deadline and the fixing tool before the loss is irreversible.
- Recover at a real cost: replant, spray, careful re-dig, re-cure, sort, cool the cellar, divert to feed or plow - charged once, bounded, residual damage kept.
- Face the buyer: processor, food hub and CSA consume the same grade and storability truth; no relabel, split or donation mints a better price.
- Reconcile: seed, N, fuel, cure and cellar, freight, cash, receivables, liabilities and NAV exactly once.

## Current UX support

Legend: yes = a dedicated surface exists today; partial = reachable through a generic form, record dump or single-value gauge; no = nothing in the dashboard reads it.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Field header: stage, GDD/1,350, planted day, final day, blight, frost, machines, plow obligation | partial | partial | no | Stress chips `crop-plan.ts:71-174`; blight appears only as a pest-pressure chip `crop-plan.ts:205-241`; no planting window, machine row or plow obligation |
| Blight panel: pressure, source, next spray window, lot effect | partial | partial | no | Pest chip `crop-plan.ts:205-241`; engine pressure `crop-quality.ts:62-110`; protectant window `pests.ts:1361-1370`; no source or grade effect on screen |
| Cure card: lot, days 10-14 at 13-16 °C, outcome, storability estimate | no | partial | no | Cure forecast is projected `observe-views.ts:3504-3540` but not typed in `FieldObservation` `observe.ts:1036-1450`; the storage desk shows one generic cure sentence `lot-quality.ts:858-862` |
| Cellar board: lots, grades, days held, temperature, humidity, 30-day loss, mixed-bin risk | partial | partial | no | Structure detail and passport `storage-desk.tsx:373-548`; temp/RH/loss rows `lot-quality.ts:448-457`; no 30-day projection or mixed-bin risk; cellar rot share is projected and dropped `observation.ts:329-360` |
| Cellar controls: temperature, humidity, clamp condition, protection | no | yes | no | `store_root_crop` takes temperature, humidity, clamp condition and hold days `storage.ts:2798-2840`, but is absent from the curated catalog; `protect_clamp` is only a manage_storage option `action-fields.ts:181-194` |
| Machine binding: crop-scoped planter and harvester vs generic digger | no | partial | no | Equipment desk is generic; no potato machine row is rendered; bruise by non-potato digger is engine logic `crop-quality.ts:890-905` |
| Sale gate: processor, food hub, CSA, grade, storability, refusal, release | partial | partial | no | Generic gate `sale-estimate.ts:188-299`; board `market-depth.tsx:255-449`; grade decision is engine-side `crop-quality.ts:2406-2435` and never shown |
| Warnings and recovery: cold soil, window, blight, frost, wrong machine, warm cellar, dock | partial | partial | no | Storage root risks `lot-quality.ts:833-880`; bin heating `crop-desk.tsx:2214-2219`; no harvest-window, cold-soil or wrong-machine warning |
| Persistence: rotation pressure, cellar state, sample lots, plow obligation, receivables | partial | partial | no | Rotation timeline `crop-desk.tsx:1917-2031`; storage days held `lot-quality.ts:487-497`; no plow obligation carry line |
| Estimates labelled, settled grade on the ticket | partial | partial | no | Estimate tag `game-ui.tsx:136-196`; storability is a bare number `lot-quality.ts:448-450` |
| Settlement: seed, N, fuel, cure/cellar, freight, cash, receivables, NAV | partial | partial | partial | Settlement board `market-depth.tsx:468-618`; NAV in Finance `finance-desk.tsx:984` |

## Gaps

- The harvest gauge applies grain copy to tubers. Potato's handling class is `root` (`lot-quality.ts:722-731`), and `harvestReadiness` special-cases only produce (`crop-plan.ts:816-889`), so a tuber lot at 78% reads "inside the 75-80% market band; dry before binning" - advice that is wrong for a root crop.
- The cure forecast exists but is unreachable: `potatoFieldCureForecast` is projected as `cureForecast` (`observe-views.ts:3504-3540`), yet `FieldObservation` does not type it (`observe.ts:1036-1450`) and no component reads it.
- The cellar board has no forward view. It shows cumulative `storageLossPct` and `storability` (`protocol.ts:1448-1457`) but no 30-day loss projection and no mixed-bin risk; the engine's cellar rot share and holding window (`crop-quality.ts:1226-1250`, `observe-views.ts:1304-1350`) are cut by the sale whitelist (`observation.ts:329-360`).
- The grade matrix is invisible. `POTATO_GRADE_OUTLET_ROWS` decides pay/discount/refuse at processor, food hub and CSA (`crop-quality.ts:2406-2435`), but the sale screen shows only a generic grade discount (`market-depth.tsx:220-253`).
- The cellar has no guided control. Temperature, humidity, clamp condition and hold days are Manual-only (`storage.ts:2798-2840`); the Guided Farm has no `store_root_crop` card, and `protect_clamp` hides inside a generic manage_storage select (`action-fields.ts:181-194`).
- Machine binding is absent: a generic digger's bruise penalty (`crop-quality.ts:890-905`) has no pre-harvest warning or crop-scope row on screen.
- Blight is a chip, not a panel: no predecessor source, no next spray window, no expected grade loss (`crop-plan.ts:205-241`).
- `saleFamily` maps a `cwt` lot to livestock (`grain-sale-wizard.tsx:20-36`), so a potato delivery opens as "Sell livestock".

## Proposed UX

- **Entry:** Crops desk -> Potato group -> field card -> a potato panel with Field, Blight, Cure, Cellar and Sale cards. The Crop guide keeps its catalog row, and the harvest readiness card is reframed for roots.
- **Field card:** stage, GDD of 1,350, planted day and final planting day (May 5), frost risk band, bound planter and harvester with their crop scope, and the plow obligation. A wrong or generic machine row reads "generic digger - bruises tubers" with the bind action.
- **Blight card:** pressure today as a band, the source rows (solanaceous predecessor, weather, missed spray), the next spray window, and the expected grade effect if untreated, with the spray action and its cost.
- **Cure card:** lot id, cure days bounded 10-14 with 12 as default, temperature band 13-16 °C, humidity band, the forecast outcome ("US No. 1 likely", "grade risk"), storability labelled an estimate, and the cure action.
- **Cellar board:** one row per lot with grade, days held against the 10-30 day window, temperature and humidity against 4-10 °C / 90-95% RH, the 30-day loss projection labelled an estimate, the rot share, mixed-bin risk, and a "Cool cellar" action that opens `store_root_crop` with in-band defaults.
- **Sale gate:** processor, food hub and CSA rows, each with its grade decision in text ("processor - sample refused", "CSA - No. 2 discounted"), storability, and the release or fallback action; the disabled row keeps its reason while another outlet stays enabled.
- **Primary flow:** plant in the spring window -> spray blight -> harvest with the right machine -> cure 10-14 days -> cool the cellar -> sort a sample lot -> sell or divert -> plow.
- **Empty state:** "No potatoes yet. Plant a field in the spring window; a planter and a cellar make the harvest worth keeping."

## Data and server needs

- Type `cureForecast` in `FieldObservation` (`observe.ts:1036-1450`) and render it on the potato card.
- Add `cropQualityOutlook` (cellar rot share, holding window, grade decision) to `SALEABLE_LOT_KEYS` (`observation.ts:329-360`) and `SaleableLotView` (`protocol.ts:1060-1092`).
- Add `sugarContentPct`, `tarePct`, `clampHoldDays` and a rot-share field where relevant to `STORAGE_LOT_KEYS` (`observation.ts:447-485`) and `StorageLotView` (`protocol.ts:1441-1481`).
- Curate `store_root_crop` (`storage.ts:2798`) as a Guided Farm action with bounded temperature, humidity, clamp condition and hold-days inputs.
- Publish the 30-day cellar loss rate (or a projected loss) from the engine; the UI must not derive it from cumulative loss.
- Project the plow obligation and the machine crop-scope rows into the field observation.
- Fix `saleFamily` to read product and crop before unit (`grain-sale-wizard.tsx:20-36`).

## Accessibility

- Keyboard path: field list -> potato card -> cure -> cellar -> sale gate; Escape returns focus to the card it opened.
- Blight, frost, bruise and rot are icon plus text, never colour alone.
- GDD, hundredweight, percent loss and dollars use tabular figures with units; the storability estimate carries an "est." marker.
- The cure-days and cellar temperature controls are bounded, arrow-adjustable 44 px targets with their bands in the accessible name ("Cellar temperature, degrees Celsius, safe band 4 to 10").
- At 360 px the field card, cellar board and sale gate fit without horizontal scroll.
- Reduced motion for the pressure gauge; no flashing on a blight jump; axe is serious/critical clean with the cellar dialog open.

## Player mental model and learnability

- **Prerequisites:** potatoes are planted in spring, dug in fall and stored; disease can carry from last year's crop; a buyer grades the lot.
- **Likely misconception:** "potatoes keep forever in a cellar." The cellar card must show days held and the 1-12% per 30-day loss so the pile visibly shrinks, not just the harvest count.
- **First success:** one on-time planting, one timely spray, and one cured lot that grades US No. 1.
- **Teaching order:** planting window -> blight pressure -> harvest and bruise -> cure -> cellar cooling -> grade and sale -> sample refusal -> plow and rotation.
- **Safe practice:** practice mode with a small field; a sale is previewed and the plow can be undone before the next season.

## Usability risks

- **A bruised lot is read as undamaged** - prevention: the harvest preview names bruise risk and the grade estimate; recovery: sort the lot and see the grade change before selling.
- **Blight pressure is mistaken for a cosmetic number** - prevention: the panel shows the predecessor source and the expected grade loss; recovery: spray and watch pressure fall, not reset.
- **A poor cure is assumed to be fixed by time** - prevention: the cure card shows the outcome and residual rot; recovery: re-cure or sort with the cost shown.
- **The contract quote is read as a guaranteed price** - prevention: the sale gate labels the quote an estimate until the ticket settles; recovery: the settlement ticket shows the dock line by line.
- **A cellar control outside the band looks merely broken** - prevention: it shows the 4-10 °C band and why a value is refused; recovery: a one-tap "cool to band" offers the nearest legal target.
- **A machine the field cannot use is disabled with no reason** - prevention: the row names the crop-scope mismatch; recovery: the bind action explains which machine fits.

## Emotional experience and pacing

- **Before:** optimism at planting, with a nagging awareness of blight weather.
- **During:** watchful tension through bulking and harvest; satisfaction in a clean dig.
- **After:** relief at a good grade, or a sober reckoning at a sample lot.
- **Peak and ending:** the dig and first grade reading are the peak; the sale ticket and plow line are the ending. Remove the feeling of being punished by hidden numbers.

## Juice and feedback moments

- **First tubers lifted** (level 2): the harvester card fills with hundredweight and grade chips; reduced motion: static count; sound: a short earthy rumble, opt-in.
- **Cure completes** (level 2): the lot card settles on its outcome and storability; reduced motion: static card; sound: one soft tick, opt-in.
- **Sale ticket settles** (level 3): grade, dock and net land on one ticket; reduced motion: final ticket; sound: quiet paper, no fanfare.

## Open questions

- Should the player see blight pressure as a number, a band, or only an agronomist's advice?
- How long should a cured lot feel safe before cellar loss becomes the main pressure?
- Is the plow obligation best taught as a rule, or discovered as a cost at the next planting?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The field card shows blight pressure and frost risk before the tubers are lost.
- [ ] The cellar card shows days held, temperature, humidity and the 30-day loss projection.
- [ ] A sample or bruised lot earns less at processor, food hub and CSA alike.
- [ ] Cure, sort and cool-cellar recovery are charged once and leave residual damage visible.
- [ ] Rotation pressure, cellar state and the plow obligation survive the year boundary.
- [ ] Cure days are bounded to 10-14 with the 13-16 °C band visible and a default.
- [ ] Cellar temperature and humidity are bounded with in-band defaults and unit-labelled controls.
- [ ] A machine the field cannot use is disabled with its scope reason in text.
- [ ] The 30-day loss projection is labelled an estimate and the sale ticket shows the settled grade.
- [ ] The cellar board has no horizontal overflow at 360 px and no serious or critical axe violations.

## Core dependencies (out of scope)

- The blight, bruise, cure and storability models are engine calibration; the UI displays them.
- Grades, contract terms and buyer gates are catalog and engine truth.
- A 30-day loss projection needs an engine-published rate or projection; the UI must not invent one.
- Cellar loss, freight and settlement are engine settlement; the UI reconciles but never recomputes.
