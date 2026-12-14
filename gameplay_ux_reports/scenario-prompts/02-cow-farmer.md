# Cow farmer (dairy / beef cattle only) - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/02-cow-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Dairy desk is the strongest livestock surface in the build (tank gauge with teaching bands, dump share, cooler and withdrawal status), and the Herd page covers reproduction, reserves and sale blocks, but cattle have no Cattle card or herd header, calving/colostrum/dry-off live only as uncurated tool verbs, and the milk ticket, SCC attribution and standstill UI do not exist.

## What the prompt asks for

- Read the herd by stage (lactating, dry, pregnant, calf, feeder), calving dates, feed cover, tank temperature and manure standing on one screen.
- Acquire and house dairy cows, cow-calf pairs or feeders at a published price with capacity and pasture/feed needs shown before the truck arrives.
- Reproduce: breed naturally or by AI, read heat and gestation, pregnancy-check, assist a difficult birth, give colostrum in time.
- Feed well: TMR or a phase ration with bunk space, transition penalty and reserve days visible.
- Milk and grow: collect milk, cool the tank, read components and SCC, dry off, follow a calf to finish weight.
- Stay healthy and legal: treat, call a vet, honour withdrawal, keep movement certificates and standstills straight, handle manure within setbacks and winter bans.
- Sell honestly: milk lots, cull cows, calves and graded carcasses each on a readable ticket.
- Close the year: a recap reconciling cash, herd value and NAV.
- A Cattle card, a Herd screen with Home/Dairy/Breeding/Feed/Health/Manure/Sell/History tabs, tank and calving-pen cards, a manure gauge and suggestion cards.
- Full keyboard path, non-colour status, units, chart alternatives, reduced motion, 8th-grade copy.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Cattle card with cows, lactating, calves due, tank, feed days, manure, alert | partial | no | no | `farm-board.tsx:50-53` maps cattle/dairy to a `COW` badge; `farm-board.tsx:237-288` one chip per herd with health band and alert words; no stage counts, tank or manure |
| Herd header (stage counts, tank, SCC, feed days, manure days, withdrawal, standstill) | partial | partial | no | `dairy-desk.tsx:241-275` summary chips (herds, milk, dumping, cooler down, withdrawal); `animals-desk.tsx:630-644` Herd page header is id plus species only |
| Herd screen with Home/Dairy/Breeding/Feed/Health/Manure/Sell/History tabs | partial | partial | no | `animals-desk.tsx:517-548` has Home, Feed, Health, Breeding, Sell, History; Dairy is a separate desk (`office-dialog.tsx:80-84`) and Manure another (`office-dialog.tsx:157-162`) |
| Tank card: milk kg, fat/protein, SCC, cooler condition, dump | partial | partial | no | `dairy-desk.tsx:143-203` tank temperature gauge and bands, dump share, cooler badge, product units, lactation day, withdrawal; `dairy-plan.ts:74-88` has no fat, protein or SCC fields |
| Lactation curve and dry-off date | partial | partial | no | `dairy-desk.tsx:175-180` shows lactation day only; `herd-plan.ts:433-467` has a Lactating stage but no curve; `dry_off` exists only as a `husbandry_task` verb (`registry-livestock-husbandry.ts:114,1580`) |
| Parlor/robot card stating milking is possible | partial | partial | no | `action-catalog.ts:302-352` has bind-tank, cool-tank, service-cooler, mastitis and dairy-status actions; `livestock.ts:97` says dairy collect needs a parlor or robotic milker, but no card states readiness |
| Breeding: calendar, heat, gestation bar, pregnancy check, sync, ET, dystocia, colostrum | partial | partial | no | `animals-desk.tsx:722-729` breeding tab is a repro timeline plus lifecycle rows; `herd-plan.ts:241-273`; colostrum and `parturition (assist)` are uncurated `manage_livestock` verbs (`livestock.ts:97`); newborns are projected (`observe-views.ts:3595-3627`) but never shown |
| Feed: TMR, bunk space, reserve coverage, transition preview | partial | partial | partial | `animals-desk.tsx:701-710` Feed tab; `herd-plan.ts:371-420` reserve meters; `herd-plan.ts:557-562` ration summary; no TMR components, bunk space or transition preview |
| Health: BCS, lameness, mastitis, vaccine history, withdrawal, movement cert, standstill | partial | partial | no | `animals-desk.tsx:355-382` condition gauge; `herd-plan.ts:486-522` carries condition score as detail text; withdrawal clocks `herd-plan.ts:281-329`; standstill/movement only as `manage_livestock` verbs |
| Manure: storage level, MMP, applications, N/P/K, setbacks, winter ban | partial | partial | no | `manure-desk.tsx:187-469`; storage gauges `manure-plan.ts:45-82`; MMP card `91-116`; setbacks `192-208`; winter warnings `209-220`; spread wizard `manure-spread-wizard.tsx:85` |
| Sell: milk ticket, cull quote, calf lots, carcass grade | partial | partial | partial | `animals-desk.tsx:730-744` cull quote; `sell-livestock`/`sell` actions (`action-catalog.ts:283,446`); the tank gate dumps automatically (`lifecycle-verbs.ts:47-51`); no milk component ticket |
| Warnings: heat, mastitis, lameness, warm tank, manure near full, winter ban, standstill | partial | partial | no | `farm-board.tsx:102-108`; `animals-desk.tsx:460-480`; `suggestions.ts:222-258`; `manure-plan.ts:209-220`; `journal-panel.tsx:55-60` |
| Workers/automation with a manual fallback | partial | partial | no | `workforce-panel.tsx:36-146`; parlor and robotic milker are equipment records; `plan-tray.tsx` stages sequences but not "milk, then cool, then sell" |
| AI cockpit herd view with calls, deltas and rejected codes | no | no | no | `AIScreen.tsx:806-825` raw logs; `decision-trace-panel.tsx` groups calls by tool with error codes but no herd entity |
| Season recap reconciling cash, herd value and NAV | partial | partial | no | `season-recap.ts:139-163` shows settled cash/debt/NAV and an estimated herd value ( livestock + apiary ), growing crops and inventory; no dairy-only margin |

