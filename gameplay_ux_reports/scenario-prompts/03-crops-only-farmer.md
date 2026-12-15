# Strictly crops-only farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/03-crops-only-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Crop desk is a deep, honest single-farmer workspace with field stress and risk chips, a rotation verdict, a stone/weed pass planner, harvest readiness with labelled moisture, a bin strip and an estimate-first grain sale wizard, but the "season wizard" is only a two-step field/operation picker, there is no plant -> tend -> harvest -> store -> sell spine, no insurance-deadline step, and the desk is one long stack rather than a hierarchy.

## What the prompt asks for

- Plan the year: fields and crops with rotation, planting window and expected margin before committing.
- Order and stage inputs: seed, fertilizer, lime and protection with delivery dates, cash impact and storage space.
- Work the ground: prepare a seedbed, plant within the window, and see the field change after every pass.
- Tend the crop: scout, treat, fertilize and irrigate from what the field reports, not a checklist.
- Bring it in: harvest with moisture, loss and storage risk visible, then dry or store safely.
- Turn grain into money: haul to an outlet, read a full sale ticket, sell spot or on contract with the seasonal picture in view.
- Learn the shape of a year: a recap showing what each decision cost and earned.
- A crop desk, the farm-board field map, a season wizard (plant -> tend -> harvest -> store -> sell), the grain-sale wizard and the storage bin strip.
- Before/after commitment copy, warnings, a visible deal, and an in-dialog receipt.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Plan the year with rotation, window and margin | partial | partial | no | Field conditions and rotation verdict (`crop-desk.tsx:1796-2031`); planting windows exist in the model (`crop-plan.ts:594-648`) but the season wizard has only Field and Operation steps (`crop-season-wizard.tsx:64-105`); no margin line |
| Order and stage inputs | partial | yes | no | `CropInputsCard` (`crop-desk.tsx:2229-2235`); input deliveries are a context slice (`protocol.ts:4155-4159`); no delivery-date or storage-space view in the desk |
| Work the ground and see the field change | partial | yes | no | Farm-board field card shows crop, stage, acres, risk and sensors (`farm-board.tsx:126-195`); stage bar from `growth-stage.ts` (`farm-board.tsx:103-124`); the desk itself re-reads after refresh, not per pass |
| Tend from what the field reports | partial | partial | partial | Stress chips and risk chips (`crop-desk.tsx:1848-1871`; `crop-plan.ts:71-186`, `201-...`); pest triage wizard (`pest-triage-wizard.tsx`); GDD and soil-temperature chips (`crop-plan.ts:111-130`) |
| Harvest with moisture, loss and storage risk | partial | partial | no | Harvest readiness with moisture gauge, estimate label, safe-storage band and severe gate (`crop-desk.tsx:2054-2146`; `crop-plan.ts:758-895`); loss explanations from alerts (`crop-desk.tsx:2148-2182`; `crop-plan.ts:928-...`); combine booking is the action form, not a preview |
| Sale ticket with every line and estimate marker | partial | partial | no | Two-step wizard: lot then channel (`grain-sale-wizard.tsx:99-286`); `SettlementTicket` estimate plus price ladder (`119-166`); the estimate says grade, dockage and fees settle at the elevator (`152-155`); the wizard closes into the action form (`83-97`) |
| Storage bin strip and lot passport | yes | yes | no | Bin strip (`crop-desk.tsx:2184-2227`; `crop-plan.ts:963-...`); Storage desk (`storage-desk.tsx:550-990`) with lot passport (`168-240`) and structure detail (`373-549`) |
| Seasonal picture at sale | partial | partial | no | Market desk with season position and close sparkline (`market-desk.tsx:331-477`); `storeOrSell` advice (`market-teach.ts:329-...`); no seasonal overlay inside the sale wizard |
| Season recap by field and enterprise | partial | partial | no | Recap dialog with money settled/estimated and decision categories (`season-recap.tsx:105-184`); no per-field or per-enterprise net |
| Empty state and guided entry | yes | n/a | n/a | Desk header with counts (`crop-desk.tsx:1629-1646`); "Guided season" button (`1648-1661`); no dedicated empty field state beyond `No fields reported` |
| Deal visible and in-dialog receipt | yes | yes | partial | Preview and receipt stages in `ActionDialog` (`action-dialog.tsx:86-164`); `PreviewPanel` estimate note in the season wizard (`crop-season-wizard.tsx:81-105`) |

Legend: yes = reachable and complete for the requirement; partial = reachable but missing state, preview or recovery; no = absent from that mode; n/a = the mode does not have that surface.

## Gaps

