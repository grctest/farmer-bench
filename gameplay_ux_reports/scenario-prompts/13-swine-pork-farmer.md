# Swine / pork farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/13-swine-pork-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - a swine herd page already has Home, Feed, Litter, Health, Breeding, Sell and History with a working ration card, welfare band, sale gate and processing verbs, but there is no Process tab, no processor-slot card or queue view, no welfare tab, no weigh-date honesty on an unweighed pen, and carcass delivery versus curing is only distinguished at the tool level.

## What the prompt asks for

- A barn readout: pigs by stage, average weight, feed conversion, days to market, health flags, processor slot and welfare band.
- Acquire and house: buy pigs or breeders, create or assign housing, see capacity, arrival standstill and the cost of moving a herd.
- Feed for growth: a complete ration from four components, with intake, bunk and heat watched, and a weight curve.
- Breed and treat: farrow a litter, give colostrum in time, treat with withdrawal, and keep reportable disease and standstills honest.
- Keep welfare: read the welfare report, manage crowding and heat, dispose of mortalities, and never assume a welfare label is a premium.
- Sell and process: compare live sale, auction, carcass delivery and pork product, and optionally cure a batch into a finished good.
- Repeat the cycle: reconcile a grow-out, close it and start the next with the margin known.
- A Swine screen with Barn, Feed, Health, Breeding, Welfare, Process, Sell and History tabs, a processor-slot card and suggestion cards.
- Pen, sow, lot and processor pickers with head and stage beside the name; bounded kg, transition-day, head-moved and batch-size inputs with unit chips; processor slots limited to open dates.
- Warnings for heat, crowding, respiratory signs, withdrawal, standstill, closing slots and a falling welfare band.
- Never hide carcass-versus-curing, why a pork lot is blocked, or whether a welfare label changed the price.
- In-dialog receipts for feeding, treatment, processing and curing; deal-before-commit for the feed dialog and the sale ticket.
- Accessibility: keyboard path, icon-plus-word status, units everywhere, chart text summaries, reduced motion, 8th-grade copy, 360 px with no sideways scroll and axe-clean tabs.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Swine page with tabs | yes | yes | partial | Swine module: Home, Feed, Litter, Health, Breeding, Sell, History (`herd-plan.ts:1113`); tab dispatch `animals-desk.tsx:1968` |
| Barn readout (weight, stage, health) | partial | partial | partial | Herd header and production card show head, weight, condition (`herd-plan.ts:1904`); no FCR or days-to-market line |
| Housing capacity and standstill | yes | yes | partial | Housing occupancy bars (`animals-desk.tsx:3080`); standstill rows from `herd-plan.ts:1939` |
| Four-component ration with missing names | yes | yes | partial | `RationCard` (`animals-desk.tsx:464`) over `RationView` missing/completeness (`protocol.ts:3260`) |
| Breeding, farrowing, colostrum | partial | yes | partial | Breeding tab timeline (`animals-desk.tsx:1980`), colostrum verb (`action-catalog.ts:456`); litter panel has no sow calendar (`animals-desk.tsx:1320`) |
| Treatment with withdrawal | yes | yes | partial | Treat verb (`action-catalog.ts:408`), withdrawal clocks on the Health tab (`animals-desk.tsx:1968`) |
| Welfare band with factors | partial | partial | partial | Band and multiplier on the herd row (`animals-desk.tsx:2961`), factors at `:3003`, `welfareReadout` (`herd-plan.ts:1661`); no Welfare tab |
| Reportable disease and standstill | partial | yes | partial | Standstill blocks in `saleGate` (`herd-plan.ts:853`); the vet path is an action, not a panel |
| Sell live/auction/carcass/product | partial | yes | partial | Sell gate and cull quote (`animals-desk.tsx:2008`); verbs `action-catalog.ts:509`, `:1188`, `:1195` |
| Processor slot card and queue | no | partial | partial | `get_processor_queue` is a read tool (`markets.ts:2091`) with no desk view; no slot card anywhere in `src/_astro` |
| Curing line distinct from carcass delivery | partial | yes | partial | Curing is handled by the Processing desk (`processing-desk.tsx:26`, aging rungs `processing-plan.ts:232`), not the Swine screen |
| In-dialog receipt for feed/treat/process/cure | partial | partial | partial | Generic receipt stage (`action-dialog.tsx:883`) with money lines only; no gain/slot/finished-kg lines |
| Weigh-date honesty | no | partial | no | Batch panel shows `avgWeightKg` with no weigh date (`animals-desk.tsx:1240`); weigh session `action-catalog.ts:1045` |

