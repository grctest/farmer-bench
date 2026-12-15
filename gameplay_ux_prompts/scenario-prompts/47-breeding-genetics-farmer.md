# Breeding and genetics farmer - gameplay UX prompt

> Adapted from `prompts/scenario-prompts/47-breeding-genetics-farmer.md`. Focus: the Guided Farm experience of a herd geneticist - selection indexes, inbreeding limits, breeding windows, sync protocols, timed AI and embryo transfer.

## Player fantasy

You are not farming for this year; you are farming for the calf that is not born yet. You read a herd like a gene pool: which bull improves growth without wrecking fertility, which cow is worth flushing, which heifer should wait. Your tools are a mating plan, a calendar of heat and gestation, and a lab bench of embryos. You want to feel the long game - a generation of progress you can point to - and the quiet thrill of a pedigree that gets better because of a decision you made.

## Goals

- **See the gene pool**: EPDs, pedigree depth, inbreeding, selection goals, replacement pressure and breeding state in one herd view.
- **Choose mates wisely**: rank candidates by a selection index, see the inbreeding coefficient against the ceiling, and reject a pairing with a reason.
- **Time the windows**: breed naturally or by AI inside the species window, check pregnancy, and follow gestation to a scheduled birth.
- **Use assisted reproduction**: schedule a sync protocol, do timed AI, and transfer an embryo with donor and recipient compatibility shown.
- **Cull on value**: sell, auction or process animals with the genetics premium or discount visible.
- **Keep records bounded**: a paginated genetics ledger that survives a large herd without duplicates.
- **Judge the year**: whether genetic gain can settle inside 365 days, and what is one-year economics versus multi-year potential.

## Where it appears

- **Guided Farm:** a Cattle card and a Genetics screen with Herd, Mating plan, Breeding, Protocols, Ledger and Cull tabs; a sire/dam comparison card; a pregnancy timeline; suggestion cards ("Bull 12 improves growth +3.2 with 1.8% inbreeding"); journal lines and inbox results.
- **Manual:** the livestock depth and advanced-reproduction tool groups (`get_genetics`, `get_herd_status`, `get_advanced_reproduction_status`, `schedule_sync_protocol`) with animal and protocol pickers - brief here.
- **AI cockpit:** a genetics view of calls, protocol records, pending-AI resolution and rejected-call codes - brief here.

## Core loop

1. **Notice** the Genetics card: inbreeding average, top candidates, breeding window, pending AI, transfers, cull list.
2. **Choose** a mating, a protocol, a pregnancy check, a cull.
3. **Confirm** after a preview that names the animals, the index change, the inbreeding result, the cost and the expected outcome.
4. **See** the result: the mating record, the scheduled birth, the protocol timeline, the ledger entry.
5. **Plan** the next window or transfer on the plan queue.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Read genetics | Genetics > Herd | Animal, cursor, limit | Shows EPDs, pedigree, inbreeding and a paged ledger |
| Plan matings | Genetics > Mating plan | Sire, dams, index weights | Ranks pairings; a pairing over the ceiling is rejected with a reason |
| Breed | Genetics > Breeding | Dam, method (natural, AI), sire/semen | Starts gestation inside the species window |
| Pregnancy check | Genetics > Breeding | Dam | Sets the pregnancy state and the expected calving date |
| Calve / assist | Genetics > Breeding | Dam | Resolves parturition, dystocia and newborn identity |
| Schedule sync | Genetics > Protocols | Protocol, dams | Books the protocol with costs and open-herd prerequisites |
| Timed AI | Genetics > Protocols | Protocol, dam, semen | Resolves at the protocol's scheduled heat |
| Embryo transfer | Genetics > Protocols | Donor, recipient, embryo | Records the transfer with donor genetics stamped |
| Cull | Genetics > Cull | Animal, outlet | Posts the cull value with a genetics premium or discount |

- **Sire and dam:** pickers from the herd ledger, each row with tag, breed and index; the pairing preview recomputes on change and no animal id is ever typed.
- **Index weights:** bounded sliders with a unit and a default equal to the current selection goal, and the sum stays visible at 100%.
- **Protocol and AI date:** the protocol is a picker of defined protocols with their days and cost; the AI date is read-only, derived from the protocol's heat date.
- **Ledger paging:** the limit is a bounded picker (25/50/100 rows) with the cap indicator and a stable cursor that survives a page change.

## Screens and panels

