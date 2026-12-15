# Pumpkins - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/crops-09-pumpkin.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - pumpkins carry a real produce profile, the strongest pollination response in the game, a modelled hand-harvest crew and a fresh-market cool-holding programme, and the produce guide card shows the 10-13 °C holding band with outlets, but there is no crew picker on the harvest, no dedicated holding panel with a shelf-life clock, and the contract that gates the crop is never explained before planting.

## What the prompt asks for

- Teach that pumpkins are a contract-gated, hand-harvested, pollination-critical specialty crop, not a grain.
- Make the strongest pollination effect in the game legible: bloom, pollinators, fruit set.
- Show hand harvest as real labour: crew size, hours, cost.
- Make the holding window urgent: 7-14 days at 10-13 °C, chilling injury below 10 °C, no grain-bin logic.
- Cover the contract gate and the direct-market fallback.
- Guided Farm: a late-spring plan entry, a flowering pollination card, a hand-harvest banner, a cool-holding card and a contract delivery screen.
- Manual: the guide, crew picker, holding-space panel, Field drawer and plant/pollination/scout/hand-harvest/hold/sell actions.
- AI cockpit: a Pumpkin job card with pollination status, labour demand, holding life and contract decisions.
- A buyer picker with volume, price and delivery window, and a crew picker grouped by availability with hours bounded to the work day.
- A holding temperature dial bounded to the produce band with a chilling line and a days stepper, updating shelf life before saving.
- Accessibility: text-plus-bar countdowns, units on the crew form, the player's temperature unit, reduced motion, and 360 px stacking with 44 px targets.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Pumpkin guide with specialty, hand-harvest and pollination badges | partial | partial | no | The guide card lists name, category, maturity, seed rate and stand life (`crop-desk.tsx:1686-1740`); the produce card adds a "Produce holding" badge and a pollination badge (`:324-330`); no hand-harvest or contract badge exists |
| Cool-holding profile 10-13 °C, 70-75% RH, 7-14 days, chilling below 10 °C | partial | partial | no | The produce card prints the band and "below 10 °C chills the fruit · no grain drying" (`crop-desk.tsx:331-341`); constants live in `lot-quality.ts:582-591`; the lot passport flags a chilled holding temperature (`lot-quality.ts:458-480`) |
| Pollination status and fruit-set boost | partial | partial | no | The strong effect is shown as a badge (`crop-desk.tsx:317-322`), and the field risk chip shows set % and shortfall at flowering (`crop-plan.ts:266-287`); hive density is 1/ac with sensitivity 1 (`bees.ts:638`); no cost or expected pounds |
| Contract gate before planting | no | no | no | Pumpkin is a contract-discounted crop and a strict sale crop (`timing-curves.ts:1066-1111`), and a sale without a signed buyer is refused (`market-sale-paths.ts:125-129`); the guide and plan never mention it; harvest still settles at the 0.8x fallback (`crop-completion-harvest.ts:958-970`) |
| Hand-harvest crew, hours and cost | partial | partial | no | The engine requires crew 3, 8 h/ac, $120/ac (`capacity.ts:174-183`) and returns `QUEUED` with `HAND_HARVEST_CREW_REQUIRED` plus the labour row (`registry-work-order-harvest.ts:579-604`); the harvest action exposes only machine and operator (`action-catalog.ts:260-268`) and no crew input exists (`action-fields.ts` harvest) |
| Holding panel with shelf-life bar, days held and "deliver now" | partial | partial | no | The produce card lists stored lots with days held / window, temperature and "past the holding window" (`crop-desk.tsx:355-380`); the lot passport shows held days, temp and RH (`lot-quality.ts:375-541`); `hold_produce` is only a generic Manual tool |
| Frost and bruise consequences | partial | partial | no | Frost injury and bruise grade ceilings are modelled (`crop-quality.ts:1100-1140`); the harvest preview surfaces frost risk only through a generic outcome line (`registry-work-order-harvest.ts:508-565`) |
| Fresh-market programme with holding log and hand-harvest record | partial | partial | no | `fresh_pumpkin` terms exist at 1 ¢/lb over a 4 ¢/lb lot with three documents (`specialty-contracts.ts:890-915`); the Contract book shows signed contracts and max moisture only (`contract-book.tsx:113-251`) |
| Market outlets and direct fallback | partial | partial | no | Outlets (direct local, CSA, food hub) are projected (`observation.ts:4832-4893`) and printed on the produce card (`crop-desk.tsx:348-354`); the contract-or-direct story is not explained anywhere |
| Sale estimate in pounds with grade, bruising and holding age | partial | partial | no | The sale wizard shows a pounds-based estimate and gate (`grain-sale-wizard.tsx:99-166`, `sale-estimate.ts:35-143`); the moisture gate correctly says it applies to bushel lots only (`sale-estimate.ts:235-241`); holding age is not on the ticket |
| AI job card with pollination, labour and holding decisions | no | no | partial | The cockpit is a generic job launcher with a strategy brief and log/timeline (`AIScreen.tsx:455-500`, `:812-860`) |

