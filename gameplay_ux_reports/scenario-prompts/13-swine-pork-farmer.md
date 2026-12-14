# Swine / pork farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/13-swine-pork-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - swine are a fully modelled species (growth curves, breeding, welfare, processor slots, curing) and the Animals desk gives them a Herd page with condition, reserves, reproduction, sale blocks and guided care, plus a generic processing batch wizard, but there is no Swine screen, pen board, four-component ration builder, farrowing card, welfare factor view, processor-slot card or curing line.

## What the prompt asks for

- Read the barn: pigs by stage, average weight, feed conversion, days to market weight, health flags, processor slot and welfare band.
- Acquire and house: buy pigs or breeders, create or assign housing, and see capacity, arrival standstill and what it costs to move a herd.
- Feed for growth: build a complete swine ration from the four components, watch intake, bunk and heat, and see the weight curve.
- Breed and treat: farrow a litter, give colostrum in time, treat with withdrawal, and keep reportable disease and standstills honest.
- Keep welfare: read the welfare report, manage crowding and heat, dispose of mortalities properly, and never assume a welfare label is a premium.
- Sell and process: compare live sale, auction, carcass delivery and pork product, and optionally cure a batch into a finished good.
- Repeat the cycle: reconcile a grow-out, close it and start the next with the margin known.
- A Swine card and Swine screen with Barn, Feed, Health, Breeding, Welfare, Process, Sell and History tabs, a processor-slot card, suggestions, journal lines and inbox results.
- Warnings for heat stress, crowding, respiratory signs, withdrawal, standstill, a closing processor slot and a falling welfare band.
- A full keyboard path, non-colour welfare and health, units everywhere, chart summaries with table toggles, reduced motion and 8th-grade copy.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Swine card and Swine screen with eight tabs | no | no | no | `farm-board.tsx:58-60` maps pig/hog/swine to a `PIG` glyph in a generic herd tile; `animals-desk.tsx:517-548` has one Herd page with Home, Feed, Health, Breeding, Sell, History |
| Swine header: stage, average weight, FCR, days to market, feed days, welfare band, withdrawal, standstill, processor slot | partial | partial | no | `animals-desk.tsx:903-913` chips count herds/head/species/capacity/care; `herd-plan.ts:332-341` shows average weight; no FCR, days to market, feed days, welfare band, standstill or processor slot |
| Buy pigs or breeders with capacity, standstill and move cost | partial | partial | partial | Generic `buy-livestock` (`action-catalog.ts:208-214`); housing gauges (`animals-desk.tsx:999-1034`); `standstill` is observed (`observe.ts:1345-1348`) but not rendered; moving has no preview |
| Pen cards with head, weight, density, condition and capacity | partial | partial | no | Herd cards (`animals-desk.tsx:931-998`) and housing capacity bars; no pen density, weight or condition trend |
| Four-component ration with adequacy, bunk, heat and switch penalty | partial | partial | partial | `feed` action passes components, ration id, bunk and transition days (`action-catalog.ts:215-224`, `livestock.ts:97`); the generic form shows raw inputs with no adequacy or expected gain |
| Growth curve projected versus persisted | partial | partial | no | `manage_livestock` has a `growth_curve` action (`livestock.ts:97`) and `SPECIES_GROWTH_CURVES.swine` exists (`livestock-growth.ts:75`); no chart or days-to-target chip |
| Breed, farrow, colostrum timer | partial | partial | no | `breed` action (`action-catalog.ts:273-282`); `reproTimeline` shows the breeding status and calving due day (`herd-plan.ts:241-273`); no farrowing card or colostrum countdown |
| Treat, report disease, standstill panel | partial | partial | partial | `treat` action (`action-catalog.ts:235-244`) and withdrawal clocks (`herd-plan.ts:281-329`); `report_disease` and `standstill_status` are inside `manage_livestock`; no standstill panel or copy (`language.ts:3-30`) |
| Welfare report with band and contributing factors | partial | partial | no | `welfare` action wraps `get_welfare_report` (`action-catalog.ts:734-740`); the condition gauge uses the welfare score when health is absent (`herd-plan.ts:486-522`); factors, crowding and heat are not shown |
| Processor slot, capacity and delivery status | no | partial | no | `process-livestock` wraps `send_to_processing` (`action-catalog.ts:790-796`); `get_processor_queue` is a specialist read (`markets.ts:2058-2070`); no slot card |
| Curing line with raw lot, yield, time and finished lot | partial | partial | no | `processing-desk.tsx:14-17` includes curing kinds and `processing-batch-wizard.tsx` can start a batch; carcass delivery and curing are not distinguished, and a finished lot is not linked back to pigs |
| Sell live, auction, carcass and pork product | partial | partial | partial | `sell-livestock`, `auction-livestock`, `process-livestock`, `cull` (`action-catalog.ts:283-292`, `797-812`); generic ticket preview; no dressing percentage or product yield line |
| Warnings and persistent pen state | partial | partial | no | Sale-block banner (`animals-desk.tsx:299-313`) and herd alerts (`herd-plan.ts:573-600`); no crowding, heat or respiratory warning on a pen card |
| Tutorial for the swine cycle | no | no | no | `tutorial.ts:70-107` has only generic objectives |

