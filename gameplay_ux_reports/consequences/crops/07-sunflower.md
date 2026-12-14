# Sunflower - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/consequences/crops/07-sunflower.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - sunflowers plant, stress, harvest and sell in pounds through the generic Crop desk, and the engine models `fs25_boosted` pollination, Sclerotinia sharing with dry beans, bird damage and oilseed bin heating, but the dashboard has no sunflower field page, hive card, Sclerotinia card, bird note or pound-first specialty gate.

## What the prompt asks for

- A sunflower field page: stage, GDD of 1,200, stand near 0.9, head count, moisture, N, weed pressure, and opening NAV in pounds-based accounting.
- A hive booking card: hives booked, bloom date, the pollination boost, the cost, and the bee-hazard window.
- A Sclerotinia card: pressure, the dry-bean predecessor named, and the timed grade effect.
- A bird note: exposure band and loss to date.
- A harvest card: moisture, shatter risk, the Oct 1-Nov 10 window and the pound estimate.
- A bin page for an oilseed: moisture, self-heating risk, mould and days held.
- A sale gate: 25¢/lb, pounds, grade, damage and specialty-oil eligibility.
- Warnings: frost at flowering, no hives, Sclerotinia from dry beans, birds, heads past the window, bin self-heating.
- Honest labels: projected pounds and drydown are estimates; the settled ticket is not.
- A sunflower empty state: "No sunflower field yet. Plant from the Crops desk; book hives at bloom."
- Every lot, ticket and header in pounds and ¢/lb, never bushels.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Sunflower field page: stage, GDD of 1,200, stand, head count, moisture, N, weeds | partial | partial | no | `fieldStress` shows stage, GDD%, soil temp/water, compaction and rain as at most seven chips (`src/_astro/src/game/crop-plan.ts:71-174`; `src/_astro/src/components/game/crop-desk.tsx:984-1029`). No stand, head count, N or weed pressure; the GDD target is not named. |
| Hive booking card: hives, bloom date, boost, cost, bee window | no | no | no | The engine has apiary contracts, pollination contribution and settlement risk (`src/farmbench/engine/bees.ts:380-495`) and a sunflower sensitivity band (`:639`). The UI reads the apiary desk generically (`src/_astro/src/components/game/neighbours-desk.tsx:285-290`, `:630-680`) and the pest wizard only warns about bloom spraying (`pest-triage-wizard.tsx:185-202`). No field-level hive card. |
| Sclerotinia card naming the dry-bean predecessor | no | partial | no | Sunflower and dry bean share the Sclerotinia host group and a two-year interval in the engine (`src/farmbench/engine/crop-quality.ts:1608-1630`, `:1648`), and the timing gate prices a missed spray (`:2049-2075`; consumed at `crop-completion-harvest.ts:1029-1072`). The UI shows rotation reasons in field history (`crop-desk.tsx:1039-1067`) but never names Sclerotinia or the predecessor.
| Bird note: exposure band and loss to date | no | no | no | Bird damage accrues past maturity and caps grade at US No. 2 above 20% (`crop-completion-harvest.ts:1102-1168`), with netting from wildlife damage. No frontend field carries bird damage.
| Harvest card: moisture, shatter, Oct 1-Nov 10, pound estimate | partial | partial | no | `harvestReadiness` gives stage, GDD% and a >15% moisture note (`crop-plan.ts:292-351`; `crop-desk.tsx:1095-1142`). No window, shatter or pound estimate.
| Bin page: moisture, self-heating, mould, days held | partial | partial | partial | The storage passport shows moisture, grade, holding temp/RH, ventilation, held days, wet holding and mycotoxin (`src/_astro/src/game/lot-quality.ts:354-452`; `src/_astro/src/components/game/storage-desk.tsx:82-141`). Sunflower's safe band is 10% (`lot-quality.ts:648-658`). No self-heating action or pound spoilage.
| Sale gate: 25¢/lb, pounds, grade, damage, specialty-oil eligibility | partial | partial | partial | Lots show unit, grade, net/unit, haircut and moisture (`src/_elysia/app/src/protocol.ts:647-677`; `src/_astro/src/components/game/market-depth.tsx:100-212`), and the market catalog has a sunflower oil channel priced in lb (`src/farmbench/catalog/data/markets/markets.json` oil_crush). There is no stamped 25¢/lb, no identity gate and no pounds-vs-bushels guard.
| Warnings: frost, no hives, Sclerotinia, birds, late heads, bin heat | partial | partial | no | Alerts surface as journal text (`crop-plan.ts:365-389`), and `siloHeatingRisk` is a badge (`crop-desk.tsx:1213-1215`). No hive, Sclerotinia or bird warning card.
| Preview before commit for hive booking, spray and sale | partial | partial | partial | `ActionDialog` previews the engine dry-run and ticket (`action-dialog.tsx:133-151`, `:251-354`). Hive booking is not in the frontend action catalog, and the bloom-spray bee hazard is not in the spray preview.
| Estimates labelled apart from settled values | no | no | no | Stress chips and harvest reasons print raw numbers (`crop-plan.ts:71-174`, `:292-351`); only the market footer marks final settlement (`market-depth.tsx:207-212`).
| Sunflower empty state | no | no | no | "No fields reported." (`crop-desk.tsx:978-980`), not the sunflower copy.

