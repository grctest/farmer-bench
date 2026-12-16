# Sunflower - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/consequences/crops/07-sunflower.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the field risk strip already shows sunflower's pollination factor, shortfall and bloom-spray hive hazard, the apiary desk lists hive bloom overlap and settlement risk, and the sale lot passport shows moisture, mycotoxin and heating risk; but the hive booking has no bloom deadline or cost preview, the pound-based accounting is not carried through the field flow or the sale family, the Sclerotinia rotation memory is absent, and the Oct 1-Nov 10 harvest window is unread.

<!-- test-run-evidence:start -->
## Test run evidence

> 2026-12-16 · `ux_playwright/specs/consequences/crops/07-sunflower.e2e.ts` · 14 expected · 0 unexpected · 0 flaky · 261 s · seed per test, Guided Farm, slot 1

| Test | Outcome | Evidence |
|---|---|---|
| the Guided Farm reads as plain language, with no JSON or tool names | verified | passed end to end; probe annotation: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS |
| an expensive or irreversible action shows a preview before it is confirmed | verified | passed end to end |
| a turn result is visible in the farm journal and can be inspected | verified | passed end to end |
| Yield, price and tickets are in pounds and ¢/lb, never bushels | gap holds | gap: F1 - no pound-based yield, price or ticket exists in the field flow, the sale family mislabels a lb lot as "Sell livestock", and scheduleHaul books a pound lot's pounds as bushels (2,200 lb becomes 2,200 bu with a 33,000c handling fee instead of 1,100c) [assertion: Error: expect(locator).toBeVisible() failed] |
| The hive card shows the pollination boost, cost and bloom deadline | gap holds | gap: F12 - the hive surface stops at a chip: required hives and the enabling tool are unread, with no bloom date, cost or boost preview, and pollination settles only as a price factor that is not disclosed in the harvest report [assertion: Error: expect(locator).toBeVisible() failed] |
| A bloom spray shows the bee hazard | gap holds | gap: F7 - the bee hazard only appears when the engine publishes a bloom-spray event on the risk strip; no spray dialog warns before commit, and there is no crop-bound fungicide-window alert even though harvest uses the dry-bean window [assertion: Error: expect(locator).toBeVisible() failed] |
| A dry-bean predecessor raises Sclerotinia pressure visibly | gap holds | gap: F6 - no Sclerotinia surface exists: the shared-host note is only in a dry-bean tool output, the rotation hint never mentions it, and an unharvested sunflower field leaves no successor carryover penalty [assertion: Error: expect(locator).toBeVisible() failed] |
| A damp lot shows self-heating risk before the sale | gap holds | gap: F8/F5 - the bin strip omits the mycotoxin index, days held and the oilseed self-heating note; heating is only a flag once true, oilseed storage risk uses grain-generic moisture rather than the 8-10% catalog band, and the on-farm dryer refuses pound oilseed lots [assertion: Error: expect(locator).toBeVisible() failed] |
| Sclerotinia pressure and rotation interval survive the year boundary | gap holds | gap: F6 - no pathogen-pressure or rotation-interval carry line is shown; rotation history is current-run only and the unharvested marker is never written [assertion: Error: expect(locator).toBeVisible() failed] |
| Hive booking is a bounded stepper with a default, a unit and the cost and boost… | gap holds | gap: there is no hive-booking control on the field page at all - only apiary rows on another desk. [assertion: Error: expect(locator).toBeVisible() failed] |
| A specialty-oil outlet that cannot take the lot is disabled with its reason in text,… | gap holds | gap: F2 - there is no specialty-oil outlet row and no fallback selector on any sunflower sale surface, and the failed identity-preserved path settles a sunflower lot at zero payable [assertion: Error: expect(locator).toBeVisible() failed] |
| Every sale receipt shows pounds x ¢/lb and never a bushel conversion | gap holds | gap: F1/F2 - no pound-based sale receipt exists, so pounds x ¢/lb is never shown and the bushel conversion cannot be proven absent. [assertion: Error: expect(locator).toBeVisible() failed] |
| The pollination boost is labelled an estimate before booking and replaced by settled… | gap holds | gap: F12 - the pollination lift is a settled-looking chip with no estimate label, and no settled pounds replace it after harvest. [assertion: Error: expect(locator).toBeVisible() failed] |
| The hive card and sale gate have no horizontal overflow at 360 px and are axe… | gap holds | gap: neither the hive card nor the sunflower sale gate exists, so their 360 px reflow and axe state cannot be checked. [assertion: Error: expect(locator).toBeVisible() failed] |

