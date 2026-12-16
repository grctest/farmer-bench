# Chicken farmer (layers / broilers) - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/01-chicken-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - a student can buy a flock, care for it, collect eggs, treat, sell and run incubate/place/light/molt/retire, and the herd page gives poultry its own Eggs and Lifecycle tabs, but the farmstead card is still a generic herd chip, the egg surface is engine counters with no lots, grade, range premium or price, and the engine's poultry next-action list never reaches the screen.

<!-- test-run-evidence:start -->
## Test run evidence

> 2026-12-16 · `ux_playwright/specs/scenario-prompts/01-chicken-farmer.e2e.ts` · 11 expected · 4 unexpected · 0 flaky · 181 s · seed per test, Guided Farm, slot 1

| Test | Outcome | Evidence |
|---|---|---|
| the Guided Farm reads as plain language, with no JSON or tool names | UNEXPECTED FAIL | Error: expect(locator).toBeVisible() failed · Locator: getByRole('dialog') · Expected: visible · Timeout: 20000ms (artifact: ux_playwright/.campaign/artifacts/chunk-001/scenario-prompts-01-chicke-a16a5--with-no-JSON-or-tool-names/test-failed-1.png, ux_playwright/.campaign/artifacts/chunk-001/scenario-prompts-01-chicke-a16a5--with-no-JSON-or-tool-names/error-context.md) |
| an expensive or irreversible action shows a preview before it is confirmed | verified | passed end to end |
| a turn result is visible in the farm journal and can be inspected | verified | passed end to end |
| No raw tool name, JSON or id appears on the flock surface; housing, treatment and buyer… | gap holds | gap: the flock surface still shows engine vocabulary - the herd page header prints the herd id in monospace, and housing, treatment and buyer are generic form fields rather than pickers labelled with hen counts, product names and outlet names [assertion: Error: the tool name "husbandry_task" must not appear] |
| With the Sell dialog open: axe has no serious or critical violations, the dialog is… | gap holds | gap: there is no Sell dialog on the herd screen - the Sell tab is a sale-gate banner plus a cull quote inside the office dialog, and the gate has no keyboard-complete confirm of its own [assertion: Error: no serious or critical axe violations] |
| Treatment withdrawal blocks Sell and states the days remaining | verified | passed end to end |
| Range premium and the confinement alternative are shown before housing is chosen | gap holds | gap: no housing-choice surface compares coop versus coop + range - housing is one form option and the species housing text is a shop line, so no egg-premium delta is shown before housing [assertion: Error: expect(locator).toBeVisible() failed] |
| Stale bedding is visible with days elapsed and an enabling action before health falls | gap holds | gap: bedding is one alert word and a herd-risk suggestion - there is no days-since-change readout and no refresh preview with cost and labour [assertion: Error: expect(locator).toBeVisible() failed] |
| A heat warning appears before mortality rises, with an action the player can take | gap holds | gap: no heat-stress card exists on the HUD, flock page or journal - alerts are flat text and mortality appears only after the day settles [assertion: Error: expect(locator).toBeVisible() failed] |
| The lifecycle timeline shows current stage, next stage and days remaining | UNEXPECTED FAIL | Error: a poultry herd is published · expect(received).toBeGreaterThan(expected) · Expected: > 0 · Received: 0 (artifact: ux_playwright/.campaign/artifacts/chunk-001/scenario-prompts-01-chicke-8383f-t-stage-and-days-remaining-/test-failed-1.png, ux_playwright/.campaign/artifacts/chunk-001/scenario-prompts-01-chicke-8383f-t-stage-and-days-remaining-/error-context.md) |
| Manure is visible in holdings and can be applied or sold | UNEXPECTED PASS | the known gap now passes - the test.fail marker is stale |
| Eggs show today's settled count separately from tomorrow's estimate | gap holds | gap: the egg surface is one unit count - there is no "collected today (settled)" versus "tomorrow (estimate)" split, and no egg lots, grade or price; F-CHK-04 reports a lay multiplier without the clock and F-CHK-05 names the wrong egg sale tool [assertion: Error: expect(locator).toBeVisible() failed] |
| Every numeric input (head count, egg count, kg feed, treatment days) is bounded,… | UNEXPECTED PASS | the known gap now passes - the test.fail marker is stale |
| The Sell dialog shows the deal - dozens, grade, premium, price, fees and cash after -… | gap holds | gap: there is no Sell dialog with a deal block - the desk only reports the gate, and eggs are sold through the generic sell_product action which cannot tell range eggs from confined eggs; F-CHK-05 names the wrong enabling tool for egg sales [assertion: Error: expect(locator).toBeVisible() failed] |
| A test names the withdrawal block: a sale under an active treatment is refused with… | gap holds | gap: the opening flock has no active treatment, so the block and its days remaining are never demonstrated, and no surface names the treating product that caused a withdrawal [assertion: Error: expect(locator).toBeVisible() failed] |