Legend: yes = the surface exists and shows the required information; partial = something exists but a required part is missing or generic; no = nothing player-facing exists; every evidence cell names the component, module or tool.

## Gaps

- The harvest form has no crew: the work order tells the player a hand crew is required only after they submit (`registry-work-order-harvest.ts:579-604`), and `HAND_HARVEST_CREW_REQUIRED` has no dedicated language entry, so it falls back to a humanised code (`language.ts:377-391`).
- The contract gate is invisible until it bites: the guide says nothing, and the strict refusal arrives at sale (`market-sale-paths.ts:125-129`) after a whole season of work.
- Holding is a passive list, not a clock: the produce card shows days held but no remaining shelf-life bar, no projected grade loss, and no "deliver now" recommendation (`crop-desk.tsx:355-380`).
- Pollination is a settled-looking percentage with no hive cost and no expected pounds (`crop-plan.ts:266-287`), even though the engine publishes hive need and shortfall (`observability.ts:790-827`).
- Bruise and frost reasons are buried in a generic outcome line; the lot card shows grade but not why (`lot-quality.ts:441-447`).
- The fresh-market programme's cool-holding log, hand-harvest record and grade certificate are never listed as gates (`specialty-contracts.ts:890-915`).
- No crew picker groups workers by availability with reasons, even though the workforce projection exists (`entity-options.ts:32-140`).
- No pumpkin-specific empty state or lesson exists.

## Proposed UX

- **Guide card.** Header with "Specialty · hand-harvested · pollination-critical" badges, the May 10-Jun 10 window, the Oct 1-20 harvest window, and a holding-profile strip: `10-13 °C · 70-75% RH · 7-14 days · below 10 °C is chilling, not preservation`. Outlets with their channel type follow.
- **Contract gate card.** On the plan board, before planting: "Pumpkins need a signed buyer or a direct outlet. Without one the lot sells at the 0.8x fallback, and the strict sale path can refuse it." A button opens the Market desk with the crop preselected.
- **Pollination card at flowering.** Hives needed (`1/ac`), provider picker, hive stepper, cost, expected extra pounds as a range, and the range valued at the current ¢/lb on one line, marked "estimate until harvest".
- **Hand-harvest dialog.** Crew picker grouped by availability with disabled workers keeping their reason, hours bounded to the work day, cost per acre, expected pounds and the weather window; confirm shows the actual hours and a receipt with "Pick another field" and "Done".
- **Cool-holding panel.** Temperature dial bounded to the produce band with a labelled 10 °C chilling line, days stepper, and a shelf-life bar showing days held, days left and a projected grade at delivery. Changing the setting previews the new shelf life without resetting the clock.
- **Lot card.** Pounds, grade, bruising, holding age, contract or spot channel, and a one-line reason for each deduction.
- **Market desk.** The fresh-market programme card with its three gates and the direct channels beside the contract channel.
- **Empty state.** "No pumpkins yet" with a "specialty crop, real contract" lesson and one action.

## Data and server needs

- Publish the hand-harvest requirement (crew, hours, cost) on the harvest action input so the dialog can preview it; it is already returned in the work-order result (`registry-work-order-harvest.ts:579-604`).
- Add hive cost and expected pounds to the pollination projection, which currently carries factor, shortfall, hivesRequired and hivesEffective only (`observability.ts:808-827`).
- Project the signed-contract state per crop to the plan board so the gate can be explained before planting (`timing-curves.ts:1066-1111`).
- Surface the fresh-market programme terms and gate states (`specialty-contracts.ts:890-915`) in the crop guide or market desk.
- Carry holding age, grade trend and shelf life remaining into the saleable-lot view; the lot already has holding fields (`protocol.ts:1470-1512`) but not a projected grade.
- The field array is `readonly unknown[]` (`protocol.ts:4214`), so a pumpkin fruit-set readout has no typed contract.

## Accessibility

