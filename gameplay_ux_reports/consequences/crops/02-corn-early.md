# Corn (early hybrid) - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/consequences/crops/02-corn-early.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - both hybrids exist in the catalog and a variety id can be passed to the plant tool, but the comparison card, frost-escape meter, disease-rating card and identity-preserved sale gate that make the premium a decision are absent from the dashboard.

## What the prompt asks for

- Baseline: hybrid identity (95RM), 1,250 GDD, the Sep 5-Oct 15 harvest window, the 195 bu/ac ceiling, the 55% disease rating, the seed premium and the field's frost-pocket exposure.
- Trigger: name the omission - planted after May 5 so the escape is spent, a chill or frost before VT, an unmanaged disease event, no harvest by Oct 15, or a damp bin.
- Immediate damage: the first persisted change - stand loss or chill stunt, rising infection pressure, compaction, or a lot inheriting corn's moisture profile.
- Delayed degradation: earlier-window yield loss, frost and crusting, heat and drought, the 55% disease loss, shatter and lodging, and night spoilage accumulate under visible bounds.
- Spread: pressure reaching neighbouring full-season corn, the shared combine, the bin and the IP corn buyer.
- Persistence: stand failure, seedbank, pathogen pressure, a wet lot and the seed premium survive the year boundary.
- Observation: surface the lost frost escape, chill risk, disease pressure, drydown forecast or wet bin with the action that still helps.
- Recovery: replant, spray, drying and aeration priced once, with the lower ceiling and residual damage kept visible.
- Refusal and valuation: trace the lot at 460¢/bu through every outlet, including the IP buyer, with sample-grade and off-type refusals.
- Settlement: seed premium, inputs, fuel, drying, inventory, cash and NAV reconciled exactly once.

## Current UX support

Legend: yes = a dedicated surface exists today; partial = reachable through a generic form, record dump or single-value gauge; no = nothing in the dashboard reads it.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Hybrid identity card: 95RM, GDD, window, ceiling, disease rating, premium, frost pocket | partial | partial | no | Crop catalog cards show maturity and seed rate only `crop-desk.tsx:186-251,842-862`; microclimate has `frostPocketOffsetC` `observe-views.ts:3130-3140` and is unread |
| Hybrid comparison: early vs full-season side by side | no | no | no | No comparison surface; both appear as separate generic crop cards |
| Frost-escape meter: days left, amber when the advantage is spent | no | no | no | `frostEscapeProjectionFor` exists `phenology.ts:60-95`; `get_variety_ranking` is Manual-only `observe.ts:1582-1690`; nothing projects the meter |
| Field header: stage, GDD, stand, disease, moisture, Oct 15 deadline | partial | partial | no | Stress chips `crop-plan.ts:71-174`; `gddFraction` `observe-views.ts:2768-2775`; no deadline chip |
| Disease card: the 55% rating, current pressure, spray window | partial | partial | no | Generic pest profiles `PestDeskView` `protocol.ts:986-992`; hybrid resistance is catalog data `varieties.json:5-12` and unread |
| Grain bin page: moisture, heat, mycotoxin, days held | partial | partial | no | Bin strip `crop-plan.ts:400-425`; storage desk `storage-desk.tsx:355-435` |
| Sale gate: 460¢/bu, IP eligibility, moisture discount, refusal codes | partial | partial | no | Grain sale estimate `grain-sale-wizard.tsx:39-82`; identity gates `market-system.ts:1594-1606`; `identityPreserved` observation `observe-views.ts:1266-1305` unread |
| History tab: the hybrid's whole chain including the seed premium | partial | partial | no | Field history and rotation `crop-plan.ts:447-503`; no seed-premium line |
| Guided plant with a hybrid choice and its traits | partial | partial | no | Crop card pre-fills only the crop id `crop-desk.tsx:201-209`; the plant tool accepts `variety` `registry-work-order-planting.ts:723-783`; no picker or traits in `entity-options.ts` |
| Warnings: escape spent, chill or frost, disease, harvest closing, bin moisture | partial | partial | no | Generic alerts and loss lines `crop-plan.ts:365-389`; no hybrid-specific warning |
| Recovery actions: replant full-season, scout, spray, dry, aerate | yes | yes | no | Guided catalog `action-catalog.ts:44-200,574-590` |
| Year-boundary persistence visible | partial | partial | no | Generic finance carryover `finance-desk.tsx:259-263,809-908`; no hybrid or pathogen history |
| Empty state naming the 95RM seed and the premium | no | no | no | Generic crop catalog `crop-desk.tsx:842-862` |
| Reconcile the IP lot and seed premium once | partial | partial | no | Settlement ticket `action-dialog.tsx:264-360`; no premium line |

## Gaps

