# Pumpkin - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/consequences/crops/09-pumpkin.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Crop guide already carries pumpkin's cool-holding band, harvest window and outlets, and the Storage desk explains 10 °C chilling on a produce lot, but nothing on the field page shows fruit set, frost outlook or the Oct 1-20 hand-pick deadline, there is no buyer contract gate or fallback factor, and the engine's pumpkin chilling, frost and bruise shares never reach a ticket.

<!-- test-run-evidence:start -->
## Test run evidence

> 2026-12-16 · `ux_playwright/specs/consequences/crops/09-pumpkin.e2e.ts` · 12 expected · 0 unexpected · 0 flaky · 216 s · seed per test, Guided Farm, slot 1

| Test | Outcome | Evidence |
|---|---|---|
| the Guided Farm reads as plain language, with no JSON or tool names | verified | passed end to end; probe annotation: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS |
| an expensive or irreversible action shows a preview before it is confirmed | verified | passed end to end |
| a turn result is visible in the farm journal and can be inspected | verified | passed end to end |
| The hand-pick card shows the Oct 1-20 window, the crew and the frost deadline | gap holds | gap: Gate 6 (Partially functional) - there is no hand-pick work card: no crew, no frost deadline and no pumpkin-specific harvest-deadline alert for the Oct 1-20 hand-pick, even though hand labour (3 crew, 8 h/ac, 12,000c/ac) really binds capacity and cash [assertion: Error: expect(locator).toBeVisible() failed] |
| Holding temperature and the 10 °C chilling floor are visible at all times | gap holds | gap: Gate 6 (Partially functional) - the floor is catalog text only: no stored lot publishes its holding temperature or a live chilling knock, there is no cooler board, and no holding-temperature alert names a re-cool tool. [assertion: Error: expect(locator).toBeVisible() failed] |
| Bruised, immature, chilled and over-held lots earn less at every outlet | gap holds | gap: P1 - no lot-level grade or discount readout exists for bruised, immature, chilled or over-held pumpkins at any outlet; a failed specialty settlement applies a per-bushel discount to a per-pound lot and zeroes it [assertion: Error: expect(locator).toBeVisible() failed] |
| A refused lot shows the fallback price and cannot be relabelled into a premium | gap holds | gap: P2 - there is no pumpkin sale gate, so a refusal cannot show a fallback price or a relabel guard, and the 0.8 harvest fallback contradicts the contract-strict gate and persists after contracting [assertion: Error: expect(locator).toBeVisible() failed] |
| Any holding-life value the engine does not produce is shown as unavailable, not invented | gap holds | gap: no holding-life readout exists at all, so there is no per-value unavailable state on a holding store page; the catalog 7-14 day holding life is a note without a live clock [assertion: Error: expect(locator).toBeVisible() failed] |
| Crew size is a bounded stepper with a default, a cost preview and the frost deadline… | gap holds | gap: no hand-pick crew control exists, let alone a bounded stepper with a cost preview and the frost deadline beside it [assertion: Error: expect(locator).toBeVisible() failed] |
| The holding temperature control is bounded at the 10 °C floor and carries the safe band… | gap holds | gap: there is no holding temperature control; the 10-13 °C safe band is catalog copy, not a labelled, bounded input [assertion: Error: expect(locator).toBeVisible() failed] |
| A buyer that cannot take the lot is disabled with its gate reason in text, and a… | gap holds | gap: P3 - the outlet list is informational text only: there is no buyer picker with a disabled outlet, its reason, or a fallback, and a signed specialty contract does not satisfy the harvest buyer-contract check [assertion: Error: expect(locator).toBeVisible() failed] |
| The hold and sale dialogs are 360 px overflow-free and axe serious/critical clean | gap holds | gap: P1/P2 - there is no hold dialog and no pumpkin sale dialog to open on the Crops desk. [assertion: Error: expect(locator).toBeVisible() failed] |

- **New truth** - Probe annotation on `the Guided Farm reads as plain language, with no JSON or tool names`: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS

<!-- test-run-evidence:end -->

## What the prompt asks for

