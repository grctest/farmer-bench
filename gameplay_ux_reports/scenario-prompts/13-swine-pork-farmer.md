# Swine / pork farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/13-swine-pork-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported. The Animals desk reads most of a hog enterprise's state: a four-component ration with missing components and switch penalty (`src/_astro/src/components/game/animals-desk.tsx:578-660`), average weight and market-readiness rows (`:1314-1375`), a welfare band with score, premium multiplier, components and concerns (`:3020-3101`, `:3178-3183`), housing capacity with an over-capacity state (`:3291-3311`), withdrawal clocks (`:910-926`) and a generic breeding timeline that honestly reports when no sow calendar is published (`:701-735`, `:1425-1426`). The Processing desk runs value-added batches with aging clocks, finished lots and an explicit "A plan, not a booking" cap note (`src/_astro/src/components/game/processing-desk.tsx:149-273`, `:462`). What is missing is the Swine screen with Barn/Feed/Health/Breeding/Welfare/Process/Sell/History tabs, a farrowing and colostrum card, a processor-slot view, a curing receipt that distinguishes carcass delivery from value-added curing, and sale tickets showing live price, dressing percentage, product yield and net. Raw ids are also prominent on herd and session rows.

## What the prompt asks for

- Read the barn: pigs by stage, average weight, feed conversion, days to market, health flags, processor slot and welfare band.
- Acquire and house: buy pigs/breeders, create or assign housing, see capacity, arrival standstill and move cost.
- Feed for growth: build a complete ration from four components, watch intake, bunk and heat, see the weight curve.
- Breed and treat: farrow a litter, give colostrum in time, treat with withdrawal, keep reportable disease and standstills honest.
- Keep welfare: read the report, manage crowding/heat, dispose of mortalities, and do not assume a welfare label is a premium.
- Sell and process: compare live sale, auction, carcass delivery and pork product, optionally cure a batch.
- Repeat the cycle: reconcile a grow-out, close it and start the next with the margin known.
- A Swine card on the farmstead map and a Swine screen with Barn, Feed, Health, Breeding, Welfare, Process, Sell and History tabs, plus a processor-slot card and suggestion/journal results.
- Ration kg, transition days, head moved and curing batch size as bounded whole numbers with unit chips and defaults from the last mix/open slot.
- Feed, treatment, processing and curing dialogs ending in an in-dialog receipt with gain, cost, withdrawal days, slot booked, finished kg and grade.
- The feed dialog shows ration cost, expected gain, bunk/heat adjustment and cash before → after; the sale ticket shows live price, dressing percentage, product yield and net.
- Warnings for heat, crowding, respiratory signs, withdrawal, standstill, slot closing and falling welfare; an unweighed pen says "not weighed this week", never a stale average.
- 360 px single-column tabs, pen-card stacking, text summary/table toggle for curves, 44 px targets and axe-clean.

## Current UX support

