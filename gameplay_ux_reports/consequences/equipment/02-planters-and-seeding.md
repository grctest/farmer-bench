# Planters and seeding - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/consequences/equipment/02-planters-and-seeding.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the crop season wizard already previews the field's planting window, optimum window, soil temperature gauge, soil water, rotation effect and plant-back gate before the plant form opens, and the stand card now prints the engine's replant verdict against emerged-versus-target numbers. But the plant form itself is still the generic action dialog: no seed-lot card with contamination, no seeds/ac population inside the crop band, no downforce, no expected-stand range and no receipt that ties the stand to the seed consumed. Depth still allows 12 in where the engine refuses above 10, and the replant button cannot set the flag the engine requires.

## Since the last report

- **Partly fixed - planting context before the form.** `CropSeasonWizard` is a field -> operation wizard whose preview is `cropPlan` (`crop-season-wizard.tsx:50-54`, `:63-104`). When the operation is a plant action it shows the planting window and optimum window, a soil-temperature gauge against the 10 °C gate, soil water and a rotation effect (`season-plan.ts:108-152`, `:163-193`), and it honestly says varieties and seed cost return on the plant form (`:153-162`). No seed-lot card, population/depth input or stand estimate is in that preview.
- **Partly fixed - the stand card has an engine verdict.** `FieldStandCard` prints "Engine verdict: replant recommended / no replant call" beside emerged-of-target with a gauge (`field-stand-card.tsx:504-541`, verdict `:537-539`). There is still no gaps/doubles map and no per-zone view.
- **Remains - no planting wizard in the prompt's sense.** `plant` is one generic catalog action (`action-catalog.ts:157-167`) rendered by the shared action dialog with a dry-run preview (`action-dialog.tsx:483-555`). Its fields are `seed_units`, `variety`, `seedLotId`, `populationFactor` and `planterDepthIn` (`action-fields.ts:540-564`).
- **Remains - no window strip on field cards.** `WorkWindowStrip` exists (`work-window-strip.tsx:15`) and is used only by the perennial desk (`perennial-desk.tsx:480`). The planting deadline in the game header is a non-interactive badge (`GameScreen.tsx:864-887`).
- **Partly fixed - soil conditions are visible somewhere.** Compaction is now read in field conditions (`machine-dossier.ts:1295-1302`) and in the field risk chips (`crop-plan.ts:151-159`), and the crop season preview shows soil temperature and water (`season-plan.ts:85-93`, `:136-151`). None of it appears inside the plant dialog itself.
- **Remains - the seed-lot picker is generic.** `SeedLotView` carries purity, germination, contamination kind and share, isolation, refuge and licence state (`protocol.ts:4544-4570`) and the seed board renders them (`seed-production-card.tsx:102-128`), but `productId` options are a bare product label (`entity-options.ts:193-195`), so a contaminated lot is not flagged before population is set.
- **Partly fixed - calibration explains itself.** The calibration board on the machine dossier now prints a plain consequence, including "Seeding population runs off target and the planter pulls harder (extra fuel)" (`machine-dossier.ts:436-438`, board `:783-857`, UI `equipment-desk.tsx:1656-1748`). It is still not in the plant form, and the consequence is text only - no seed-rate error or fuel number and no stand preview.
- **Remains - depth and population disagree with the engine.** The form allows depth 0-12 in (`action-fields.ts:558-563`) while the engine refuses outside (0, 10] (`registry-work-order-planting.ts:997-1012`). `populationFactor` is a 0.5-1.5 multiplier (`action-fields.ts:549-557`) rather than seeds/ac inside the crop band (`registry-work-order-planting.ts:1096-1105`, band from `catalog/seed-populations.ts:224`).
- **Remains - downforce is not an input.** The engine reads `downForcePsi` and refuses non-positive values (`registry-work-order-planting.ts:1231-1243`), and verification bounds it 40-150 (`verification.ts:482-489`), but the plant form has no such field (`action-fields.ts:540-564`).
- **Remains - replant is unpriced and cannot set its own flag.** The button passes only `field_id` (`field-stand-card.tsx:597-610`). The engine refuses a failed stand without `replant: true` and returns the priced economics in the refusal (`registry-work-order-planting.ts:841-884`), but no form input exists for it (`action-fields.ts:540-564`) and the UI only explains the code (`language.ts:879`). The engine-side pricing is the part that got better.
- **Remains - no stand estimate or seed delta in the receipt.** The shared receipt renders settlement money lines (`action-dialog.tsx:1136-1158`) and the plant tool writes the stand at completion, but the UI never shows "stand estimate X, seed before -> after".
- **Remains - no planter tile with calibration/fouling/attachment stamps as one card.** The equipment dossier shows condition, hours, service, power and calibration in separate sections (`equipment-desk.tsx:1359-1383`, `:1656-1748`); planter-specific fouling and attachment stamps are not a tile.
- **Partly fixed - the limit is named at purchase, not on the action.** Machine tier, hp and width print in the dossier (`equipment-desk.tsx:1359-1383`) and the shop card lists crop scope (`shop-dialog.tsx:180-182`), but the plant action does not filter planters by hp, width or crop scope.
- **Remains - the potato planter's T2 and potato scope are not on the action.** Catalog rows exist (`equipment.json:86`, `:114`, `:837`) and `MachineView` carries tier and power (`protocol.ts:3454-3461`), but the action shows no planter capability line.
- **Newly found - the wizard's own preview admits the missing pieces.** "Varieties - ranked list returns with the plant form" and "Seed cost - settled quote on the plant form" (`season-plan.ts:153-162`) are honest withholding, but the form they point to has no ranked variety list or seed quote card; the generic dialog shows engine preview lines only (`action-dialog.tsx:516-555`).
- **Newly found - replant dead end.** Because the engine requires the `replant` argument and the form cannot produce it, the visible "Replant this field" path cannot complete as a replant; the likely outcome is `REPLANT_REQUIRED` with an economics payload the UI does not render.