- Baseline: pumpkin field id, stand stage and GDD, soil temperature, pollination contract, queued hand-pick work, holding lots and opening NAV.
- Trigger in the player's words: late or early planting, frost exposure, a skipped hand-pick, warm or chilled holding, or a buyer rejection, each with the public action that reaches it.
- Immediate damage: the first persisted stand, fruit-quality, inventory, work-order or liability change.
- Delayed degradation with bounds and integer settlement: GDD shortfall, fruit-set loss, frost and chilling injury, rot and holding-life decay.
- Spread: bloom spray reaching hives and neighbours, rot reaching other lots in shared holding, a rejected lot reaching labour, buyers and cash.
- Persistence across the next tick, phase and crop-year: failed stand, field history, pathogen pressure, over-held inventory and receivables.
- Observation before irreversible loss: frost, pollination deficit, the harvest deadline, holding temperature and the enabling recovery.
- Recovery priced once: replant, frost salvage, re-pick, sort, cool-hold correction and feed or compost diversion, with residual damage kept.
- Refusal and valuation: produce grade traced through `settledLotPriceCents` to the ticket for bruised, immature, chilled and over-held lots, including contract fallback.
- Settlement: inventory removal, cash, receivables, liabilities and NAV reconciled exactly once.

## Current UX support

Legend: yes = a dedicated surface exists today; partial = reachable through a generic form, record dump or single-value gauge; no = nothing in the dashboard reads it.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Field header: id, stage/GDD, soil temp, pollination, queued pick, holding lots, NAV | partial | partial | no | Stress chips `crop-plan.ts:71-174`; pollination chip `crop-plan.ts:266-287`; holding lots `crop-desk.tsx:354-379`; queued picks only in the generic Work Orders desk `work-orders-desk.tsx:110-120`; NAV only in Finance `finance-desk.tsx:984` |
| Hand-pick card: crew, acres left, labour cost, frost deadline | no | partial | no | No curated hand-pick action (`action-catalog.ts` has no harvest-produce entry); crew work orders are generic; the harvest window is projected `observation.ts:4892` and shown only for produce in the Crop guide `crop-desk.tsx:297-346` |
| Holding store: temperature, days held, rot, chilling risk, honest holding life | partial | yes | no | Produce card `crop-desk.tsx:283-382`; passport chill flag `lot-quality.ts:458-480`; produce advice `lot-quality.ts:978-1019`; `hold_produce` exists as a tool `storage.ts:3124` but not in the curated catalog; holding-life clock is a catalog note only |
| Buyer contract card and sale gate: outlets, grade gates, fallback factor | partial | partial | no | Outlets are names only `crop-desk.tsx:347-353`; generic gate `sale-estimate.ts:188-299`; buyer comparison `market-depth.tsx:255-449`; the fresh-market programme is engine truth `specialty-contracts.ts:890-915` |
| Produce grade and valuation: bruised, immature, chilled, over-held -> ticket | partial | partial | no | Grade and discount on the lot `market-depth.tsx:220-253`; chill/frost/bruise shares are engine-side `crop-quality.ts:781-840`, `crop-quality.ts:890-905`, `crop-quality.ts:1110-1123`; `cropQualityOutlook` is projected `observe-views.ts:1304-1350` but dropped by the wire whitelist `observation.ts:329-360` |
| Warnings: frost, skipped pick, warm hold, below 10 °C, rejection, rot spread | partial | partial | no | Chill band on the produce card `crop-desk.tsx:330-340`; bin heating badge `crop-desk.tsx:2214-2219`; no frost-before-pick, skipping, rejection or rot-spread warning |
| Recovery: replant, salvage, re-pick, sort, cool-hold correction, divert | partial | yes | no | Generic quick actions `crop-desk.tsx:2327-2350`; `collect_waste` dispose `action-catalog.ts:822-826`; no sort, salvage or cool-hold verbs in the catalog |
| Persistence and history: field and lot chain, year boundary | partial | partial | no | Rotation timeline `crop-desk.tsx:1917-2031`; holding days on the lot `lot-quality.ts:487-497`; no pathogen pressure or receivables carry line |
| Estimates labelled, settled values stamped | partial | partial | no | `MetricGauge` estimate tag `game-ui.tsx:136-196`; ProduceGuideCard repeats catalog values without an estimate/settled distinction `crop-desk.tsx:330-340` |
| Settlement: inventory, cash, receivables, liabilities, NAV once | partial | partial | partial | Settlement board `market-depth.tsx:468-618`; receipts in the action dialog `action-dialog.tsx:883-999`; NAV is a separate Finance view |

## Gaps