- **New truth** - `the Guided Farm reads as plain language, with no JSON or tool names` fails before its gap marker: Error: expect(locator).toBeVisible() failed · Locator: getByRole('dialog') · Expected: visible · Timeout: 20000ms.
- **New truth** - `The lifecycle timeline shows current stage, next stage and days remaining` fails before its gap marker: Error: a poultry herd is published · expect(received).toBeGreaterThan(expected) · Expected: > 0 · Received: 0.
- **New truth** - `Manure is visible in holdings and can be applied or sold` was marked as a known gap but now passes; re-verify the surface and remove the marker.
- **New truth** - `Every numeric input (head count, egg count, kg feed, treatment days) is bounded,…` was marked as a known gap but now passes; re-verify the surface and remove the marker.



### Notes

- The opening shared check lost its click on Start farming because the island had not hydrated yet; `startFarm` now waits for hydration (`support/flows.ts`).
- Two `test.fail` markers passed (`Manure is visible...`, `Every numeric input...`), so those gaps may already be fixed and the markers need re-checking.
- `manage_poultry status` published no herd for the opening flock, which failed the lifecycle test before its gap marker.
<!-- test-run-evidence:end -->

## What the prompt asks for

- Buy a starter flock at a published per-head price, choose coop or coop + range, and see the range egg premium before committing.
- A Poultry card on the farmstead map and a Flock screen with Home, Feed, Health, Eggs, Lifecycle, Sell and History.
- A flock header with hen count, age, condition/health, eggs per hen per day, range premium, bedding and withdrawal chips.
- Housing capacity, siting badges (predation, contamination, overcrowding), bedding age and a refresh action.
- Ration and water adequacy plus a transition-penalty preview before a ration switch.
- Egg collection into inventory with dozens, grade, range premium and price, then a readable sell-lot ticket.
- Vet/treatment with a withdrawal countdown that visibly blocks sale.
- Incubator eggs (21 days), place chicks, force molt, cull or retire with an honest quote.
- Manure visible in holdings and applicable to a field.
- Warnings before harm (heat, stale bedding, withdrawal, near capacity, HPAI/control zone) and a persistent depopulation card.
- Every result and rejection in the journal/inbox in plain language with the next valid action.
- Chores as assignable work orders, and an egg-collector machine that never hides manual collection.
- An AI cockpit flock view with calls, state deltas and rejected-call codes.
- A tutorial chain, full keyboard path, non-colour status, units, chart alternatives and reduced motion.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Buy a starter flock with housing choice | partial | yes | partial | Animals tab lists each species with price/head, housing and products (`shop-dialog.tsx:159-219`); the purchase form prefills species and starter head (`shop-dialog.tsx:205-213`); confined/range is a form option (`action-fields.ts:586-593`, `814-817`) |
| Poultry card with eggs, age, bedding, premium | partial | no | no | One generic herd card for every species (`farm-board.tsx:205-291`); `HerdTile` has no egg, age or premium field (`view-model.ts:73-91`, `221-298`); only the apiary gets an enterprise tile (`farm-board.tsx:360-404`) |
| Flock screen with the seven tabs | yes | partial | no | Poultry module `['home','feed','eggs','health','lifecycle','sell','history']` (`herd-plan.ts:1045-1054`); herd page renders them (`animals-desk.tsx:1780-2033`) with an arrow/Home/End tablist (`1853-1871`) |
| Header with egg rate, premium, bedding, withdrawal | partial | partial | no | `SpeciesHeader` (`animals-desk.tsx:678-702`) shows eggs ready, laying head, lay multiplier, photoperiod, days to molt (`herd-plan.ts:1818-1852`); eggs/hen/day is declared not published (`animals-desk.tsx:928-931`); no premium or bedding chip |
| Housing capacity and siting badges | partial | partial | no | Capacity gauge per housing (`animals-desk.tsx:1938-1951`) and a housing line in `herdSections` (`herd-plan.ts:317-333`); no predation/contamination/overcrowding badge set |
| Bedding age and refresh | partial | partial | no | Bedding is one alert word (`farm-board.tsx:197-203`) and a herd-risk suggestion (`suggestions.ts:227-263`); refresh is `husbandry-bedding` (`action-catalog.ts:622-628`); no days-since-change readout |
| Ration/water adequacy and switch penalty | partial | partial | partial | `RationCard` (`animals-desk.tsx:464-565`) and `ReserveMeters` (`424-463`); engine-vs-estimate labels (`herd-plan.ts:497-546`); switch penalty is typed (`protocol.ts:3167-3174`); no adequacy meter |
| Collect eggs with dozens, grade, premium, price | partial | partial | partial | `collect` (`action-catalog.ts:418-425`); `EggPanel` (`animals-desk.tsx:877-934`) shows only eggs ready, laying head and multiplier; no dozen conversion, grade, premium or price |
| Treat/vet with withdrawal blocking sale | partial | partial | partial | `treat` (`action-catalog.ts:408-414`); `TreatmentClockList` (`animals-desk.tsx:862-875`); `SaleGateBanner` on the sell tab (`2008-2021`); `saleGate` (`herd-plan.ts:853-920`) |
| Lifecycle: incubate, place, light, molt, retire | yes | yes | partial | Poultry verbs (`action-catalog.ts:927-997`); `LifecyclePanel` (`animals-desk.tsx:936-976`); `poultryBatchTimeline` (`herd-plan.ts:1747-1811`); the AI log groups calls by domain, not flock |
| Manure visible and usable | partial | yes | no | Manure desk (`office-dialog.tsx:252-282`), `manure-desk.tsx:1150-1520`; holdings live in the Play screen inventory, not beside the flock |
| Warnings and a persistent depopulation card | partial | partial | no | `AlertBlock` (`animals-desk.tsx:1723-1743`); map alert words (`farm-board.tsx:197-203`); no control-zone or depopulation card anywhere |
| Chores as work orders and an egg machine | partial | partial | no | `SpeciesChores` (`animals-desk.tsx:1579-1655`); `WorkOrdersDesk` (`work-orders-desk.tsx:226-498`); no poultry machine card |
| Results link back to the flock | yes | partial | no | `InboxTab` renders `entityRefs` links (`journal-panel.tsx:368-464`); `InboxEntryView.entityRefs` (`protocol.ts:3213-3227`) |
| AI flock view | no | no | no | The AI screen is a raw call log; `decision-trace-panel.tsx` groups by round and domain, never by flock |
| Tutorial and onboarding | partial | n/a | n/a | Generic objectives (`tutorial.ts:97-173`) with one chore objective (`131-137`); one welcome card (`onboarding.ts:11-20`) |
| Keyboard, units, non-colour, reduced motion | partial | partial | n/a | Tab path (`animals-desk.tsx:1853-1871`); badges carry words; reduced motion is global (`global.css:216-263`) |

