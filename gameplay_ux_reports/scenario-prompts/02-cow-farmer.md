# Cow farmer (dairy / beef cattle) - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/02-cow-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - a dairy student gets a real milk room with tank temperature, SCC, components, withdrawal, milk hold and a sale-gate banner, and cattle herds get species-specific tabs, but there is no lactation curve, no calving calendar or dystocia/colostrum moment, no tank-dump explanation trail, and beef finishing is a generic herd page with a market-ready chip.

## What the prompt asks for

- Read the herd by stage (lactating, dry, pregnant, calf, feeder), calving dates, feed cover, tank temperature and manure standing on one screen.
- Buy dairy cows, cow-calf pairs or feeders at a published price with housing and pasture needs shown before the truck arrives.
- Reproduce: breed naturally or by AI, read heat and gestation, pregnancy check, assist a difficult birth, give colostrum in time.
- Feed well: mix a TMR or set a phase-matched ration with bunk space, transition penalty and reserve days visible.
- Milk and grow: collect milk, cool the tank, read components and SCC, dry a cow off, follow a beef calf to finish weight.
- Stay healthy and legal: treat, call a vet, honour withdrawal, keep movement certificates and standstills straight, handle manure within setbacks and winter bans.
- Sell honestly: milk lots, cull cows, calves and graded carcasses each on a readable ticket.
- Close the year: a recap that reconciles cash, herd value and NAV.
- A Cattle card, and a Herd screen with Home, Dairy, Breeding, Feed, Health, Manure, Sell and History tabs, a tank card, a calving-pen card and a manure gauge.
- Before/after commitment copy, warnings, a visible deal, and an in-dialog receipt.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Read the herd by stage on one screen | partial | partial | no | Dairy rows carry species, head, lactation day, calving due, tank and SCC (`dairy-desk.tsx:88-302`); the herd board groups by herd id, not stage (`animals-desk.tsx:2843-3220`); no dry/calf/feeder split |
| Buy cattle with housing and feed need | partial | yes | partial | Animals shop tab with price/head, housing, cycle, products (`shop-dialog.tsx:159-219`); purchase form prefills species and starter head (`205-213`); housing headroom gauge (`animals-desk.tsx:1938-1951`) |
| Reproduce: breed, heat, check, assist, colostrum | partial | partial | partial | Breeding tab renders `reproTimeline` and lifecycle rows (`animals-desk.tsx:1980-1987`; `herd-plan.ts:365-399`); colostrum is a catalog action (`action-catalog.ts:456-463`); no heat window, pregnancy-check result or dystocia card |
| Feed with bunk, transition and reserves | partial | partial | partial | `RationCard` and `ReserveMeters` (`animals-desk.tsx:464-565`, `424-463`); switch penalty typed (`protocol.ts:3167-3174`); no bunk-space readout on the herd page |
| Milk, cool, components, SCC, dry-off | partial | partial | partial | Tank gauge with engine marks (`dairy-desk.tsx:160-176`; `dairy-plan.ts:49-82`); components, SCC, mastitis, milk hold (`dairy-desk.tsx:178-255`); dry-off verb (`action-catalog.ts:1001-1010`); no dry-off curve preview |
| Health, withdrawal, certificates, standstill | partial | partial | partial | Withdrawal text and sale gate (`dairy-desk.tsx:64-81`, `147-152`, `269-275`); standstill chip (`herd-plan.ts:1939-1947`); quarantine blocks outlets (`hints.ts:28-29`); no certificate view |
| Manure within setbacks and bans | partial | yes | no | Manure desk (`manure-desk.tsx:1150-1520`) with compliance panel (`721-858`); `spreadWindow` and `setbackChecks` (`manure-plan.ts:405-486`) |
| Sell milk / cull / calf / carcass on a ticket | partial | partial | no | Cull quote (`herd-plan.ts:693-699`) on the sell tab (`animals-desk.tsx:2008-2021`); milk gate banner; the sale wizard titles livestock lots "Sell livestock" (`grain-sale-wizard.tsx:20-36`) |
| Season recap reconciling cash, herd, NAV | partial | partial | no | Recap dialog with settled vs estimated money (`season-recap.tsx:143-173`); no herd-value or NAV reconciliation section |
| Cattle card and eight-tab Herd screen | partial | partial | no | Map herd chip is generic (`farm-board.tsx:205-291`); dairy tabs `['home','feed','milking','grazing','health','breeding','sell','history']` (`herd-plan.ts:1055-1071`); beef tabs `1097-1112`; no Manure tab on the herd page |
| Deal visible and in-dialog receipt | yes | yes | partial | Preview and receipt stages (`action-dialog.tsx:86-164`); `PreviewPanel` in the animal wizard (`animal-care-wizard.tsx:67-91`) |