Legend: yes = a dedicated, complete surface exists; partial = the capability exists only through generic herd/processing cards or a fragment; no = nothing in the dashboard.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Barn cards with head, weight, density, capacity | partial | partial | no | Herd cards show head, avg weight and housing capacity (`src/_astro/src/components/game/animals-desk.tsx:1314-1375`, `:3291-3311`) |
| Four-component ration and missing list | yes | partial | no | Ration card names missing components and completeness (`src/_astro/src/components/game/animals-desk.tsx:609-660`) |
| Feed dialog preview (cost/gain/bunk/heat) | partial | partial | no | Ration lines and switch penalty shown, but no cash-before/after block (`src/_astro/src/components/game/animals-desk.tsx:653-660`) |
| Welfare band, score, multiplier and issues | yes | no | no | Welfare panel with band, score, `×premiumMultiplier`, components and concerns (`src/_astro/src/components/game/animals-desk.tsx:3053-3101`) |
| Withdrawal gate on every pork outlet | yes | partial | no | `Clock` with withdrawal kind and days (`src/_astro/src/components/game/animals-desk.tsx:910-926`; `src/_astro/src/game/herd-plan.ts:807-823`) |
| Standstill / reportable disease | partial | no | no | Standstill days on herd detail (`src/_elysia/app/src/protocol.ts:3877-3880`); `STANDSTILL_ORDER` copy (`src/_astro/src/game/language.ts:241`) |
| Breeding / farrowing / colostrum | partial | no | no | Generic breeding timeline, "No breeding, calving or lactation dates reported" (`src/_astro/src/components/game/animals-desk.tsx:701-735`, `:1425-1426`) |
| Processor slots with capacity and dates | no | partial | no | No processor-slot view; processing lines are the closest analogue (`src/_astro/src/components/game/processing-desk.tsx:300-390`) |
| Carcass delivery vs value-added curing | partial | partial | no | Value-added batches and finished lots exist, but no explicit carcass/curing split (`src/_astro/src/components/game/processing-desk.tsx:149-273`) |
| Curing batch receipt with yield/grade | no | no | no | Batch card shows aging clock and "no finished lot on hand", no receipt stage (`:200-273`) |
| Sale ticket: live price, dressing %, yield, net | partial | partial | no | Grain sale wizard previews quality/price and says "Estimate only: final grade, dockage and fees settle..." (`src/_astro/src/components/game/grain-sale-wizard.tsx:123-161`) |
| Unweighed pen says "not weighed" | no | no | no | Weight rows show a value with no weigh date (`src/_astro/src/components/game/animals-desk.tsx:1314-1345`) |
| Housing capacity over-capacity warning | yes | no | no | "Over capacity" badge (`src/_astro/src/components/game/animals-desk.tsx:3291-3311`) |
| Empty / honest states | yes | no | no | Multiple "no ... reported" chips and `reason` props (`src/_astro/src/components/game/animals-desk.tsx:1375`, `:1426`) |

## Gaps

- No dedicated Swine screen or map card; state is spread across Animals and Processing (`src/_astro/src/components/game/animals-desk.tsx:3166-3343`).
- No farrowing, litter or colostrum-timer card; breeding copy uses calving/lactation language (`src/_astro/src/components/game/animals-desk.tsx:701-735`).
- No processor-slot picker showing only open slots with dates; the Processing desk shows line capacity instead (`src/_astro/src/components/game/processing-desk.tsx:300-390`).
- The prompt's central distinction - carcass delivery versus value-added curing - is not made explicit; `ValueAddedView` batches are generic (`src/_astro/src/components/game/processing-desk.tsx:149-273`).
- No curing receipt: a finished lot appears with an aging clock and "no finished lot on hand" (`:200-273`) but there is no yield, grade and cash receipt stage.
- Sale tickets do not itemize live price, dressing percentage, product yield and net; the grain wizard explicitly defers grade and fees to settlement (`src/_astro/src/components/game/grain-sale-wizard.tsx:161`).
- The welfare premium multiplier is displayed as `×1.02` (`src/_astro/src/components/game/animals-desk.tsx:3065-3067`) with no statement that a welfare label does not guarantee a premium - the exact misconception the prompt names.
- No "not weighed this week" rule; a stale average can read as current (`src/_astro/src/components/game/animals-desk.tsx:1314-1345`).
- Raw ids appear on herd and session rows (`src/_astro/src/components/game/animals-desk.tsx:147`, `:623`) and processing batch cards (`src/_astro/src/components/game/processing-desk.tsx:85`, `:116`).

## Proposed UX