Legend: yes = surfaced and usable; partial = exists but incomplete, buried or read-only; no = absent.

## Gaps

- `animals-desk.tsx` is species-agnostic: no pen grid, sow card, litter card, growth curve or processor slot exists for pigs.
- `entity-choices.ts:83-95` and `herd-plan.ts:35-45` keep only a fraction of `HerdObservation`, which already carries `avgWeightKg`, `nutrition`, `welfare`, `withdrawal`, `standstill`, `heatDanger`, `beddingDry`, `genetics` and `processorPickupRisk` (`observe.ts:1260-1350`).
- The ration dialog is the generic schema form; there is no four-component builder, no adequacy check, no bunk or heat readout and no expected-gain preview.
- `action-catalog.ts` has no weigh, farrow, colostrum, report-disease, standstill-status, processor-queue or welfare-band verb; `get_processor_queue` is a specialist row.
- `send_to_processing` is labelled "Send animals to processing" and books a weight-graded carcass receivable (`markets.ts:1390-1405`), while curing runs through `process_value_added_batch` (`value-added-processing.ts:111-116`); the dashboard does not teach the difference.
- The welfare action opens a raw tool form rather than a welfare report with factors, crowding and heat.
- No processor-slot card, even though the queue tool and slot capacity gates exist (`markets.ts:2058`, `registry-livestock-depth.ts:103-120`).
- No arrival-standstill card: a bought pen can look saleable when it is not.
- `suggestions.ts:97-341` has no swine source and `tutorial.ts` has no swine step.

## Proposed UX

- **Swine card (farmstead map):** the herd tile keeps the `PIG` glyph and adds average weight, a days-to-market chip, a welfare band and a processor-slot chip. Selecting it opens the Swine screen.
- **Swine screen:** header with head by stage, average weight, FCR, days to market, feed days, welfare band, withdrawal chip, standstill chip and processor slot. Tabs: Barn, Feed, Health, Breeding, Welfare, Process, Sell, History.
- **Barn:** pen cards with head, weight, density, condition and a capacity bar; a housing card with kind, capacity and utilities; an arrival-standstill banner with its end date and a move-pigs preview.
- **Feed:** a four-component ration builder showing inventory for each component, an adequacy verdict naming any missing component, bunk space, heat index, and a switch dialog with the transition penalty; below it, a weight curve with projected versus persisted points and a days-to-target chip.
- **Health:** condition per pen, lame and sick lists, treatment log with withdrawal countdown, a reportable-disease panel that names the standstill consequence before confirm, and a vet call.
- **Breeding:** sow cards with gestation, farrowing date, litter history, a colostrum timer and weaning.
- **Welfare:** the welfare report with its band, contributing factors, crowding and heat, plus a mortality disposal card; a price effect line states whether a welfare label changed anything.
- **Process:** processor slots with capacity and acceptance, a carcass-delivery status, and a separate curing line with raw lot, yield, time and finished lot.
- **Sell:** live, auction, carcass and pork tickets, each with grade, fees and gate.
- **Primary flow:** house a pen -> mix a complete ration -> watch weight climb -> weigh -> sell or book a processor slot -> cure a batch -> reconcile the grow-out.
- **Empty state:** "No pigs yet. The Shop sells weaners and breeders; a pen with water and a feed lot is the first home."

## Data and server needs

- Project a typed swine/pen view from `HerdObservation`: stage mix, average weight, FCR, days to market, feed days, welfare band and factors, standstill, heat and crowding, processor pickup risk and genetics.
- Add a processor-slot projection from `get_processor_queue` (`markets.ts:2058`) with capacity, acceptance and delivery status.
- Surface ration evaluation (component adequacy, bunk, heat, transition) from the feed engine before commit.
- Link curing batches and finished lots to their source pork lots and show yield, time and grade from the engine register.
- Add sale-ticket lines for live price, dressing percentage, product yield and net, each marked estimate or settled.
- Add standstill and welfare copy to `language.ts`, and swine pen and processor sources to `suggestions.ts`.

## Accessibility

- Keyboard path: map -> Swine card -> tabs -> dialog -> confirm; the action dialog traps focus (`action-dialog.tsx:64`).
- No colour-only welfare or health: the band, heat and withdrawal each carry an icon and a word.
- Units everywhere: "head", "kg", "FCR", "kg/day", "days to market", "slots".
- The growth curve, welfare trend and processor timeline have text summaries and table toggles.
- Reduced motion removes the weight count-up and pen animations; the numbers are final.
- 8th-grade copy; FCR, farrowing, colostrum, standstill, carcass yield and curing are explained on first use.

## Player mental model and learnability