Legend: yes = reachable and complete for the requirement; partial = reachable but missing state, preview or recovery; no = absent from that mode; n/a = the mode does not have that surface.

## Gaps

- `farm-board.tsx:205-291` gives every herd the same chip; the poultry identity is only the species word (`farm-board.tsx:266`), and eggs ready, flock age, bedding days and premium are discarded even though the herd detail publishes them (`protocol.ts:3381-3399`).
- `HerdView.eggLay/flock/milk/milkHold` stay typed `unknown` (`protocol.ts:3449-3452`) while `HerdDetailView` types the same shapes (`3339-3412`), so the desk re-parses what the server already shaped.
- `poultryNextActions` is projected (`protocol.ts:3476-3482`, `4183`; `observation.ts:4996-4998`, `5144`) but no `src/_astro` file reads it, so the engine's next-step chips never appear.
- `EggPanel` (`animals-desk.tsx:877-934`) stops at engine counters: no egg lot, grade, range premium or price, and the only sale path is the generic `sell_product` (`action-catalog.ts:688-692`), which cannot distinguish range eggs from confined eggs.
- The incubator has no 21-day countdown card: `poultryBatchTimeline` derives days only from hatch/molt ordinals (`herd-plan.ts:1770-1799`), and "set incubator eggs" is a bare egg-count form (`action-catalog.ts:937-946`).
- No range-premium preview exists at housing time: housing is a form option (`action-fields.ts:586-593`) and the shop card prints the species' housing text (`shop-dialog.tsx:176-187`).
- `suggestions.ts:147-157` collapses every herd to "Feed a herd"; there is no eggs-ready, molt-due or bedding-stale suggestion tied to the flock.
- `glossary.ts:338-345` defines Molt but not incubation, hatch, brooding or HPAI, all words the Lifecycle tab uses (`animals-desk.tsx:950-951`, `961-967`).
- The apiary earns a map tile (`farm-board.tsx:360-404`) but a poultry enterprise does not.
- The season recap (`season-recap.tsx:51-208`) reports money, score and decision categories, but nothing flock-shaped: no eggs, no best laying day, no cull proceeds.

