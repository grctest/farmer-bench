# Fish pond / aquaculture - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/14-aquaculture-fish-pond-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Animals desk has a real pond card with grow-out progress, survival, oxygen, season window and harvest readiness, but there is no pond on the farm map, no Pond screen or tabs, no weight or price readout, no visible harvest work order or lien, and the fish sale is a generic specialist form rather than a pond flow.

## What the prompt asks for

- A Ponds card on the farmstead map, and a Pond screen with Water, Stock, Feed, Harvest, Sell and History tabs.
- A pond header: pond and field names, acres, days in cycle, estimated fish weight, survival band, water chips, feed reserve, harvest readiness.
- Build honestly: an owned field with enough acres, the capital and structure posting, and capacity known before stocking.
- Stock within the per-acre cap, one time per cycle, with fingerling cost, feed on hand and a confirm dialog.
- Care for the water (feed, aerate, treat, repair) so health and survival respond to the player's choice, not only to Night.
- Survive a 120-day growth window where mortality, health and season act, with the quiet days made meaningful.
- A growth timeline with the current day, expected harvest date, survival band and a weight estimate clearly labelled as an estimate.
- Harvest through a work order with a crew and capacity requirement, then a lot with pounds, grade and identity.
- Sell with the lot list, the lien guard, a provisional-price badge and an itemized ticket.
- Warnings for low oxygen, warm water, low survival, feed out, crew short, maturity not reached and an active lien; every rejection in plain language with the next action.
- An empty state that teaches the first pond, and a second cycle after harvest with NAV and cash reconciled.
- Full keyboard path, icon-plus-word chips, units everywhere, chart alternatives, reduced motion and 8th-grade copy.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Ponds on the farm map | no | n/a | n/a | The map draws field, herd, building and apiary cards only (`farm-board.tsx:481-575`); ponds appear only inside the Animals desk (`animals-desk.tsx:3123-3126`). |
| Pond header with cycle day, survival, water, readiness | partial | partial | partial | `PondCard` shows acres, fingerlings, health, survival, oxygen, disease pressure, structure, ration, grade, season window, days past maturity and a grow-out progress bar (`animals-desk.tsx:1410-1524`). |
| Estimated fish weight | no | no | no | `PondView` has no pounds or weight band (`protocol.ts:2668-2694`), although the engine holds `FISH_LB_PER_FINGERLING` and a growth factor (`animal-enterprises.ts:55-56`, `1323-1335`). |
| Build with capital and capacity | partial | yes | partial | `build_fish_pond` exists in the registry (`crop-animal-expansion.ts:473-510`) with a full-field reservation rule (`animal-enterprises.ts:1123-1145`), but it is only a generic specialist action (`action-catalog.ts:2656-2688`), not a pond entry point. |
| Stock within the per-acre cap | partial | yes | partial | Stock is a catalog action with a pond picker (`action-catalog.ts:1107-1114`; `entity-options.ts:203-205`); `MAX_FINGERLINGS_PER_ACRE = 500` (`animal-enterprises.ts:138`) is not shown on the card or in the dialog copy. |
| Water and feed care | partial | yes | partial | `manage_fish_pond` is offered from the card (`animals-desk.tsx:1398-1400`, `1559-1569`) and covers care, aerate, treat and repair (`crop-animal-expansion.ts:739-790`), but the paid sub-choices and their costs (`animal-enterprises.ts:120-130`) are buried as form inputs. |
| 120-day growth timeline | partial | partial | no | Only a progress element with `growthDays / growthTargetDays` and a days-remaining badge (`animals-desk.tsx:1509-1524`); no week markers, expected harvest date or survival band. |
| Harvest work order, crew and lot | partial | yes | partial | Harvest requires `workOrderId` (`action-catalog.ts:1115-1123`), yet the pond card prefills only `pondId` (`animals-desk.tsx:1379-1387`) and shows no work-order status, crew or lot id. |
| Sell with lien guard and provisional badge | no | partial | no | `sell_fish` is the sole lawful outlet with the lien guard (`crop-animal-expansion.ts:659-697`); it is not in the catalog, the Market desk sells via `sell_product`/`sell_spot` (`market-desk.tsx:673`, `952`), and no fish surface shows the price or lien. |
| Warnings and next enabling action | partial | partial | partial | Oxygen and disease rows carry tones (`animals-desk.tsx:1419-1442`) and the harvest suggestion appears only when ready (`suggestions.ts:304-319`); no warning list for feed out, crew short, maturity or lien. |
| History and restock | no | no | no | The card renders live ponds only (`animals-desk.tsx:1410-1573`); no closed-cycle row, feed cost, pounds or margin exists anywhere. |
| Journal and inbox result | partial | yes | partial | Pond codes are explained (`language.ts:353-358`) and results enter the shared journal; no pond-specific inbox card or entity link exists. |
| Empty state and teaching | partial | n/a | n/a | The quest ladder has a pond objective (`tutorial.ts:160-164`), but the card renders nothing when no pond exists. |