Legend: yes = reachable and complete for the requirement; partial = reachable but missing state, preview or recovery; no = absent from that mode; n/a = the mode does not have that surface.

## Gaps

- There is no lactation curve: `MilkingPanel` prints lactation day as one number (`animals-desk.tsx:1048-1052`) and `DairyDesk` prints `Product units` and `Lactation day` as rows (`dairy-desk.tsx:189-194`); nothing shows days in milk against the peak or the dry-off date.
- Calving is read-only: `reproTimeline` shows breeding status and a due day (`herd-plan.ts:365-399`), but no calving calendar, no colostrum countdown card and no dystocia-risk card exist in `_astro`, even though colostrum is a catalog action (`action-catalog.ts:456-463`).
- The tank card teaches the cold chain but does not explain a dump: `dumpShareText` (`dairy-desk.tsx:57-62`) reports a share, yet no history line says why the milk was dumped or when.
- SCC is a herd number with no contributor list: `parlourCrew` publishes `scc` and `mastitisCases` (`protocol.ts:3484-3501`), `dairy-desk.tsx:209-220` shows them, and no per-cow ranking exists.
- The bulk tank is farm-wide: `animals-desk.tsx:1144-1147` says per-herd attribution is unavailable until the tank is split, but the desk still prints one tank per herd row (`dairy-desk.tsx:154-176`), which reads as per-herd truth.
- Manure lives in a separate office desk (`office-dialog.tsx:252-282`) and no herd page links to it; the prompt's Manure tab does not exist in `herd-plan.ts:1055-1112`.
- A missing component test renders "Not reported" (`dairy-desk.tsx:225-246`) rather than "not tested" with a last-test date and a button to run the test.
- Beef finishing has only a "Ready for market" chip and average weight (`herd-plan.ts:1913-1930`); there is no growth curve, frame score or carcass grade preview.
- The season recap has no dairy or cattle-specific line: no milk sold, no calves born, no cull proceeds (`season-recap.tsx:105-195`).
- The parlour card shows `qualifiedCrew` but the empty crew case only changes a tone (`animals-desk.tsx:1096-1108`); there is no "no parlor or serviced robot" blocking card as the prompt asks.
- Milk sale is not on the settlement ticket surface that grain gets: `grain-sale-wizard.tsx:99-166` has the price-ladder estimate, while milk relies on the generic gate banner (`dairy-desk.tsx:147-152`).

## Proposed UX

