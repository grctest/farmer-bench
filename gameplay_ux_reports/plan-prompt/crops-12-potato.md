# Potatoes - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/crops-12-potato.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - potato plants, stresses, harvests, stores and sells through the generic Crop, Storage and Market desks, and the engine models blight, stone damage, cure outcome and cellar rot, but the dashboard has no potato field page, blight card, cure countdown, cellar loss projection, machine-gate explanation, grade reason or next-season plow card, and the harvest card applies a 15% grain-moisture rule to tubers.

## What the prompt asks for

- Teach the potato chain end to end: plant, protect, harvest gently, cure, store cold, deliver on contract.
- Make the crop-scoped machines a real requirement, explained rather than a dead disabled button.
- Show blight, PVY and blackleg pressure as weather-driven risks with spray windows.
- Make the cure and cellar clock legible: 10-14 days at 13-16 °C, then 4-10 °C at 90-95% RH, with 1-12% loss per 30 days.
- Show the mandatory next-season plow as a planned obligation.
- Grade honestly: US No.1 / US No.2 / sample.
- Provide a potato guide, blight alert, machine gate, harvest panel, cure countdown, cellar dashboard, lot card, Market desk, plow card and empty state.
- Keep Guided Farm a demanding-crop teacher, Manual exact and quiet, and the AI cockpit honest about machine and storage decisions.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Read the potato guide with N, machine and cure profile | partial | partial | no | The Crop guide card shows name, category, maturity, seed rate and stand life only (`crop-desk.tsx:864-913`, `crop-plan.ts:257-285`); the 200 lb/ac N reference (`crops/potato.json:103`) and the cure profile never render. |
| Crop-scoped planter and harvester | partial | partial | no | Scope is enforced in the scheduler (`machine-capability.ts:807-822`) against `potato_planter_4row` and `potato_harvester_2row` (`equipment.json:837-890`), but the equipment desk shows no crop scope and the refusal explanation lives only in the engine. |
| Blight alert with spray window | partial | partial | no | The pest desk lists profiles with a threshold (`protocol.ts:986-992,1128-1135`) and spray is generic (`action-catalog.ts:106-114`), but the potato blight pressure and forecast (`crop-quality.ts:62-110,218-240`) are never projected. |
| Harvest with bruise and stone preview | partial | partial | no | The stone pass planner reads stone load against tolerance (`crop-desk.tsx:1079-1089`, `field-pass-planner.tsx:85-110`) and the engine settles stone strikes (`crop-completion-harvest.ts:252-306`), but the harvest form asks only for machine and operator (`action-catalog.ts:135-143`) with no bruise preview or expected cwt. |
| Harvest moisture and vine-kill readiness | partial | partial | no | `harvestReadiness` applies the 15% grain rule (`crop-plan.ts:292-351`, `crop-desk.tsx:1095-1142`) although tuber harvest moisture is 75-80% (`grain-handling.json:270-287`); no vine-kill action or readiness check exists in `action-catalog.ts`. |
| Cure countdown 10-14 days at 13-16 °C | partial | partial | no | The only cure text is one sentence in storage hints (`lot-quality.ts:733-735`); no timer, no temperature, no "why cure?" and no early-finish rot warning, even though the engine computes a cure outcome and forecast (`crop-quality.ts:127-240`). |
| Cellar dashboard with 30-day loss | partial | partial | no | The lot passport shows holding temperature, RH and days (`lot-quality.ts:411-433`) from `protocol.ts:848-853`, and root guidance names the 4-10 °C band (`lot-quality.ts:714-724`); there is no projected loss per 30 days, no grade trend and no deliver-now recommendation. |
| Grade US No.1/No.2/sample with reason | partial | partial | no | The lot line prints `grade` and a discount (`lot-quality.ts:55-62`), but no surface explains which defect moved it; bruise, blight and stone evidence are not in `SALEABLE_LOT_KEYS` (`observation.ts:186-216`). |
| Contract delivery | partial | partial | no | Direct and spot channels exist (`markets.json:20-32,64-81,151-178`) and the sale wizard is generic (`grain-sale-wizard.tsx:13-173`); contract obligations are not shown (`protocol.ts:779-788`). |
| Next-season plow obligation | partial | partial | no | The engine records the plow duty and raises a high-severity alert (`field-history.ts:801-816`, `observe-alerts.ts:1109-1126`), but there is no dedicated obligation card or autumn-plan task; it arrives as one more alert line. |
| Empty state and season review | no | no | no | The catalog empty text is generic (`crop-desk.tsx:845-848`); the recap is money, score and decision counts (`season-recap.ts:295-304`). |

