# Breeding and genetics - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/47-breeding-genetics-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - breeding and genetics have real engine depth (`get_genetics` with EPD-based mating recommendations and a paged ledger, sync protocols, timed AI, embryo transfer, breed and parturition actions) and the herd page shows a reproduction timeline and lifecycle, but the dashboard reduces all of it to one Breeding tab of labels: there is no Genetics screen, mating plan, pedigree tree, protocol card, ledger table or cull tab with a genetics premium.

## What the prompt asks for

- See the gene pool: EPDs, pedigree depth, inbreeding, selection goals, replacement pressure and breeding state in one herd view.
- Choose mates wisely: rank candidates by a selection index, show the inbreeding coefficient against the ceiling, and reject a pairing with a reason.
- Time the windows: breed naturally or by AI inside the species window, check pregnancy, follow gestation to a scheduled birth.
- Use assisted reproduction: schedule a sync protocol, do timed AI, transfer an embryo with donor and recipient compatibility.
- Cull on value: sell, auction or process with the genetics premium or discount visible.
- Keep records bounded: a paginated genetics ledger that survives a large herd without duplicates.
- Judge the year: whether genetic gain can settle within 365 days, and what is one-year economics versus multi-year potential.
- Guided Farm gets a Cattle card and a Genetics screen with Herd, Mating plan, Breeding, Protocols, Ledger and Cull tabs; Manual is brief; the AI cockpit is a genetics view of calls, protocol records and rejected codes.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Herd genetics header (inbreeding, top sire, bred/open, pending AI, embryos, calving window) | partial | partial | no | Herd page header shows only id and species (`animals-desk.tsx:628-646`); breeding rows in the Home/Breeding tabs (`herd-plan.ts:157-180`, `:241-279`); `get_genetics` returns goal, recommendations and ledger (`registry-livestock-depth.ts:915-995`) |
| Animal passport with EPDs, pedigree and inbreeding contributors | no | partial | no | No EPD or pedigree component; the herd record detail is a flat field list (`animals-desk.tsx:811-847`); genetics ledger only via `get_genetics` (`advanced-systems.ts:2686-2698`) |
| Mating plan ranked by index with inbreeding ceiling and reject reason | no | partial | no | `get_genetics` computes recommendations (`registry-livestock-depth.ts:983-990`); no UI, no matrix or rank list, no reject badge |
| Breed naturally or by AI inside the window | partial | yes | no | Breed action (`action-catalog.ts:273-280`, `manage_livestock` breed in `livestock.ts:97`); breeding status rows (`herd-plan.ts:157-170`) |
| Pregnancy check and gestation to a calving date | partial | partial | no | Calving due row and days left (`herd-plan.ts:172-178`, `:252-258`); no check verb beyond the health programme `preg_check` task (`herd-health.ts:29`) |
| Sync protocol, timed AI and embryo transfer | partial | yes | no | `schedule_sync_protocol` (`advanced-reproduction.ts:21-48`), `transfer_embryo` (`:49-90`), `get_advanced_reproduction_status` (`:91-120`); these surface only as generic specialist tools |
| Breeding timeline on a calendar | partial | no | no | `ReproTimeline` lists entries, not a calendar (`animals-desk.tsx:384-417`, `herd-plan.ts:241-279`); lifecycle stages (`herd-plan.ts:433-469`) |
| Cull with genetics premium or discount | partial | partial | no | Sell tab with cull quote (`animals-desk.tsx:730-757`, `herd-plan.ts:565-571`); `cull_livestock` (`animal-care.ts:960`), `process_livestock` (`:1136`); no premium line |
| Paged genetics ledger with cap indicator and search | no | partial | no | `get_genetics` pages with cursor/limit and a cap (`registry-livestock-depth.ts:971-982`); no UI table |
| Long-game genetic gain trend | no | no | no | No component; the season recap is generic money (`season-recap.tsx:50-120`) |
| AI cockpit genetics view | no | no | partial | Decision trace groups by domain (`decision-trace-panel.tsx:120+`, `decision-trace.ts`); no animal or protocol entity view |

Legend: yes = reachable and complete for the requirement; partial = reachable but missing state, preview or recovery; no = absent from that mode; n/a = the mode does not have that surface.

## Gaps

