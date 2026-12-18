# Cow farmer (dairy / beef cattle only) - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/02-cow-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported.** The current dashboard already renders the spine of a cattle-only year: a Dairy desk whose milk-room card shows herd id, head, cooler state, withdrawal badge, calving countdown, a `SaleGateBanner` and a temperature gauge with an explicit 0–20 °C scale (`src/_astro/src/components/game/dairy-desk.tsx:89-170`), a shared sale gate that names standstill, quarantine then withdrawal as the engine-order blocks with days remaining and a remedy action (`src/_astro/src/game/herd-plan.ts:752-804`, `src/_astro/src/game/herd-plan.ts:851-859`; `src/_astro/src/components/game/sale-gate-banner.tsx:40-141`), a Manure desk with nutrient, setback and fine warnings (`src/_astro/src/components/game/manure-desk.tsx:59-61`, `src/_astro/src/components/game/manure-desk.tsx:366`), and a handbook that defines withdrawal, colostrum, lactation, SCC and standstill (`src/_astro/src/game/glossary.ts:174-200`, `src/_astro/src/game/glossary.ts:232-236`, `src/_astro/src/game/glossary.ts:285-290`). It is not yet the promised single Herd screen: the tabs, lactation curve, per-cow individual detail, TMR switch penalty preview, colostrum timer, graded-carcass ticket and year-end reconciliation are either generic tool forms or absent, and prices/grades remain catalog truth.

## What the prompt asks for

- Read the herd on one screen: stage counts, calving dates, feed cover, tank temperature and manure standing before deciding.
- Acquire and house cattle with published prices, housing capacity and feed needs previewed.
- Reproduce: breed naturally or by AI, read heat and gestation, check pregnancy, assist a birth and give colostrum in time.
- Feed well: mix a TMR or set a ration with bunk space, transition penalty and reserve days visible.
- Milk and grow: collect milk, cool the tank, read components and SCC, dry off, and follow a calf to finish weight.
- Stay healthy and legal: treat, call a vet, honour withdrawal, keep movement certificates and standstills straight, and handle manure within setbacks and winter bans.
- Sell honestly on line-item tickets for milk, cull cows, calves and graded carcasses.
- Close the year with a recap that reconciles cash, herd value and NAV.
- Guided Farm: a Cattle card, Herd screen with Home/Dairy/Breeding/Feed/Health/Manure/Sell/History tabs, and suggestion cards.
- Accessibility: keyboard path, non-color status, tabular units, text summaries for charts, 360 px, 44 px targets and an axe-clean Sell dialog.

## Current UX support

Legend: **yes** = the surface exists and is named for this feature; **partial** = reachable only through a generic tool form, a flat fact or a raw slice; **no** = nothing in the dashboard.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Cattle card on the board | partial | partial | no | Farm board renders entity cards generically (`src/_astro/src/components/game/farm-board.tsx`); no Cattle-specific card is projected. |
| Herd header with stage/tank/feed/manure | partial | partial | no | Milk-room header shows head, cooler, withdrawal and calving countdown (`src/_astro/src/components/game/dairy-desk.tsx:117-146`); no combined herd header. |
| Tank temperature and dump warning | partial | partial | no | Gauge with band label, scale and dump-share text (`src/_astro/src/components/game/dairy-desk.tsx:155-170`, `src/_astro/src/components/game/dairy-desk.tsx:58-63`, `src/_astro/src/game/dairy-plan.ts:402`). |
| Milk sale gate / withdrawal block | yes | yes | no | `milkSaleGate` and shared banner name the block, days remaining and remedy (`src/_astro/src/game/dairy-plan.ts:402`, `src/_astro/src/components/game/sale-gate-banner.tsx:98-128`). |
| Standstill / movement certificate | yes | yes | no | `herdSaleGate` checks standstill, quarantine then withdrawal in engine order (`src/_astro/src/game/herd-plan.ts:783-804`, `src/_astro/src/game/herd-plan.ts:851-859`). |
| Buy / house cattle with preview | partial | partial | no | Generic `ActionDialog` previews and entity pickers (`src/_astro/src/components/game/action-dialog.tsx:474-524`, `src/_astro/src/game/entity-options.ts:60-101`); no housing-capacity line tied to cattle buys. |
| Breed / calve / colostrum | partial | partial | no | Glossary explains lactation and colostrum (`src/_astro/src/game/glossary.ts:182-200`); tools are reachable generically with no gestation bar or colostrum timer. |
| TMR / ration with transition penalty | no | no | no | No ration planner is projected; a generic schema form is the only editor (`src/_astro/src/components/forms/schema-form.tsx`). |
| Milk components / SCC read | partial | partial | no | Handbook defines SCC and its price effect (`src/_astro/src/game/glossary.ts:232-236`); no per-cow SCC list or component ticket in the Dairy desk. |
| Manure storage / setbacks / winter ban | partial | partial | no | Manure desk publishes nutrient, setback and fine rows (`src/_astro/src/components/game/manure-desk.tsx:59-61`, `src/_astro/src/components/game/manure-desk.tsx:366`) with a spread wizard (`src/_astro/src/components/game/manure-spread-wizard.tsx`). |
| Itemized sale ticket | partial | partial | no | Settlement ticket groups base/adjustments/fees/net and marks estimates (`src/_astro/src/components/game/market-depth.tsx:759-836`, `src/_astro/src/game/settlement-preview.ts:201-243`), not a milk/carcass-specific ticket. |
| Receipt in the dialog | yes | yes | no | Shared step/preview/receipt stages with an irreversible acknowledgment (`src/_astro/src/components/game/action-dialog.tsx:115`, `src/_astro/src/components/game/action-dialog.tsx:194-275`, `src/_astro/src/components/game/action-dialog.tsx:492-506`). |
| Season recap reconciling cash / herd / NAV | partial | partial | no | `SeasonRecap` is generic (`src/_astro/src/components/game/season-recap.tsx`, `src/_astro/src/game/season-recap.ts`); no cattle-only margin with an honest unavailable state. |
| Depth switch (cohort vs individual) | no | no | no | No badge or dual rendering exists; the desk renders herd rows (`src/_astro/src/components/game/dairy-desk.tsx:117-146`). |
| AI cockpit herd view | no | no | partial | Decision trace lists calls and rejections (`src/_astro/src/components/game/decision-trace-panel.tsx:30-48`, `src/_astro/src/components/game/decision-trace-panel.tsx:122-159`); no state deltas or gate reasons. |

