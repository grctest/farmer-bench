# Breeding and genetics - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/47-breeding-genetics-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the herd page has a Breeding tab with a reproduction timeline, calving countdown and lifecycle rows, and Manual exposes breed, pregnancy check, sync protocol and embryo transfer; but there is no Genetics screen, no EPD or inbreeding display, no mating plan with an over-ceiling rejection, no protocol cards or paged ledger, and no genetics premium on a cull.

## What the prompt asks for

- See the gene pool: EPDs, pedigree depth, inbreeding, selection goals, replacement pressure and breeding state in one herd view.
- Choose mates wisely: rank candidates by a selection index, see the inbreeding coefficient against the ceiling, and reject a pairing with a reason.
- Time the windows: breed naturally or by AI inside the species window, check pregnancy, and follow gestation to a scheduled birth.
- Use assisted reproduction: schedule a sync protocol, do timed AI, and transfer an embryo with donor and recipient compatibility shown.
- Cull on value: sell, auction or process animals with the genetics premium or discount visible.
- Keep records bounded: a paginated genetics ledger that survives a large herd without duplicates.
- Judge the year: whether genetic gain can settle inside 365 days, and what is one-year economics versus multi-year potential.
- Screens: Cattle card and Genetics screen with Herd, Mating plan, Breeding, Protocols, Ledger and Cull tabs; sire/dam comparison card; pregnancy timeline; suggestion cards; journal and inbox results.
- Feedback: index change, inbreeding result versus ceiling, semen or embryo cost, protocol cost, expected conception band and cull value before commitment; the record, cash and dates after; warnings for near-ceiling, out-of-window, pending AI, overdue protocol and cull standstill.
- Never hide that conception is a probability, that a cull premium is state-derived, or why a mating was rejected.
- Accessibility: full keyboard path, no colour-only EPD or inbreeding status, units everywhere, pedigree text outline and ledger table view, reduced motion, 8th-grade copy, 360 px stacking and an over-ceiling badge that is a word plus an icon.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Gene pool: EPDs, pedigree depth, inbreeding, selection goals | no | partial | no | The herd page has no EPD, pedigree or inbreeding surface; the engine computes them (`livestock-genetics.ts:238`, `:259`, `:275`, `:435-478`) and `get_genetics` exposes them (`registry/advanced-systems.ts:2771`) |
| Breeding state, calving due, lifecycle | partial | partial | no | Reproduction section shows breeding status, calving due day and lactation day (`herd-plan.ts:280-303`); Breeding tab (`animals-desk.tsx:1980-1987`); `ReproTimeline` (`:594-627`); lifecycle rows (`:628-670`) |
| Mating plan: index, inbreeding versus ceiling, reject reason | no | partial | no | No mating plan UI; `matingRecommendations` runs in the tool (`registry-livestock-depth.ts:999`) and rejects over-ceiling pairings (`livestock-genetics.ts:330-332`) |
| Breed / pregnancy check inside the window | partial | yes | no | `breed` action (`action-catalog.ts:446-453`); `preg_check` is a health-task option (`action-fields.ts:197`); no window picker or next-heat hint on the herd page |
| Sync protocol, timed AI, embryo transfer | partial | yes | no | `sync-protocol` and `embryo-transfer` catalog actions (`action-catalog.ts:489-504`); season plan tags repro protocols (`season-plan.ts:37`); no protocol card or AI date |
| Cull on value with genetics premium | partial | partial | no | Cull quote on the Sell tab (`animals-desk.tsx:2016-2020`; `cullQuote` at `herd-plan.ts:693`); sale gate orders standstill, quarantine and withdrawal (`herd-plan.ts:781-830`); no premium/discount line |
| Paged genetics ledger with cap and stable cursor | no | no | no | History tab is a linked-record list (`animals-desk.tsx:2022-2027`); no paged ledger |
| Sire/dam comparison card | no | no | no | No comparison card anywhere |
| Conception shown as probability, not birth | partial | partial | no | Lifecycle stages distinguish states (`herd-plan.ts:559-598`); no conception band in any dialog |
| Empty state | no | no | no | No genetics empty state |

Legend: yes = the requirement is fully available in that surface; partial = a named piece is available but the core of the requirement is missing; no = nothing in that surface supports it.

## Gaps