- Add a **Swine card** on the farmstead map and a **Swine screen** with the eight named tabs using `workspace-tabs.tsx`, reusing the Animals desk's herd, ration, welfare and work cards rather than rebuilding them.
- **Barn**: pen cards with head, average weight, density bar, condition, capacity and a weigh date; with no reading, say "not weighed this week". Buying shows price, housing capacity and arrival standstill with its end date before confirm. Reuse `Shop` for animals and `sale-gate-banner.tsx` for standstill blocks.
- **Feed**: keep the four-component ration builder but add a preview with ration cost, expected gain, bunk space, heat adjustment and cash before → after. Missing components are named as today (`src/_astro/src/components/game/animals-desk.tsx:643-645`); transition days are bounded 0–14 with a unit chip.
- **Health**: treatment log, withdrawal countdown, reportable-disease panel with a plain standstill consequence, and vet path. A treat dialog names reportable diseases and posts cost/withdrawal before confirm.
- **Breeding**: sow cards with gestation, farrowing date, litter history, colostrum timer and weaning; a litter-born card names head count and timer.
- **Welfare**: keep the band/score/multiplier panel but add a line "band does not guarantee a premium" with the actual price effect when published, plus crowding, heat and mortality with their factors. Mortalities get a quiet disposal card.
- **Process**: separate `Send to processing` (carcass delivery with slot, capacity and acceptance) from `Cure a batch` (raw lot, line, yield, time, finished lot) using the Processing desk's batch cards. "A plan, not a booking" stays visible (`src/_astro/src/components/game/processing-desk.tsx:462`). A cured-batch receipt names finished kg and grade.
- **Sell/History**: live, auction, carcass and product tickets with grade, fees and gate; the product ticket itemizes live price, dressing percentage, product yield and net in the same order as the preview. A grow-out close shows the realized margin.
- **Suggestions**: "Pen 2 is 4 days from market weight" and "Processor slot closing" via the suggestions panel; work orders and crew panel show who is assigned and what is skipped.
- No new desk beyond the Swine screen; the plan queue, Records, inbox, Action dialog, Shop and Processing desk are reused.

## Data and server needs

- Publish a typed `SwineView` / pen slice: pen id (human label), stage, head, average weight with weigh date, FCR, days to market, feed days, health flags, welfare band + factors, standstill and withdrawal days, processor slot and capacity.
- Publish a processor-slot view with open slots only, dates, capacity, acceptance and delivery status; a missed slot keeps its remaining window.
- Publish a curing view that separates carcass delivery from value-added curing, with raw lot, yield, processing time, finished lot, grade and a `not measured` state where no yield exists.
- Publish the treat/timeline result with cost, withdrawal and reportable-disease/standstill consequence; publish colostrum timer and litter facts on farrowing.
- Publish sale ticket lines (live price, dressing percentage, product yield, fees, net) with a settlement flag so estimates are never dressed as settled.
- Redaction: pen, sow, lot and slot ids are internal; surface human names with head and stage. AI cockpit sees the same calls and rejected codes.

## Accessibility

- Full keyboard path: map → Swine card → tabs → dialog → confirm, with focus trapped and restored (`src/_astro/src/components/game/action-dialog.tsx:264`, `:313-315`).
- No colour-only welfare/health: band, heat and withdrawal carry icon and word; the welfare tone chips are supplemental (`src/_astro/src/components/game/animals-desk.tsx:3053-3065`).
- Units everywhere: head, kg, FCR, kg/day, days to market and slots; tabular figures for money.
- Growth curve, welfare trend and processor timeline have text summaries and table toggles.
- Reduced motion removes the weight count-up and pen animations; numbers are final (`src/_astro/src/styles/global.css:216-217`).
- 8th-grade copy for FCR, farrowing, colostrum, standstill, carcass yield and curing via the glossary.
- At 360 px the Swine tabs stay one column and pen cards stack with the growth curve as a text summary; controls are 44 px targets and each tab is axe-clean, with the welfare band's accessible name matching its visible chip.

## Player mental model and learnability

- **Prerequisites:** pigs grow fast on feed; a pen has capacity; a sow must farrow to give piglets; a processor is not the same as a butcher.
- **Likely misconception:** a welfare label automatically pays more and sending pigs to processing returns cured pork. Show the band and actual price effect, and separate carcass delivery from the curing line.
- **First success:** feeding a pen and seeing the average weight climb toward market weight.
- **Teaching order:** house → feed → weigh → sell → farrow/colostrum → treat/withdrawal → welfare → processor → curing.
- **Safe practice:** practice mode with a forgiving pen; sales previewed; a curing batch simulated before consuming a real lot.