## Gaps

- **No unified Herd screen.** The Dairy desk renders a milk-room per herd (`src/_astro/src/components/game/dairy-desk.tsx:89-170`) while breeding, feed and health remain generic tool forms; the promised eight-tab screen does not exist.
- **No lactation curve or dry-off preview.** The glossary explains lactation and dry-off (`src/_astro/src/game/glossary.ts:196-200`), but the desk shows no curve, days-in-milk or expected production change.
- **No per-cow individual detail.** Herd rows are the unit (`src/_astro/src/components/game/dairy-desk.tsx:117-146`); the depth switch and its active-mode badge are absent.
- **SCC and components are definitions, not readings.** The glossary names SCC (`src/_astro/src/game/glossary.ts:232-236`), but there is no "top contributing cows" list or component-based milk ticket.
- **Ration and transition penalty are unprojected.** No TMR card, bunk-space meter, reserve-days readout or switch dialog exists, so a feed change cannot show its cost before commit.
- **No colostrum timer or dystocia card.** Both are handbook concepts (`src/_astro/src/game/glossary.ts:182-200`) with no screen-side countdown or `Assist birth` action.
- **Manure may read as paperwork.** Nutrient and setback rows exist (`src/_astro/src/components/game/manure-desk.tsx:59-61`), but no storage gauge tied to a "next haul in 3 days" clock or winter-ban calendar is published to the desk.
- **The AI cockpit cannot show a herd read.** `DecisionTracePanel` has no state-delta field (`src/_astro/src/components/game/decision-trace-panel.tsx:122-159`).

## Proposed UX