Legend: yes = reachable and complete for the requirement; partial = reachable but missing state, preview or recovery; no = absent from that mode.

## Gaps

- `farm-board.tsx:237-288` renders cattle as one generic chip; the stage mix (lactating, dry, pregnant, calf, feeder), tank temperature and manure standing are not on the card even though `view-model.ts:42-60` carries calving due, product units and withdrawal.
- `dairy-desk.tsx` and `animals-desk.tsx` are separate rooms: the prompt's one Herd screen with a Dairy tab does not exist, and nothing links a milk-room row to its Herd page.
- `dairy-plan.ts:74-88` `DairyHerdRow` omits SCC, fat and protein even though `DAIRY_KEY` already recognizes `scc` (`dairy-plan.ts:102-103`), `milk_test` is a curated action (`action-catalog.ts:646`) and `glossary.ts:208` defines SCC.
- No dry-off curve or confirmation surface; `dry_off` is buried in the `husbandry_task` enum (`registry-livestock-husbandry.ts:1580`) and the guidance says dry-off before 200 days is uneconomical (`:169`).
- Calving assistance, colostrum and pregnancy checks are uncurated verbs inside `manage_livestock`; the newborns and cold-wet risk the engine already projects (`observe-views.ts:3595-3627`) are not rendered anywhere.
- No pregnancy-check, sync-protocol or embryo-transfer card; `herd-plan.ts:241-273` only reads what the breed action wrote.
- The tank card shows temperature but not milk kilograms, components or the SCC deduction, so the milk ticket cannot teach why the price moved.
- No movement-certificate or standstill panel; `standstill_status` and `movement` exist only as tool verbs (`livestock.ts:97`).
- `livestock.ts:97` is a 400-word tool description that leaks into the UI wherever `action.description` is shown - a jargon wall at exactly the wrong moment.
- No calving-pen card, manure gauge on the cattle surface, or "dairy, then manure" chore sequence.

## Proposed UX

- **Cattle card:** a COW-styled tile with cows by stage (3 lactating, 2 dry, 1 calf), calves due in 12 d, tank temperature chip, feed days, manure standing and one alert icon; Enter opens the Herd screen.
- **Herd screen header:** stage counts as small chips, tank temperature, SCC chip, feed days, manure days, withdrawal chip and standstill chip; an autonomy badge on the right.
- **Dairy tab:** the existing Milk room card, extended with milk kg, fat/protein and SCC, each labelled settled or estimate; the cooler action and a dump explanation ("the sale gate dumps when the tank is warm - no manual dump exists") kept honest.
- **Breeding tab:** a calving calendar strip, the gestation bar with days left, pregnancy-check status, a dystocia-risk card with "Assist birth" and "Give colostrum" as primary actions when due.
- **Feed tab:** current ration card, reserve cover, bunk space, and a switch dialog that shows the transition penalty before applying.
- **Health tab:** body condition, lameness and mastitis cards, treatment log, withdrawal countdown, movement-certificate and standstill rows; every block links to its fix.
- **Manure tab:** embeds the existing Manure desk summary with storage level, MMP status and a "Spread" action that opens the wizard with the field preselected.
- **Sell tab:** a milk ticket (base, components, SCC deduction, haulage, net) plus cull and calf quotes; every line carries estimate or settled.
- **After any action:** a result strip with cash, inventory and tank deltas; the journal line and inbox entry link back to the herd.

