# Pumpkins - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/crops-09-pumpkin.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported. Pumpkins are a first-class produce crop on the current dashboard: the crop guide renders a "Produce holding" card with the 10-13 °C / 70-75% RH / 7-14 day band, an explicit "below 10 °C chills the fruit · no grain drying" line, marketing outlets and a per-lot held-days/temperature list (`src/_astro/src/components/game/crop-desk.tsx:281-385`), backed by a chilling flag in the lot passport (`src/_astro/src/game/lot-quality.ts:461-482`) and class-specific produce guidance (`:990-1029`). Pollination is a published field chip with set percentage, shortfall and bee hazard (`src/_astro/src/game/crop-plan.ts:286-313`). What is missing is the labour and contract fantasy: the harvest action exposes only a machine and an operator (`src/_astro/src/game/action-catalog.ts:264-272`), there is no crew-size/hours/cost picker, and the contract gate is never explained before planting or harvest.

## What the prompt asks for

- Teach that pumpkins are contract-gated, hand-harvested and pollination-critical, not a grain.
- Make bloom → pollinators → fruit set the strongest visible effect in the game.
- Show hand harvest as real labour: crew size, hours, cost.
- Make the holding window urgent: 7-14 days at 10-13 °C, chilling below 10 °C, no grain-bin logic.
- Cover the contract gate and the direct-market fallback.
- Guided Farm: plan board, flowering pollination card, hand-harvest banner, cool-holding card, contract delivery screen.
- Manual: crop guide, crew picker, holding-space panel, field drawer and plant/pollinate/scout/harvest/hold/sell actions.
- AI cockpit: job card with pollination status, labour demand, holding life and contract decisions.
- A buyer picker with volume, price and delivery window; a crew picker grouped by availability with hours bounded to the work day.
- A holding temperature dial bounded to the produce band with a chilling line and a days stepper, updating shelf life before saving.
- Accessibility: text-plus-bar countdown, units on the crew form, player temperature unit, reduced motion, 360 px stacking, 44 px targets, axe-clean.

## Current UX support

Legend: yes = surface exists and shows the required information; partial = something exists but a required part is missing or generic; no = nothing player-facing exists.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Pumpkin guide with produce / pollination badges | partial | partial | no | Crop guide lists name/category/maturity/seed rate/stand life (`crop-desk.tsx:1690-1744`); produce card adds "Produce holding" and a pollination badge (`:319-331`); no hand-harvest or contract badge |
| Cool-holding band 10-13 °C, 70-75% RH, 7-14 days, chill below 10 °C | yes | yes | no | Produce card prints the full band and "no grain drying" (`crop-desk.tsx:333-343`); constants in `lot-quality.ts:597-602` |
| Chilling injury shown as a warning, not preservation | yes | yes | no | Lot passport adds a danger line below 10 °C (`lot-quality.ts:461-482`); produce guidance repeats the chilling risk (`:994-997`) |
| Pollination status / fruit set | partial | partial | no | Field chip shows `factor` as "% set", shortfall and bee hazard (`crop-plan.ts:286-313`); produce card shows the pollination effect as a badge (`crop-desk.tsx:319-324`) |
| Hive cost and expected pounds | no | no | no | Pollination chip carries factor/shortfall/hive risk only (`crop-plan.ts:286-313`); no cost or yield range |
| Contract gate before planting | no | no | no | Contract book lists signed contracts with delivery, price, moisture and shortfall (`contract-book.tsx:131-229`); no link from the crop guide or planting action |
| Crew size, hours and labour-cost picker | no | no | no | Harvest action exposes only `machine_id` and `operator` (`action-catalog.ts:264-272`); worker readiness picker exists but is unused here (`entity-options.ts:50-138`) |
| Holding panel with shelf-life bar and "deliver now" | partial | partial | no | Produce card lists held days, window and temperature, and flags "past the holding window" (`crop-desk.tsx:357-382`); storage risk table shows window exceeded (`storage-desk.tsx:811-881`) |
| Holding temperature / days controls with projected grade | no | no | no | Storage desk is read-only guidance and flags (`storage-desk.tsx:240-361`); no dial, stepper or dollar projection |
| Bruise / grade reason on the lot | partial | partial | no | Lot quality shows grade discount, dockage, wet holding and sample-grade reasons (`lot-quality.ts:39-218`); no pumpkin-specific bruise line |
| Contract delivery and direct-market fallback | partial | partial | no | Outlets are printed on the produce card, including "sell direct or on contract" (`crop-desk.tsx:350-355`); contract-or-direct trade-off is not explained |
| Sale estimate in pounds with unit | partial | partial | no | Sale estimate is quantity/price/grade/moisture based and labelled an estimate (`sale-estimate.ts:28-44`); holding age is not on the ticket |
| Empty state / lesson | no | no | no | Crop guide shows "No crops in the catalog" only (`crop-desk.tsx:1698-1702`) |