Legend: yes = the surface covers it; partial = some data or step exists but the crop-specific decision is missing; no = nothing today. Evidence cites the current source.

## Gaps

- No pound-first discipline: the unit comes from the lot record (`market-depth.tsx:115-117`), so nothing asserts lb for sunflower, and the shared test-weight gauge uses a 60 lb/bu max with a warning below 54 (`lot-quality.ts:282-291`) against the catalog's 28-32 lb/bu sunflower range (`src/farmbench/catalog/data/grain-handling.json`) - always wrong-looking.
- Pollination is engine-only: the `pollination` limiter and `pollinationPct` are projected (`src/farmbench/engine/observe-views.ts:2618-2628`, `:2726-2728`) but unread; hive booking lives outside the frontend catalog (`src/_astro/src/game/action-catalog.ts` has no apiary/hive action).
- Sclerotinia pressure is invisible: the host group, interval and timing grade (`crop-quality.ts:1608-1630`, `:2049-2075`) never reach a card, and field history shows only a penalty factor (`crop-desk.tsx:1049-1067`).
- Bird loss is invisible until the lot is smaller: the engine caps grade at US No. 2 above 20% (`crop-completion-harvest.ts:1156-1168`) but no UI shows exposure, netting or loss to date.
- Self-heating is discovered at sale: `siloHeatingRisk` is a badge (`crop-desk.tsx:1213-1215`) and a passport flag (`lot-quality.ts:444-446`) with no aeration action or cost preview.
- Specialty-oil identity is not in the sale path: the oil channel exists in the catalog (`markets.json`) but `GrainSaleWizard` shows generic channel buttons (`src/_astro/src/components/game/grain-sale-wizard.tsx:126-149`) and no eligibility checklist.
- No Sclerotinia, pollination, hive, bird or head-rot vocabulary in the glossary (`src/_astro/src/game/glossary.ts:18-422`).
- `TurnContext.fields` is `readonly unknown[]` (`protocol.ts:1199`), so the desk guesses keys (`crop-desk.tsx:78-98`) and cannot read bird damage or pollination.
- The Guided season wizard never mentions hives or bloom timing (`crop-season-wizard.tsx:43-152`).

## Proposed UX