- No Genetics screen or tab set. The Breeding tab is a reproduction readout (`animals-desk.tsx:1980-1987`), not a genetics workspace with Herd, Mating plan, Breeding, Protocols, Ledger and Cull.
- No EPD display. The engine exposes EPD-based selection (`livestock-genetics.ts:238-291`) and the tool returns recommendations (`registry-livestock-depth.ts:247`), but no component renders an EPD bar, unit or pedigree depth.
- No inbreeding visibility. The ceiling check exists in the engine (`livestock-genetics.ts:330-332`), yet the player never sees the coefficient, the ceiling or the contributors before confirming.
- No mating plan. Sire and dam are not presented as a ranked list or matrix with index, inbreeding, expected calf and a reject badge.
- Protocols are generic forms. `sync-protocol` and `embryo-transfer` (`action-catalog.ts:489-504`) open schema dialogs with no protocol cards, injection days, cost line or derived AI date.
- The pregnancy timeline is a text list. `ReproTimeline` (`animals-desk.tsx:594-627`) lists dates; it is not a calendar with heat windows, checks, gestation bar and scheduled births.
- The ledger is not bounded. The History tab (`animals-desk.tsx:2022-2027`) has no page size, cap indicator or stable cursor.
- The cull quote has no genetics premium or discount and no outlet gate beyond the general sale gate (`herd-plan.ts:781-830`).
- No recap that separates one-year economics from multi-year genetic potential.

## Proposed UX

- **Genetics screen (from the Cattle card) with six tabs:** Herd, Mating plan, Breeding, Protocols, Ledger, Cull. One tab is open at a time; the header persists.
- **Herd header:** herd name, average inbreeding with its ceiling, top sire, open cows, bred cows, pending AI, embryos and the expected calving window. Each figure has a unit and an icon-plus-word state.
- **Animal passport (from any animal row):** EPD bars with units, a pedigree tree with depth, inbreeding percentage with its contributors, offspring count and history - always text-first, with the tree also available as an outline.
- **Mating plan:** a ranked sire x dam list with index, inbreeding against the ceiling, expected calf summary and a reject badge. Index weights are bounded sliders with a unit and a visible 100% sum. An over-ceiling row stays listed, disabled, with "9.4% is over the 8% ceiling" in words and two alternative sires.
- **Breeding timeline:** heat windows, breedings, pregnancy checks, a gestation bar and scheduled births on a calendar. A dam outside the window is listed but disabled with "next heat in 12 days".
- **Protocols:** sync protocol cards with days, injections, cost and the derived AI date; transfer records with donor, recipient and success state.
- **Ledger:** a paged table with a 25/50/100 row picker, "showing 50 of 212 animals", search and a stable cursor that survives the page change.
- **Cull:** a ranked list with cull value, a genetics premium or discount marked as a quote with its inputs, and the outlet gate.
- **Primary flow:** read EPDs -> plan a mating -> breed -> pregnancy check -> calve -> cull -> sync and AI -> embryo transfer.
- **Empty state:** "No genetics records yet. Breed or buy animals to start the herd's pedigree."

## Data and server needs

- Project genetics per animal (EPDs with units, pedigree depth, inbreeding percentage and contributors, offspring count) instead of leaving it inside the tool result (`registry-livestock-depth.ts:247`).
- Project mating recommendations with the index, the inbreeding result, the ceiling and alternative sires per pairing (`livestock-genetics.ts:303-352`).
- Project protocol state: days, injections, cost, heat date and the derived AI date, plus transfer donor/recipient/success (`advanced-reproduction.ts:38`, `:335`).
- Add a paged genetics ledger endpoint with a stable cursor and a total count.
- Publish the cull quote with its genetics premium or discount, inputs and a quote marker until the sale settles.
- Distinguish bred, checked and calved states explicitly so a conception is never shown as a birth.

## Accessibility

- Keyboard path: map -> Genetics screen -> animal -> dialog -> confirm; focus trapped and restored.
- No colour-only EPD or inbreeding status: each has a number, an icon and a word.
- Units everywhere: "EPD kg", "inbreeding %", "days in gestation", "$/straw", "$/embryo".
- The pedigree tree has a text outline and the ledger a table view; the mating matrix has a list fallback.
- Reduced motion removes pedigree and count-up animations; the numbers are final.
- 8th-grade copy; EPD, index, inbreeding coefficient, sync protocol, timed AI and embryo transfer are explained on first use (gestation already exists at `glossary.ts:188`).
- At 360 px the mating matrix, passport and protocol cards stack without horizontal overflow, animal rows and sliders keep 44 px targets, and axe reports no serious/critical violations with the mating dialog open.
- The over-ceiling badge is a word plus an icon in the accessible name ("over the 8% ceiling at 9.4%"), never colour alone.

## Player mental model and learnability