## Gaps

- **Harvest has no crew.** `harvest_field` exposes only machine and operator (`action-catalog.ts:264-272`), so the hallmark hand-harvest labour is never staged or costed. The ready-made worker picker with reasons (`entity-options.ts:50-138`) is not wired to it.
- **The contract gate is invisible.** The contract book (`contract-book.tsx:131-229`) never appears on the crop guide (`crop-desk.tsx:1690-1744`) or the planting action, so a player learns the gate only at settlement.
- **Holding is a list, not a clock.** Held days and temperature are printed (`crop-desk.tsx:357-382`) with no remaining shelf-life bar, projected grade or "deliver now" recommendation.
- **No holding controls.** The storage desk repeats guidance and flags but explicitly says "threshold unavailable (not published)" where a gate is missing (`storage-desk.tsx:293-321`); there is no dial or stepper.
- **Pollination has no economics.** The chip gives a settled-looking set percentage (`crop-plan.ts:286-313`) with no hive cost or expected pounds.
- **No pumpkin-specific empty state or lesson.**

## Proposed UX

- **Guide card.** "Specialty · hand-harvested · pollination-critical" badges plus the produce-holding strip already present (`crop-desk.tsx:281-385`); add a one-line contract note: "Pumpkins need a signed buyer or a direct outlet before planting."
- **Contract gate card.** On the plan board, before planting: "No buyer signed — the lot would sell at the fallback. Find a buyer at the Market desk." Button opens the **contract book** with the crop preselected; a buyer picker shows volume left, price and delivery window per option.
- **Pollination card at flowering.** Hives needed, provider picker, hive stepper, cost and expected extra pounds as a labelled range valued at the current ¢/lb, marked "estimate until harvest". Reuse the field chip as the status line.
- **Hand-harvest dialog.** Crew picker grouped by availability with disabled workers keeping their reason (`entity-options.ts:123-138`), hours bounded to the work day, cost per acre, expected pounds and the weather window. Confirm shows actual hours and a receipt: crew, hours, labour cost, pounds picked, round spent, with "Pick another field" beside "Done".
- **Cool-holding panel.** Temperature dial bounded to 10-13 °C with a named 10 °C chilling line, days stepper, and a text-plus-bar shelf-life bar showing days held, days left and projected grade. Changing the setting previews the new shelf life without resetting the clock; a missing reading reads "not published" (`storage-desk.tsx:305-306` supplies the precedent).
- **Lot card and Market desk.** Pounds, grade, bruising, holding age, channel and one-line reasons for each deduction (`lot-quality.ts:39-218`); contract delivery beside the direct/CSA/food-hub fallback.
- **Empty state.** "No pumpkins yet" with a "specialty crop, real contract" lesson and one action. Reuse **Records/Crop guide**, **field card**, **action dialog**, **holdings**, **contract book**, **market desk**, **suggestions** and the **AI cockpit**; add no new desk.

## Data and server needs

- Publish the hand-harvest requirement (crew, hours, cost) on the harvest action input so the dialog can preview it; today only machine and operator are exposed (`action-catalog.ts:264-272`).
- Add hive cost and expected pounds to the pollination projection that currently carries factor/shortfall/hive risk (`crop-plan.ts:286-313`).
- Project signed-contract state per crop to the plan board so the gate can be explained before planting (`contract-book.tsx:131-229`).
- Carry holding age, shelf life remaining and projected grade into the storage lot view; the passport already has `elapsedHoldingDays`, `holdingWindowDays` and `holdingTempC` (`lot-quality.ts:378-405`).
- Redaction: unpublished temperature/humidity must read "not published", never a comfortable default.