- **Cattle card** on the Farmstead board: cows by stage, lactating count, calves due, tank temperature, feed days, manure days and the active withdrawal/standstill chip. Reuse the existing badge and gauge grammar (`src/_astro/src/components/game/dairy-desk.tsx:117-170`) and cap it at one card, not a new desk.
- **Herd screen with tabs** — Home, Dairy, Breeding, Feed, Health, Manure, Sell, History — implemented with the shared tabs component and arrow-key/Home/End navigation; the Dairy tab reuses the milk-room card and `milkSaleGate`, the Sell tab reuses `SaleGateBanner` for every outlet (milk, cull cow, calf, carcass) so a refusal always names the same ordered checks (`src/_astro/src/game/herd-plan.ts:851-859`).
- **Milk room** gains a lactation sparkline with a text summary, a dry-off date and an expected-production band labelled estimate; a component/SCC block lists the top contributing cows when published or a "not tested" row with the last test date — never `0% fat` (`src/_astro/src/game/lot-quality.ts:377-552` already models this honesty pattern).
- **Feed tab**: current ration, adequacy meter, bunk cm/head, reserve days and a `Switch ration` dialog that shows the transition penalty first, with a bounded `kg/head` stepper and an inline `bunk allows 18 kg/head` message.
- **Breeding tab**: calving calendar, gestation bar, pregnancy-check results, a dystocia-risk card with `Assist birth` and a visible `Give colostrum — 2 hours left` countdown, reusing the `Clock` component (`src/_astro/src/components/game/sale-gate-banner.tsx:16-21`).
- **Health tab**: body condition, lameness, mastitis, vaccine/diagnostic history, fridge temperature and a withdrawal countdown that blocks both milk and meat sale with the drug name and days remaining.
- **Manure tab**: storage gauge, MMP status, N/P/K units per field, setback and winter-ban warnings, with the existing spread wizard as the commit path (`src/_astro/src/components/game/manure-spread-wizard.tsx`).
- **Sell tab**: itemized milk ticket (base, components, SCC deduction, net) and cull/calf/carcass tickets with each line's source, using `SettlementTicketBoard` and `receiptLinesFromDetails` (`src/_astro/src/game/settlement-preview.ts:37-50`).
- **Receipt** stays in the dialog with a seal, settled kg or quote, component/SCC lines, a lesson and `Do another` (`src/_astro/src/components/game/action-dialog.tsx:492-506`).
- **Year recap**: settled cash separated from estimated herd value, with `not available` for any margin the engine does not publish.
- **AI cockpit strip**: `herd call · affected cows · gate standstill/withdrawal · settled kg · rejected code`, linked to trace rows.

## Data and server needs

- Project a `CattleDeskView` with stage counts, calving dates, feed days, tank band, SCC chip, withdrawal and standstill chips; the per-herd fields already exist in the dairy/milk projection (`src/_astro/src/components/game/dairy-desk.tsx:89-170`) but are scattered.
- Publish per-cow component and SCC readings with the last test date, and the fields that drive a milk ticket's base, component and SCC deductions.
- Publish the ration's bunk-space limit, reserve days and transition penalty, plus a `was → now` note only when the engine actually records the prior ration; do not reconstruct one.
- Publish a colostrum deadline and a dystocia-risk band with their enabling actions.
- Publish a manure storage gauge with a `not published` state when no reading exists (`src/_astro/src/components/game/manure-desk.tsx:59-61` already names the fact families).
- Extend `SaleGateView` blocks with source ids so a blocked milk or meat sale can show the drug, days and affected cows (`src/_astro/src/game/herd-plan.ts:752-804`).
- Keep lactation, gestation, dystocia probability, component pricing, cooling and manure nutrient math in the engine; the UI reads and labels them.
- Redaction/privacy: herd ids and cow ids are farm-internal; show stage and condition words on player surfaces and keep raw ids in titles only when they disambiguate.

## Accessibility

- Keyboard path: map → Cattle card → tabs (arrows, Home/End) → dialog → confirm, with focus trapped and restored (`src/_astro/src/components/game/action-dialog.tsx:312-339`).
- Withdrawal, standstill, heat and SCC carry icon plus word; the sale gate's status labels are words (`Blocked`, `Clear`, `Check`, `Not checked`) (`src/_astro/src/components/game/sale-gate-banner.tsx:23-38`).
- Units everywhere with tabular figures — `1,240 kg`, `4.1% fat`, `SCC 180k cells/mL`, `3.8 °C`, `cm bunk`; the tank gauge already prints its scale (`src/_astro/src/components/game/dairy-desk.tsx:161-170`).
- The lactation curve, tank log and manure gauge each have a text summary and a table toggle, following the inspection-gauge pattern (`src/_astro/src/components/game/market-depth.tsx:376-409`).
- Reduced motion disables count-ups and tank animations; numbers land on the settled value and the OS query is honoured (`src/_astro/src/styles/global.css:216`).
- 8th-grade copy; SCC, dry-off, dystocia, colostrum and MMP are explained on first use through the handbook chips (`src/_astro/src/game/glossary.ts:174-290`).
- At 360 px header chips wrap, the tank card stacks above the tab strip and the TMR table scrolls inside its own container; every touch target is ≥44 px, names match visible content (`Cool the tank`, not `cooler_toggle`), and axe is clean with the Sell dialog open.

## Player mental model and learnability

- **Prerequisites:** cows need feed, water and shelter; milk comes from a calving; a lactation rises, peaks and declines; manure is both nutrients and a liability.
- **Likely misconception:** a cow gives milk forever and more feed always means more milk. The Dairy tab must show the lactation curve and dry-off date, and a feed change must show an expected response band with its transition cost.
- **First success:** milk a cow, cool the tank and sell the first milk lot — all previewable and cancellable.
- **Teaching order:** house → feed → milk and cool → sell → calving/colostrum → health/withdrawal → manure → breeding aids → finishing.
- **Safe practice:** practice mode with a starter herd; calving assistance is rehearsed without losing the cow, and every rejection keeps typed input (`src/_astro/src/components/game/action-dialog.tsx:191-219`).

