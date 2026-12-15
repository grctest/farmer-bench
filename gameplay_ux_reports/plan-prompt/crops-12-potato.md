# Potatoes - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/crops-12-potato.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - potato is fully modelled as the demanding crop: crop-scoped planter and harvester, a cure outcome with storability and a 1-12% loss per 30 days, a root-store and clamp path, late blight, a hard next-season plow gate and a ware-potato programme, but the dashboard shows almost none of it - the cure forecast and cellar clock are dropped before the UI, the machine picker never states the crop scope, and the guide card says nothing beyond maturity and seed rate.

## What the prompt asks for

- Teach the potato chain end to end: plant, protect, harvest gently, cure, store cold, deliver on contract.
- Make the crop-scoped machines a real requirement, not a recommendation.
- Show blight, PVY and blackleg pressure as weather-driven risks with spray windows.
- Make the cure and cellar clock legible: 10-14 days at 13-16 °C, then 4-10 °C at 90-95% RH, with 1-12% loss per 30 days.
- Show the mandatory next-season plow as a planned obligation.
- Grade honestly: US No. 1 / US No. 2 / sample.
- Guided Farm: an early-spring plan entry, a blight alert card, a harvest banner, a cure countdown and a cellar dashboard.
- Manual: the guide, machine picker, cellar panel, Field drawer and plant/irrigate/scout/spray/vine-kill/harvest/cure/store/deliver actions.
- AI cockpit: a Potato job card with blight pressure, cure status, cellar life and machine/storage decisions.
- A machine gate that groups incompatible machines with a reason and keeps a hire option reachable.
- Cure temperature and days bounded to their bands, and cellar temperature and humidity bounded with the loss clock beside them.
- Accessibility: text-plus-bar clocks with units, a real machine list instead of a dead button, icon + text + colour blight alerts, and 360 px labelled rows.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Potato guide with demanding-crop card, N reference, machine and contract notes | partial | partial | no | The guide card shows only name, category, maturity, seed rate and stand life (`crop-desk.tsx:1686-1740`); the root handling profile gets no card (only `produce` class does, `:284-297`); one potato variety exists (`varieties.json`) |
| Crop-scoped planter and harvester enforced with a clear reason | partial | partial | no | Scope is in the catalog (`equipment.json:837-884`) and enforced at harvest (`registry-work-order-harvest.ts:442-480`), configure (`machinery-configure.ts:207`) and activation (`registry-work-order-activation.ts:1239`); the machine picker lists every machine with no scope or capability filter (`entity-options.ts:183`) and the Equipment desk never shows crop scope (`equipment-desk.tsx:1806-1833`) |
| Blight pressure and spray window | partial | partial | no | `potato_late_blight` is a real pest profile with a 320 degree-day trigger and a 10 h leaf-wetness threshold (`pests.ts:413-426`); pressure feeds the cure forecast (`observe-views.ts:3527-3529`); the Pest desk is generic labels and resistance (`pest-desk.tsx:1380-1649`); no blight alert card exists |
| Harvest bruise/stone preview and cwt | partial | partial | no | Stone load and bruise risk are published for the pass planner (`observe-views.ts:3490-3505`, `field-ops-plan.ts:45-71`); the harvest preview shows a generic outcome (`registry-work-order-harvest.ts:560-660`); lifter breakage adds 6% loss for sugar beet only (`crop-completion-harvest.ts:1293`) |
| Cure countdown 10-14 days with why-cure and storability | partial | partial | no | `potatoCureOutcome` computes curingDays, storability and loss per 30 days (`crop-quality.ts:136-200`); the field cure forecast is published (`observe-views.ts:3505-3545`) but no component reads it and the protocol sale-lot whitelist drops crop quality outlook (`observation.ts:329-360`) |
| Cellar dashboard with temperature, humidity, days, loss and deliver-now | partial | partial | no | Root lots store through `store_root_crop` and `configure_root_store` (`tools/registry/storage.ts:2793`, `:3201`); the storage desk shows structure, clamp condition and held days (`storage-desk.tsx:373-548`, `:960`); lot-quality gives the 4-10 °C band and rot advice (`lot-quality.ts:838-880`) but no projection or recommendation |
| Next-season plow as a real obligation | partial | partial | no | The engine publishes a plow alert (`observability.ts:860-870`) and hard-refuses planting without a completed till after a root crop (`registry-work-order-planting.ts:1414-1430`); a skipped plow costs 15% yield (`crop-completion.ts:1001-1003`); no frontend card shows it |
| Grade US No. 1/No. 2/sample explained | partial | partial | no | The grade is on the lot and in the sale wizard (`lot-quality.ts:441-447`, `grain-sale-wizard.tsx:191-201`); the cure outcome that sets it is not shown (`crop-quality.ts:136-200`) |
| Contract gate and ware-potato programme | partial | partial | no | Potato is a strict sale crop (`timing-curves.ts:1066-1111`) and the ware programme pays 25 ¢/cwt with a cure log and grade certificate (`specialty-contracts.ts:945-981`); no programme card or pre-plant gate explanation exists |
| AI job card with blight, cure, cellar and machine decisions | no | no | partial | The cockpit is a generic job launcher with a strategy brief and log/timeline (`AIScreen.tsx:455-500`, `:812-860`) |

