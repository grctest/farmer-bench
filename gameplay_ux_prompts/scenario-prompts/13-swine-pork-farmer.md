# Swine / pork farmer - gameplay UX prompt

> Adapted from `prompts/scenario-prompts/13-swine-pork-farmer.md`. Focus: the Guided Farm experience of a hog enterprise - grow-out, breeding, processing and optional curing - across a full 365-day season.

## Player fantasy

You run pigs: a barn that has to stay clean, a grow-out pen that turns feed into pork, a sow that farrows at 2 a.m., and a processor slot you booked weeks ago. You want to feel the pace of a fast-converting animal - weight climbing, feed disappearing, a market weight arriving sooner than you expect - and the satisfaction of following a pig all the way to a cut you cured yourself. The fantasy is speed and control: every kg of feed accountable, every pig accounted for.

## Goals

- **Read the barn**: pigs by stage, average weight, feed conversion, days to market weight, health flags, processor slot, welfare band.
- **Acquire and house**: buy pigs or breeders, create or assign housing, and see capacity, arrival standstill and what it costs to move a herd.
- **Feed for growth**: build a complete swine ration from the four components, watch intake, bunk and heat, and see the weight curve.
- **Breed and treat**: farrow a litter, give colostrum in time, treat with withdrawal, and keep reportable disease and standstills honest.
- **Keep welfare**: read the welfare report, manage crowding and heat, dispose of mortalities properly, and do not assume a welfare label is a premium.
- **Sell and process**: compare live sale, auction, carcass delivery and pork product, and optionally cure a batch into a finished good.
- **Repeat the cycle**: reconcile a grow-out, close it, and start the next with the margin known.

## Where it appears

- **Guided Farm:** a Swine card on the farmstead map; a Swine screen with Barn, Feed, Health, Breeding, Welfare, Process, Sell and History tabs; a processor-slot card; suggestion cards ("Pen 2 is 4 days from market weight"); journal lines and inbox results.
- **Manual:** the livestock, animal-care and processing tool groups (`get_herd_status`, `get_processor_queue`, `manage_markets`, `buy_livestock`) with pen, sow and lot pickers - brief here.
- **AI cockpit:** a herd and processor view of calls, state deltas and rejected-call codes - brief here.

## Core loop

1. **Notice** the Swine card: head, average weight, days to market, feed days, health flags, processor slot.
2. **Choose** one action: buy, house, feed, breed, treat, move, sell, process.
3. **Confirm** after a preview that names cost, head affected, expected gain and the sale or processor gate.
4. **See** the result: a journal line, updated pen and cash, a queued processor lot.
5. **Plan** the next weigh or the processor date on the plan queue.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Buy pigs | Shop > Animals or Swine > Barn > Add | Class, head, housing | Debits the price, creates the herd with arrival standstill |
| Create / assign housing | Swine > Barn | Housing kind, head | Sets capacity; crowding raises condition and welfare penalties |
| Mix and feed | Swine > Feed | Four components, kg, phase, transition days | Draws real lots; bunk and heat adjust intake |
| Water and reserves | Swine > Feed | Trough, reserve readout | Refills water and shows feed reserve days |
| Growth curve | Swine > Barn > Pen | Pen | Shows projected weight and days to target |
| Breed / farrow | Swine > Breeding | Sow, boar, method | Starts gestation; farrowing, litter and colostrum arrive on the due date |
| Treat / report disease | Swine > Health | Pig, product, vet | Posts cost and withdrawal; reportable disease starts a standstill |
| Weigh | Swine > Barn > Weigh | Pen | Updates the average weight from the engine's reading |
| Sell live / auction | Swine > Sell | Head, outlet | Posts a quote after the sale gate |
| Send to processing | Swine > Process | Head, processor, slot | Books carcass delivery, not value-added curing |
| Cure a batch | Swine > Process > Curing | Raw lot, line, batch | Consumes raw pork and creates a finished lot after its processing time |
| Sell pork | Swine > Sell | Product lot | Posts the settled product price |