- **Herd genetics header:** herd, average inbreeding, top sire, open cows, bred cows, pending AI, embryos, expected calving window.
- **Animal passport:** EPD bars with units, pedigree tree with depth, inbreeding percentage and its contributors, offspring count, history.
- **Mating plan:** a matrix or ranked list of sire x dam with index, inbreeding, expected calf and a reject badge over the ceiling; the index weights are visible and adjustable.
- **Breeding timeline:** heat windows, breedings, pregnancy checks, gestation bar and scheduled births on a calendar.
- **Protocols:** sync protocol cards with days, injections, cost and the AI date; transfer records with donor, recipient and success state.
- **Ledger:** a paged genetics record table with stable animal and parent ids, a cap indicator and a search.
- **Cull:** a ranked list with the cull value, genetics premium or discount, and the outlet gate.
- **Empty state:** "No genetics records yet. Breed or buy animals to start the herd's pedigree."

## Feedback and consequences

- **Before commitment:** index change, inbreeding result versus the ceiling, semen or embryo cost, protocol cost, expected conception band, cull value.
- **After commitment:** journal in plain language ("Mated Cow 214 to Bull 12 by AI; conception expected in 21 days; inbreeding 1.8%"), inbox with a link to the animal, cash and record deltas.
- **Warnings:** inbreeding near the ceiling, dam out of the window, pending AI unresolved, protocol overdue, cull under withdrawal or standstill.
- **Never hide:** that a conception is a probability, not a promise; that a cull premium is state-derived; or why a mating was rejected.
- **In-dialog receipt:** each mating, protocol booking, transfer and cull ends on a receipt - the record written, the index and inbreeding values, the cost and the next date - with a "Plan another".
- **Deal visible before commitment:** the mating dialog puts the index change, the inbreeding before/after against the ceiling, the semen cost and the expected conception band in one block; the receipt repeats those values instead of a different calf card appearing later.

## Progression and unlocks

- **New player:** "Read your first EPDs" -> "Plan one mating" -> "Pregnancy-check a bred cow".
- **Mid game:** AI and semen, sync protocols, culling on index.
- **Later:** embryo transfer, multiple sires, selection goals, multi-generation index tracking.
- **Long-game shape:** the UI should show genetic gain as a trend that survives several calvings, with an honest note that a year may only show part of the response.

## Failure and recovery

- "This pairing would put the calf at 9.4% inbreeding, over the 8% ceiling." -> Choose another sire.
- "The dam is not in a breeding window; the next heat is in 12 days." -> View window.
- "Timed AI is booked but not resolved until the protocol's heat date." -> View protocol.
- "This dam is already bred; a second breeding would not be recorded." -> View record.
- "The recipient is not compatible with this embryo." -> Choose another recipient.
- "This animal is under a movement standstill and cannot be culled." -> View standstill.
- Every rejection stays in the journal with a plain-language code and the next valid action.

## Workers and automation

- Breeding, pregnancy checks, protocols and transfers are work orders or scheduled events; the crew and vet panel shows who is assigned and the cost.
- The semen tank and the ultrasound are assets with condition and last service; a manual alternative is available.
- The plan queue stages "sync, timed AI, pregnancy check, calve" and shows pending steps.

## Accessibility and comfort

- Full keyboard path: map -> Genetics screen -> animal -> dialog -> confirm; focus trapped and restored.
- No color-only EPD or inbreeding status: each has a number, an icon and a word.
- Units everywhere: "EPD kg", "inbreeding %", "days in gestation", "$/straw", "$/embryo".
- The pedigree tree has a text outline and the ledger a table view.
- Reduced motion removes the pedigree and count-up animations; the numbers are final.
- 8th-grade copy; EPD, index, inbreeding coefficient, sync protocol, timed AI and embryo transfer are explained on first use.
- At 360 px the mating matrix, passport and protocol cards stack without horizontal overflow; animal rows and sliders keep 44 px targets, and axe reports no serious/critical violations with the mating dialog open.
- The over-ceiling badge is a word plus an icon in the accessible name ("over the 8% ceiling at 9.4%"), never colour alone.

## Player mental model and learnability

- **Prerequisites:** calves inherit traits from parents; related parents can produce weaker calves; a breeding window is short; AI and embryo transfer are scheduled, not instant.
- **Likely misconception:** the best-looking bull is the best mate for every cow. The mating plan must show the index *and* the inbreeding result, and a high-index pairing over the ceiling must be visibly rejected.
- **First success:** planning a mating that improves the index without breaking the ceiling.
- **Teaching order:** read EPDs -> plan a mating -> breed -> pregnancy check -> calve -> cull -> sync and AI -> embryo transfer.
- **Safe practice:** practice mode with a small herd; mating plans are read-only until confirmed; a protocol can be inspected before it is booked.

