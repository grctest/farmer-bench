# Pumpkin - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/consequences/crops/09-pumpkin.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - pumpkin can be planted, stressed, harvested and sold through the generic Crop desk, storage desk and grain sale wizard, and the engine already prices frost fruit injury, sub-10 °C chilling, hand-pick versus digger bruising and produce holding loss, but the dashboard has no pumpkin field page, hand-pick card, Oct 1-20 countdown, pollination card, buyer contract gate or chilled-lot warning, and the holding store never shows the 10 °C floor the engine enforces.

## What the prompt asks for

- A pumpkin field page with field id, stand stage and GDD, soil temperature, pollination contract, queued hand-pick work, holding lots and opening NAV.
- A named trigger and the public action that reaches it: early or late planting, frost exposure, a skipped hand-pick, warm or chilled holding, or a buyer rejection.
- The first persisted consequence shown immediately: stand, fruit quality, inventory, work order or liability.
- Delayed degradation with bounds and integer settlement: GDD shortfall, fruit-set loss, frost and chilling injury, rot and holding-life decay.
- Spread made visible: bloom spray reaching hives and neighbours, rot reaching other lots in shared holding, a rejected fruit lot reaching labour, buyers and cash.
- Persistence across the next tick, phase and crop-year boundary: failed stand, field history, pathogen pressure, over-held inventory and receivables.
- Observation before irreversible loss: frost, pollination deficit, the harvest deadline, holding temperature and the enabling recovery.
- Recovery priced once with residual damage kept: replant, frost salvage, re-pick, sort, cool-hold correction and feed or compost diversion.
- Grade traced through the settled lot price to the ticket, including contract fallback for bruised, immature, chilled and over-held lots.
- Settlement reconciled exactly once across inventory removal, cash, receivables, liabilities and NAV.
- Warnings for frost before pick, a skipped pick, holding too warm, holding below 10 °C, buyer rejection and rot spreading; never hide a bruise, chill injury, fallback price or a missing holding clock.
- Estimates labelled: projected GDD and holding risk are estimates; the settled ticket is not.
- A pumpkin empty state: "No pumpkin field yet. Plant from the Crops desk; hand-pick starts Oct 1."

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Pumpkin field page: stand stage/GDD, soil temp, pollination contract, hand-pick queue, holding lots, NAV | partial | partial | partial | `fieldStress` renders stage, GDD%, soil temp/water, rain and crust chips (`src/_astro/src/game/crop-plan.ts:71-174`; `src/_astro/src/components/game/crop-desk.tsx:984-1029`). Pollination, hand-pick queue, holding lots and opening NAV are absent; the only crop-scoped wizard is a field/operation picker (`crop-season-wizard.tsx:25-152`). |
| Days to the Oct 1-20 picking window and a frost deadline | no | no | no | The desk invents GDD bounds `[0.15, 0.5, 0.7, 0.95, 1]` for "days to next phase" (`crop-desk.tsx:38`, `:100-118`); the catalog harvest window is Oct 1-20 (`src/farmbench/catalog/data/crops/pumpkin.json`) and is never read. |
| Hand-pick card with crew, acres left, labour and deadline | no | partial | no | Only the generic `harvest_field` and `start_work_order` entries exist (`src/_astro/src/game/action-catalog.ts:58-90`, `:139-146`); no crew sizing, acres-left or frost deadline is shown. |
| Pollination card: bloom window, hives, fruit-set band, spray hazard | no | no | no | The engine has a strong pollination effect and the apiary seams (`src/farmbench/catalog/data/crops/pumpkin.json`; `src/farmbench/engine/bees.ts`); the UI only warns "Spraying during bloom can harm pollinators" in pest triage (`src/_astro/src/components/game/pest-triage-wizard.tsx:27-28`, `:199-200`). |
| Holding store page: temperature, safe band, 10 °C chilling floor, days held, rot | partial | partial | no | The passport shows holding temp/RH, ventilation, held days and sample/heat flags (`src/_astro/src/game/lot-quality.ts:345-452`; `src/_astro/src/components/game/storage-desk.tsx:82-141`). Pumpkin is classified `other` (`lot-quality.ts:519-537`, `:853-860`), so no band, no 10 °C floor and no chilling line appear even though the catalog profile is 10-13 °C and the engine prices injury below 10 °C (`src/farmbench/engine/crop-quality.ts:744`, `:753-800`). |
| Honest "holding life: unavailable" when the engine has no clock | no | no | no | `StorageLotView` has no holding-clock or unpublished-window field (`src/_elysia/app/src/protocol.ts:838-860`), and the engine's `UNPUBLISHED_HOLDING_WINDOW` state (`src/farmbench/engine/crop-quality.ts:358-377`) never reaches the client; the page silently omits the value instead. |
| Buyer contract card: processor, food hub, CSA, grade gates, fallback factor | partial | partial | no | Contracts are listed in the market desk (`src/_astro/src/components/game/market-desk.tsx:707`, `:742`) from `ContractTermsView` (`src/_astro/src/game/desk-views.ts:12`), but the crop page shows no outlet gates and the sale wizard is grain-worded with generic channels (`src/_astro/src/components/game/grain-sale-wizard.tsx:12`, `:88-107`). |
| Sale gate: grade, bruises, chill injury, price, refusal reason, next outlet | partial | partial | no | The quote shows grade discount, moisture, dockage, sample grade and a net quote (`lot-quality.ts:37-244`); a `chilled` grade string can surface in the passport (`lot-quality.ts:394-400`), but no bruise share, chilling %, fallback factor or refusal reason is explained. |
| Frost injury warning with salvage | partial | partial | no | The engine raises a pumpkin frost alert with injury % and salvage tools (`src/farmbench/engine/observe-alerts.ts:1444-1463`) and caps grade at B/C (`crop-quality.ts:2126-2143`); the desk shows it only as a free-text loss line (`crop-desk.tsx:1144-1178`) and the forecast band in the stand card (`field-stand-card.tsx:133-154`). |
| History: field and lot events in one chain | partial | partial | no | Field history shows seasons and a rotation verdict (`crop-plan.ts:447-503`; `crop-desk.tsx:1039-1067`), but lot events live in a separate storage passport with no shared chain. |
| Pumpkin empty state | no | no | no | The desk says "No fields reported." (`crop-desk.tsx:978-980`), not the pumpkin copy. |
| Estimates labelled apart from settled values | partial | partial | no | The stand forecast is labelled "(estimate …)" (`field-stand-card.tsx:145-153`) and the loss badge says "estimate" (`crop-desk.tsx:609-613`); the sale ticket's basis is only footnoted in the wizard (`grain-sale-wizard.tsx:96-99`). |