Legend: yes = the surface exists and shows the required information; partial = something exists but a required part is missing or generic; no = nothing player-facing exists; every evidence cell names the component, module or tool.

## Gaps

- The cure clock is computed and thrown away: `potatoCureOutcome` produces curing days, storability and 30-day loss (`crop-quality.ts:136-200`), the field forecast is published (`observe-views.ts:3505-3545`), and the Elysia sale-lot whitelist drops the outlook (`observation.ts:329-360`); `curingDays` on a storage lot is also dropped (`StorageLotView`, `protocol.ts:1475-1512`).
- The machine picker cannot teach the crop scope: every machine is offered (`entity-options.ts:183`) and the scope is only enforced later by the engine (`registry-work-order-harvest.ts:442-480`).
- The plow obligation is a code and a hidden alert, not a card: no frontend component reads `plowRequiredAlert` (`observability.ts:860-870`).
- Blight is a generic pest record with no alert card, no leaf-wetness hours, and no spray cost/benefit (`pest-desk.tsx:1380-1649`).
- The cellar is a storage list, not a dashboard: no projected loss in dollars, no grade trend, no "deliver now" (`storage-desk.tsx:373-548`).
- The ware-potato programme's cure log and grade certificate are not shown as gates (`specialty-contracts.ts:945-981`).
- The guide never states the N reference (200 lb/ac), the root handling profile, or the cure/cellar bands, even though the catalog carries them (`catalog/data/crops/potato.json:103`, `grain-handling.json`).
- The 1,200 ¢/cwt base price and the cwt unit are only legible in the price board (`market-desk.tsx:830-906`), not in the guide or planting dialog.

## Proposed UX

- **Guide card.** "The demanding crop" header with the 200 lb/ac N reference, the crop-scoped machine requirement in words, the cure/cellar profile (`10-14 d at 13-16 °C, then 4-10 °C at 90-95% RH`), the contract note and the next-season plow obligation. One paragraph, not five panels.
- **Machine gate.** A picker that groups "Potato machines" first (planter 4-row, harvester 2-row) and "Other machines - not for potatoes" with a reason on each, plus "Hire a potato crew" always visible and keyboard reachable. Selecting an incompatible machine explains instead of silently refusing later.
- **Blight alert card.** Leaf-wetness hours, pressure, the spray window, product and cost, expected protection and the PHI; after a spray, the pressure and tuber-quality trend move.
- **Harvest panel.** Expected cwt, stone/bruise preview, vine-kill readiness, frost risk and a moisture/fruit-water read; confirm ends in a receipt with cwt, grade, value and "Harvest another field".
- **Cure countdown.** On the cellar card after harvest: days cured, target 10-14, temperature band 13-16 °C, "why cure?" note, and storability estimate; finishing early raises the rot risk and says so.
- **Cellar dashboard.** Temperature, humidity, days in store, projected 30-day loss in dollars, grade trend and a "deliver now" recommendation; changing temperature or humidity previews the new loss without resetting the clock.
- **Plow obligation card.** In the autumn plan: "A root crop leaves a compacted pan; till before the next planting" with a scheduled till action and the 15% yield haircut if skipped.
- **Market desk.** The ware-potato programme card with its gates (cleanout, off-type sample, cure/holding log, grade certificate) and the processor/food-hub/CSA outlet decisions beside the contract channel.

## Data and server needs

- Keep `cropQualityOutlook` (potato cellar rot, outlet grade decision, holding window) in `SALEABLE_LOT_KEYS` and the protocol sale-lot view (`observation.ts:329-360`, `protocol.ts`).
- Add `curingDays` and the sugar/tare fields to `StorageLotView`; the engine lot already has `curingDays` (`observe.ts:1924-1943`) but the protocol omits it (`protocol.ts:1475-1512`).
- Publish the field cure forecast on the typed field contract; the field array is `readonly unknown[]` (`protocol.ts:4214`) and `cureForecast` is only in the observation (`observe-views.ts:3505-3545`).
- Expose machine `crop_scope` to the picker and Equipment desk; the machinery projection already carries `cropScope` (`tools/registry/machinery.ts:693`).
- Surface `plowRequiredAlert` on the field card (`observability.ts:860-870`).
- Add the root-store configuration (temperature, humidity, clamp cover) as a first-class action with typed inputs; `configure_root_store` and `store_root_crop` exist but are raw tools (`tools/registry/storage.ts:2793`, `:3201`).
- Project the ware-potato programme terms and gate states (`specialty-contracts.ts:945-981`).

## Accessibility