- Pen, sow, lot and processor fields are pickers with head count and stage beside the name ("Pen 2 - 96 head - growing"); the ration builder's four components are product pickers showing on-hand kg, and each kg input is a bounded number (0 to stock, step 1, unit kg) defaulting from the last mix. Transition days (0-14), head moved (1 to pen size) and curing batch size (1 to raw lot) are bounded whole numbers with unit chips, and the processor slot picker lists only open slots with their dates.

## Screens and panels

- **Swine header:** head by stage, average weight, FCR, days to market, feed days, welfare band, withdrawal chip, standstill chip, processor slot.
- **Barn:** pen cards with head, weight, density, condition and a capacity bar; a housing card with kind, capacity and utilities; arrival standstill and movement certificate.
- **Feed:** the four-component ration builder with inventory, adequacy, bunk space, heat index, and a switch dialog with the transition penalty.
- **Health:** condition per pen, lame and sick lists, treatment log, withdrawal countdown, reportable-disease panel, vet call.
- **Breeding:** sow cards with gestation, farrowing date, litter history, colostrum timer and weaning.
- **Welfare:** the welfare report with the band, its contributing factors, crowding, heat and mortality; a disposal card for dead stock.
- **Process:** processor slots with capacity and acceptance, carcass delivery status, and a curing line with raw lot, yield, time and finished lot.
- **Sell:** live, auction, carcass and pork product tickets, each with grade, fees and gate.
- **Empty state:** "No pigs yet. The Shop sells weaners and breeders; a pen with water and a feed lot is the first home."

## Feedback and consequences

- **Before commitment:** purchase price and arrival standstill, housing capacity, ration cost and expected gain, treatment cost and withdrawal, processor slot date, sale quote and gate, curing yield.
- **After commitment:** journal in plain language ("Pen 2 weighed: 96 head, 112 kg average; 8 days to market weight"), inbox with a link to the pen, cash and inventory deltas.
- **Warnings:** heat stress, crowding, respiratory signs, withdrawal active, standstill, processor slot closing, welfare band dropping.
- **Never hide:** the difference between carcass delivery and value-added curing, why a pork lot is blocked, or whether a welfare label actually changed the price.
- **In-dialog receipt:** feeding, treatment, processing and curing dialogs end on a receipt stage - gain, cost, withdrawal days, slot booked, finished kg and grade - with "Do another", instead of closing to a toast.
- **Deal visible before commitment:** the feed dialog shows the ration cost, expected gain, bunk and heat adjustment and cash before -> after; the sale ticket shows live price, dressing percentage, product yield and net in one block before Confirm.

## Progression and unlocks

- **New player:** "House your first feeder pigs" -> "Mix a complete ration" -> "Sell your first pork lot".
- **Mid game:** breeding and farrowing, welfare management, processor slots.
- **Later:** curing lines, direct sales, multiple pens and sow groups.
- **Cycle shape:** a grow-out is short - the game should feel fast, with a pen reaching market weight in one season and the processor queue as the drumbeat.

## Failure and recovery

- "The ration is incomplete: mineral mix is missing." -> Add the missing component.
- "This pen is over capacity. Welfare and gain will fall." -> Move pigs.
- "A reportable disease was recorded. The farm is under standstill." -> View standstill and vet.
- "These pigs are under a 7-day withdrawal and cannot be sold." -> View countdown.
- "The processor slot was missed. The next slot is in 9 days." -> Rebook or sell live.
- "This raw lot is not eligible for the curing line." -> the line card shows the required lot type and source.
- Every rejection stays in the journal with a plain-language code and the next valid action.

## Workers and automation

- Feeding, barn checks, weighing and processing transport are work orders; the crew panel shows who is assigned and what is skipped.
- The feed mill, the curing line and the processor truck are machines or services with condition, capacity and last run; manual alternatives stay available.
- The plan queue stages "wean, grow, weigh, book processor, deliver, cure, sell".

## Accessibility and comfort