Legend: yes = reachable and complete for the requirement; partial = reachable but missing state, preview or recovery; no = absent from that mode; n/a = the mode does not have that surface.

## Gaps

- **No pond place in the world.** `farm-board.tsx:481-575` lists fields, herds, buildings and apiary; a pond is a structure inside a field record, so the player cannot see it, select it or watch it change on the map.
- **No Pond screen.** `PondCard` (`animals-desk.tsx:1389-1577`) is one card among many in the Animals desk; the requested Water, Stock, Feed, Harvest, Sell and History tabs have no counterpart, and `PondCard` renders nothing at all when `ponds.length === 0`.
- **Ids on a player surface.** The card prints `pond.id` in monospace (`animals-desk.tsx:1505`) and the raw `fieldId` (`1412`), and the pond picker label repeats the id (`entity-options.ts:203-205`).
- **The weight question is unanswerable.** `PondView` (`protocol.ts:2668-2694`) publishes no weight, so the player cannot judge whether to harvest now or wait for grade; the engine's late-harvest mortality estimate is shown (`animals-desk.tsx:1488-1496`) without the pounds it applies to.
- **Price and lien are invisible.** `fishProvisionalPrice()` carries its limitation (`animal-enterprises.ts:80-100`) and `fishLienSaleGuard` checks every fish lot (`crop-animal-expansion.ts:676-685`), but no pond, lot or ticket shows a provisional badge or lien chip.
- **No fish sale path.** `sell_fish` is a specialist form (`crop-animal-expansion.ts:659`), while the visible Sell actions target `sell_product` (`action-catalog.ts:687-692`); a student holding a fish lot has no guided outlet.
- **Harvest is a blind gate.** The action needs a `workOrderId` (`action-catalog.ts:1120`), but the pond card does not show the proposed/active work order, its crew requirement, its queue position or how to create it; `create_fish_harvest_work_order` is another generic specialist tool (`crop-animal-expansion.ts:514-549`).
- **Care is a form, not a decision.** The manage button opens one dialog; aerate ($8), treat ($12) and repair ($4/point) are paid choices (`animal-enterprises.ts:120-128`) with no cost, effect or urgency shown on the card, so the player cannot tell why oxygen or disease pressure moved.
- **Missing water readings vanish.** Temperature and clarity are absent, and a missing oxygen value omits the row entirely (`animals-desk.tsx:1419-1431`) instead of saying "not measured"; delivered water is explicitly unpublished (`1527-1535`).
- **No cycle memory.** Nothing records the stocked count, feed, harvested pounds, grade or revenue of the previous cycle, so the second stocking has no lesson behind it.
- **Words are undefined.** The glossary has stocking density and lien (`glossary.ts:276`, `455`) but no fingerling, survival, harvest order or pond cycle; the Water & Energy desk's "Ponded" row is drainage water (`water-desk.tsx:1786-1903`), a confusing collision with a fish pond.

## Proposed UX