- The season wizard is not a season: `crop-season-wizard.tsx:64-105` has two steps (Field, Operation) and ends by opening one action form; plant, tend, harvest, store and sell are never staged as a chain.
- The planting window and soil-temperature gate are not a wizard step: `plantingWindows` is modelled (`crop-plan.ts:594-648`) and the field card shows soil temperature (`121-130`), but the wizard's preview never states window position or the gate.
- No insurance deadline anywhere in the crop flow; `enroll-insurance` is only a catalog action (`action-catalog.ts:1357-1363`) and the desk has no deadline card.
- The active field is not stable: `activeField` falls back to `rows[0]` when the stored id disappears (`crop-desk.tsx:1567`), so after a refresh the harvest panel can silently describe a different field than the one the player selected.
- The desk is a single 800-line stack of 14 cards (`crop-desk.tsx:1627-2352`): catalog, guide, rotation, conditions, timeline, planner, stand, nursery, performance, readiness, losses, bins, inputs, records. There is no progressive disclosure between "plan the year" and "inspect a record".
- The sale wizard is a form opener, not a ticket: it builds a prefill and closes (`grain-sale-wizard.tsx:83-97`); the actual settlement receipt is the generic dialog stage (`action-dialog.tsx:883-...`), so the ticket the student reads before confirming and the ticket after settling are different surfaces.
- Rain versus soil water is not reconciled on one surface: the field chip reads the soil-water band (`crop-plan.ts:39-68`) while the weather strip prints precipitation separately (`weather-strip.tsx:37-72`).
- A bin without a moisture reading is simply omitted from the bin strip (`crop-desk.tsx:2209-2212`), which reads as dry rather than unmeasured.
- Rotation is shown three times with different shapes: a per-field line (`crop-desk.tsx:1889-1908`), the selected-field timeline (`1917-2031`) and the history row; the prompt's "one labelled model" is not yet true.
- The season recap has no per-field net, best/worst decision or "what to try next year" line (`season-recap.tsx:143-184`).

## Proposed UX

- **Crop desk header:** one line - planted fields, acres, distinct crops, days to next phase - with a "Plan the year" primary and a "Sell grain" secondary; the catalog, guide and records fold under an "Explore" disclosure so the working cards stay above the fold.
- **Season wizard as a real spine:** five steps - Field, Crop and variety, Seedbed, Plant, Watch - then a persistent "season strip" with Harvest, Store and Sell lighting up as the field reaches each stage. Each step carries a one-line "what this does" hint and a reversible Back.
- **Plant step:** field picker with last crop and rotation verdict; variety picker with maturity; seed rate bounded to the label range with the catalog rate as the default; a window bar (days before/after optimum) and the soil-temperature gate shown as pass or wait; the insurance deadline as one line with Enroll.
- **Field card:** crop and stage, GDD progress, soil water and temperature, stress chips, rotation history strip with the engine verdict, and a single "next enabling action" button.
- **Harvest panel:** readiness, moisture against the dry target with the estimate label, expected shrink and drying cost, storage risk and combine booking in one preview before the pass.
- **Bin strip:** each lot with quantity, moisture, grade, holding days and a risk badge; clicking opens the lot passport (`storage-desk.tsx:168-240`).
- **Sale wizard:** keep the lot and channel steps, then show the same itemized ticket that will settle: base, grade and moisture discounts, fees, net, per outlet, each row tagged estimate or settled, with the seasonal price band in a side rail.
- **Primary flow:** map field card -> Crop desk -> Plan the year -> wizard -> field form with the engine preview -> receipt -> field card updates -> Harvest -> Store -> Sell -> ticket -> receipt.

## Data and server needs

- Expose the planting window position and the soil-temperature gate as preview fields in `PreviewResult.details` (`protocol.ts:4245-4258`) for plant actions, so the wizard can state them before Review.
- Add an insurance-deadline row to `deadlines` (already a context slice, `protocol.ts:4120-4125`) with its crop scope, and read it in the crop desk.
- Publish per-field and per-enterprise net in the season recap projection (`season-recap.ts:1-80`); do not sum it in the UI.
- Return the settled sale lines (base, discounts, fees, net) in the turn result details for `sell_spot`/`sell_direct` so the in-dialog receipt prints the same rows as the estimate.
- Publish `bin moistureWetBasisPct: null` honestly when a lot has no reading, rather than dropping the lot row.
- Keep the rotation verdict in one place (`desks.crop.fieldHistory`) and have every card read that single model.

## Accessibility

- Keyboard path: farm board field card (Enter) -> Crop desk -> wizard -> dialog -> confirm, with focus trapped (`action-dialog.tsx:86-137`) and returned to the field card.
- Never colour-only: stress, risk and premium chips each carry an icon and a word (`crop-plan.ts:71-186`); the rotation verdict prints accepted/rejected as words (`crop-desk.tsx:1895-1900`).
- Units with tabular figures everywhere: bu/ac, %, °C, mm, $/bu; `crop-desk.tsx:90-96` is the formatting point and needs a moisture and money case.
- GDD, moisture and price charts need a text summary and a table toggle; the rotation timeline (`crop-desk.tsx:1934-1980`) is the existing table pattern.
- Reduced motion removes the map pulse and count-ups; numbers are final (`global.css:216-263`).
- 360 px: the wizard is one field per step, the bin strip scrolls inside itself, and the sale ticket wraps its columns (`crop-desk.tsx:2197-2223` is the bin pattern).