- **Prerequisites:** pigs grow fast on feed; a pen has a capacity; a sow must farrow to give piglets; a processor is not a butcher.
- **Likely misconception:** a welfare label automatically pays more, and sending pigs to processing means cured pork comes back. Welfare must show the band and the actual price effect, and Process must separate carcass delivery from the curing line.
- **First success:** feeding a pen and seeing the average weight climb toward market weight.
- **Teaching order:** house -> feed -> weigh -> sell -> farrow and colostrum -> treat and withdrawal -> welfare -> processor -> curing.
- **Safe practice:** practice mode with a forgiving pen; a sale can be previewed; a curing batch can be simulated before it consumes a real lot.

## Usability risks

- **Weaners are assumed saleable on arrival** - prevention: the pen card shows the arrival standstill and its end date; recovery: the sell gate names the standstill.
- **Carcass delivery is read as curing** - prevention: the Process tab labels `send_to_processing` as carcass delivery and the curing line separately; recovery: the finished-good lot appears only from the curing line.
- **Crowding is invisible until welfare crashes** - prevention: the density bar and condition trend are on the pen card; recovery: move pigs with a preview.
- **Trust risk - the pork price looks final before processing yield** - prevention: the ticket shows live price, dressing percentage, product yield and net; recovery: the settled product ticket itemizes each step.
- **A reportable disease is treated as a normal illness** - prevention: the treat dialog names reportable diseases and the standstill consequence; recovery: the standstill panel shows the vet path.

## Emotional experience and pacing

- **Before:** appetite and momentum - a pen of pigs and a plan.
- **During:** brisk, tactile work with a serious note when a litter or a disease appears.
- **After:** pride at a processor cheque; quiet responsibility after an outbreak.
- **Peak and ending:** the first finished pork sale is the peak; the sow's litter-to-market cycle is the ending. Remove callousness: every pig leaving has a head count and a reason.

## Juice and feedback moments

- **Litter born** (level 3): piglet cards scatter in with a live count and a colostrum timer; reduced motion: static list; sound: a warm squeal chorus, opt-in.
- **Weigh day** (level 2): the pen average settles and the days-to-market chip drops; reduced motion: final numbers; sound: a soft scale tick, opt-in.
- **Processor delivery** (level 2): the slot card stamps delivered and the queue advances; reduced motion: static stamp; sound: a low truck door, opt-in.
- **Cured batch ready** (level 3): the finished lot appears with yield and grade; reduced motion: static card; sound: one warm chime, opt-in.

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
- [ ] The four-component swine ration names any missing component.
- [ ] A treatment withdrawal blocks every pork outlet and states the days remaining.
- [ ] A reportable disease starts a visible standstill with the vet path.
- [ ] Welfare band, crowding and heat are visible with the factors that moved them.
- [ ] Carcass delivery and value-added curing are clearly different actions with different outcomes.
- [ ] The processor slot, capacity and delivery status are visible before committing.

## Core dependencies (out of scope)

- Growth curves, feed conversion, ration evaluation, heat intake and gestation are engine models (`livestock-growth.ts:48-90`, `livestock-breeding.ts:121-137`); the UI displays their outputs.
- Pork, live pig, weaner and processor prices, grades and slots are catalog/engine truth.
- The sale gate, standstills and movement certificates are engine rules; the UI surfaces the reason and the next valid action.
- If the engine cannot produce a finished-good yield, the curing card shows an honest unavailable state instead of a UI estimate.

## Progress (2026-12-13)

- **Ledger:** Partially supported - open (`gameplay_ux_reports/LEDGER.json`).
- **Delivered since the report** (from `gameplay_ux_reports/_rerun/partials/partial_plan_of_attack-14-scenario-personas-enterprises.md`): welfare breakdown; unified sale-gate banner across livestock/milk/flower/grain; herd-work slice; workspace tabs; ~75 code sentences.
- **Still open:**
  - `animals-desk.tsx` is species-agnostic: no pen grid, sow card, litter card, growth curve or processor slot exists for pigs.
  - `entity-choices.ts:83-95` and `herd-plan.ts:35-45` keep only a fraction of `HerdObservation`, which already carries `avgWeightKg`, `nutrition`, `welfare`, `withdrawal`, `standstill`, `heatDanger`, `beddingDry`, `genetics` and `processorPickupRisk` (`observe.ts:1260-1350`).
  - The ration dialog is the generic schema form; there is no four-component builder, no adequacy check, no bunk or heat readout and no expected-gain preview.
  - `action-catalog.ts` has no weigh, farrow, colostrum, report-disease, standstill-status, processor-queue or welfare-band verb; `get_processor_queue` is a specialist row.
  - `send_to_processing` is labelled "Send animals to processing" and books a weight-graded carcass receivable (`markets.ts:1390-1405`), while curing runs through `process_value_added_batch` (`value-added-processing.ts:111-116`); the dashboard does not teach the difference.
  - The welfare action opens a raw tool form rather than a welfare report with factors, crowding and heat.
  - No processor-slot card, even though the queue tool and slot capacity gates exist (`markets.ts:2058`, `registry-livestock-depth.ts:103-120`).
  - No arrival-standstill card: a bought pen can look saleable when it is not.
  - `suggestions.ts:97-341` has no swine source and `tutorial.ts` has no swine step.
- **Verification:** wave audit only; this doc was not re-checked against source in this pass.