Legend: yes = reachable and complete for the requirement; partial = reachable but missing state, preview or recovery; no = absent from that mode; n/a = the mode does not have that surface.

## Gaps

- The Swine tabs omit Process and Welfare: the module lists seven tabs, not the prompt's eight (`herd-plan.ts:1113`).
- There is no processor-slot card and no queue view even though `get_processor_queue` exists (`markets.ts:2091`); the player books a slot blind.
- Carcass delivery and curing live on different screens with no shared explanation; the Swine Process tab that would separate them does not exist (`processing-desk.tsx:26`).
- The welfare band appears as a chip on the herd list, but there is no panel that explains crowding, heat and mortality together with the factors that moved the band (`animals-desk.tsx:2961`, `:3003`).
- An unweighed pen shows its last average with no weigh date (`animals-desk.tsx:1240`), so a stale number reads as today's.
- The litter panel explicitly has no sow calendar or four-slot ration (`animals-desk.tsx:1320`), so farrowing dates and colostrum windows live on other tabs.
- The feed receipt does not report expected gain, bunk or heat adjustment, or cash before → after; the generic receipt prints money details only (`action-dialog.tsx:883`).
- The sale ticket does not show live price, dressing percentage, product yield and net together, so carcass value is not legible before commit.
- No suggestion card covers a pen nearing market weight or a closing processor slot (`suggestions.ts:100`).
- No glossary entries for FCR, farrowing, carcass yield, dressing percentage or curing (130 entries; colostrum and standstill only).

## Proposed UX

- Add a **Swine card** on the farmstead map opening the Swine screen with head, average weight with its weigh date, days to market, feed days, health flags and the processor slot.
- Add a **Process tab** that separates two lanes: carcass delivery (slot, head, capacity, delivery status) and the curing line (raw lot, yield, time, finished lot). Each lane has its own verb and receipt; the tab never merges them.
- Add a **processor-slot card** fed by the processor queue read: open slots with dates, capacity, the booked slot, and a warning when it is closing; the picker lists only open slots.
- Add a **Welfare tab**: band, contributing factors, crowding and heat, mortality and the disposal verb; the premium multiplier is labelled as a price factor only when the engine reports it.
- Make **Barn** pen cards carry the weigh date; an unweighed pen reads "not weighed this week" instead of a stale average, and the weigh session is one click away.
- Make **Feed** the four-component builder with a live adequacy strip, bunk and heat lines, and a switch dialog showing the transition penalty before confirm.
- Give feed, treat, processing and curing dialogs a receipt stage with gain, cost, withdrawal days, slot booked, finished kg and grade, plus "Do another".
- Empty state: "No pigs yet. The Shop sells weaners and breeders; a pen with water and a feed lot is the first home."
- Progressive disclosure: card summary always; tabs one layer down; the curing line stays inside Process with a "why this is not carcass delivery" note.

## Data and server needs

- Project processor queue and slots into a desk view (`processorQueue`) from the data behind `get_processor_queue` (`markets.ts:2091`): slot id, date, capacity, accepted head, booked head and delivery status.
- Project the per-pen weigh date beside `avgWeightKg` so the UI can stop dressing a stale average as current.
- Project dressing percentage and product yield on the sale ticket, or state that the engine does not publish them.
- Project welfare components and issues (already in `welfareReadout`, `herd-plan.ts:1661`) into a typed slice rather than a raw herd field.
- Link the curing line's finished lot to its raw lot and batch so the Process tab can show the chain without reading the Processing desk.
- Keep processor prices, grades and slots as catalog/engine truth; the client displays, never estimates.

## Accessibility

- Full keyboard path: map → Swine card → tabs → dialog → confirm; focus trapped and restored (`action-dialog.tsx:217`).
- No colour-only welfare or health: band, heat and withdrawal each carry an icon and a word.
- Units everywhere: "head", "kg", "FCR", "kg/day", "days to market", "slots".
- The growth curve, welfare trend and processor timeline have text summaries and table toggles.
- Reduced motion removes the weight count-up and pen animations; numbers are final.
- 8th-grade copy; FCR, farrowing, colostrum, standstill, carcass yield and curing explained on first use.
- At 360 px the Swine tabs stay one column and pen cards stack, with the growth curve as a text summary and table toggle; pen and tab controls are 44 px targets and each tab is axe-clean (no serious/critical violations), with the welfare band's accessible name reading the same words as the visible chip.