- No Genetics screen: the herd page has six tabs (`animals-desk.tsx:517-550`) and Breeding is one of them (`:722-729`); there is no Herd, Mating plan, Protocols, Ledger or Cull tab.
- No EPD display: `get_genetics` returns selection goals and mating recommendations (`registry-livestock-depth.ts:915-995`) but no component renders EPD bars, units or a pedigree tree.
- No mating plan: index, inbreeding coefficient, ceiling comparison and reject reason never appear together; a high-index pairing over the ceiling cannot be visibly rejected.
- Protocols exist only as generic forms: `schedule_sync_protocol` and `transfer_embryo` (`advanced-reproduction.ts:21-90`) have no protocol card with days, injections, cost and AI date, and pending timed AI is not shown as a timeline.
- Pregnancy and calving are a text row (`herd-plan.ts:172-178`); the timeline is not a calendar and does not distinguish bred, checked and calved states.
- Culling shows a quote (`animals-desk.tsx:730-757`) but no genetics premium or discount and no outlet gate.
- The ledger is only reachable through a tool call with cursor/limit (`registry-livestock-depth.ts:971-982`); nothing shows a page cap or search, and genetics records are not even in the Animals desk record list (`animals-desk.tsx:45`).
- No genetic-gain trend survives several calvings; there is no honest note that a year may show only part of the response.
- `language.ts:3-46` has no breeding, inbreeding-ceiling or protocol codes, so rejections read mechanically.

## Proposed UX

- **Genetics entry:** a Genetics card on the Cattle/herd area of the Animals desk with average inbreeding, top sire, open and bred cows, pending AI, embryos and the calving window; clicking opens a full Genetics screen.
- **Genetics screen tabs:** Herd, Mating plan, Breeding, Protocols, Ledger, Cull.
- **Herd tab:** the genetics header plus an animal list with EPD chips (value, unit, trend arrow), a pedigree depth indicator and the inbreeding percentage; selecting an animal opens a passport with EPD bars, a pedigree outline, inbreeding contributors and offspring count.
- **Mating plan tab:** a ranked sire x dam list (matrix on wide screens) with index, inbreeding, expected calf value and a reject badge above the ceiling; the index weights are visible and adjustable; a rejected row explains "9.4% inbreeding, over the 8% ceiling" and lists two alternative sires.
- **Breeding tab:** a calendar timeline with heat windows, breedings, pregnancy checks, a gestation bar and the scheduled birth; buttons for Breed (natural/AI), Check pregnancy and Calve/assist, each with a preview of cost and expected conception band.
- **Protocols tab:** sync protocol cards (protocol, dams, days, injections, AI date, cost) and transfer records (donor, recipient, compatibility, success state); a pending timed AI chip with its date.
- **Ledger tab:** a paged table with stable animal and parent ids, a cap indicator, search and no duplicate rows.
- **Cull tab:** a ranked list with cull value, genetics premium or discount marked as a quote, and the outlet gate; a sale preview names what the cull affects.
- **Empty state:** "No genetics records yet. Breed or buy animals to start the herd's pedigree."
- Primary flow: open Genetics -> read the header -> pick a dam -> open the mating plan -> read index and inbreeding -> reject one sire -> confirm the pairing -> see the timeline -> check the pregnancy -> calve -> cull an animal with its premium.

## Data and server needs

- Add a typed `desks.genetics` projection (`protocol.ts:931-962`) carrying the `get_genetics` output: per-animal EPDs with units, pedigree depth, inbreeding and contributors, the selection goal, ranked mating recommendations, ledger page and replacement pressure.
- Reuse `get_advanced_reproduction_status` (`advanced-reproduction.ts:91-120`) for protocol, transfer and pending-AI records and project them per herd with their next resolution day.
- Project breeding timeline states distinctly (open, bred, pregnancy checked, calved) from the engine rather than inferring them from field names in `herd-plan.ts:157-178`.
- Project the cull value split into base value and genetics premium or discount with a quote marker.
- Publish the genetic-gain series across calvings with a cap and an honest one-year note when the engine cannot express gain inside 365 days.
- Map breeding and protocol refusal codes (`INBREEDING_CEILING`, `OUT_OF_WINDOW`, `NOT_BREEDABLE`, `RECIPIENT_INCOMPATIBLE`, `STANDSTILL`) in `language.ts` with the next valid action.

## Accessibility

- Full keyboard path: map -> Animals -> Genetics -> tab -> animal -> dialog -> confirm; focus is trapped and restored.
- No colour-only EPD or inbreeding status: each has a number, an icon and a word.
- Units everywhere: "EPD kg", "inbreeding %", "days in gestation", "$/straw", "$/embryo".
- The pedigree tree has a text outline and the ledger a table view.
- Reduced motion removes pedigree and count-up animations; the numbers are final.
- 8th-grade copy; EPD, index, inbreeding coefficient, sync protocol, timed AI and embryo transfer are explained on first use.

## Player mental model and learnability