Legend: yes = the surface covers it; partial = some data or step exists but the crop-specific decision is missing; no = nothing today. Evidence cites the current source.

## Gaps

- No pumpkin page: every field is one generic card in a scrolling desk (`crop-desk.tsx:970-1074`), so the vine, fruit-set and frost story has no home.
- The harvest deadline is a made-up GDD fraction, not the Oct 1-20 window (`crop-desk.tsx:38`, `:100-118`), and the stand card's forecast band never names a frost night.
- `harvestReadiness` applies a generic 15% moisture rule to a fruit crop (`crop-plan.ts:338-344`); pumpkin has no grain-moisture harvest gate at all, so the reason line is noise.
- The holding store would mislead if it did classify pumpkin: `rootGuidance` shows a 4-10 °C band (`lot-quality.ts:480-487`, `:708-755`) whose 4 °C floor is exactly the chilling injury the engine prices at `crop-quality.ts:744`. Today it shows neither, because `ROOT_WORDS` omits pumpkin (`lot-quality.ts:519-537`).
- The produce holding window (168-336 h) and the persisted chilling share are engine-side only (`crop-quality.ts:753-800`); the protocol's lot view has no field for them (`protocol.ts:838-860`).
- `hold_produce` exists in the engine (`src/farmbench/tools/registry/storage.ts:3099`) but not in the frontend action catalog (`action-catalog.ts:44-947`), so the player cannot correct a hold temperature from Guided Farm.
- Frost injury is an alert string, not a card with a projected injury, grade ceiling and salvage price (`observe-alerts.ts:1444-1463`).
- Pollination is engine-only; there is no hive booking entry in the frontend catalog and no bloom deadline on the field.
- A refused or chilled lot is not kept selected with the next valid outlet: the sale wizard has no refusal path, only a lot/channel picker (`grain-sale-wizard.tsx:88-141`).
- No pumpkin, bruise, chilling or fruit-set terms in the glossary (`src/_astro/src/game/glossary.ts:18-422`).
- `TurnContext.fields` is `readonly unknown[]` (`protocol.ts:1199`), so `crop-desk.tsx:78-98` guesses keys instead of reading a typed contract.

## Proposed UX