## Proposed UX

- **Poultry card:** one HEN-styled tile beside the Apiary tile showing hens, age in days, health band, eggs ready and one worst alert (bedding, heat, withdrawal). Settled values only, no forecast. It opens the Flock screen the way the apiary tile opens the Apiary desk (`GameScreen.tsx:964-980`).
- **Flock header:** species badge, hens, age, condition band, eggs ready, lay multiplier, range-premium badge, bedding chip with days, withdrawal chip, autonomy badge. A value the engine does not publish says "not published" via the existing `NotPublished` pattern (`animals-desk.tsx:670-676`).
- **Home:** two housing cards - Coop and Coop + range - each with capacity, today's egg price and the premium delta before Confirm; siting badges as icon + word; a bedding row with days since change and Refresh previewing cost and labour.
- **Feed:** current ration, adequacy meter ("needs met today"), water demand, seasonality note, and a Switch ration dialog that shows the transition penalty and its duration before applying, using the typed `switchPenalty` (`protocol.ts:3167-3174`).
- **Eggs:** "Collected today 51 eggs / 4.25 dozen (settled)" separated from "Tomorrow 47-53 (estimate)"; grade, range premium and price per dozen; Collect and Sell lots with a net-preview ticket.
- **Health:** condition and health gauges, disease cards, treatment log, withdrawal countdown and a primary Call vet; while withdrawal runs, Sell is disabled with "5 days left - treats <product>".
- **Lifecycle:** a stage timeline (incubator -> chick -> pullet -> laying -> molt -> spent) with the current stage, days left and one primary action per stage: set eggs, place chicks, force molt, retire.
- **Sell:** cull recommendation ("405 days, condition 2, health 68 - quote 150¢/head"), quote table and confirm dialog; a blocked row names withdrawal, disease or depopulation and links to the fix.
- **Next-step rail:** render `poultryNextActions` as severity-ordered chips with their enabling tool above the tab panel.
- **Empty state:** "No flock yet. The Shop sells a 60-hen starter flock; a coop with range earns a better egg price." One button opens the purchase form with the species pre-filled.
- **Primary flow:** map -> Poultry card -> Eggs tab -> Collect (preview eggs, dozens, cold-chain risk) -> Sell lots (ticket grade, premium, net) -> journal line + inbox link -> next action. The flock header stays visible throughout.

## Data and server needs

- Type `eggLay`, `flock`, `milk`, `milkHold` and `poultryBatches` on `HerdView` (`protocol.ts:3426-3457`) from the existing `HerdDetailView` shapes (`3339-3412`) instead of `unknown`.
- Surface `poultryNextActions` (`protocol.ts:4183`) in the herd page; no new engine field is needed.
- Publish an egg-lot readout (dozens, grade, range premium, price per dozen) on the storage/sales slice; the premium authority is engine-side and must be labelled a preview until settlement.
- Extend `PreviewResult.details` (`protocol.ts:4245-4258`) for `buy_livestock` (housing premium delta), collect and `manage_poultry` set-eggs/place/molt so `ActionDialog` (`action-dialog.tsx:86-153`) renders a real ticket.
- Keep `entityRefs` on inbox entries (`protocol.ts:3213-3227`) so egg and flock results link back.
- Preserve `redactSeeds`; egg counts, bedding, heat and withdrawal fields must survive redaction.

## Accessibility

- Keyboard path: map -> Poultry card (Enter) -> tablist (arrows, Home/End already work at `animals-desk.tsx:1853-1871`) -> action -> dialog -> confirm; `ActionDialog` traps focus (`action-dialog.tsx:86-137`) and must restore it to the invoking control.
- Never colour-only: premium, withdrawal, bedding and heat each carry an icon plus a word, matching the map alert pattern (`farm-board.tsx:197-203`).
- Units with tabular figures everywhere: "51 eggs / 4.25 dozen / 320¢ per dozen"; `animals-desk.tsx:214-224` is the formatting pattern and needs dozen and egg-per-hen cases.
- The lay curve and egg history need a text summary and a data-table toggle, the `LineTable` pattern already used for records (`animals-desk.tsx:326-368`).
- Reduced motion is honoured globally (`global.css:216-263`); egg count-ups must settle on the final count and the day advance must stay short.
- 8th-grade copy with molt, incubation and HPAI explained on first use through the glossary dialog; the glossary needs those entries (`glossary.ts:338-345`).
- 360 px reference: flock header chips wrap, the tab strip scrolls inside itself, and the egg table never widens the page.

## Player mental model and learnability