## Player mental model and learnability

- **Prerequisites:** plants need soil, water, light and nutrients; a season has a planting window and a harvest window; grain is sold by quality and weight.
- **Likely misconception:** harvest equals money. Moisture, grade, storage losses, basis and fees all move the net; the sale ticket is the correction and must appear early, not at the end.
- **First success:** planting one field and seeing it change stage on the board.
- **Teaching order:** plant -> watch -> scout -> treat -> harvest -> store -> sell, each unlocked after the previous one is understood.
- **Safe practice:** practice mode with a forgiving field; a sale can be previewed and cancelled; nothing irreversible without confirm.

## Usability risks

- **The selected field is stale after a refresh** - prevention: the desk header shows the active field id and crop, and a vanished id prompts a reselect instead of falling back silently (`crop-desk.tsx:1567`); recovery: reselect from the board with a visible highlight.
- **Rain is read as soil water** - prevention: separate rainfall from the moisture profile on the field card; recovery: the 7-day forecast band (`weather-strip.tsx:37-72`).
- **A price is read as net** - prevention: the board shows the base quote with a "before discounts and fees" label; recovery: open the ticket preview (`grain-sale-wizard.tsx:152-166`).
- **A pass is booked on a field that cannot be worked** - prevention: trafficability is shown before the wizard opens; recovery: the refusal names the weather window.
- **The seed-rate field accepts a rate the variety cannot use** - prevention: bounded input with the label range and a catalog default; recovery: an inline message names the allowed band and the cost difference.
- **A bin with no moisture reading reads as dry** - prevention: "not measured" on the bin card, never an omitted row; recovery: sample the lot before storing or selling.

## Emotional experience and pacing

- **Before:** hope and planning energy at the start of the year.
- **During:** steady attention through the growing season, with spikes at weather events, pest pressure and the harvest crunch.
- **After:** exhaustion and pride at harvest; satisfaction at the sale; reflection in the recap.
- **Peak and ending:** the first sale ticket is the peak; the season recap is the ending. Remove helplessness: whenever a loss happens, show the cause and the option that remains.

## Juice and feedback moments

- **Planting pass** (level 2): the field tile fills in the crop's colour and the stage chip appears; reduced motion: colour and chip only; sound: a soft engine pass, opt-in.
- **Frost warning** (level 2): a calm amber card with the affected field and the action; reduced motion: static card; sound: one low note, opt-in.
- **Harvest completion** (level 3, milestone): the bin gauge fills to the settled bushels and the field turns to stubble; reduced motion: final numbers; sound: a short combine wind-down, opt-in.
- **First sale ticket** (level 3, milestone): the net counts to its final value line by line, then settles; reduced motion: final ticket; sound: a coin settle, opt-in. Levels follow `juice.ts:8-12`.

## Open questions

- How many fields and crops can a student hold in working memory before the desk should switch to a portfolio view?
- Should the planting window be a hard gate or a warned soft gate?
- Is the sale ticket the best teaching surface for discounts, or should the field card forecast them earlier?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Planting shows the window position, soil-temp gate and insurance deadline before committing.
- [ ] A yield loss has a named cause, a magnitude and a suggested response.
- [ ] Harvest previews moisture, shrink, drying cost and storage risk.
- [ ] A badly stored lot visibly loses value and the bin card explains why.
- [ ] The sale ticket itemizes every adjustment with estimate-versus-settled markers.
- [ ] A flowering spray near hives shows the hazard before confirmation.
- [ ] No raw tool name, JSON or id appears on the crop desk; field, lot and outlet choices are pickers labelled with crop, stage and buyer.
- [ ] Every number (seed rate, fertilizer rate, mm irrigated, moisture, bushels, $/bu) is bounded, unit-labelled and defaulted where safe; a missing reading says "not measured" rather than zero.
- [ ] The sale wizard shows the net and each adjustment before confirm, and every pass or sale ends in an in-dialog receipt.
- [ ] With the sale wizard open: axe is clean for serious/critical violations, the keyboard path reaches every field, and 360 px has no horizontal overflow.
- [ ] A test names the story: a spray inside the PHI is refused with the interval, and a sale with a moisture discount itemizes that discount.

## Core dependencies (out of scope)

- Physiological yield, weather generation, disease pressure and nutrient-uptake curves are engine models; the UI displays their results.
- GDD accumulation, frost dates and hybrid trait values are catalog/engine truth.
- Moisture shrink, drying physics, grade discounts and elevator settlement are engine authority.