- **Pumpkin field page** opened from the Crop desk pumpkin card and the farm map tile: header with acres, stage, GDD against 1,100 at the 10/32 base, fruit set, frost nights in the 14-day forecast, holding lots and NAV.
- **Hand-pick card:** crew size, acres left, cost per day, expected days, the Oct 1-20 window with days left, and one primary "Send the crew" action that prefills `harvest_field` with the field and crew; a secondary "Plan the pick" stages it in the plan tray.
- **Frost card** (only when a frost night is forecast or injury is persisted): amber, "3 freezing nights forecast · projected fruit injury 12% · grade ceiling B", with Lift now, Hold with `hold_produce` and Salvage after frost; the already-done injury stays visible.
- **Pollination card:** bloom window, hives booked and needed, the fruit-set band, and a "Spray outside bloom" alternative when a spray is staged during bloom.
- **Holding store page:** temperature dial with the 10-13 °C band shaded, an explicit "<10 °C: chilling injury" marker, a ">13 °C or RH outside 70-75%: rot" marker, days held against the window, grade chips (bruised, immature, chilled, over-held) and the rot spread to neighbouring lots. When no clock exists: "Holding life: unavailable from the engine" with the catalog range as a muted note.
- **Buyer card:** one row per outlet - processor, food hub, CSA - with its grade gates and fallback factor, plus "same grade at every outlet" in plain words.
- **Sale gate:** grade, bruise %, chill injury %, quote basis, expected net, and a refusal state that keeps the lot selected and names the next valid outlet and its fallback price.
- **History:** one chain per field and lot - planted May 18 → pollinated → picked Oct 3 → held at 7 °C (chilled 18%) → refused by processor → sold CSA at fallback - filterable, in day order.
- **Primary flow:** Crops desk → pumpkin card → field page → frost or holding warning → enabling action → preview (labour, cost, injury band) → confirm → journal → lot → gate → ticket.

## Data and server needs

- A typed `FieldView` (stage, gddFraction, fruitSet, frostNights, pollination, hand-pick queue, harvest window) instead of `readonly unknown[]` (`protocol.ts:1199`).
- `StorageLotView` gains the holding profile id, safe temperature/RH band, elapsed and window days, chilling share, storage grade and an `unpublishedWindow` flag (`protocol.ts:838-860`).
- Expose the pumpkin frost projection and grade ceiling as structured fields on the alert, not only a sentence (`observe-alerts.ts:1444-1463`).
- Add `hold_produce` to the frontend catalog (`src/farmbench/tools/registry/storage.ts:3099`).
- Surface hive bookings and the bloom window for the field from the apiary seams (`src/farmbench/engine/bees.ts`).
- Put `ContractTermsView` (`desk-views.ts:12`) on the crop page, with each outlet's grade gates and fallback factor.
- Carry the produce grade, bruise and chill shares onto `SaleableLotView` (`protocol.ts:647-679`).

## Accessibility

- Keyboard path: farm map field group (`src/_astro/src/components/game/farm-board.tsx:181-234`) → pumpkin card → field page → action → `ActionDialog` (focus trap, `action-dialog.tsx:64`) → Review → Do it.
- Frost, chill, rot and contract status are icon plus text, never colour alone; the safe band is written as "10-13 °C" next to the dial.
- Numbers in °C, %, lb and dollars, tabular, with the band always attached to the temperature.
- Reduced motion freezes the vine and fruit animations and the hand-pick sweep; sound is opt-in.
- Plain copy for fruit set, chilling injury, bruise grade and contract fallback, with first-use glossary tooltips (new entries needed).

## Player mental model and learnability

- **Prerequisites:** pumpkins need pollination, hand labour and a cool-but-not-cold store; buyers have contracts and can refuse.
- **Likely misconception:** "cold storage is always safer." The holding page must show the 10 °C floor and the chilling penalty as clearly as the warm-rot risk.
- **First success:** a full hand-pick crew clearing a field before the frost with a good grade.
- **Teaching order:** plant window → pollination → hand-pick deadline → bruise handling → holding temperature → buyer gate → fallback.
- **Safe practice:** Practice mode with a warm hold and a chilled hold side by side, and a buyer who refuses without ending the run.

## Usability risks

- **Pumpkins are treated like grain** - prevention: the UI uses produce language, a holding temperature band and bruise grades, and the "Bins & dryer" panel (`crop-desk.tsx:1180-1222`) is renamed for produce lots; recovery: the lot page explains the produce rules.
- **The holding temperature is invisible** - prevention: the store page pins the temperature and the 10-13 °C band; recovery: the chill card names the cause and the already-done injury.
- **A rejected lot is expected to sell elsewhere at the same price** - prevention: the buyer card shows the fallback factor per outlet; recovery: the ticket shows the applied price.
- **A missing holding clock is filled in by the UI** - prevention: unavailable values stay unavailable with the catalog range as a note; recovery: the designer's gap is recorded in the open questions.