- **Prerequisites:** animals need feed, water and shelter; a flock ages; eggs come from healthy hens; a treatment can hold the eggs.
- **Likely misconception:** eggs arrive automatically and a hen lays forever. The Poultry card must show the chain hens -> care -> eggs -> sale, and the lay multiplier plus days-to-molt must visibly decline.
- **First success:** housing the starter flock and collecting the first egg lot.
- **Teaching order:** housing and the range premium, then daily feed and water, then collect and sell eggs, then bedding and health, then withdrawal, then incubator, molt and culling.
- **Safe practice:** practice mode with the starter flock; the first egg sale is previewed and cancellable; the Lifecycle tab stays explanatory until the first cycle completes.

## Usability risks

- **The withdrawal block reads as a bug** - prevention: Sell states the withdrawal, days remaining and the treatment that caused it; recovery: a link to the Health countdown.
- **The range premium is discovered only after housing** - prevention: both housing cards show egg price and the premium delta before Confirm; recovery: a housing-change dialog previews cost and transition effects.
- **Today's eggs are read as a forecast** - prevention: separate "Collected today (settled)" from "Tomorrow (estimate)"; recovery: the Eggs history table shows actuals against estimates.
- **A dozen/egg unit mistake misreads the sale** - prevention: show eggs, dozens and price per dozen on one line with units; recovery: the sell ticket recomputes from the lot quantity, never from a typed conversion.
- **An uninspected flock shows a zero mite count** - prevention: "not inspected" with the last inspection date, never 0; recovery: Inspect from the Health tab before treating.
- **The treat dialog traps a keyboard player** - prevention: Escape closes with a discard guard (`action-dialog.tsx:215-224`) and focus returns to the Health tab; recovery: the chosen treatment stays as a draft when reopened.

## Emotional experience and pacing

- **Before:** tenderness and ownership of a small flock.
- **During:** a calm daily rhythm of feeding and collecting, punctuated by a heat or disease card that demands a decision.
- **After:** pride when the egg money posts; gravity rather than glee when a flock is retired.
- **Peak and ending:** the first full egg sale is the peak; retiring the flock is the ending - show the flock's cumulative eggs and money earned. Remove grind: never repeat an unchanging chore more than it teaches.

## Juice and feedback moments

- **Egg collection** (level 2): dozens tick into inventory and the flock card settles on the collected count; reduced motion: final count with a 150 ms highlight; sound: a soft cluck, opt-in.
- **Range premium on the sell ticket** (level 2): the premium line lights once and the net counts to the settled value; reduced motion: static badge and final net; sound: none.
- **Heat or disease card** (level 2): a calm amber card scales once with the cause and the enabling action; reduced motion: static card; sound: one low note, opt-in.
- **Flock retirement** (level 3, milestone): the ticket and a short recap (eggs, money, best day) appear together; reduced motion: static recap; sound: quiet, no fanfare. Levels follow `juice.ts:8-12`.

## Open questions

- Is 60 hens the right starter size, or does daily collection become a grind before the first sale?
- Should hens be named individuals or an aggregate - does naming build attachment or complicate culling?
- How much of the range premium should be explained before housing versus discovered at the first sale?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Range premium and the confinement alternative are shown before housing is chosen.
- [ ] Stale bedding is visible with days elapsed and an enabling action before health falls.
- [ ] Treatment withdrawal blocks Sell and states the days remaining.
- [ ] A heat warning appears before mortality rises, with an action the player can take.
- [ ] The lifecycle timeline shows current stage, next stage and days remaining.
- [ ] Manure is visible in holdings and can be applied or sold.
- [ ] Eggs show today's settled count separately from tomorrow's estimate.
- [ ] No raw tool name, JSON or id appears on the flock surface; housing, treatment and buyer are pickers labelled with hen counts, product names and outlet names.
- [ ] Every numeric input (head count, egg count, kg feed, treatment days) is bounded, unit-labelled and defaulted where safe; an out-of-range entry is explained inline before Review.
- [ ] The Sell dialog shows the deal - dozens, grade, premium, price, fees and cash after - before the confirm button, and ends in an in-dialog receipt.
- [ ] With the Sell dialog open: axe has no serious or critical violations, the dialog is keyboard-complete with focus returned on close, and 360 px has no horizontal overflow.
- [ ] A test names the withdrawal block: a sale under an active treatment is refused with days remaining and the treating product.

## Core dependencies (out of scope)

- Lay, mortality and molt curves, heat-stress coefficients and egg-premium math are engine calibration; the UI needs stable numbers.
- HPAI draws and control-zone enforcement are engine rules; the UX assumes they arrive as events with indemnity and a blocked-sale state.
- Egg and spent-hen prices and outlet grading are catalog/engine truth.