## Usability risks

- **Weaners are assumed saleable on arrival** - prevention: pen card shows arrival standstill and end date; recovery: the sell gate names the standstill (`src/_astro/src/game/herd-plan.ts:807-823`).
- **Carcass delivery is read as curing** - prevention: Process tab labels the two actions separately; recovery: the finished-good lot appears only from the curing line (`src/_astro/src/components/game/processing-desk.tsx:149-273`).
- **Crowding is invisible until welfare crashes** - prevention: density bar and condition trend on the pen card; recovery: move with preview.
- **Trust risk - the pork price looks final before processing yield** - prevention: ticket shows live price, dressing percentage, product yield and net; recovery: settled ticket itemizes each step (`src/_astro/src/components/game/grain-sale-wizard.tsx:161`).
- **A reportable disease is treated as a normal illness** - prevention: the treat dialog names reportable diseases and the standstill; recovery: the standstill panel shows the vet path.
- **"Sell" is disabled with an invisible reason** - prevention: a greyed button says "Under 7-day withdrawal - 4 days left" or "Standstill - see vet" on its face; recovery: countdown and standstill panel.
- **An unweighed pen shows a stale average as current** - prevention: the weight line carries the weigh date and "not weighed this week"; recovery: weigh action on the pen card.

## Emotional experience and pacing

- **Before:** appetite and momentum - a pen of pigs and a plan.
- **During:** brisk, tactile work with a serious note when a litter or disease appears.
- **After:** pride at a processor cheque; quiet responsibility after an outbreak.
- **Peak and ending:** the first finished pork sale is the peak; the sow's litter-to-market cycle is the ending. Remove callousness - every pig leaving has a head count and a reason.

## Juice and feedback moments

- **Litter born** (level 3): piglet cards scatter in with a live count and colostrum timer; reduced motion: static list; sound: a warm squeal chorus, opt-in.
- **Weigh day** (level 2): pen average settles and days-to-market drops; reduced motion: final numbers; sound: a soft scale tick, opt-in.
- **Processor delivery** (level 2): the slot card stamps delivered and the queue advances; reduced motion: static stamp; sound: a low truck door, opt-in.
- **Cured batch ready** (level 3): the finished lot appears with yield and grade; reduced motion: static card; sound: one warm chime, opt-in.
- Decision surfaces stay at level 1; death and disease use neutral, quieter language with no celebration.

## Open questions

- Is curing a core loop or a late-game hobby, and how many clicks should a batch cost?
- Should sows be individual characters or a breeding pen aggregate?
- How do we make welfare matter without making it feel like a checklist?
- Is the processor queue a good source of tension, or does waiting feel like a bug?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A bought pig shows arrival standstill and pen before it can be sold.
- [ ] The four-component ration names any missing component.
- [ ] A treatment withdrawal blocks every pork outlet and states the days remaining.
- [ ] A reportable disease starts a visible standstill with the vet path.
- [ ] Welfare band, crowding and heat are visible with the factors that moved them.
- [ ] Carcass delivery and value-added curing are different actions with different outcomes.
- [ ] No raw tool name, JSON or pen/sow/lot id appears on a player surface; pickers show human names with head and stage.
- [ ] Every ration kg, head count, transition day and batch size is bounded, unit-labelled and defaulted; an unweighed pen says "not weighed".
- [ ] Feed, treat and sale dialogs show current state next to the choice and the full deal before commitment; each ends in an in-dialog receipt.
- [ ] The Swine screen is axe-clean at 360 px with no horizontal overflow; a test names the missing-component validation and the withdrawal blocking every outlet.

## Core dependencies (out of scope)

- Growth curves, feed conversion, ration evaluation, heat intake and gestation are engine models; the UI displays their outputs.
- Pork, live pig, weaner and processor prices, grades and slots are catalog/engine truth.
- The sale gate, standstills and movement certificates are engine rules; the UI surfaces the reason and next valid action.
- If the engine cannot produce a finished-good yield, the curing card shows an honest unavailable state instead of a UI estimate.