- **New truth** - Probe annotation on `the Guided Farm reads as plain language, with no JSON or tool names`: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS

<!-- test-run-evidence:end -->

## What the prompt asks for

- Baseline: field id, stand stage and GDD, plant date, hive arrangement, soil and weeds, Sclerotinia history, seed stock and opening NAV in pounds-based accounting.
- Trigger in the player's words: out-of-window planting with frost at flowering, no hives, a missed head-rot spray, no harvest by Nov 10, bird exposure, or a damp bin.
- Immediate damage: stand or head loss, pollination shortfall, infection pressure, compaction, or a lot graded in pounds with moisture and dockage.
- Delayed degradation under visible bounds and integer pounds: planting and yield loss, pollination shortfall, head rot, bird damage, shatter, self-heating and grade decay.
- Spread: Sclerotinia and pest pressure reaching neighbouring dry beans and fields, the hired hive, shared machines and header, bins and specialty buyers.
- Persistence across the year boundary: failed stands, seedbank, pathogen pressure, lot condition and debts.
- Observation: a late window, frost, head rot, pollination shortfall or self-heating bin, each with the resolving action.
- Recovery priced once: replant, hive booking, spray, drying and aeration, with residual damage kept and pound accounting intact.
- Refusal and valuation: the lot at 25¢/lb through spot, contract, specialty oil, donation and crush.
- Settlement: seed, N, hive cost, fuel, drying, inventory, cash and NAV reconciled exactly once.

## Current UX support

Legend: yes = a dedicated surface exists today; partial = reachable through a generic form, record dump or single-value gauge; no = nothing in the dashboard reads it.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Field header: stage, GDD to 1,200, stand, head count, moisture, N, weeds | partial | partial | no | Stress chips `crop-plan.ts:71-174`; risk strip `crop-plan.ts:201-433`; GDD only as a percent `crop-plan.ts:111-119`; no head count |
| Hive card: hives booked, bloom date, boost, bee-hazard window | partial | partial | no | Pollination chip `crop-plan.ts:266-287` reads `observe-alerts.ts:4059-4073`; apiary pollination rows `apiary-desk.tsx:670-705`; `manage_bees` `action-catalog.ts:1097-1098`; required hives unread |
| Sclerotinia card: pressure, dry-bean predecessor, timed grade effect | no | no | no | The shared-pathogen note exists only on a dry-bean tool output `observability.ts:1860-1863`; `rotationHint` has no pathogen note `crop-plan.ts:491-532` |
| Bird note: exposure band and loss to date | partial | partial | no | Wildlife chip `crop-plan.ts:324-340` reads a scouted pressure that ages and goes stale |
| Harvest card: moisture, shatter, Oct 1-Nov 10 window, pound estimate | partial | partial | no | `harvestReadiness` moisture-only `crop-plan.ts:743-914`; window projected `observation.ts:4892` and unread for grain |
| Bin page: oilseed moisture, self-heating, mould, days held | partial | partial | no | Bin strip `crop-plan.ts:963-988`; lot passport heating risk `lot-quality.ts:530-535`; oilseed profile `grain-handling.json:226-243` |
| Pound-based yield, price and tickets | partial | partial | no | Quantity and unit come from the lot `grain-sale-wizard.tsx:191-201`; the sale title mislabels an lb lot as livestock `grain-sale-wizard.tsx:20-36` |
| Sale gate: 25¢/lb, pounds, grade, damage, specialty-oil eligibility | partial | yes | yes | Estimate `sale-estimate.ts:35-143`; gate `sale-estimate.ts:188-298`; the moisture gate is skipped for non-bu lots `sale-estimate.ts:235-241` |
| Warnings: frost at flowering, no hives, Sclerotinia, birds, bin heat | partial | partial | partial | Pollination and wildlife chips `crop-plan.ts:266-287`, `crop-plan.ts:324-340`; frost/heat suggestions `suggestions.ts:159-198`; no Sclerotinia warning |
| Estimates labelled, settled values stamped | partial | partial | no | Estimate tag `game-ui.tsx:136-196`; the pollination lift is not labelled an estimate anywhere |
| History: events with cause and magnitude | partial | no | no | Rotation timeline seasons only `crop-desk.tsx:1917-2031` |
| Year-boundary persistence | partial | partial | no | Prior seasons `crop-plan.ts:1018-1087`; no pathogen or rotation-interval carry line |

## Gaps