- Full keyboard path: map -> Swine card -> tabs -> dialog -> confirm; focus trapped and restored.
- No color-only welfare or health: the band, heat and withdrawal each carry an icon and a word.
- Units everywhere: "head", "kg", "FCR", "kg/day", "days to market", "slots".
- The growth curve, welfare trend and processor timeline have text summaries and table toggles.
- Reduced motion removes the weight count-up and pen animations; the numbers are final.
- 8th-grade copy; FCR, farrowing, colostrum, standstill, carcass yield and curing are explained on first use.
- At 360 px the Swine tabs stay one column and pen cards stack with the growth curve as a text summary and table toggle so nothing overflows sideways; pen and tab controls are 44 px targets, and each tab is axe-clean (no serious/critical violations) with the welfare band's accessible name reading the same words as the visible chip.

## Player mental model and learnability

- **Prerequisites:** pigs grow fast on feed; a pen has a capacity; a sow must farrow to give piglets; a processor is not the same as a butcher.
- **Likely misconception:** a welfare label automatically pays more and sending pigs to processing means you get cured pork back. The welfare tab must show the band and the actual price effect, and the process tab must separate carcass delivery from the curing line.
- **First success:** feeding a pen and seeing the average weight climb toward market weight.
- **Teaching order:** house -> feed -> weigh -> sell -> farrow and colostrum -> treat and withdrawal -> welfare -> processor -> curing.
- **Safe practice:** practice mode with a forgiving pen; a sale can be previewed; a curing batch can be simulated before it consumes a real lot.

## Usability risks

- **Weaners are assumed saleable on arrival** - prevention: the pen card shows the arrival standstill and its end date; recovery: the sell gate names the standstill.
- **Carcass delivery is read as curing** - prevention: the Process tab labels `send_to_processing` as carcass delivery and the curing line separately; recovery: the finished-good lot appears only from the curing line.
- **Crowding is invisible until welfare crashes** - prevention: the density bar and condition trend are on the pen card; recovery: move pigs with a preview.
- **Trust trap - the pork price looks final before processing yield** - prevention: the ticket shows live price, dressing percentage, product yield and net; recovery: the settled product ticket itemizes each step.
- **A reportable disease is treated as a normal illness** - prevention: the treat dialog names reportable diseases and the standstill consequence; recovery: the standstill panel shows the vet path.
- **The Sell button is disabled with an invisible reason** - prevention: a greyed button says "Under 7-day withdrawal - 4 days left" or "Standstill - see vet" on its face, never only in a tooltip; recovery: the withdrawal countdown and the standstill panel.
- **An unweighed pen shows its last average as current** - prevention: the weight line carries the weigh date, and with no reading it says "not weighed this week", never a stale number dressed as today's.

## Emotional experience and pacing

- **Before:** appetite and momentum - a pen of pigs and a plan.
- **During:** brisk, tactile work with a serious note when a litter or a disease appears.
- **After:** pride at a processor cheque; quiet responsibility after an outbreak.
- **Peak and ending:** the first finished pork sale is the peak; the sow's litter-to-market cycle is the ending. Remove callousness: every pig leaving has a head count and a reason.

## Juice and feedback moments

- **Litter born** (level 3): piglet cards scatter in with a live count and colostrum timer; reduced motion: static list; sound: a warm squeal chorus, opt-in.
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
- [ ] No raw tool name, JSON or pen/sow/lot id appears on a player surface; pen, sow and slot pickers show human names with head and stage.
- [ ] Every ration kg, head count, transition day and batch size is bounded, unit-labelled and defaulted; an unweighed pen says "not weighed" rather than showing a stale average.
- [ ] The feed, treat and sale dialogs show current state (pen weight, withdrawal, welfare band) next to the choice and the full deal before commitment.
- [ ] Each action ends in an in-dialog receipt, and the Swine screen is reachable at 360 px with no horizontal overflow and axe-clean.
- [ ] A test names the behaviour: the ration names a missing component, and a withdrawal blocks every pork outlet with days remaining.

## Core dependencies (out of scope)

- Growth curves, feed conversion, ration evaluation, heat intake and gestation are engine models; the UI displays their outputs.
- Pork, live pig, weaner and processor prices, grades and slots are catalog/engine truth.
- The sale gate, standstills and movement certificates are engine rules; the UI surfaces the reason and the next valid action.
- If the engine cannot produce a finished-good yield, the curing card shows an honest unavailable state instead of a UI estimate.