## What the prompt asks for

- Baseline for three planters: condition, hours, service, calibration ordinal, attachment and options, seed lots, field soil, weather, planting window and pending order.
- The limit named: 75/150 hp, 6.1/12.2/3 m widths, 5/9/3 ac/h, T2 for the 16-row and the potato crop scope.
- The first effect same day: an uncalibrated meter, wrong seed plate, cold soil or contaminated lot changes the order preview, lot card or field plan.
- Population error, skips and doubles, uneven emergence, wet-planting compaction, wear and fuel uplift compound visibly.
- A thin stand reaches yield, later operations, the crop lot's grade and the buyer; a broken row unit consumes the tractor, crew slot and window.
- Calibration ordinals, failed or thin stands, compaction and seed debt survive into the next crop year.
- First warnings for the planting window, stand below target, frost and contaminated seed, each with cause, severity, field, deadline and action.
- Recovery at a real cost: recalibrate, clean, repair, reseed, replant or replace - bounded, charged once, with the original loss still on record.
- A thin or contaminated lot is discounted at every outlet; a damaged planter sells for less.
- Seed consumed, inventory, cash, repair and NAV settle exactly once.
- A planting wizard with field, seed lot, population, depth and downforce, and a review with a labelled estimate.
- A stand monitor after emergence and a window strip with optimal, late and void bands.
- Field, seed lot and planter as pickers; a short or contaminated lot flagged before population is set.
- Population (seeds/ac) and depth (cm/in) bounded, unit-labelled, defaulted from planter and crop, with a unit toggle.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Baseline planter, lots, soil, window | partial | partial | partial | Crop season preview `season-plan.ts:85-193`; dossier `equipment-desk.tsx:1359-1383`, `:1656-1748`; seed board `seed-production-card.tsx:102-128`; field conditions `field-stand-card.tsx:322-424` |
| Name the limit (hp, width, ac/h, scope) | partial | partial | no | Catalog rows `equipment.json:86`, `:114`, `:837`; tier/hp/width `equipment-desk.tsx:1359-1383`; power check `machine-dossier.ts:1144`; crop scope only in the shop `shop-dialog.tsx:180-182` |
| First effect in the plant form | partial | partial | no | Calibration consequence `machine-dossier.ts:436-438`; seed-lot gates `protocol.ts:4544-4570`; none of it inside the plant dialog `action-fields.ts:540-564` |
| Compound errors (skips, doubles, compaction) | partial | partial | no | Stand numbers and gauge `field-stand-card.tsx:504-541`; compaction chip `crop-plan.ts:151-159`; no skip/double map or population-error line |
| Spread to yield, lot grade, buyer | partial | partial | partial | Field performance `crop-desk.tsx:1383-1400`; sale estimate and gate `grain-sale-wizard.tsx:124-169`; lot quality `lot-quality.ts:826-827` |
| Next crop year | partial | partial | partial | Year boundary `finance-desk.tsx:1467-1572`; equipment recap `season-recap.ts:1037-1057`; no stand-history card |
| First warning | partial | partial | partial | Alerts `journal-panel.tsx:741-796`; seed and isolation suggestions `suggestions.ts:349-376` |
| Recover at a real cost | partial | partial | partial | Replant button `field-stand-card.tsx:597-610`; engine replant quote in refusal `registry-work-order-planting.ts:868-884`; not shown in the UI |
| Face the buyer | partial | partial | partial | Grain sale gate `grain-sale-wizard.tsx:165-169`; lot quality flags `lot-quality.ts:826-827` |
| Pickers and flagged lots | partial | partial | partial | Entity options `entity-options.ts:171-209`; products generic `:193-195`; no contamination flag in the option |
| Bounded population and depth | partial | partial | partial | `populationFactor` 0.5-1.5 `action-fields.ts:549-557`; depth 0-12 `:558-563`; engine (0, 10] `registry-work-order-planting.ts:997-1012`; band `:1096-1105` |
| Labelled stand range before dispatch | no | partial | no | No stand range before planting; the stand card reports after emergence `field-stand-card.tsx:504-541` |
| Downforce | no | no | no | Engine accepts it `registry-work-order-planting.ts:1231-1243`; no form field `action-fields.ts:540-564` |