Legend: yes = the surface supports the requirement end to end; partial = some projection or control exists but the decision is incomplete; no = absent.

## Gaps

- The machine gate is invisible until refusal: the equipment desk never explains that a planter or harvester is crop-scoped, and there is no hire option beside the explanation.
- No blight card: pressure, leaf-wetness hours, spray window and cost/benefit from `crop-quality.ts:62-110` are engine-only; the pest desk shows a profile threshold without pressure.
- The cure is a single sentence, not a clock: no 10-14 day countdown, no 13-16 °C band, and no rot-risk warning if the player finishes early (`lot-quality.ts:733-735`; engine cure in `crop-quality.ts:127-240`).
- The cellar has readings but no projection: no loss per 30 days, no grade trend, no deliver-now recommendation, and `StorageLotView` lacks the cure and clamp fields (`protocol.ts:838-858`).
- Harvest readiness is grain logic on a tuber: a 15% moisture gate for a crop harvested at 75-80% (`crop-plan.ts:338-344`; `grain-handling.json:270-287`).
- No bruise, stone or blight reason on the lot card, so US No.1/No.2/sample arrives unexplained.
- No vine-kill action (the stage alias "vine kill = mature" exists in `observability.ts:2031` but no verb or readiness check reaches the player), and the plow obligation has no card - it is only an alert line (`observe-alerts.ts:1109-1126`).
- No potato empty state and no season review of cure or cellar decisions.

## Proposed UX

- **Potato guide:** a "most demanding crop" card with the 200 lb/ac N reference, the crop-scoped machine requirement, the cure/cellar profile and the contract gate.
- **Machine gate:** the planter and harvester pickers accept only the potato machines; a generic machine is greyed out with a reason and a hire option, and a refusal repeats the correct machine name.
- **Blight alert card:** weather-driven pressure, leaf-wetness hours, the spray window and the cost/benefit, with a one-line no-spray consequence.
- **Harvest panel:** expected cwt, stone and bruise warning from the stone planner, and a vine-kill readiness check instead of a grain moisture gate.
- **Cure countdown:** a 10-14 day timer at 13-16 °C with a "why cure?" note; finishing early raises the projected rot risk.
- **Cellar dashboard:** temperature, humidity, days in store, projected 30-day loss, grade trend and a deliver-now recommendation with the dollar stake.
- **Lot and Market desk:** US No.1/No.2/sample with the defect that drove it, plus contract settlement and the lower-grade fallback.
- **Plow obligation card:** the mandatory next-season plow appears in the autumn plan as a scheduled task that escalates if ignored.
- **Empty state:** "No potatoes yet - the demanding crop" with a plant link.
- Primary flow: plan board → machine check → plant → blight watch and spray → vine kill → gentle harvest → cure countdown → cellar dashboard → deliver or sell.

## Data and server needs

- Project the potato blight pressure and cure forecast from `crop-quality.ts:62-110,218-240` into the field and cellar views.
- Extend `StorageLotView` (`protocol.ts:838-858`) with `curingDays`, cure temperature, clamp condition and the 30-day loss projection; the engine already keeps them (`crop-quality.ts:127-240,260-270`).
- Expose the machine crop scope on the equipment desk projection (`protocol.ts:994-1009`) so a refusal can name the right machine and a hire option.
- Add bruise, stone damage, blight and grade-reason fields to `SALEABLE_LOT_KEYS` (`observation.ts:186-216`) and the settlement preview.
- Add a vine-kill action to the action catalog; the plow duty already exists in the engine (`field-history.ts:801-816`) and needs a standing-task projection in the autumn plan, not a new rule.
- Replace the 15% harvest rule with the potato handling profile's harvest moisture and cure inputs (`grain-handling.json:270-287`) in `crop-plan.ts:292-351`.
- Type contract delivery terms (`protocol.ts:779-788`) for the processor, food hub and CSA outlets (`markets.json:64-81,151-178`).

## Accessibility

- The cure and cellar clocks are text plus bar, with units (°C, %, days, % loss) spelled out and never colour alone.
- Machine gates explain themselves in plain language, with a focusable reason and a hire button, not a disabled control alone.
- Blight alerts pair icon, text and colour, and the pressure has a numeric value.
- Charts have table alternatives and honour reduced motion; the cellar trend falls back to a textual days-and-dollars line.
- The harvest and cure forms keep a keyboard path, inline validation and preserved input on error.

## Player mental model and learnability