## Usability risks

- **Tank temperature mistaken for barn temperature** — prevention: name the sensor and show the head-weighted milk temperature with its scale (`src/_astro/src/components/game/dairy-desk.tsx:161-170`); recovery: link to cooler service from the gate remedy.
- **High SCC blamed on the tank** — prevention: list contributing cows; recovery: open a cow list sorted by SCC.
- **A withdrawal block read as a bug** — prevention: Sell names the drug, days and affected cows; recovery: link to the Health countdown (`src/_astro/src/game/herd-plan.ts:752-804`).
- **A sale quote read as net** — prevention: label it "base, before grade, fees and transport"; recovery: open the itemized ticket (`src/_astro/src/game/sale-estimate.ts:122-136`).
- **Trust risk — milk price looks settled when it is an estimate** — prevention: component/SCC deductions marked estimate until the tank settles (`src/_astro/src/game/settlement-preview.ts:31-49`); recovery: the settled ticket shows each adjustment with its source.
- **Disabled-option risk** — a treated cow's `Sell` action stays visible, disabled with `Withdrawal — 5 days left on milk and meat`; the next valid action is `View withdrawal`.

## Emotional experience and pacing

- **Before:** responsibility and quiet ownership of a herd that depends on the player.
- **During:** the steady rhythm of milking punctuated by a calving, warm tank or lame cow; routine moments stay at level 1.
- **After:** pride when the milk ticket posts; gravity rather than glee when a cow is culled.
- **Peak and ending:** the first full tank sale is the peak; the season recap is the ending — show the herd's milk, calves and money. Remove helplessness: every loss names its cause and the option that remains.

## Juice and feedback moments

- **Milk collection** (level 2): litres tick into the tank and the card settles on the collected value; reduced motion: final values with a 150 ms highlight; sound: soft pump rhythm, opt-in.
- **Calving success** (level 3): a calf card appears with sex, weight and colostrum timer; reduced motion: static card and final numbers; sound: one warm low note, opt-in.
- **Warm-tank warning** (level 2): a calm amber card with temperature and service action; reduced motion: static card; sound: one low note, opt-in.
- **Herd retirement / cull sale** (level 3): the ticket and a short production recap appear together; reduced motion: static recap; sound: quiet, no fanfare.

## Open questions

- Is milking a fixed twice-daily ritual or a flexible chore the player schedules, and which teaches the lactation curve better?
- Should cows be named individuals in individual detail, or does attachment make culling too painful for a classroom?
- How much manure compliance can a student hold before it becomes paperwork, and what should be automated?
- How do we teach a 305-day lactation inside a compressed 365-day season without making the calendar feel fake?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation (`src/_astro/src/components/game/action-dialog.tsx:194-219`).
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Tank temperature, SCC and cooler service are visible before milk can be dumped.
- [ ] Dry-off shows the lactation curve and expected production change before confirmation.
- [ ] Calving shows colostrum timing and dystocia risk before assistance is needed.
- [ ] A treatment withdrawal blocks both milk and meat sale and states the days remaining.
- [ ] Manure shows N/P/K units, storage level, setbacks and the winter ban before application.
- [ ] Every outlet shows the same sale gate and the same reason when refused.
- [ ] The recap separates settled cash from estimated herd value and says "not available" for unpublished margins.
- [ ] No raw tool name, JSON or id appears on the herd surface; choices are pickers labelled by stage, condition and buyer.
- [ ] Every number is bounded, unit-labelled and defaulted where safe; missing readings say "not published", never 0.
- [ ] The milk/cull sale dialog shows components, SCC deduction, base quote and net before confirm and ends in an in-dialog receipt.
- [ ] With the Sell dialog open: axe clean, focus trapped then returned, 360 px no horizontal overflow.
- [ ] A test names the withdrawal block: a treated cow is refused on both milk and meat with a reason and next action.

## Core dependencies (out of scope)

- Lactation curve, gestation, dystocia probability, milk component pricing, tank cooling and manure nutrient math are engine calibration; the UI displays outputs and never recomputes them.
- Cattle, feed, milk and carcass prices, grades and outlet rules are catalog/engine truth.
- MMP cadence, setback and winter-ban enforcement are engine rules; the UI surfaces status and reason.
- If the engine cannot produce a dairy-only or beef-only margin, the recap shows an honest unavailable state instead of a UI estimate.