- The sale family mislabels the crop: `saleFamily` maps any lot in `lb` to "livestock" (`grain-sale-wizard.tsx:20-36`), so a sunflower oilseed lot opens as "Sell livestock" even though the lot quality module classes sunflower as grain (`lot-quality.ts:686-696`).
- The moisture gate silently drops out for non-bushel lots (`sale-estimate.ts:235-241`), which is exactly the sunflower case (yield in lb/ac, price in ¢/lb, `sunflower.json`), so a damp lot gets no moisture row at the very point where the oilseed profile says self-heating is the main risk (`grain-handling.json:226-243`).
- The hive card stops at a chip: `requiredHivesPerAcre` and the enabling tool are published (`observe-alerts.ts:4066-4069`) but unread, and there is no bloom date, hive count stepper, cost preview or bee-window conflict on the crop page; the apiary rows exist on another desk (`apiary-desk.tsx:670-705`).
- No Sclerotinia surface: the dry-bean predecessor warning is only in a dry-bean tool output (`observability.ts:1860-1863`); the rotation hint (`crop-plan.ts:491-532`) and the rotation timeline (`crop-desk.tsx:1877-1908`) never mention the shared host or the two-year interval.
- Bird exposure is a single scouted chip with no loss to date and no harvest-sooner action (`crop-plan.ts:324-340`).
- The pound estimate is nowhere on the field page: no projected pounds, no 2,200 lb/ac ceiling label, and the harvest card does not say lb.
- The harvest window and frost-at-flowering risk are not on the field page; the catalog window is projected (`observation.ts:4892`) and read only for produce (`crop-desk.tsx:296-353`).
- The pollination lift is presented as a settled percentage in the chip (`crop-plan.ts:266-287`) with no "estimate until the lot settles" label.
- The bin strip omits the mycotoxin index and days held (`crop-plan.ts:963-988`); the passport has them on the storage desk (`lot-quality.ts:375-541`).

## Proposed UX

- **Entry:** Crops desk -> Sunflower group -> field card -> active-field panel, with a "sold by the pound" badge on the header.
- **Hive card:** "Hives booked 12 · bloom Jul 18 · +8% set (estimate)" with a bounded hive stepper defaulted from bloom acreage, the cost previewed beside the boost, and a conflict line when a planned spray falls inside the bee window. Required hives per acre is shown from the engine, not guessed.
- **Sclerotinia card:** pressure as a band, the dry-bean predecessor named ("after dry beans in Y2"), the two-year interval, and the timed spray action. If the engine does not publish a pressure number, the card says "not published" and still names the rotation risk.
- **Bird note:** exposure band, loss to date, and a "harvest sooner" action that links to the harvest card.
- **Pound accounting everywhere:** lot quantity and unit as "lb" in the header, the harvest card ("est. 1,850 lb/ac of the 2,200 ceiling"), the ticket and the receipt; no bushel conversion is ever shown.
- **Bin page:** oilseed moisture against the 8-10% safe band, self-heating risk, mould, days held, and an Aerate action.
- **Sale gate:** a 25¢/lb stamp, pounds x cents as one line, each discount itemised, and a disabled specialty-oil row that keeps its reason while the crush fallback stays enabled.
- **Primary flow:** plant in the window -> book hives at bloom -> avoid a bloom spray -> harvest in pounds -> dry a damp lot -> sell specialty oil or crush.
- **Empty state:** "No sunflower field yet. Plant from the Crops desk; book hives at bloom."

## Data and server needs

- Fix the sale family classifier to read the product and crop, not only the unit (`grain-sale-wizard.tsx:20-36`), so `lb` sunflower is an oilseed sale.
- Apply the moisture gate to oilseed lots in pounds, or publish the oilseed moisture row explicitly instead of skipping (`sale-estimate.ts:235-241`).
- Publish a hive-booking projection: hives required per acre (`observe-alerts.ts:4066`), bloom date, boost estimate, cost and a bee-window conflict from the plan queue.
- Carry a Sclerotinia pressure readout and the rotation interval into the field or rotation verdict (`crop-plan.ts:1018-1087`), and name the dry-bean predecessor.
- Add bird damage to date and an enabling harvest action to the wildlife observation (`crop-plan.ts:324-340`).
- Project the pound estimate, the 2,200 lb/ac ceiling and the harvest window into the field harvest block (`observe-views.ts:3060-3120`).
- Add a specialty-oil identity row set and a fallback quote to `grainSaleGate` (`sale-estimate.ts:188-298`).
- Include the mycotoxin index and days held in the crop-desk bin strip (`protocol.ts:1079`).