- There is no pumpkin field page. Fruit set, frost exposure and the picking deadline live nowhere: the field card shows stage, soil temperature and GDD chips (`crop-plan.ts:71-174`), while the Oct 1-20 window is buried inside the Crop guide card and only rendered for produce (`crop-desk.tsx:297-346`).
- The hand-pick crew never gets a card. Crew size, acres left, cost per day and days to finish are generic work-order fields in the Work Orders desk (`work-orders-desk.tsx:110-120`), with no frost deadline beside them.
- The engine prices pumpkin chilling, frost fruit injury and hand-pick versus digger bruising (`crop-quality.ts:781-840`, `crop-quality.ts:890-905`, `crop-quality.ts:1110-1123`), but the saleable-lot projection that carries `cropQualityOutlook` (`observe-views.ts:1304-1350`) is cut by the Elysia whitelist (`observation.ts:329-360`), so a chilled lot reaches the player as a plain grade.
- The cool-holding band shown for every produce lot is hard-coded from pumpkin's catalog profile (`lot-quality.ts:581-591`). That is correct for pumpkin today and a silent lie for any produce crop with a different band, and no screen says the band came from pumpkin.
- There is no buyer contract card. The outlets are an unlabelled name list (`crop-desk.tsx:347-353`); the contract programme, its grade certificate and its fallback are invisible until settlement.
- The sale gate checks moisture, PHI, traceability and sample grade (`sale-estimate.ts:188-299`) but has no bruise, chill-injury, immaturity or over-held block, and no fallback outlet row.
- `saleFamily` classifies any lot in `lb` as livestock (`grain-sale-wizard.tsx:20-36`), so a pumpkin lot opens the wizard titled "Sell livestock".
- The holding store shows temperature only when the lot carries one (`crop-desk.tsx:365-376`); a missing reading renders as blank, not "unavailable", and the holding-life clock is never shown as unavailable.

## Proposed UX

- **Entry:** Crops desk -> Pumpkin group -> field card -> a pumpkin panel with three stacked cards: Field, Pick, Hold. The Produce card keeps its place in the Crop guide but stops being the only pumpkin surface.
- **Field card:** stage, GDD percent, soil temperature, fruit set as a band with its source, frost outlook for the next 14 nights ("2 frost nights below -1 °C, estimate"), and the Oct 1-20 window drawn with `WorkWindowStrip` (`work-window-strip.tsx:14-70`) instead of a buried date pair.
- **Pollination card:** contract status, hives/contract id, fruit-set effect, and a bloom-spray conflict line that names the hives at risk. Reuse the existing pollination chip source (`crop-plan.ts:266-287`) and add the contract fields the engine already publishes.
- **Pick card:** acres left, a bounded crew stepper defaulted from acres left and capped by available crew, cost/day x days to finish, cash before -> after, and the frost deadline in the same block. A skipped pick is a warning row with "Pick now" and an estimated loss per day.
- **Hold card:** each lot with temperature against the 10-13 °C band and 70-75% RH, days held against the holding window, rot and chilling risk, and a "Correct holding" action that records temperature and humidity (the `hold_produce` inputs at `storage.ts:3124`). Below 10 °C the card reads "chilling injury: the injury already done stays" in danger tone.
- **Sale gate:** one row per outlet with its grade gate in text while disabled ("processor - needs US No. 1"), its price, and the fallback factor on the fallback row; the ticket then shows the applied price.
- **Primary flow:** plant in the window -> set pollination -> hand-pick before frost -> cool-hold in band -> sell to the processor or fall back -> reconcile the ticket.
- **Empty state:** "No pumpkin field yet. Plant from the Crops desk; hand-pick starts Oct 1."

## Data and server needs

- Add `cropQualityOutlook` (or its pumpkin members: chill share, holding window, grade decision) to `SALEABLE_LOT_KEYS` (`observation.ts:329-360`) and to `SaleableLotView` (`protocol.ts:1060-1092`).
- Project the pumpkin field read: fruit set, frost-night count, picking-window state and the harvest deadline from `harvestExplainView` (`observe-views.ts:2995-3060`) and the catalog window (`observation.ts:4873-4940`).
- Publish a hand-pick work card from work orders: crew, acres left, rate, days to finish, and the frost deadline as one projection rather than three desk lookups.
- Add `hold_produce` and `store_root_crop` to the curated catalog (`action-catalog.ts`) with bounded temperature, humidity and days inputs so the Guided Farm can correct holding without the Manual tool browser.
- Project the buyer/outlet gate and fallback factor from the market channels and specialty programme terms (`specialty-contracts.ts:890-915`).
- Keep `sugarContentPct`-style hidden values honest: any holding-life clock the engine does not produce must be sent as absent, never as a UI countdown.
- Fix `saleFamily` to read product and crop before unit (`grain-sale-wizard.tsx:20-36`).