- **Prerequisites:** the student has managed a grain dryer, a contract crop and a machine upgrade, and can read a cellar temperature.
- **Likely misconception:** potatoes can be stored straight from the field. The cure countdown must show 10-14 days at 13-16 °C before the cellar drops to 4-10 °C.
- **First success:** plant with the potato planter, harvest with the potato harvester, finish a cure, and watch the 30-day loss projection fall in a cool cellar.
- **Teaching order:** the demanding crop, crop-scoped machines, blight scouting and spray, gentle harvest, curing, cellar temperature and humidity, grading and contract delivery, then the next-season plow.
- **Safe practice:** the cellar dashboard projects loss before the lot is at risk, and the machine gate names the right machine plus a hire option instead of a dead end.

## Usability risks

- **Booking a generic planter or harvester** - prevention: the picker greys out non-potato machines with a reason; recovery: the order is refused with the correct machine named and a hire option.
- **Skipping or shortening the cure** - prevention: the countdown explains "why cure?" and flags early finishing as rot risk; recovery: the dashboard shows the projected loss per 30 days.
- **Letting the cellar drift warm** - prevention: temperature and humidity sit on the dashboard with the loss clock; recovery: it recommends cooling or delivery with the dollars.
- **Trusting the grade after a rough harvest** - prevention: the harvest panel previews stone and bruise damage; recovery: the lot card names US No.1/No.2/sample and the reason.

## Emotional experience and pacing

- **Before:** respect mixed with ambition - the most demanding crop on the farm.
- **During:** constant stewardship: blight alerts, spray windows, a careful harvest, a watched cellar.
- **After:** earned pride at a delivered contract, or a clear account of where the margin leaked.
- **Peak and ending:** the harvest with a clean bruise preview is the peak; the contract delivery from the cellar is the ending. Remove the feeling that the cellar is a safe deposit box.

## Juice and feedback moments

- **Blight alert** (level 2; level 3 on first occurrence): the alert card pulses once and the field tints; reduced motion: static card with the leaf-wetness hours; sound: opt-in low tone.
- **Cure completes** (level 2): the 10-14 day timer closes and the storability estimate appears; reduced motion: final values; sound: none.
- **Cellar loss clock** (level 1): the 30-day projection ticks in dollars as temperature moves; reduced motion: static numbers; sound: none.

## Open questions

- How punishing should a warm cellar be before the lesson feels unfair rather than instructive?
- Do students plan the next-season plow, or only react when the card escalates?
- Is the machine gate educational, or just an obstacle before the hire option?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can state why potatoes must be cured before storage.
- [ ] A generic planter or harvester is refused with the correct machine named.
- [ ] Blight pressure is visible and a timely spray changes the outcome.
- [ ] The cellar dashboard projects the 30-day loss and recommends an action.
- [ ] Grade US No.1/No.2/sample is explained on the lot card.
- [ ] The next-season plow appears as a real obligation.

## Core dependencies (out of scope)

- The blight/PVY/blackleg disease model and the cure/storability curve.
- Crop-scoped machine enforcement in the equipment catalog.
- Contract-gated settlement and potato market pricing.
- The mandatory next-season tillage rule in the engine.

## Progress (2026-12-13)

- **Ledger:** Partially supported · open (`LEDGER.json`).
- **Delivered since the report** (relevant wave highlights, `_rerun/partials/partial_plan_of_attack-06-crops-pests-and-perennials.md`):
  - handling profile
- **Still open** (this report's own Gaps):
  - The machine gate is invisible until refusal: the equipment desk never explains that a planter or harvester is crop-scoped, and there is no hire option beside the explanation. - still open
  - No blight card: pressure, leaf-wetness hours, spray window and cost/benefit from `crop-quality.ts:62-110` are engine-only; the pest desk shows a profile threshold without pressure. - still open
  - The cure is a single sentence, not a clock: no 10-14 day countdown, no 13-16 °C band, and no rot-risk warning if the player finishes early (`lot-quality.ts:733-735`; engine cure in `crop-quality.ts:127-240`). - still open
  - The cellar has readings but no projection: no loss per 30 days, no grade trend, no deliver-now recommendation, and `StorageLotView` lacks the cure and clamp fields (`protocol.ts:838-858`). - still open
  - Harvest readiness is grain logic on a tuber: a 15% moisture gate for a crop harvested at 75-80% (`crop-plan.ts:338-344`; `grain-handling.json:270-287`). - still open
  - No bruise, stone or blight reason on the lot card, so US No.1/No.2/sample arrives unexplained. - still open
  - No vine-kill action (the stage alias "vine kill = mature" exists in `observability.ts:2031` but no verb or readiness check reaches the player), and the plow obligation has no card - it is only an alert line (`observe-alerts.ts:1109-1126`). - still open
  - No potato empty state and no season review of cure or cellar decisions. - still open
- **Verification:** 2026-12-13 wave audit; not spot-checked in source.