## Accessibility

- Keyboard path: Crops desk -> sunflower field -> action -> confirm.
- Pollination, Sclerotinia and self-heating are icon plus text, never colour alone.
- Numbers in lb/ac, lb, ¢/lb, % and hives, tabular; pounds are never silently converted to bushels, and `lb` is written out in the visible label and the accessible name.
- Reduced motion freezes the head-fill animation; sound is opt-in.
- At 360 px the field page, hive card and sale gate fit without horizontal scroll; the hive stepper and pound inputs are 44 px targets.
- Axe is serious/critical clean in the sale dialog; a hive-cost or pollination estimate is announced as an estimate.

## Player mental model and learnability

- **Prerequisites:** sunflowers need pollinators and dry seed; the crop is sold by weight; some diseases share hosts.
- **Likely misconception:** "pollination is automatic." The hive card must show the boost as a booked input with a bloom deadline.
- **First success:** seeing head fill improve after hives arrive.
- **Teaching order:** plant -> hives -> bloom spray caution -> Sclerotinia rotation -> harvest in pounds -> storage self-heating -> specialty sale.
- **Safe practice:** Practice mode with hived and unhived fields under the same weather seed.

## Usability risks

- **Pounds are misread as bushels** - prevention: every lot, ticket and header says lb, and the 2,200 lb/ac ceiling is labelled; recovery: the settlement shows pounds x ¢/lb.
- **Hives arrive after bloom** - prevention: the booking card shows the bloom date and a conflict; recovery: the pollination shortfall is named.
- **Sclerotinia seems to come from nowhere** - prevention: the risk card names the dry-bean predecessor; recovery: the rotation history shows the chain.
- **Self-heating is discovered at sale** - prevention: the bin page shows heat risk and the airflow action; recovery: dry and keep the damaged-pound discount visible.
- **A disabled specialty-oil outlet hides its gate** - prevention: the row reads "specialty oil - needs clean, dry seed" while disabled; recovery: the crush outlet stays enabled with its commodity price.
- **The pollination boost is charged but read as settled** - prevention: the hive card labels the lift an estimate until the lot settles; recovery: the ticket shows the actual seed set and pounds.

## Emotional experience and pacing

- **Before:** delight at the bright field, plus an oilseed grower's caution.
- **During:** the buzz-and-humid-weather tension of bloom.
- **After:** satisfaction for a clean pound lot, a grimace for a head-rot discount.
- **Peak and ending:** the peak is the hive arrival at bloom; the ending is the specialty-oil ticket. Remove cuteness, keep the colour.

## Juice and feedback moments

- **Hives arrive** (level 2): a small hive icon moves to the field edge and the pollination band lifts; reduced motion: static icon and band; sound: soft buzzing, opt-in.
- **Head fill** (level 2): the head dial fills toward the settled value with hives in place; reduced motion: final dial; sound: none.
- **Oil ticket in pounds** (level 3): pounds and ¢/lb settle on one ticket; reduced motion: final ticket; sound: one warm tone, opt-in.

## Open questions

- How much of the Sclerotinia rotation should be visible before the dry-bean predecessor is planted?
- Should hive booking be a market-style schedule with scarcity, or a simple purchase?
- Does the pound unit need a deliberate lesson, or is a labelled ticket enough?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Yield, price and tickets are in pounds and ¢/lb, never bushels, and the sale is titled by crop, not "livestock".
- [ ] The hive card shows the pollination boost, cost and bloom deadline.
- [ ] A bloom spray shows the bee hazard.
- [ ] A dry-bean predecessor raises Sclerotinia pressure visibly.
- [ ] A damp lot shows self-heating risk before the sale.
- [ ] Sclerotinia pressure and rotation interval survive the year boundary.
- [ ] Hive booking is a bounded stepper with a default, a unit and the cost and boost previewed together.
- [ ] A specialty-oil outlet that cannot take the lot is disabled with its reason in text, and a fallback is always selectable.
- [ ] Every sale receipt shows pounds x ¢/lb and never a bushel conversion.
- [ ] The pollination boost is labelled an estimate before booking and replaced by settled pounds after harvest.
- [ ] The hive card and sale gate have no horizontal overflow at 360 px and are axe serious/critical clean.

## Core dependencies (out of scope)

- The `fs25_boosted` pollination response and Sclerotinia pressure are engine models.
- Pound-based yield, prices and grade discounts are catalog and engine truth.
- Specialty identity gates and settlement are engine settlement; the UI reconciles the ticket.
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.