Legend: yes = shipped and reachable; partial = a readout or one path exists but the flow is incomplete; no = absent from the dashboard.

## Gaps

- The plant form is generic: no field summary, seed-lot card, population/depth guidance from the planter and crop, or final review; the wizard preview before it is the only planting context (`crop-season-wizard.tsx:63-104`).
- No window strip on field cards; the window appears in the wizard preview text and as one pinned deadline (`season-plan.ts:114-128`, `GameScreen.tsx:864-887`).
- The seed-lot picker carries no germination, purity or contamination state even though the view publishes it (`protocol.ts:4544-4570`, `entity-options.ts:193-195`).
- Planter calibration is not in the plant form; it lives on the machine dossier (`equipment-desk.tsx:1656-1748`).
- No expected stand range before confirm; the stand card only reports after emergence (`field-stand-card.tsx:504-541`).
- Replant cannot set `replant: true` and does not show the engine's quote; the first stand loss is not kept beside the decision (`field-stand-card.tsx:597-610`, `registry-work-order-planting.ts:841-884`).
- No gaps/doubles field map or text list; the stand card is numbers plus a gauge (`field-stand-card.tsx:504-541`).
- Depth and population affordances disagree with the engine: 12 in allowed vs (0, 10], and a multiplier instead of seeds/ac (`action-fields.ts:549-563`, `registry-work-order-planting.ts:997-1012`, `:1096-1105`).
- Downforce is missing from the form though the engine models it (`registry-work-order-planting.ts:1231-1243`).
- The plant action does not narrow planters by hp, width or crop scope; the catalog and `MachineView` carry them (`protocol.ts:3454-3461`, `equipment.json:86-140`).

## Proposed UX