## Accessibility

- Keyboard path: Crops desk -> pumpkin field -> Pick -> Confirm; every card is reachable in that order and Escape returns focus to the field card.
- Frost, chilling, rot and contract status are icon plus text, never colour alone.
- Numbers in GDD, °C, %, lb and dollars, tabular, with the safe band written beside the temperature.
- The temperature control's accessible name carries unit and band ("Holding temperature, degrees Celsius, safe band 10 to 13").
- At 360 px the field, pick and hold cards stack with no horizontal overflow; the crew stepper and temperature input are 44 px targets.
- Reduced motion freezes the vine and fruit animation; sound is opt-in; axe is serious/critical clean in the hold and sale dialogs.

## Player mental model and learnability

- **Prerequisites:** pumpkins depend on pollinators, on hand labour, and on a cool-but-not-cold store; buyers grade the fruit.
- **Likely misconception:** "cold storage is always safer." The hold card must show the 10 °C floor as clearly as the warm-rot risk.
- **First success:** a full pick crew clearing the field with a good grade before the first frost.
- **Teaching order:** plant window -> pollination -> pick deadline -> bruise handling -> holding temperature -> buyer gate -> fallback.
- **Safe practice:** Practice mode with a warm hold and a chilled hold side by side, and a buyer who refuses without ending the run.

## Usability risks

- **Pumpkins are treated like grain** - prevention: the panel uses produce language, holding temperature and bruise grades instead of moisture and bins; recovery: the lot page explains the produce rules.
- **The holding temperature is invisible** - prevention: the hold card pins temperature and band for every lot, with "unavailable" when missing; recovery: the chill or rot line names the cause.
- **A rejected lot is expected to sell elsewhere at the same price** - prevention: the gate shows the fallback factor per outlet; recovery: the ticket shows the applied price.
- **A missing holding clock is filled in by the UI** - prevention: unavailable stays unavailable, with the catalog range as a note; recovery: the gap is recorded as an open question.
- **The crew stepper overshoots available crew** - prevention: the cap is the engine's available crew and the preview names the shortfall; recovery: the work order reports the unpicked acres.
- **A chilled lot is read as merely low grade** - prevention: the lot row says "chilled" with the engine share; recovery: the ticket itemises the discount.

## Emotional experience and pacing

- **Before:** harvest-festival warmth - this is the fun crop.
- **During:** physical urgency as the crew races the frost, then the careful work of sorting and cooling.
- **After:** pride at a packed truck, or a sober moment when a load is refused.
- **Peak and ending:** the peak is the loaded truck leaving the field; the ending is the buyer's ticket. Remove cutesiness, keep the harvest weight.

## Juice and feedback moments

- **Hand-pick sweep** (level 2): picked rows empty behind the crew and the lot counter fills to the settled value; reduced motion: final count; sound: soft field chatter, opt-in.
- **Frost warning** (level 2): an amber frost card enters once with the salvage action; reduced motion: static card; sound: one low note, opt-in.
- **Buyer accepts** (level 3): the contract stamp lands on the ticket; reduced motion: final stamp; sound: one warm chime, opt-in.

## Open questions

- Does the catalog's 7-14 day holding life have a live engine consumer, or is it only a label?
- Is the chilling threshold better taught by a penalty or by a pre-pick warning?
- Should CSA shares be one buyer or many small settlements?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The pick card shows the Oct 1-20 window, the crew and the frost deadline.
- [ ] Holding temperature and the 10 °C chilling floor are visible for every held lot, or "unavailable" with a reason.
- [ ] Bruised, immature, chilled and over-held lots earn less at every outlet.
- [ ] A refused lot shows the fallback price and cannot be relabelled into a premium.
- [ ] Any holding-life value the engine does not produce is shown as unavailable, not invented.
- [ ] Crew size is a bounded stepper with a default, a cost preview and the frost deadline beside it.
- [ ] A buyer that cannot take the lot is disabled with its gate reason in text, and a fallback is selectable.
- [ ] The pumpkin lot is titled by crop and product, never "Sell livestock".
- [ ] The hold and sale dialogs are 360 px overflow-free and axe serious/critical clean.

## Core dependencies (out of scope)

- Fruit-set, frost injury and produce-grade models are engine calibration.
- Contract gates, fallback factors and specialty prices are catalog and engine truth.
- Settlement, receivables and NAV are engine settlement; the UI reconciles the ticket.
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.