## Data and server needs

- Project the existing herd observation into a typed `CattleDetail` slice: stage counts, `calvingDue` (`observe-views.ts:3537-3546`), `lactationDay`, `productUnits`, `withdrawalClocks` (`3525-3527`), `newbornHead`/`coldWetRisk` (`3595-3627`), `beddingStale`, `heatDanger`, `frozenFraction`.
- Extend `DairyHerdRow` with `milkFatPct`, `milkProteinPct` and `scc` from the observation or the milk-test result; the engine grades milk (`registry-livestock-sales.ts:335-339`) and owns the multipliers.
- Add a `milkPricePreview` to `PreviewResult.details` (base, components, SCC deduction, haulage, net) so `action-dialog.tsx:264-289` can render the ticket before the sale.
- Surface `manage_livestock` sub-verbs (colostrum, parturition, movement, standstill_status, dry_off) as curated `GameActionDefinition`s in `action-catalog.ts`, or add a `cattle-husbandry` wizard that names them.
- Add a manure gauge field to the cattle row or reuse `manure-plan.ts:45-82` in the Herd page.
- Keep the AI herd view read-only from `decision-trace.ts` plus the turn results; do not invent reasoning.
- No new engine math: the lactation, cooling and manure numbers already exist; the UI needs projections and previews.

## Accessibility

- Keyboard path: map -> Cattle card -> tablist (arrows, Home/End, pattern already at `animals-desk.tsx:608-626`) -> action -> dialog -> confirm; focus trapped in `ActionDialog` (`action-dialog.tsx:64`) and restored.
- Never colour-only: withdrawal, standstill, heat and SCC each carry an icon and a word, as alert words already do (`farm-board.tsx:102-108`).
- Units with tabular figures: "1,240 kg", "4.1% fat", "SCC 180k cells/mL", "3.8 C", "cm bunk"; `fmt` (`animals-desk.tsx:89-98`) needs milk and temperature cases.
- Lactation curve, tank-temperature log and manure gauge each need a text summary and a data-table toggle.
- Reduced motion disables count-ups and tank animations; numbers land on the settled value (`juice.ts:14-21`).
- 8th-grade copy; SCC, dry-off, dystocia, colostrum and MMP explained on first use - SCC and colostrum exist in `glossary.ts:158,208`, dystocia and MMP do not.

## Player mental model and learnability

- **Prerequisites:** cows need feed, water and shelter; milk comes from a calving; a lactation rises, peaks and declines; manure is both nutrient and liability.
- **Likely misconception:** a cow gives milk forever and more feed always means more milk. The Dairy tab must show the lactation curve and dry-off date, and a feed change must show an expected response band with its transition cost.
- **First success:** milking a cow, cooling the tank and selling the first milk lot.
- **Teaching order:** house -> feed -> milk and cool -> sell -> calving and colostrum -> health and withdrawal -> manure -> breeding aids -> finishing.
- **Safe practice:** practice mode with a starter herd; milk sales can be previewed and cancelled; calving assistance is rehearsed without losing the cow.

## Usability risks

- **The tank temperature is read as the barn temperature** - prevention: the tank card names the sensor and shows the milk temperature; recovery: a link to cooler service.
- **A high SCC is blamed on the tank, not the cows** - prevention: the SCC card lists the top contributing cows; recovery: open the cow list sorted by SCC.
- **A withdrawal block reads as a bug** - prevention: Sell states the drug, days remaining and affected cows; recovery: a link to the Health countdown.
- **A sale quote is read as net** - prevention: label it "base, before grade, fees and transport"; recovery: open the full ticket preview.
- **Trust risk - the milk price looks settled when it is an estimate** - prevention: mark components and SCC deductions as estimates until the tank settles; recovery: the settled ticket shows each adjustment with its source.

## Emotional experience and pacing

- **Before:** responsibility and quiet ownership of a herd that depends on you.
- **During:** the steady rhythm of milking, punctured by a calving, a warm tank or a lame cow that demands a decision.
- **After:** pride when the milk ticket posts; gravity rather than glee when a cow is culled.
- **Peak and ending:** the first full tank sale is the peak; the season recap is the ending - show the herd's milk, calves and money. Remove helplessness: every loss names its cause and the option that remains.

## Juice and feedback moments