- There is no hybrid chooser and no comparison. Corn and early corn are two generic cards with a maturity number (`crop-desk.tsx:186-251`); the 195 bu/ac ceiling, 55% disease rating, seed premium and earlier window are never shown together.
- The frost escape is not projected. `frostEscapeProjectionFor` computes the maturity day, frost day, margin and risk (`phenology.ts:60-95`), but no observation field carries it and no screen asks for it.
- The variety id is a free-text hole. The plant tool reads `variety` / `varietyId` (`registry-work-order-planting.ts:723-783`), while `inputForArg` only offers entity pickers for known keys (`action-catalog.ts:1064-1145`) and `entityOptions` has no variety source, so the player either types an id or never sees the choice.
- The catalog disagrees with itself about the hybrid: `varieties.json` lists `corn_early_95rm` as `crop_id: corn`, -8 maturity days and 55% disease resistance (`varieties.json:5-12`), the engine's `VARIETIES` lists it as `cropId: corn_early`, 92 relative maturity and 1,150 GDD (`varieties.ts:43-52`), and the crop catalog says 1,250 GDD (`corn_early.json:7`). The prompt's 95RM / 1,250 GDD story has no single visible source.
- The IP gate is invisible. Identity preservation is enforced at harvest and sale (`harvest.ts:83`; `market-system.ts:1594-1606`), the observation publishes `credentials.identityPreserved` (`observe-views.ts:1266-1305`), and no frontend reads it.
- The 55% disease rating never reaches the pest desk; only generic pest profiles do (`protocol.ts:986-992`).
- There is no Oct 15 harvest deadline chip and no drydown forecast; the deadline exists only as a row in the deadlines tab (`journal-panel.tsx:364-390`).
- The seed premium is invisible in the season ledger and the history tab, so the bet's cost cannot be compared with its payoff.
- The empty state and the glossary do not mention relative maturity, IP, off-type or the hybrid trade-off.

## Proposed UX

- **Entry:** Crops desk -> Plant on a corn field -> Hybrid chooser sheet. It is a comparison, not a new permanent page: two columns, Full-season and Early 95RM, with GDD, yield ceiling, disease rating, seed price, harvest window and a one-line "best when". The full-season hybrid stays the default; choosing early is an explicit press with the premium stated.
- **Frost-escape meter:** on the field header after planting, a meter with days of escape left, computed from the plant date against the Apr 15-May 5 optimum, amber when the hybrid no longer beats full-season corn to frost, and labelled `Estimate`.
- **Field header:** stage, GDD against the hybrid target, stand, disease pressure, moisture and an Oct 15 deadline chip. The ceiling is a labelled cap, never a forecast.
- **Disease card:** the 55% resistance rating, current pressure, and the spray window with the labelled PHI.
- **Bin page:** moisture, heat, mycotoxin risk and days held, with the dry/aerate actions.
- **Sale gate:** 460¢/bu, IP eligibility with the identity gates listed, the moisture discount, and any sample-grade or off-type refusal with a release path.
- **History tab:** a season chain that includes the seed-premium line and the escape spent day.
- **Primary flow:** Hybrid chooser -> plant inside the early optimum -> escape meter drains as the date slips -> amber card names the remaining options -> spray in the disease window -> harvest -> IP sale gate lists the gates -> ticket shows the premium and the deductions separately.

## Data and server needs

- Project variety traits (relative maturity, GDD, disease resistance, seed premium, yield ceiling, harvest window) into the plant context from the crop and variety catalogs (`varieties.json:5-12`; `corn_early.json:2-40`).
- Resolve the `corn_early` / `corn_early_95rm` identity disagreement before the UI promises a 95RM / 1,250 GDD hybrid (`varieties.json:7`; `varieties.ts:43-52`; `corn_early.json:7`).
- Project `frostEscapeProjectionFor` per field (`phenology.ts:60-95`) and the planting-window late tiers (`work-order-planning.ts:304-350`).
- Add a variety entity option and a comparison view sourced from `rankVarietiesCanonical` (`varieties.ts:279-330`) rather than a free-text id.
- Surface `credentials.identityPreserved` and the identity gate result in the sale wizard (`observe-views.ts:1266-1305`; `market-system.ts:1594-1606`).
- Keep IP settlement and contract fallback engine-owned; the UI reconciles the ticket.

## Accessibility

- Keyboard path: Crops desk -> corn field -> Hybrid chooser (radio group) -> Plant -> action -> Review -> Do it.
- The escape meter, disease rating and IP status are icon + text, never colour alone; the meter's amber state is also a word.
- Numbers in bu/ac, GDD, %, ¢/bu and dollars, tabular; the estimate style differs from settled values.
- Reduced motion: the escape countdown and comparison bars settle instantly; sound is opt-in.
- Plain copy for chill, VT, IP and off-type, each explained on first use and in the glossary.

## Player mental model and learnability

- **Prerequisites:** shorter-season crops escape frost but yield less; a lower ceiling and weaker disease rating are real trade-offs.
- **Likely misconception:** "early hybrid means planting date is optional." The escape meter shows a late planting giving the advantage away.
- **First success:** harvesting before the first frost while full-season corn is still green.
- **Teaching order:** hybrid choice -> plant date and escape -> chill and frost -> disease -> harvest window -> IP sale -> year-boundary pressure.
- **Safe practice:** Practice mode with both hybrids side by side under the same weather seed.