- **Sunflower field page:** header with stage, GDD of 1,200, stand, head count, moisture, N and weeds; a pound unit chip on every quantity; tabs Home, Plant, Pollinate, Protect, Harvest, Bin, History.
- **Hive card:** "Hives 0 / 4 booked", bloom date with days to bloom, the expected pollination boost as a band, the cost, and a Book hives action. If a spray is planned inside bloom, the card shows "Bee hazard: hives foraging" and offers Spray outside bloom.
- **Sclerotinia card:** pressure band, "Dry beans on this field last year" as the named predecessor, the timed spray window, and the grade consequence ("miss the window: sample grade at high pressure").
- **Bird note:** an exposure band (edge / whole field), netting status, and the pounds lost to date; a Net the field or Harvest sooner action.
- **Harvest card:** estimated moisture, shatter risk, the Oct 1-Nov 10 window with days left, the estimated pounds, and a Harvest button that previews the pound ticket.
- **Oilseed bin page:** pounds, moisture against the 10% line, self-heating risk, mould and days held, with an Aerate or Dry action and cost preview.
- **Sale gate:** 25¢/lb stamped, pounds, grade, damage, and the specialty-oil checklist with the commodity fallback; a refused lot stays selected with the next valid outlet named.
- **Primary flow:** farm map → sunflower tile → field page → hive or Sclerotinia warning → enabling action → preview (boost, cost, bee hazard) → confirm → head fill and pound lot → journal → bin → gate.

## Data and server needs

- Add a typed `FieldView` (stage, gddFraction, stand, head count, moisture, pollination band, Sclerotinia pressure, bird damage, netting) instead of `readonly unknown[]` (`src/_elysia/app/src/protocol.ts:1199`).
- Type and consume the `pollinationPct` and limiter data already projected (`observe-views.ts:2618-2628`, `:2726-2728`).
- Expose hive bookings with bloom dates and costs from the apiary seams (`bees.ts:380-495`) on the field or contractor desk.
- Project Sclerotinia pressure and the predecessor host from `crop-quality.ts:1608-1630` and the harvest timing grade into the field record.
- Project bird damage and netting from `crop-completion-harvest.ts:1102-1168`.
- Stamp the reference price and unit on `SaleableLotView` (`protocol.ts:647-677`) so pounds and ¢/lb cannot be misread, and carry the oil-channel eligibility.
- Extend the crop catalog projection (`src/_elysia/app/src/sessions/observation.ts:1150-1167`) with windows, GDD target, price and unit.

## Accessibility

- Keyboard path: farm map field group (`src/_astro/src/components/game/farm-board.tsx:181-234`) → sunflower field page → action → `ActionDialog` (focus trap, `action-dialog.tsx:64`) → Review → Do it.
- Pollination, Sclerotinia and self-heating are icon plus text, never colour alone; the bee window is written as dates.
- Numbers in lb/ac, lb, ¢/lb, %, and hives, tabular; pounds are never silently converted to bushels, and every test-weight number says "28-32 lb/bu sunflower basis".
- The head-fill animation freezes under `prefers-reduced-motion`; the head dial ends on the settled value.
- Plain copy for Sclerotinia, head rot, seed fill and specialty oil, with first-use glossary tooltips (new entries needed).

## Player mental model and learnability

- **Prerequisites:** sunflowers need pollinators and dry seed; the crop is sold by weight; some diseases share hosts.
- **Likely misconception:** "pollination is automatic." The hive card must show the boost as a booked input with a bloom deadline.
- **First success:** seeing head fill improve after hives arrive.
- **Teaching order:** plant → hives → bloom spray caution → Sclerotinia rotation → harvest in pounds → storage self-heating → specialty sale.
- **Safe practice:** Practice mode with hived and unhived fields under the same weather seed, so the pollination band can be compared without a real loss.

## Usability risks

- **Pounds are misread as bushels** - prevention: every lot, ticket and header says lb, and the 2,200 lb/ac ceiling is labelled; recovery: the settlement shows pounds × ¢/lb.
- **Hives arrive after bloom** - prevention: the booking card shows the bloom date and a conflict; recovery: the pollination shortfall is named with the lost pounds.
- **Sclerotinia seems to come from nowhere** - prevention: the risk card names the dry-bean predecessor; recovery: rotation history shows the chain.
- **Self-heating is discovered at sale** - prevention: the bin page shows heat risk and the airflow action; recovery: dry and keep the damaged-pound discount visible.