- **Cattle card:** one COW-styled tile next to Apiary showing cows by stage, lactating count, calves due, tank temperature, feed days and manure days, with the worst alert. It opens the Herd page at the stage that needs attention.
- **Herd header:** stage counts, lactating, calves due, SCC chip, feed days, manure days, withdrawal chip, standstill chip, autonomy badge; each chip carries an icon and a word.
- **Dairy tab:** tank card with milk kg, fat and protein, SCC, cooler condition, a Dump action and a "why it dumped" line; per-cow lactation sparkline with days in milk and a dry-off date; a parlour card that says plainly whether milking is possible.
- **Breeding tab:** a calving calendar, heat and breeding window, gestation bar, pregnancy-check results and a dystocia-risk card with "Assist birth" and "Give colostrum" primaries and a colostrum countdown.
- **Feed tab:** ration, TMR components, bunk cm/head, reserve coverage, and a switch dialog that states the transition penalty before applying.
- **Health tab:** body condition, lameness, mastitis list, vaccine and diagnostic history, fridge temperature, withdrawal countdown, movement certificate and standstill with dates.
- **Manure tab:** storage level, MMP status, N/P/K per field, setback and winter-ban warnings, with one Haul or Spread action.
- **Sell tab:** milk ticket, cull quote with age/condition/health, calf lots and carcass grade on one confirm dialog that ends in a receipt.
- **Primary flow:** map -> Cattle card -> Dairy tab -> Milk and cool -> Sell milk (ticket with components, SCC deduction, base quote, net) -> in-dialog receipt -> next action rail. Every step keeps the header in view.

## Data and server needs

- Publish a per-cow or per-pen lactation curve series (days in milk, daily yield, peak, projected dry-off) on the herd detail rather than a single `lactationDay` (`protocol.ts:3339-3412`).
- Type `milk`, `milkHold`, `breeding`, `calvingDue`, `withdrawal` and `standstill` on `HerdView` (`protocol.ts:3426-3457`) instead of `unknown`; the detail already shapes them.
- Add a tank-dump history record (tick, reason, share, herd attribution) to the dairy slice beside `dumpShare` (`protocol.ts:3484-3501`).
- Add an SCC contributor ranking or an honest "per-cow SCC not published" field; never derive it in the UI.
- Give milk a sale-ticket projection like grain: base price, components, SCC deduction, fees, net, each tagged estimate or settled.
- Add `calvingWindow` and `colostrumDeadline` fields so the Breeding tab can show real countdowns.
- Extend `PreviewResult.details` (`protocol.ts:4245-4258`) for milk collection, dry-off and treatment so the receipt lists kg, components and withdrawal.
- Keep `entityRefs` on the inbox entry (`protocol.ts:3213-3227`) so a milk or calving result links back to the herd.

## Accessibility

- Keyboard path: map -> Cattle card -> tablist (arrows, Home/End; the pattern exists at `animals-desk.tsx:1853-1871`) -> action -> dialog -> confirm; focus returns to the invoking tab on close.
- Never colour-only: the tank band carries Cool/Warm/Critical words (`dairy-plan.ts:31-42`), and withdrawal, standstill, heat and SCC each need an icon plus a word.
- Units with tabular figures everywhere: "1,240 kg", "4.1% fat", "SCC 180k cells/mL", "3.8 °C", "cm bunk"; `dairy-desk.tsx:178-255` is the pattern.
- The lactation curve, tank log and manure gauge each need a text summary and a data-table toggle, like `LineTable` (`animals-desk.tsx:326-368`).
- Reduced motion disables count-ups and tank animations; numbers land on the settled value (`global.css:216-263`).
- 8th-grade copy; SCC, dry-off, dystocia, colostrum and MMP are explained on first use through the glossary.
- 360 px: herd header chips wrap, the tank card stacks above the tab strip, and the TMR table scrolls inside its own container.

## Player mental model and learnability

- **Prerequisites:** cows need feed, water and shelter; milk comes from a calving; a lactation rises, peaks and declines; manure is both nutrients and a liability.
- **Likely misconception:** a cow gives milk forever and more feed always means more milk. The Dairy tab must show the lactation curve and the dry-off date, and a feed change must show an expected response band with its transition cost.
- **First success:** milking a cow, cooling the tank and selling the first milk lot.
- **Teaching order:** house -> feed -> milk and cool -> sell -> calving and colostrum -> health and withdrawal -> manure -> breeding aids (sync, embryo transfer) -> finishing.
- **Safe practice:** practice mode with a starter herd; milk sales can be previewed and cancelled; calving assistance is rehearsed without losing the cow.