## Emotional experience and pacing

- **Before:** harvest-festival warmth - this is the fun crop.
- **During:** physical urgency as the crew works against the frost, then the careful work of sorting and cooling.
- **After:** pride at a packed truck, or a sober moment when a load is refused.
- **Peak and ending:** the peak is the loaded truck leaving the field; the ending is the buyer's ticket. Remove cutesiness, keep the harvest weight.

## Juice and feedback moments

- **Hand-pick sweep** (level 2): the picked rows empty behind the crew and the lot counter fills; reduced motion: final count; sound: soft field chatter, opt-in.
- **Chilling warning** (level 2): the holding dial slips under 10 °C and the band edge turns amber with the injury line; reduced motion: static amber card; sound: one low note, opt-in.
- **Buyer accepts** (level 3): the contract stamp lands on the ticket; reduced motion: final stamp; sound: one warm chime, opt-in.

## Open questions

- Does the catalog's 168-336 h produce holding window drive a live lot clock in the engine, or is only the chilling share persisted?
- Is the chilling threshold better taught by a penalty or by a pre-pick warning?
- Should CSA shares be one buyer or many small settlements?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The hand-pick card shows the Oct 1-20 window, the crew and the frost deadline.
- [ ] Holding temperature and the 10 °C chilling floor are visible at all times.
- [ ] Bruised, immature, chilled and over-held lots earn less at every outlet.
- [ ] A refused lot shows the fallback price and cannot be relabelled into a premium.
- [ ] Any holding-life value the engine does not produce is shown as unavailable, not invented.

## Core dependencies (out of scope)

- Fruit-set, frost injury and produce-grade models are engine calibration (`src/farmbench/engine/crop-quality.ts:744`, `:753-800`, `:2126-2143`).
- Contract gates, fallback factors and specialty prices are catalog and engine truth.
- Settlement, receivables and NAV are engine settlement; the UI reconciles the ticket.
- Any value the engine does not publish keeps an honest unavailable state instead of a UI estimate.

## Progress (2026-12-13)

- **Ledger:** **Partially supported** · status `open` (`gameplay_ux_reports/LEDGER.json`).
- **Area plan:** `_rerun/partials/partial_plan_of_attack-01-consequence-chains.md`.
- **Delivered since the report** (wave run, per the area plan): work-window strip with wrap-around, alert ranking/dedupe/critical floor, HUD deadline pin, herd care-due card.
- **Still open:**
  - No pumpkin page: every field is one generic card in a scrolling desk (`crop-desk.tsx:970-1074`), so the vine, fruit-set and frost story has no home.
  - The harvest deadline is a made-up GDD fraction, not the Oct 1-20 window (`crop-desk.tsx:38`, `:100-118`), and the stand card's forecast band never names a frost night.
  - `harvestReadiness` applies a generic 15% moisture rule to a fruit crop (`crop-plan.ts:338-344`); pumpkin has no grain-moisture harvest gate at all, so the reason line is noise.
  - The holding store would mislead if it did classify pumpkin: `rootGuidance` shows a 4-10 °C band (`lot-quality.ts:480-487`, `:708-755`) whose 4 °C floor is exactly the chilling injury the engine prices at `crop-quality.ts:744`. Today it shows neither, because `ROOT_WORDS` omits pumpkin (`lot-quality.ts:519-537`).
  - The produce holding window (168-336 h) and the persisted chilling share are engine-side only (`crop-quality.ts:753-800`); the protocol's lot view has no field for them (`protocol.ts:838-860`).
  - `hold_produce` exists in the engine (`src/farmbench/tools/registry/storage.ts:3099`) but not in the frontend action catalog (`action-catalog.ts:44-947`), so the player cannot correct a hold temperature from Guided Farm.
  - Frost injury is an alert string, not a card with a projected injury, grade ceiling and salvage price (`observe-alerts.ts:1444-1463`).
  - Pollination is engine-only; there is no hive booking entry in the frontend catalog and no bloom deadline on the field.
  - A refused or chilled lot is not kept selected with the next valid outlet: the sale wizard has no refusal path, only a lot/channel picker (`grain-sale-wizard.tsx:88-141`).
  - No pumpkin, bruise, chilling or fruit-set terms in the glossary (`src/_astro/src/game/glossary.ts:18-422`).
  - `TurnContext.fields` is `readonly unknown[]` (`protocol.ts:1199`), so `crop-desk.tsx:78-98` guesses keys instead of reading a typed contract.
- **Verification:** 2026-12-13 wave audit (area plan wave status); not spot-checked in source in this pass.