- **Prerequisites:** calves inherit traits from parents; related parents can produce weaker calves; a breeding window is short; AI and embryo transfer are scheduled, not instant.
- **Likely misconception:** the best-looking bull is the best mate for every cow. The mating plan must show the index *and* the inbreeding result, and a high-index pairing over the ceiling must be visibly rejected.
- **First success:** planning a mating that improves the index without breaking the ceiling.
- **Teaching order:** read EPDs -> plan a mating -> breed -> pregnancy check -> calve -> cull -> sync and AI -> embryo transfer.
- **Safe practice:** practice mode with a small herd; mating plans are read-only until confirmed; a protocol can be inspected before it is booked.

## Usability risks

- **A high index hides a high inbreeding risk** - prevention: the pairing row shows both numbers with a non-colour over-ceiling badge; recovery: alternative sires are listed on the rejected row.
- **A caller-supplied candidate is trusted over the herd** - prevention: the UI offers only animals from the herd's ledger-derived list and marks any override; recovery: the passport links to the real record.
- **Pending timed AI is forgotten** - prevention: the protocol timeline and the herd chip show pending AI with its date; recovery: the alert opens the protocol.
- **A conception is read as a birth** - prevention: the timeline distinguishes bred, checked and calved; recovery: the gestation bar and calving date.
- **Trust risk - the cull premium looks guaranteed** - prevention: the cull card marks it a quote and shows its inputs; recovery: the settled ticket.

## Emotional experience and pacing

- **Before:** curiosity and ambition - the herd as a long project.
- **During:** careful comparison, then the patient wait of gestation with a spike at checks and transfers.
- **After:** quiet pride at a good calf; a lesson when a mating is rejected or a pregnancy fails.
- **Peak and ending:** the first calf from a planned mating is the peak; the multi-year index trend is the ending. Remove spreadsheet dread - the numbers must read like animals, not a database.

## Juice and feedback moments

- **Mating planned** (level 2): the pairing row settles with index and inbreeding and the expected calf card appears; reduced motion: static card; sound: none.
- **Pregnancy confirmed** (level 3, a milestone): the gestation bar starts and the calving date stamps; reduced motion: static bar; sound: one warm note, opt-in.
- **Calf born** (level 3): the calf card shows parents, index and inbreeding; reduced motion: static card; sound: a soft low call, opt-in.
- **Embryo transferred** (level 2): donor and recipient connect on the protocol timeline; reduced motion: static link; sound: none.

## Open questions

- Does a student feel genetic gain within one 365-day season, or should the mode state explicitly that the payoff is multi-year?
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

## Core dependencies (out of scope)

- Selection index weights, pedigree inbreeding math, conception probability and genetic value adjustments are engine models; the UI displays their outputs.
- EPD units, species breeding windows, semen and embryo costs are catalog and engine truth.
- Gestation advancement and protocol resolution are Night rules; the UI shows pending and resolved states.
- If the engine cannot express genetic gain inside 365 days, the recap says so plainly instead of extrapolating.

## Progress (2026-12-13)

- **Ledger:** Partially supported - open (`gameplay_ux_reports/LEDGER.json`).
- **Delivered since the report** (from `gameplay_ux_reports/_rerun/partials/partial_plan_of_attack-14-scenario-personas-enterprises.md`): unified sale-gate banner across livestock/milk/flower/grain; herd-work slice; workspace tabs; ~75 code sentences.
- **Still open:**
  - No Genetics screen: the herd page has six tabs (`animals-desk.tsx:517-550`) and Breeding is one of them (`:722-729`); there is no Herd, Mating plan, Protocols, Ledger or Cull tab.
  - No EPD display: `get_genetics` returns selection goals and mating recommendations (`registry-livestock-depth.ts:915-995`) but no component renders EPD bars, units or a pedigree tree.
  - No mating plan: index, inbreeding coefficient, ceiling comparison and reject reason never appear together; a high-index pairing over the ceiling cannot be visibly rejected.
  - Protocols exist only as generic forms: `schedule_sync_protocol` and `transfer_embryo` (`advanced-reproduction.ts:21-90`) have no protocol card with days, injections, cost and AI date, and pending timed AI is not shown as a timeline.
  - Pregnancy and calving are a text row (`herd-plan.ts:172-178`); the timeline is not a calendar and does not distinguish bred, checked and calved states.
  - Culling shows a quote (`animals-desk.tsx:730-757`) but no genetics premium or discount and no outlet gate.
  - The ledger is only reachable through a tool call with cursor/limit (`registry-livestock-depth.ts:971-982`); nothing shows a page cap or search, and genetics records are not even in the Animals desk record list (`animals-desk.tsx:45`).
  - No genetic-gain trend survives several calvings; there is no honest note that a year may show only part of the response.
  - `language.ts:3-46` has no breeding, inbreeding-ceiling or protocol codes, so rejections read mechanically.
- **Verification:** wave audit only; this doc was not re-checked against source in this pass.