- **Planting wizard**, four steps, one decision each: **Field** (window strip, soil temperature and moisture, trafficability, rotation verdict - reuse the crop season preview) -> **Seed lot** (variety, quantity against acres, germination, contamination, isolation/refuge chips) -> **Machine and rate** (planter picker with hp/width/crop scope, calibration chip, population in seeds/ac inside the crop band, depth with a cm/in toggle, downforce when the engine supports it) -> **Review** (acres, seed needed versus on hand, expected stand as a labelled range, fuel and hours, the window band, replant cost if the stand fails).
- **Receipt in the wizard:** the field planted, the seed lot before -> after, the stand estimate, the journal entry, and "Plant another field" / "Done".
- **Window strip on every field card**, reusing `WorkWindowStrip`, with today marked and the late band named.
- **Seed lot card** in the shop and storage: quantity, moisture, contamination or expiry chips, and the fields it was used on; the same card feeds the wizard picker.
- **Stand monitor:** target, counted stand, gaps and doubles as a simple map with a text list, and a leave-versus-replant comparison showing the cost of the second pass and the expected gain. The engine verdict stays the authority (`field-stand-card.tsx:537-539`).
- **Replant route that can actually replant:** prefill `replant: true`, render the quote the engine returns, and keep the first loss on the card.
- **Primary flow:** notice the window card -> open the wizard -> pick field and seed lot -> set population and depth -> review the labelled estimate -> confirm -> return at emergence to compare the actual stand with the target and decide leave or replant.
- **Progressive disclosure:** one wizard step at a time; variety, refuge and advanced planter options sit under "More options"; the stand monitor leads with two numbers before the map.
- **Manual:** the same fields as a dense form with field, seed-lot and planter pickers. **AI cockpit:** the order call, seed consumption, stand deltas and any rejected configuration with its code.

## Data and server needs

- The stand projection already carries emerged, target, crust loss, replant verdict, outlook, population bonus split and field conditions (`field-stand-card.tsx:38-67`).
- `SeedLotView` already carries the seed-lot gates (`protocol.ts:4544-4570`); the planting seed-lot picker should join them into each option's detail rather than showing a generic product line.
- The planting window needs a stable projection - the deadline entry (`DeadlineObservation`, `observe.ts:2072-2093`) or a field window record - so the strip never computes open/late itself; the catalog window text already comes from `plantingWindows` (`crop-plan.ts:642-653`).
- Planter hp, width, acres per hour and crop scope come from the catalog rows (`equipment.json:86-140`) and `MachineView` (`protocol.ts:3449-3493`).
- The expected stand range and replant quote must come from the engine dry run; where the engine publishes no gain, the card says "gain not published". The replant quote already exists in the refusal payload (`registry-work-order-planting.ts:868-884`).
- The population band is engine truth (`registry-work-order-planting.ts:1096-1105`); the form shows it rather than hard-coding a slider range.
- Seed consumption and inventory settle once; the receipt shows the delta, never re-adds it (`journal-panel.tsx:354-356`).

## Accessibility

- Keyboard path: field -> planting wizard -> confirm -> stand monitor; focus returns to the field on close.
- Window bands, contamination and frost are icon plus text; the window timeline has an accessible list view beside the strip (`work-window-strip.tsx:44-48`).
- Populations in seeds/ac, seed in bu, depth in cm or in with an in-app unit toggle; every number unit-labelled and tabular.
- Reduced motion: the stand map does not animate; counts settle immediately.
- Plain-language tooltips for population, downforce, emergence and compaction via `glossary.ts`.
- At 360 px the wizard is one field per row and the stand map has a text list beside it; no horizontal scroll.
- The population and depth controls and Confirm are at least 44 px; axe should report no serious or critical violations on the wizard. Not re-run this pass (no test execution allowed).

## Player mental model and learnability