- The holding countdown is text plus a bar, never colour alone, and the chilling threshold is named in text.
- The crew picker is keyboard operable, disabled workers keep a text reason, and the hours field validates inline with `role="alert"`.
- Temperature uses the player's chosen unit with the safety threshold named.
- At 360 px the hand-harvest dialog and holding panel stack to one column with no horizontal overflow, and every stepper is 44 px.
- Hand-harvest animation respects reduced motion, and the receipt remains fully readable with motion off.

## Player mental model and learnability

- **Prerequisites:** the student has managed a pollination-dependent crop and a contract, and knows a crew costs hours.
- **Likely misconception:** pumpkins store like grain. The holding panel must show 7-14 days at 10-13 °C and chilling below 10 °C, with no bin or drying logic.
- **First success:** sign one buyer, plant, get fruit set with hives, hand-pick with a small crew and deliver inside the holding window.
- **Teaching order:** the contract gate, warm ground and planting, pollination, hand-harvest labour, cool holding and chilling injury, delivery or direct market.
- **Safe practice:** contract and labour previews show costs before commitment, and holding versus immediate delivery can be compared without a penalty.

## Usability risks

- **Planting with no buyer** - prevention: the plan board blocks or warns with a route to the market desk; recovery: the guide offers the direct outlet path.
- **Holding too long or too cold** - prevention: the shelf-life bar and a chilling warning below 10 °C; recovery: the panel recommends delivery and shows the grade loss.
- **Underestimating hand harvest** - prevention: the dialog previews crew, hours and cost; recovery: actual hours appear after, with a queued-start option.
- **Trusting a contract delivery** - prevention: grade, bruising and holding age are shown before the truck leaves; recovery: a rejection shows the reason and the direct-market fallback.
- **A worker who looks available but is disabled at the crew step** - prevention: unavailable workers stay listed with their reason and the default skips them; recovery: the dialog offers the next worker or a queued start.
- **Holding days read as reset when the temperature changes** - prevention: days already held and shelf life left sit beside any new setting; recovery: an already-lost window is stated plainly with a delivery recommendation.
- **A missing temperature reading treated as safe** - prevention: an unpublished sensor value reads "not published" with a warning; recovery: the panel offers a manual reading.

## Emotional experience and pacing

- **Before:** the special-occasion energy of a late-spring specialty crop.
- **During:** a busy flowering-and-harvest stretch with frost and shelf-life clocks running.
- **After:** either a delivered contract or the scramble of a direct-market sale, both legible.
- **Peak and ending:** the first loaded hand-harvest is the peak; the contract delivery screen is the ending. Remove the feeling that holding is free.

## Juice and feedback moments

- **Fruit set** (level 3): small pumpkins appear under the bloom and the estimate ticks up; reduced motion: a fruit icon and the number; sound: none.
- **Hand harvest** (level 2): the crew moves down the row and the pound total counts; reduced motion: the total with a row highlight; sound: opt-in soft thump.
- **Holding clock** (level 1): the days-remaining bar shrinks and turns amber; reduced motion: a static text countdown; sound: none.

## Open questions

- How much holding time should a student get to feel the window without being trapped by it?
- Is a contract required for too long, or should a direct outlet be available from the first pumpkin?
- Do players read the bruising grade, or only the final price?

## Acceptance criteria

- [ ] A student understands before planting that pumpkins need a buyer and hand labour.
- [ ] Pollination status and fruit set are visible through flowering.
- [ ] The hand-harvest dialog previews crew cost and expected pounds.
- [ ] Holding past the window or below 10 °C produces a clear, explained loss.
- [ ] A bruised or immature lot earns less with the reason shown.
- [ ] A contract rejection offers a direct-market fallback.
- [ ] Every irreversible action has a preview and a confirmation.
- [ ] No raw tool name, JSON or worker/buyer id appears on a player surface; crews and buyers are chosen by name.
- [ ] Crew hours and hive counts are bounded, unit-labelled and defaulted, and unavailable workers carry a visible reason.
- [ ] The holding panel shows the player's temperature unit, the chilling threshold by name, and days held beside shelf life left; a missing reading reads "not published".
- [ ] Hand harvest shows cost and expected pounds before commitment and ends in a receipt.
- [ ] The holding countdown is text plus bar (never colour alone), is axe-clean, and the dialogs fit 360 px with 44 px targets.
- [ ] A test names the behaviour: a holding temperature below 10 °C renders a chilling-injury warning, not a longer shelf life.

## Core dependencies (out of scope)

- The strongest-pollination yield model.
- The produce holding and chilling-injury model.
- Contract-gated settlement and direct-market pricing.
- Hand-labour capacity and crew costing in the scheduler.