- **Prerequisites:** calves inherit traits from parents; related parents can produce weaker calves; a breeding window is short; AI and embryo transfer are scheduled, not instant.
- **Likely misconception:** the best-looking bull is the best mate for every cow. The mating plan must show the index *and* the inbreeding result, and a high-index pairing over the ceiling must be visibly rejected.
- **First success:** planning a mating that improves the index without breaking the ceiling.
- **Teaching order:** read EPDs -> plan a mating -> breed -> pregnancy check -> calve -> cull -> sync and AI -> embryo transfer.
- **Safe practice:** practice mode with a small herd; mating plans are read-only until confirmed; a protocol can be inspected before it is booked.

## Usability risks

- **A high index hides a high inbreeding risk** - prevention: the pairing row shows both numbers with an over-ceiling badge; recovery: alternative sires are listed.
- **A caller-supplied candidate is trusted over the herd** - prevention: the UI only offers animals from the herd's ledger-derived list and marks any override; recovery: the passport links to the real record.
- **Pending timed AI is forgotten** - prevention: the protocol timeline and herd chip show pending AI with its date; recovery: the alert opens the protocol.
- **A conception is read as a birth** - prevention: the timeline distinguishes bred, checked and calved states; recovery: the gestation bar and calving date.
- **Trust risk: the cull premium looks guaranteed** - prevention: the cull card marks the premium a quote and shows its inputs; recovery: the settled ticket.
- **A dam outside the breeding window is selectable** - prevention: out-of-window animals stay listed but disabled with "next heat in 12 days"; recovery: the window action opens the timeline.
- **Pending timed AI is read as a completed breeding** - prevention: the chip says "timed AI booked for day 181", not "bred"; recovery: the chip opens the protocol.
- **The ledger cap is read as the whole herd** - prevention: the cap indicator says "showing 50 of 212 animals"; recovery: paging with a stable cursor.

## Emotional experience and pacing

- **Before:** curiosity and ambition - the herd as a long project.
- **During:** careful comparison, then the patient wait of gestation, with a spike at pregnancy checks and transfers.
- **After:** quiet pride at a good calf; a lesson when a mating is rejected or a pregnancy fails.
- **Peak and ending:** the first calf from a planned mating is the peak; the multi-year index trend is the ending. Remove spreadsheet dread - the numbers must read like animals, not a database.

## Juice and feedback moments

- **Mating planned** (level 2): the pairing row settles with index and inbreeding, and the expected calf card appears; reduced motion: static card; sound: none.
- **Pregnancy confirmed** (level 3): the gestation bar starts and the calving date stamps; reduced motion: static bar; sound: one warm note, opt-in.
- **Calf born** (level 3): the calf card shows parents, index and inbreeding; reduced motion: static card; sound: a soft low call, opt-in.
- **Embryo transferred** (level 2): the donor and recipient connect on the protocol timeline; reduced motion: static link; sound: none.
- **Pairing rejected** (level 1): the over-ceiling row states the value, the ceiling and an alternative in place, with no shake or red flash; reduced motion: identical; sound: none.

## Open questions

- Does a student feel genetic gain within one 365-day season, or should the mode be explicit that the payoff is multi-year?
- Should EPDs be numeric, bar-based, or both, and which is more readable at 8th-grade level?
- Is the mating plan a rank list or a matrix, and how many animals before it needs search?
- How should the game handle a herd where the inbreeding ceiling makes almost no pairing valid?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] A pairing shows both index and inbreeding, and an over-ceiling pairing is rejected with a reason.
- [ ] The breeding window and gestation are visible with units.
- [ ] A sync protocol shows its schedule, cost and pending AI date.
- [ ] An embryo transfer records donor and recipient and stamps the donor genetics.
- [ ] The genetics ledger is paged, capped and free of duplicates.
- [ ] A cull shows the state-derived value and the outlet gate.
- [ ] The recap separates one-year economics from multi-year genetic potential.
- [ ] Sire, dam, protocol and semen are pickers from the herd's own lists; no raw animal id or tool name appears on the Genetics screen.
- [ ] Index weights are bounded, unit-labelled and defaulted, and their sum is visible.
- [ ] An over-ceiling pairing is disabled with the ceiling, the value in words and alternative sires.
- [ ] The ledger states rows shown out of total and keeps a stable cursor across pages.
- [ ] At 360 px there is no horizontal overflow, axe reports no serious/critical violations, and a test names that a conception is shown as a probability, not a birth.

## Core dependencies (out of scope)

- Selection index weights, pedigree inbreeding math, conception probability and genetic value adjustments are engine models; the UI displays their outputs.
- EPD units, species breeding windows, semen and embryo costs are catalog/engine truth.
- Gestation advancement and protocol resolution are Night rules; the UI shows pending and resolved states.
- If the engine cannot express a genetic gain inside 365 days, the recap says so plainly instead of extrapolating.