- **Ponds card on the map:** a small water tile beside the apiary card (`farm-board.tsx:567-575`) with pond count, the nearest harvest day and one alert word. It opens the Pond screen; it never becomes a second dashboard.
- **Pond header:** "Pond 1 · River field · 12 ac", "day 84 of 120", a survival band, a weight band labelled `est.`, oxygen with icon and word, feed reserve, and one primary next action. Settled values plain, estimates with a dotted underline.
- **Tabs, progressively disclosed:** Water, Stock, Feed, Harvest, Sell, History; Build lives on the empty state and an "Add pond" link, not as a tab.
- **Water tab:** oxygen, temperature and clarity chips with value, unit and band word; a short trend with a text summary and a table toggle; care actions as rows with cost, effect and a confirm; "not measured" with the last reading date when a probe is missing.
- **Stock tab:** a fingerling stepper bounded by `acres × 500`, live text "4,000 of 6,000 allowed", feed on hand, stocking cost, cash before -> after, and a confirm that says stocking is one time for this cycle.
- **Feed tab:** today's ration (plan, under, over), feed consumed and remaining, cost, and a short-feed warning with a Shop link.
- **Harvest tab:** the maturity gate with the honest low-grade warning, a work-order card (status, crew required and assigned, queue reason, cost), the harvest button, then a lot card with pounds, grade and identity.
- **Sell tab:** fish lots with pounds, grade and a lien chip; a provisional-price badge with its limitation; a quantity input defaulted to the whole lot; a preview ticket (gross, grade multiplier, fees, net) and a settled ticket that names the lot the engine consumed.
- **History tab:** one row per closed cycle - stocked, pounds, grade, feed cost, revenue, margin - with a Restock button that returns to Stock.
- **Empty state:** "No pond yet. Build one on an owned field; a pond reserves the whole field, and fish need water and feed until harvest." One button opens Build with the field picker.
- **Primary flow:** map -> Ponds card -> header alert -> care -> stock/feed -> book and activate harvest -> harvest -> sell -> history -> restock. The header stays visible throughout.

## Data and server needs

- Extend `PondView` (`protocol.ts:2668-2694`) with `estWeightLb` and its band, `feedUsedKg`, `feedRemainingKg`, `fingerlingsPerAcreCap`, `stockingCostCents`, `provisionalPriceCentsPerLb` plus source and limitation, `lien` {active, reason, releaseTool}, `harvestWorkOrder` {id, status, crewRequired, crewAssigned, queuedReason}, `lastLot` {id, lb, grade, settledPriceCentsPerLb} and `cycleHistory` rows.
- Project build eligibility from the field slice plus `fishPondFieldBuildBlock` (`animal-enterprises.ts:317-370`) so Build can name the block before submit rather than after.
- Publish water temperature and clarity only if the engine has them; otherwise carry an explicit unavailable state, never a zero.
- Join the harvest work order from `TurnContext.workOrders` (`protocol.ts:4072`) and the fish lot from inventory by pond identity so the card and the ticket agree.
- Keep `redactSeeds` in force: survival, grade and the provisional price are player-facing, while mortality draws stay sealed.
- `TurnContext.fields` and `inventory` are typed `unknown[]` (`protocol.ts:4181`, `4191`), so pond-field and lot joins currently require UI re-parsing; a typed projection would remove that guesswork.

## Accessibility

- Keyboard path: map -> Ponds card (Enter) -> tablist (arrows/Home/End) -> action -> dialog -> confirm, with focus trapped and restored by the existing `useFocusTrap` pattern (`action-dialog.tsx:132`); Escape closes with a discard guard (`217-224`).
- Never colour-only: oxygen, survival, lien and readiness each carry an icon and a word; the tone rows are a supplement (`animals-desk.tsx:1419-1448`).
- Units everywhere: acres, fingerlings, lb, days in cycle, $/lb, ppm oxygen, litres, with tabular figures for money.
- The growth timeline and water trend need text summaries and table toggles; the progress element already has an aria-label (`animals-desk.tsx:1523`).
- Reduced motion removes water shimmer and count-ups; every number ends on the settled value.
- 8th-grade copy with first-use glossary entries for fingerling, survival, harvest order, provisional price and pond cycle; the drainage "Ponded" word should be distinguished explicitly.

## Player mental model and learnability

- **Prerequisites:** fish need clean water and feed; they grow over days and some die; a pond lives on a field and reserves it; a buyer grades a lot.
- **Likely misconception:** fish grow to a fixed size automatically and the fish price is final. The growth surface must show a weight band labelled estimate, and the sale ticket must repeat the provisional badge.
- **First success:** stocking a pond and watching the first week's survival hold without a Night mortality spike.
- **Teaching order:** build -> stock -> water care -> feed -> read growth -> harvest -> sell -> restock.
- **Safe practice:** practice mode with one small pond; harvest is previewed; a sale is cancellable before confirm.

## Usability risks