## Usability risks

- **The tank temperature is read as the barn temperature** - prevention: the tank card names the sensor and shows the head-weighted milk temperature; recovery: a link to cooler service.
- **A high SCC is blamed on the tank, not the cows** - prevention: the SCC card lists the top contributing cows or says "per-cow SCC not published"; recovery: open the cow list sorted by SCC.
- **A withdrawal block reads as a bug** - prevention: Sell states the drug, days remaining and affected cows; recovery: a link to the Health countdown.
- **A sale quote is read as net** - prevention: the quote is labelled "base, before grade, fees and transport"; recovery: open the full ticket preview.
- **A missing component test reads as a perfect tank** - prevention: "not tested" rows with the last test date, never 0% fat or 0 SCC (`dairy-desk.tsx:225-246` currently says "Not reported"); recovery: run the test from the Dairy tab before the tank is sold.
- **An unread manure gauge reads as an empty pit** - prevention: "not published" when the engine has no reading; recovery: open the Manure tab to see the last recorded haul.

## Emotional experience and pacing

- **Before:** responsibility and quiet ownership of a herd that depends on you.
- **During:** the steady rhythm of milking punctuated by a calving, a warm tank or a lame cow that demands a decision.
- **After:** pride when the milk ticket posts; gravity rather than glee when a cow is culled.
- **Peak and ending:** the first full tank sale is the peak; the season recap is the ending - show the herd's milk, calves and money. Remove helplessness: every loss names its cause and the option that remains.

## Juice and feedback moments

- **Milk collection** (level 2): litres tick into the tank and the tank card settles on the collected value; reduced motion: final values with a 150 ms highlight; sound: a soft pump rhythm, opt-in.
- **Calving success** (level 3, milestone): the calf card appears with sex, weight and a colostrum timer; reduced motion: static card and final numbers; sound: one warm low note, opt-in.
- **Warm-tank warning** (level 2): a calm amber card with the current temperature and the service action; reduced motion: static card; sound: one low note, opt-in.
- **Cull sale** (level 3, milestone): the ticket and a short recap of that animal's production appear together; reduced motion: static recap; sound: quiet, no fanfare. Levels follow `juice.ts:8-12`.

## Open questions

- Is the milking day a fixed ritual (twice a day) or a flexible chore the player schedules, and which teaches the lactation curve better?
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
- [ ] The recap separates settled cash from estimated herd value, and says "not available" for any margin the engine does not publish.
- [ ] No raw tool name, JSON or id appears on the herd surface; pen, cow and outlet choices are pickers labelled by stage, condition and buyer.
- [ ] Every number (kg fed, milk kg, SCC, tank °C, treatment days, manure tonnes) is bounded, unit-labelled and defaulted where safe; estimates are marked and a missing reading says "not published", never 0.
- [ ] The milk or cull sale dialog shows components, SCC deduction, base quote and net - with each line's source - before confirm, and ends in an in-dialog receipt.
- [ ] With the Sell dialog open: axe is clean for serious/critical violations, keyboard focus is trapped then returned, and 360 px shows no horizontal overflow.
- [ ] A test names the tank dump path and the withdrawal block: warm milk and treated cows are refused with a reason and the next action.

## Core dependencies (out of scope)

- The lactation curve, gestation, dystocia probability, milk component pricing, tank cooling and manure nutrient math are engine calibration; the UI displays their outputs and never recomputes them.
- Cattle, feed, milk and carcass prices, grades and outlet rules are catalog/engine truth.
- MMP cadence, setback and winter-ban enforcement are engine rules; the UI surfaces the status and the reason.
- If the engine cannot produce a dairy-only or beef-only margin, the season recap shows an honest unavailable state instead of a UI estimate.