- **Milk collection** (level 2): litres tick into the tank and the tank card settles on the collected value; reduced motion: final values with a 150 ms highlight; sound: a soft pump rhythm, opt-in.
- **Calving success** (level 3, milestone): the calf card appears with sex, weight and a colostrum timer; reduced motion: static card and final numbers; sound: one warm low note, opt-in.
- **Warm-tank warning** (level 2): a calm amber card with the current temperature and the service action; reduced motion: static card; sound: one low note, opt-in.
- **Cull sale** (level 3, milestone): the ticket and a short production recap appear together; reduced motion: static recap; sound: quiet, no fanfare.

## Open questions

- Is the milking day a fixed ritual (twice a day) or a flexible chore, and which teaches the lactation curve better?
- Should cows be named individuals in individual detail, or does attachment make culling too painful for a classroom?
- How much manure compliance can a student hold before it turns into paperwork, and what should be automated?
- How do we teach a 305-day lactation inside a compressed 365-day season without making the calendar feel fake?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Tank temperature, SCC and cooler service are visible before milk can be dumped.
- [ ] Dry-off shows the lactation curve and the expected production change before it is confirmed.
- [ ] Calving shows colostrum timing and dystocia risk before assistance is needed.
- [ ] A treatment withdrawal blocks both milk and meat sale and states the days remaining.
- [ ] Manure shows N/P/K units, storage level, setbacks and the winter ban before application.
- [ ] Every outlet - milk, cull cow, calf, auction, carcass - shows the same sale gate and the same reason when refused.
- [ ] The recap separates settled cash from estimated herd value and says "not available" for any margin the engine does not publish.

## Core dependencies (out of scope)

- The lactation curve, gestation, dystocia probability, milk component pricing, tank cooling and manure nutrient math are engine calibration; the UI displays their outputs and never recomputes them.
- Cattle, feed, milk and carcass prices, grades and outlet rules are catalog/engine truth.
- MMP cadence, setback and winter-ban enforcement are engine rules; the UI surfaces the status and the reason.
- A player-initiated milk dump does not exist by design (`lifecycle-verbs.ts:47-51`); the UX must explain the automatic gate rather than promise a dump button.
- If the engine cannot produce a dairy-only or beef-only margin, the season recap shows an honest unavailable state instead of a UI estimate.

## Progress (2026-12-13)

- **Ledger:** Partially supported - open (`gameplay_ux_reports/LEDGER.json`).
- **Delivered since the report** (from `gameplay_ux_reports/_rerun/partials/partial_plan_of_attack-14-scenario-personas-enterprises.md`): unified sale-gate banner across livestock/milk/flower/grain; herd-work slice; workspace tabs; ~75 code sentences.
- **Still open:**
  - `farm-board.tsx:237-288` renders cattle as one generic chip; the stage mix (lactating, dry, pregnant, calf, feeder), tank temperature and manure standing are not on the card even though `view-model.ts:42-60` carries calving due, product units and withdrawal.
  - `dairy-desk.tsx` and `animals-desk.tsx` are separate rooms: the prompt's one Herd screen with a Dairy tab does not exist, and nothing links a milk-room row to its Herd page.
  - `dairy-plan.ts:74-88` `DairyHerdRow` omits SCC, fat and protein even though `DAIRY_KEY` already recognizes `scc` (`dairy-plan.ts:102-103`), `milk_test` is a curated action (`action-catalog.ts:646`) and `glossary.ts:208` defines SCC.
  - No dry-off curve or confirmation surface; `dry_off` is buried in the `husbandry_task` enum (`registry-livestock-husbandry.ts:1580`) and the guidance says dry-off before 200 days is uneconomical (`:169`).
  - Calving assistance, colostrum and pregnancy checks are uncurated verbs inside `manage_livestock`; the newborns and cold-wet risk the engine already projects (`observe-views.ts:3595-3627`) are not rendered anywhere.
  - No pregnancy-check, sync-protocol or embryo-transfer card; `herd-plan.ts:241-273` only reads what the breed action wrote.
  - The tank card shows temperature but not milk kilograms, components or the SCC deduction, so the milk ticket cannot teach why the price moved.
  - No movement-certificate or standstill panel; `standstill_status` and `movement` exist only as tool verbs (`livestock.ts:97`).
  - `livestock.ts:97` is a 400-word tool description that leaks into the UI wherever `action.description` is shown - a jargon wall at exactly the wrong moment.
  - No calving-pen card, manure gauge on the cattle surface, or "dairy, then manure" chore sequence. - likely addressed - verify
- **Verification:** wave audit only; this doc was not re-checked against source in this pass.