- **Prerequisites:** seed needs the right depth, spacing, moisture and temperature to emerge; a planter meters seed; a missed window cannot be recovered by more seed.
- **Likely misconception:** "more seed means more plants." The stand monitor must show that doubles waste seed and crowd plants while skips leave gaps - population is a target, not a maximum.
- **First success:** planting one field inside the window and seeing an even stand estimate close to target.
- **Teaching order:** population -> depth -> window -> calibration -> soil conditions -> stand count -> replant -> contamination.
- **Safe practice:** practice mode; planting is previewed; the stand monitor lets the player compare leave versus replant before paying.

## Usability risks

- **A student trusts the target population instead of the stand** - prevention: the stand monitor compares counted versus target and labels the estimate; recovery: the replant decision with expected gain.
- **The planting window is discovered after it closes** - prevention: the window strip is on the field card from the first day with a countdown; recovery: late-band penalties are shown and a cover crop or alternate crop is offered.
- **A contaminated seed lot is used unknowingly** - prevention: the lot card carries the contamination chip into the wizard and the preview; recovery: the lot stays traceable to the field and every buyer.
- **Yield blame lands on the wrong cause** - prevention: the field history keeps each pass with planter, calibration and conditions; recovery: the season summary itemises stand, weather and compaction as the engine reports them.
- **A short seed lot is discovered at confirm** - prevention: the wizard shows seed needed against the lot quantity and blocks a short lot with the number; recovery: order seed or lower the acres.
- **The population control is read as the stand** - prevention: it says "Population factor" and the stand monitor says "Emerged"; recovery: the emergence comparison shows both side by side.
- **Trust risk: depth says 12 in but the engine refuses above 10** - prevention: the control shares the engine bound; recovery: the refusal names the valid range.

## Emotional experience and pacing

- **Before:** spring optimism with a clock running - the window is short and the field is waiting.
- **During:** careful tuning; the pleasure of a good setup and the small dread of a frost forecast.
- **After:** relief at an even stand, or the honest sting of a thin one and a considered replant.
- **Peak and ending:** the peak is emergence - the stand count arriving; the ending is harvest yield tracing back to the planting decision. Remove blame without removing cause: show the chain, not a scolding.

## Juice and feedback moments

- **Planting pass completes** (level 2): the field strip fills with rows and the seed counter ticks to the settled bushels; reduced motion: final strip; sound: a soft mechanical rhythm, opt-in.
- **Emergence stand count** (level 3): rows appear one by one and the stand number counts up to the settled value with gaps highlighted calmly; reduced motion: final map and number; sound: a light chime, opt-in.
- **Contaminated lot warning** (level 2): an amber card with the lot id and the fields it touched; reduced motion: static card; sound: one low note, opt-in.

## Open questions

- How much of the stand estimate should be shown before planting versus discovered at emergence?
- Should replant be a single decision or a per-zone choice for students?
- Is the potato planter better taught in the same lesson as the row planters or later as a specialist?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The planting wizard shows window band, soil temperature and expected stand as a labelled estimate before dispatch.
- [ ] Calibration state changes seed-rate error and fuel visibly, not just a status chip.
- [ ] A thin or contaminated stand is traceable from the field card to the crop lot and the buyer.
- [ ] Replant is priced with seed, fuel and expected gain, and the first loss stays on the record.
- [ ] Seed consumption, repair and sale reconcile once in the ledger.
- [ ] Field, seed lot and planter are pickers; a short or contaminated lot is flagged in the wizard before confirm.
- [ ] Population (seeds/ac) and depth (cm/in) are bounded, unit-labelled, defaulted from planter and crop and honour the unit toggle.
- [ ] The wizard shows expected stand as a labelled range, not a settled number, and the receipt shows the stand estimate and seed consumed.
- [ ] The planting wizard fits 360 px without horizontal overflow; axe reports no serious or critical violations.
- [ ] A thin or contaminated stand is traceable from the receipt to the field card and the crop lot.

## Core dependencies (out of scope)

- Seed-rate error, emergence, frost gates, crusting and replant triggers are engine timing models; the UI displays them.
- Stand counts, yield factors and lot contamination are engine/catalog truth.
- The expected stand and replant gain must come from the engine dry run; the UI never invents them.
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.