## Usability risks

- **A high index hides a high inbreeding risk** - prevention: the pairing row shows both numbers with a red-free over-ceiling badge; recovery: the suggested alternative sires are listed.
- **A caller-supplied candidate is trusted over the herd** - prevention: the UI only offers animals from the herd's ledger-derived list and marks any override; recovery: the passport links to the animal's real record.
- **Pending timed AI is forgotten** - prevention: the protocol timeline and the herd chip show pending AI with its date; recovery: the alert opens the protocol.
- **A conception is read as a birth** - prevention: the timeline distinguishes bred, checked and calved states; recovery: the gestation bar and calving date.
- **Trust risk - the cull premium looks guaranteed** - prevention: the cull card marks the premium as a quote and shows its inputs; recovery: the settled ticket.
- **A dam outside the breeding window is selectable** - prevention: out-of-window animals stay listed but disabled with "next heat in 12 days"; recovery: the window action opens the timeline.
- **Pending timed AI is read as a completed breeding** - prevention: the chip says "timed AI booked for day 181", not "bred"; recovery: the chip opens the protocol.
- **The ledger cap is read as the whole herd** - prevention: the cap indicator says "showing 50 of 212 animals" with the cursor; recovery: paging with a stable cursor.

## Emotional experience and pacing

- **Before:** curiosity and ambition - the herd as a long project.
- **During:** careful comparison, then the patient wait of gestation, with a spike at pregnancy checks and transfers.
- **After:** quiet pride at a good calf; a lesson when a mating is rejected or a pregnancy fails.
- **Peak and ending:** the first calf from a planned mating is the peak; the multi-year index trend is the ending. Remove spreadsheet dread: the numbers must read like animals, not a database.

## Juice and feedback moments

- **Mating planned** (level 2): the pairing row settles with index and inbreeding, and the expected calf card appears; reduced motion: static card; sound: none.
- **Pregnancy confirmed** (level 3): the gestation bar starts and the calving date stamps; reduced motion: static bar; sound: one warm note, opt-in.
- **Calf born** (level 3): the calf card shows parents, index and inbreeding; reduced motion: static card; sound: a soft low call, opt-in.
- **Embryo transferred** (level 2): the donor and recipient connect on the protocol timeline; reduced motion: static link; sound: none.

## Open questions

- Does a student feel genetic gain within one 365-day season, or should the mode be explicit that the payoff is multi-year?
- Should EPDs be numeric, bar-based, or both, and which is more readable at 8th-grade level?
- Is the mating plan a rank list or a matrix, and how many animals before it needs search?
- How should the game handle a herd where the inbreeding ceiling makes almost no pairing valid?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A pairing shows both index and inbreeding, and an over-ceiling pairing is rejected with a reason.
- [ ] The breeding window and gestation are visible with units.
- [ ] A sync protocol shows its schedule, cost and pending AI date.
- [ ] An embryo transfer records donor and recipient and stamps the donor genetics.
- [ ] The genetics ledger is paged, capped and free of duplicates.
- [ ] A cull shows the state-derived value and the outlet gate.
- [ ] The recap separates one-year economics from multi-year genetic potential.
- [ ] Sire, dam, protocol and semen are pickers from the herd's own lists; no raw animal id or tool name appears on the Genetics screen.
- [ ] Index weights are bounded, unit-labelled and defaulted, and their sum is visible.
- [ ] A pairing shows index and inbreeding together, and an over-ceiling pairing is disabled with the ceiling, the value in words and alternative sires.
- [ ] The ledger states rows shown out of total and keeps a stable cursor across pages.
- [ ] At 360 px there is no horizontal overflow, axe is clean for serious/critical, and a test names that a conception is shown as a probability, not a birth.

## Core dependencies (out of scope)

- Selection index weights, pedigree inbreeding math, conception probability and genetic value adjustments are engine models; the UI displays their outputs.
- EPD units, species breeding windows, semen and embryo costs are catalog/engine truth.
- Gestation advancement and protocol resolution are Night rules; the UI shows pending and resolved states.
- If the engine cannot express a genetic gain inside 365 days, the recap says so plainly instead of extrapolating.