## Player mental model and learnability

- **Prerequisites:** pigs grow fast on feed; a pen has a capacity; a sow must farrow to give piglets; a processor is not a butcher.
- **Likely misconception:** a welfare label automatically pays more and sending pigs to processing means cured pork comes back. The welfare panel must show the band and the actual price effect, and Process must separate carcass delivery from curing.
- **First success:** feeding a pen and seeing the average weight climb toward market weight.
- **Teaching order:** house → feed → weigh → sell → farrow and colostrum → treat and withdrawal → welfare → processor → curing.
- **Safe practice:** practice mode with a forgiving pen; a sale can be previewed; a curing batch can be simulated before it consumes a real lot.

## Usability risks

- **Weaners are assumed saleable on arrival** - prevention: the pen card shows the arrival standstill and its end date; recovery: the sell gate names the standstill.
- **Carcass delivery is read as curing** - prevention: the Process tab labels carcass delivery and the curing line separately; recovery: the finished-good lot appears only from the curing line.
- **Trust risk: the pork price looks final before processing yield** - prevention: the ticket shows live price, dressing percentage, product yield and net; recovery: the settled product ticket itemizes each step.
- **An unweighed pen shows its last average as current** - prevention: the weight line carries the weigh date and reads "not weighed this week" without a reading; recovery: the weigh session.

## Emotional experience and pacing

- **Before:** appetite and momentum - a pen of pigs and a plan.
- **During:** brisk, tactile work with a serious note when a litter or a disease appears.
- **After:** pride at a processor cheque; quiet responsibility after an outbreak.
- **Peak and ending:** the first finished pork sale is the peak; the sow's litter-to-market cycle is the ending. Remove callousness: every pig leaving has a head count and a reason.

## Juice and feedback moments

- **Litter born** (level 3): piglet cards appear with a live count and colostrum timer; reduced motion: static list; sound: a warm squeal chorus, opt-in.
- **Weigh day** (level 2): the pen average settles and the days-to-market chip drops; reduced motion: final numbers; sound: a soft scale tick, opt-in.
- **Processor delivery** (level 2): the slot card stamps delivered and the queue advances; reduced motion: static stamp; sound: a low truck door, opt-in.
- **Cured batch ready** (level 3): the finished lot appears with yield and grade; reduced motion: static card; sound: one warm chime, opt-in.
- The ration builder and sale confirm stay at level 1: no animation while the player is deciding.

## Open questions

- Is curing a core loop or a late-game hobby, and how many clicks should a batch cost?
- Should sows be individual characters or a breeding-pen aggregate?
- How do we make welfare matter without making it feel like a checklist?
- Is the processor queue a good source of tension, or does waiting feel like a bug?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A bought pig shows arrival standstill and pen before it can be sold.
- [ ] The four-component swine ration names any missing component.
- [ ] A treatment withdrawal blocks every pork outlet and states the days remaining.
- [ ] A reportable disease starts a visible standstill with the vet path.
- [ ] Welfare band, crowding and heat are visible with the factors that moved them.
- [ ] Carcass delivery and value-added curing are clearly different actions with different outcomes.
- [ ] The processor slot, capacity and delivery status are visible before committing.
- [ ] No raw tool name, JSON or pen/sow/lot id appears on a player surface; pickers show human names with head and stage.
- [ ] Every ration kg, head count, transition day and batch size is bounded, unit-labelled and defaulted; an unweighed pen says "not weighed" rather than a stale average.
- [ ] The feed, treat and sale dialogs show current state (pen weight, withdrawal, welfare band) next to the choice and the full deal before commitment.
- [ ] Each action ends in an in-dialog receipt, and the Swine screen is reachable at 360 px with no horizontal overflow and axe-clean.
- [ ] A test names the behaviour: the ration names a missing component, and a withdrawal blocks every pork outlet with days remaining.

## Core dependencies (out of scope)

- Growth curves, feed conversion, ration evaluation, heat intake and gestation are engine models; the UI displays their outputs.
- Pork, live pig, weaner and processor prices, grades and slots are catalog/engine truth.
- The sale gate, standstills and movement certificates are engine rules; the UI surfaces the reason and the next valid action.
- If the engine cannot produce a finished-good yield, the curing card shows an honest unavailable state instead of a UI estimate.