- **The weight estimate is read as the harvest weight** - prevention: a band with `est.` and the basis; recovery: the lot card shows actual pounds and grade.
- **The provisional price is read as settled** - prevention: a persistent badge on pond and ticket with the limitation text; recovery: the settled ticket marks which lines are final.
- **The growth window looks idle** - prevention: week labels naming growing, mortality risk and water care; recovery: a care action or a skip-to-next-event control.
- **A sell order is assumed to sell the lot the player picked** - prevention: the ticket names the lot the engine consumed; recovery: History lists lot and quantity for every sale.
- **Trust risk - the harvest work order is booked but never runs** - prevention: the card shows proposed, active or complete with the reason; recovery: create or activate the order, assign crew or reschedule.
- **The Harvest button is disabled with an invisible reason** - prevention: the button names its gate ("Not mature - day 84 of 120", "Crew short - 2 of 4"); recovery: the growth or scheduler card carries the enabling action.
- **A missing oxygen reading reads as safe water** - prevention: "not measured" with the last reading date, never a green 0 or a full bar; recovery: the Water tab offers the probe or care action.

## Emotional experience and pacing

- **Before:** quiet anticipation - a pond is a long promise and the water is a living thing.
- **During:** attentive calm, with a hot week or a low-oxygen morning raising the pulse; the daily check should take under a minute.
- **After:** relief and pride at harvest; a lesson when survival was poor, never a scolding.
- **Peak and ending:** the harvest morning is the peak; the pond close-out is the ending, showing survival, pounds, feed cost and grade. Remove emptiness: every week of the growth window needs a reason to check in.

## Juice and feedback moments

- **Stocking** (level 2): the pond card ripples once and the cycle day starts; reduced motion: a static count; sound: a soft splash, opt-in.
- **Harvest morning** (level 3): the net count settles into pounds and the lot card appears; reduced motion: final numbers; sound: a net and water swell, opt-in.
- **First fish sale** (level 2): the ticket lines settle and the net counts to the final value; reduced motion: the final ticket; sound: a coin settle, opt-in.
- **Low-oxygen warning** (level 2): a calm amber card with the reading and the care action; reduced motion: a static card; sound: one low note, opt-in.

## Open questions

- Is one pond enough for a whole season, or does the cycle need a second pond to keep a year busy?
- How much water chemistry should the player manage - three readings or one "water health" band?
- Should fish be sold only at harvest, or can they be sold live at partial weight?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Building requires an owned, unoccupied field and shows capital and capacity before confirm.
- [ ] Stocking respects the per-acre cap and is one-time per cycle.
- [ ] The growth timeline shows day, survival and a clearly labelled weight estimate.
- [ ] Harvest requires the work order, crew and maturity gate, and mints one lot with an identity.
- [ ] The sale ticket names the lot consumed and marks the provisional price.
- [ ] The lien guard is visible before a sale is attempted.
- [ ] A second cycle can be stocked after harvest and NAV holds both the pond and the lot.
- [ ] No raw tool name, JSON or pond/lot id appears on a player surface; pond, field and lot pickers show human names with acres, cycle day or pounds.
- [ ] Stocking, feed and sale quantities are bounded (per-acre cap, stock on hand, lot pounds), unit-labelled and defaulted; the weight is a labelled band and the price is badged provisional everywhere.
- [ ] The stock, harvest and sale dialogs show current state (cap, maturity, lien) next to the choice and the full deal before commitment.
- [ ] Each action ends in an in-dialog receipt naming the lot consumed, and the Pond screen is reachable at 360 px with no horizontal overflow and axe-clean.
- [ ] A test names the behaviour: the sale ticket names the lot the engine consumed, and harvest is gated on maturity, crew and the work order.

## Core dependencies (out of scope)

- Growth over 120 days, survival, health and grade are engine models (`animal-enterprises.ts:375-430`, `806-1100`); the UI displays their outputs.
- The provisional fish price, product catalog and lien rules are catalog/engine truth (`animal-enterprises.ts:80-100`, `crop-animal-expansion.ts:676-685`); the UI labels provisional values.
- Harvest work-order creation and scheduling are engine rules (`crop-animal-expansion.ts:514-549`); the UI shows queue state and the reason when it cannot run.
- If the engine cannot bind a sale to a specific lot, the ticket shows the engine's actual consumed quantity and an honest note instead of a UI assumption.