- Cure and cellar clocks are text plus a bar, with `°C`, `%`, days and `% loss` spelled out.
- The machine gate is a real list: incompatible machines stay focusable and are announced as "unavailable: requires a potato planter", and the hire option is keyboard reachable.
- Blight alerts pair icon, text and colour.
- Charts have table alternatives and honour reduced motion.
- At 360 px the cellar dashboard stacks temperature, humidity, days and loss as labelled rows with no horizontal overflow, and the cure timer reads as text plus a bar.

## Player mental model and learnability

- **Prerequisites:** the student has managed a grain dryer, a contract crop and a machine upgrade, and can read a cellar temperature.
- **Likely misconception:** potatoes can be stored straight from the field. The cure countdown must show 10-14 days at 13-16 °C before the cellar drops to 4-10 °C.
- **First success:** plant with the potato planter, harvest with the potato harvester, finish a cure, and watch the 30-day loss projection fall in a cool cellar.
- **Teaching order:** the demanding crop, crop-scoped machines, blight scouting and spray, gentle harvest, curing, cellar temperature and humidity, grading and contract delivery, the next-season plow.
- **Safe practice:** the cellar dashboard projects loss before the lot is at risk, and the machine gate names the right machine plus a hire option instead of a dead end.

## Usability risks

- **Booking a generic planter or harvester** - prevention: the picker greys out non-potato machines with a reason; recovery: the order is refused with the correct machine named and a hire option.
- **Skipping or shortening the cure** - prevention: the countdown explains why and flags early finishing as rot risk; recovery: the dashboard shows the projected loss per 30 days.
- **Letting the cellar drift warm** - prevention: temperature and humidity sit on the dashboard with the loss clock; recovery: it recommends cooling or delivery with the dollars.
- **Trusting the grade after a rough harvest** - prevention: the harvest panel previews stone and bruise damage; recovery: the lot card names US No. 1/2/sample and the reason.
- **A cellar sensor missing but shown as cold and safe** - prevention: an unpublished reading reads "not published" with a warning and blocks the loss projection; recovery: the dashboard offers a manual reading or a check.
- **The cure clock restarted by a temperature change** - prevention: the cure card shows days already cured and what a change does to the total; recovery: a spoiled cure says so and projects the storability loss instead of implying a fresh start.
- **A hire option hidden behind a disabled machine** - prevention: the gate names the requirement and keeps hire visible; recovery: hiring is one action with its cost shown.

## Emotional experience and pacing

- **Before:** respect mixed with ambition - the most demanding crop on the farm.
- **During:** constant stewardship: blight alerts, spray windows, a careful harvest, a watched cellar.
- **After:** earned pride at a delivered contract, or a clear account of where the margin leaked.
- **Peak and ending:** the harvest with a clean bruise preview is the peak; the contract delivery from the cellar is the ending. Remove the feeling that the cellar is a safe deposit box.

## Juice and feedback moments

- **Blight alert** (level 3): the alert card pulses once and the field tints; reduced motion: a static card with the leaf-wetness hours; sound: opt-in low tone.
- **Cure completes** (level 2): the 10-14 day timer closes and the storability estimate appears; reduced motion: final values; sound: none.
- **Cellar loss clock** (level 1): the 30-day projection ticks in dollars as temperature moves; reduced motion: static numbers; sound: none.

## Open questions

- How punishing should a warm cellar be before the lesson feels unfair rather than instructive?
- Do students plan the next-season plow, or only react when the card escalates?
- Is the machine gate educational, or just an obstacle before the hire option?

## Acceptance criteria

- [ ] A student can state why potatoes must be cured before storage.
- [ ] A generic planter or harvester is refused with the correct machine named.
- [ ] Blight pressure is visible and a timely spray changes the outcome.
- [ ] The cellar dashboard projects the 30-day loss and recommends an action.
- [ ] Grade US No. 1/2/sample is explained on the lot card.
- [ ] The next-season plow appears as a real obligation.
- [ ] Every irreversible action has a preview and a confirmation.
- [ ] No raw tool name, JSON or machine id appears on a player surface; machines read by name with the crop requirement in words.
- [ ] Cure temperature, days, cellar temperature and humidity are bounded, unit-labelled and defaulted inside their bands, and a value outside the band is explained (chilling below the cellar floor, rot above the cure ceiling) instead of silently clamped.
- [ ] The cellar dashboard shows current readings beside any new setting, projects the 30-day loss in dollars before commitment, and both cure and delivery end in receipts.
- [ ] The machine gate lists incompatible machines with a visible reason and a keyboard-reachable hire option.
- [ ] The dashboard is axe-clean, keyboard complete, and fits 360 px with 44 px targets; a missing reading reads "not published", never a safe zero.
- [ ] A test names the behaviour: a generic planter is refused with the potato planter named and the hire option offered.

## Core dependencies (out of scope)

- The blight/PVY/blackleg disease model and the cure/storability curve.
- Crop-scoped machine enforcement in the equipment catalog.
- Contract-gated settlement and potato market pricing.
- The mandatory next-season tillage rule in the engine.