## Accessibility

- The holding countdown is text plus a bar, never colour alone; the chilling threshold is named in text (`lot-quality.ts:478-481`).
- The crew picker is keyboard operable; disabled workers keep a text reason (`entity-options.ts:76-115`); hours validate inline with `role="alert"` (`action-dialog.tsx:448,1184`).
- Temperature uses the player's chosen unit with the threshold named; tabular figures for all counts.
- At 360 px the hand-harvest dialog and holding panel stack to one column with no horizontal overflow, steppers 44 px, reduced motion honoured (`juice.ts:4-34`).

## Player mental model and learnability

- **Prerequisites:** managed a pollination-dependent crop and a contract; knows a crew costs hours.
- **Likely misconception:** pumpkins store like grain. The holding panel shows the produce band, chilling below 10 °C and no bin/drying logic (`crop-desk.tsx:333-343`).
- **First success:** sign one buyer, plant, get fruit set with hives, hand-pick with a small crew, deliver inside the window.
- **Teaching order:** contract gate, warm ground and planting, pollination, hand-harvest labour, cool holding and chilling, delivery or direct market.
- **Safe practice:** contract and labour previews show costs before commitment; holding versus immediate delivery compares without penalty.

## Usability risks

- **Planting with no buyer** - prevention: plan board warns with a route to the contract book; recovery: guide offers the direct outlet.
- **Holding too long or too cold** - prevention: shelf-life bar and named chilling warning; recovery: panel recommends delivery and shows grade loss.
- **Underestimating hand harvest** - prevention: dialog previews crew, hours and cost; recovery: actual hours on the receipt with a queued start.
- **Trusting a contract delivery** - prevention: grade, bruising and holding age shown before dispatch; recovery: rejection reason plus direct fallback.
- **Worker looks available but is disabled** - prevention: stay listed with reason and skip by default (`entity-options.ts:123-138`); recovery: next available worker or queued start.
- **A missing temperature reading treated as safe** - prevention: "not published" warning; recovery: manual reading or check.

## Emotional experience and pacing

- **Before:** special-occasion energy of a late-spring crop.
- **During:** busy flowering and harvest with frost and shelf-life clocks running.
- **After:** a delivered contract or a legible direct-market scramble.
- **Peak and ending:** first loaded hand-harvest (juice 2) is the peak; contract delivery screen is the ending. Remove the feeling that holding is free.

## Juice and feedback moments

- **Fruit set** (level 3): small pumpkins appear and the set estimate ticks; reduced motion: fruit glyph and number; sound: none.
- **Hand harvest** (level 2): crew moves down the row and pounds count; reduced motion: total with row highlight; sound: opt-in thump.
- **Holding clock** (level 1): days bar shrinks and turns amber; reduced motion: static text countdown; sound: none.

## Open questions

- How much holding time teaches the window without trapping the player?
- Is a contract required too long, or should a direct outlet be available from the first pumpkin?
- Do players read the bruising grade, or only the final price?

## Acceptance criteria

- [ ] Before planting, the player understands pumpkins need a buyer and hand labour.
- [ ] Pollination status and fruit set are visible through flowering.
- [ ] The hand-harvest dialog previews crew cost and expected pounds.
- [ ] Holding past the window or below 10 °C produces an explained loss.
- [ ] A bruised or immature lot earns less with the reason shown.
- [ ] A contract rejection offers a direct-market fallback.
- [ ] Every irreversible action has a preview and confirmation.
- [ ] No raw tool name, JSON or worker/buyer id appears on a player surface.
- [ ] Crew hours and hive counts are bounded, unit-labelled and defaulted; unavailable workers carry a visible reason.
- [ ] The holding panel names the chilling threshold and shows days held beside shelf life left; missing reads "not published".
- [ ] Hand harvest ends in a receipt; countdown is text plus bar, axe-clean, fits 360 px with 44 px targets.

## Core dependencies (out of scope)

- The strongest-pollination yield model and publishing hive cost/expected pounds.
- Produce holding and chilling-injury model and shelf-life projection.
- Contract-gated settlement and direct-market pricing.
- Hand-labour capacity and crew costing in the scheduler/work orders.