## Emotional experience and pacing

- **Before:** delight at the bright field, plus an oilseed grower's caution.
- **During:** the buzz-and-humid-weather tension of bloom.
- **After:** satisfaction for a clean pound lot, a grimace for a head-rot discount.
- **Peak and ending:** the peak is hive arrival at bloom; the ending is the specialty-oil ticket. Remove cuteness, keep the colour.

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
- [ ] Yield, price and tickets are in pounds and ¢/lb, never bushels.
- [ ] The hive card shows the pollination boost, cost and bloom deadline.
- [ ] A bloom spray shows the bee hazard.
- [ ] A dry-bean predecessor raises Sclerotinia pressure visibly.
- [ ] A damp lot shows self-heating risk before the sale.
- [ ] Sclerotinia pressure and rotation interval survive the year boundary.

## Core dependencies (out of scope)

- The `fs25_boosted` pollination response and Sclerotinia pressure are engine models (`bees.ts`, `crop-quality.ts`); the UI displays them.
- Pound-based yield, prices and grade discounts are catalog and engine truth (`sunflower.json`, `grain-handling.json`).
- Specialty identity gates and settlement are engine settlement; the UI reconciles the ticket.
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.

## Progress (2026-12-13)

- **Ledger:** **Partially supported** · status `open` (`gameplay_ux_reports/LEDGER.json`).
- **Area plan:** `_rerun/partials/partial_plan_of_attack-01-consequence-chains.md`.
- **Delivered since the report** (wave run, per the area plan): work-window strip with wrap-around, alert ranking/dedupe/critical floor, HUD deadline pin, herd care-due card.
- **Still open:**
  - No pound-first discipline: the unit comes from the lot record (`market-depth.tsx:115-117`), so nothing asserts lb for sunflower, and the shared test-weight gauge uses a 60 lb/bu max with a warning below 54 (`lot-quality.ts:282-291`) against the catalog's 28-32 lb/bu sunflower range (`src/farmbench/catalog/data/grain-handling.json`) - always wrong-looking.
  - Pollination is engine-only: the `pollination` limiter and `pollinationPct` are projected (`src/farmbench/engine/observe-views.ts:2618-2628`, `:2726-2728`) but unread; hive booking lives outside the frontend catalog (`src/_astro/src/game/action-catalog.ts` has no apiary/hive action).
  - Sclerotinia pressure is invisible: the host group, interval and timing grade (`crop-quality.ts:1608-1630`, `:2049-2075`) never reach a card, and field history shows only a penalty factor (`crop-desk.tsx:1049-1067`).
  - Bird loss is invisible until the lot is smaller: the engine caps grade at US No. 2 above 20% (`crop-completion-harvest.ts:1156-1168`) but no UI shows exposure, netting or loss to date.
  - Self-heating is discovered at sale: `siloHeatingRisk` is a badge (`crop-desk.tsx:1213-1215`) and a passport flag (`lot-quality.ts:444-446`) with no aeration action or cost preview.
  - Specialty-oil identity is not in the sale path: the oil channel exists in the catalog (`markets.json`) but `GrainSaleWizard` shows generic channel buttons (`src/_astro/src/components/game/grain-sale-wizard.tsx:126-149`) and no eligibility checklist.
  - No Sclerotinia, pollination, hive, bird or head-rot vocabulary in the glossary (`src/_astro/src/game/glossary.ts:18-422`).
  - `TurnContext.fields` is `readonly unknown[]` (`protocol.ts:1199`), so the desk guesses keys (`crop-desk.tsx:78-98`) and cannot read bird damage or pollination.
  - The Guided season wizard never mentions hives or bloom timing (`crop-season-wizard.tsx:43-152`).
- **Verification:** 2026-12-13 wave audit (area plan wave status); not spot-checked in source in this pass.