## Usability risks

- **The hybrid is treated as strictly better than corn** - prevention: the chooser shows the lower ceiling, the 55% disease rating and the premium; recovery: the comparison card keeps all three visible.
- **The escape is spent without a warning** - prevention: the meter turns amber before the optimum closes; recovery: the field card names the remaining options.
- **The IP refusal looks arbitrary** - prevention: the sale gate lists the identity gates and the release action; recovery: the lot history shows the cause.
- **Trust risk: the 195 ceiling is read as a forecast** - prevention: the ceiling is labelled a cap, not an estimate; recovery: the settled harvest replaces it with a `Settled` stamp.

## Emotional experience and pacing

- **Before:** a gambler's confidence - the premium should pay for itself.
- **During:** attention to the escape meter and the disease card, with a quiet screen around the decision.
- **After:** either vindication or the specific ache of a bet that did not pay.
- **Peak and ending:** the peak is the frost that spares the hybrid while taking the neighbour's corn; the ending is the year-boundary pathogen review. Remove smugness, keep the lesson.

## Juice and feedback moments

- **Escape meter closes** (level 2): the meter slides to amber with the days counting down; reduced motion: static amber meter; sound: none.
- **Frost passes over** (level 3): the field card shows the neighbour frosted and the hybrid standing; reduced motion: static comparison; sound: a soft wind, opt-in.
- **IP lot settles** (level 3): the ticket shows the premium and the deductions separately, ending on the settled values; reduced motion: final ticket; sound: one clean chime, opt-in.

## Open questions

- Should the hybrid comparison be a permanent card or only a planting-time dialog?
- How harsh should the 55% disease rating feel before students stop choosing the hybrid?
- Does the IP premium teach identity preservation better than the refusal does?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The hybrid chooser shows the 195 bu/ac ceiling, the 55% disease rating and the seed premium beside full-season corn.
- [ ] The frost-escape meter shows when the hybrid's advantage is spent.
- [ ] A chill or disease event names the cause and the remaining action.
- [ ] An IP refusal consumes the same identity truth at every outlet and names the release path.
- [ ] The seed premium and the lower ceiling survive the year boundary and are visible.

## Core dependencies (out of scope)

- The hybrid's GDD, disease rating, ceiling and alias targets are catalog and engine truth; the UI displays them.
- The calibrated planting window and frost model are engine calibration.
- IP settlement and contract fallback are engine settlement; the UI reconciles the ticket.
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.

## Progress (2026-12-13)

- **Ledger:** **Partially supported** · status `open` (`gameplay_ux_reports/LEDGER.json`).
- **Area plan:** `_rerun/partials/partial_plan_of_attack-01-consequence-chains.md`.
- **Delivered since the report** (wave run, per the area plan): work-window strip with wrap-around, alert ranking/dedupe/critical floor, HUD deadline pin, herd care-due card.
- **Still open:**
  - There is no hybrid chooser and no comparison. Corn and early corn are two generic cards with a maturity number (`crop-desk.tsx:186-251`); the 195 bu/ac ceiling, 55% disease rating, seed premium and earlier window are never shown together.
  - The frost escape is not projected. `frostEscapeProjectionFor` computes the maturity day, frost day, margin and risk (`phenology.ts:60-95`), but no observation field carries it and no screen asks for it.
  - The variety id is a free-text hole. The plant tool reads `variety` / `varietyId` (`registry-work-order-planting.ts:723-783`), while `inputForArg` only offers entity pickers for known keys (`action-catalog.ts:1064-1145`) and `entityOptions` has no variety source, so the player either types an id or never sees the choice.
  - The catalog disagrees with itself about the hybrid: `varieties.json` lists `corn_early_95rm` as `crop_id: corn`, -8 maturity days and 55% disease resistance (`varieties.json:5-12`), the engine's `VARIETIES` lists it as `cropId: corn_early`, 92 relative maturity and 1,150 GDD (`varieties.ts:43-52`), and the crop catalog says 1,250 GDD (`corn_early.json:7`). The prompt's 95RM / 1,250 GDD story has no single visible source.
  - The IP gate is invisible. Identity preservation is enforced at harvest and sale (`harvest.ts:83`; `market-system.ts:1594-1606`), the observation publishes `credentials.identityPreserved` (`observe-views.ts:1266-1305`), and no frontend reads it.
  - The 55% disease rating never reaches the pest desk; only generic pest profiles do (`protocol.ts:986-992`).
  - There is no Oct 15 harvest deadline chip and no drydown forecast; the deadline exists only as a row in the deadlines tab (`journal-panel.tsx:364-390`).
  - The seed premium is invisible in the season ledger and the history tab, so the bet's cost cannot be compared with its payoff.
  - The empty state and the glossary do not mention relative maturity, IP, off-type or the hybrid trade-off.
- **Verification:** 2026-12-13 wave audit (area plan wave status); not spot-checked in source in this pass.
