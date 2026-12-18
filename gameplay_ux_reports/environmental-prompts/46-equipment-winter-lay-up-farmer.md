# Equipment winter lay-up - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/environmental-prompts/46-equipment-winter-lay-up-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported. The Equipment desk publishes the core state: a "Winter lay-up" banner with the count of machines not yet winterised, a deadline day, tonight's low in °C, a freeze-risk alert and an estimated burst-repair cost (`src/_astro/src/components/game/equipment-desk.tsx:340-357`, `:1077-1119`), plus a Lay up action on each at-risk cold-watch machine with a disabled reason (`src/_astro/src/components/game/equipment-desk.tsx:404-406`, `:1217-1235`). The observation carries `laidUp` and `layUpStructureId` per machine (`src/_elysia/app/src/protocol.ts:2283-2294`). There is no yard board with cover/lay-up state per machine, no countdown, no lay-up dialog with fee/protection/notice, no winter exposure log, no spring start-up card, and no receipt that cannot double-charge.

## What the prompt asks for

- A yard board of every machine: working or idle, covered or open, condition and whether lay-up is applied.
- A freeze deadline signalled early with a countdown, not discovered the morning after.
- Lay-up for a real cost, posted with a notice and a receipt.
- Real protection: lay-up reduces cold wear and the winter log distinguishes covered from exposed machines.
- Honest exposure: machines left out show condition loss attributed to cold.
- Cost against damage avoided in the same units.
- A spring card per machine with condition, first service need and a comparison with last spring.
- A lay-up dialog showing fee, cover yes/no, what is protected and what is not, and machines with no cover available.
- Pickers and disabled states: a machine with a booked job is disabled with "finish or cancel the job first"; an already-stored machine is disabled with "already stored".
- A yard filter (all, exposed, worst condition, stored) and work-order/crew visibility.
- Accessibility: icon + text + pattern states, dollars and cents with tabular figures, radio cover group, 360 px one column, axe-clean, focus return.

## Current UX support

Legend: yes = dedicated player-facing surface; partial = reachable through a generic card or form; no = absent.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Yard board with idle/covered/laid-up state | no | partial | partial | Cold watch shows a laid-up badge and winter banner counts laid-up machines, not a board (`equipment-desk.tsx:1107-1118`, `:1186-1188`) |
| Freeze deadline | partial | no | no | Banner says "do it by day N" with due count (`equipment-desk.tsx:1086-1093`) |
| Days-to-freeze countdown | no | no | no | Only an absolute deadline day, no countdown (`equipment-desk.tsx:345-348`) |
| Lay-up action available | partial | partial | no | Generic `lay_up_machine` verb with disabled reason (`equipment-desk.tsx:404-406`, `:1217-1235`) |
| Fee preview with cover choice | no | no | no | No lay-up form config or deal block (`action-fields.ts:185-198`) |
| Notice + receipt that cannot double-charge | no | partial | no | Generic receipt stage only; disabled reason for already laid up (`action-dialog.tsx:1043-1082`; `equipment-desk.tsx:1217`) |
| Winter exposure log | no | no | no | No per-machine cold-night/condition-change log (`equipment-desk.tsx:1077-1119`) |
| Spring condition card | no | no | no | No spring card; equipment recap reports resale value (`season-recap.ts:1036-1040`) |
| Cover availability / bays | no | no | no | `layUpStructureId` is published but not rendered (`protocol.ts:2292`) |
| Booked-job disabled reason | no | partial | no | Lay-up button uses the engine's reason, but no job link on a tile (`equipment-desk.tsx:1221-1224`) |
| Yard filter | partial | no | no | Equipment desk has generic filters, not exposed/worst/stored (`equipment-desk.tsx:59`) |
| Cost-vs-damage comparison | partial | no | no | Burst repair estimate shown, lay-up fee not (`equipment-desk.tsx:1102-1106`) |
| Work order / crew for lay-up | no | partial | no | Machine care wizard lists operations generically (`machine-care-wizard.tsx:35-41`) |
| Empty state | partial | no | no | Cold watch says no machines at risk; no yard empty state (`equipment-desk.tsx:1142-1146`) |

## Gaps

- **No yard board.** Lay-up state is a badge on a cold-watch row and an id list in a banner; there is no per-machine tile with cover and lay-up state (`equipment-desk.tsx:1107-1118`, `:1186-1188`).
- **No countdown.** The deadline is an absolute day, so the approaching freeze is not felt as days running out (`equipment-desk.tsx:345-348`, `:1090-1092`).
- **No lay-up deal.** The existing button opens a generic form with no fee in dollars and cents, cover radio group, what lay-up protects or what it does not (`action-fields.ts:185-198`).
- **No winter log.** Nothing records cold nights and condition change per machine; the banner only states a freeze-risk alert (`equipment-desk.tsx:1099-1101`).
- **No spring proof.** The recap has no spring condition or first service need, so the ritual cannot close its learning loop (`season-recap.ts:1036-1040`).
- **Cover is invisible.** `layUpStructureId` is published but never shown, so a player cannot tell which machine has a bay (`protocol.ts:2292`).
- **Ids on the surface.** The banner lists laid-up machine ids in monospace (`equipment-desk.tsx:1112-1115`).
- **No double-charge guard on screen.** The Lay up button hides when `machine.laidUp` is true, but no receipt or "already stored" explanation is shown (`equipment-desk.tsx:1217`).

## Proposed UX

- **Yard board on the Equipment desk**, reusing the existing cold-watch area rather than adding a desk. One tile per machine with icon + text for working / idle / covered / open / stored, condition bar with numeric readout and a lay-up badge. Filter as a select: all / exposed / worst condition / stored (`equipment-desk.tsx:1121-1246`).
- **Freeze countdown card.** Turn the existing banner into a countdown: "First freeze in N days" with the threshold named and one plain line on what an exposed machine loses. Keep the freeze-risk `role="alert"` and the burst-repair estimate (`equipment-desk.tsx:1077-1119`).
- **Lay-up dialog through the action dialog.** Reuse the **action dialog** with a machine picker showing idle state and condition, a cover radio group with bay count, fee in dollars and cents, and a Review block stating what lay-up protects, what it does not, and the exposure a left-out machine carries. Confirm is disabled for an already-stored or job-booked machine with the reason "already stored" / "finish or cancel the job first" (`action-dialog.tsx:115`, `:476-506`).
- **Receipt stage.** After Confirm the same dialog stays open with fee posted, machine stored, cover yes/no and a link to the journal notice; the tile updates to stored and a second charge is impossible (`action-dialog.tsx:1043-1082`).
- **Winter log.** A per-machine list of cold nights and condition change, capped where the engine caps it and labelled as such; reused from the existing field-list idiom in the equipment desk (`equipment-desk.tsx:761-776`).
- **Spring start-up card.** Each machine's spring condition, first service need and a one-line comparison with last spring, placed in the equipment block of the **season recap** (`season-recap.ts:1036-1040`).
- **Work orders and crew.** Show who fogs and stores the machine in the **plan queue / crew panel**; a queued lay-up lists every machine for review before the fee posts.
- **Empty state.** "Every machine is out of the freeze or already stored. Nothing to do until the countdown starts."
- **Reused building blocks:** the **action dialog** stages fee, cover choice and the stay-open receipt (`action-dialog.tsx:115`, `:1043-1082`); the **schema-driven form** bounds any date/count field with units (`schema-form.tsx:441-455`); **entity pickers** keep stored or job-booked machines visible but disabled with a reason (`entity-options.ts:124-125`, `:127-136`); the **crew panel** shows who fogs and stores; the **plan queue** lists queued lay-ups for review; the **journal/inbox** links the notice; the **season recap** hosts spring condition (`season-recap.ts:1036-1040`).

## Data and server needs

- A per-machine lay-up state: working/idle, covered/open, fee posted, lay-up applied and `layUpStructureId` (currently published but unused, `protocol.ts:2292`).
- A freeze threshold and countdown in days, plus what freeze does to an exposed machine.
- Lay-up quote in dollars and cents, a cover option with bay availability, and an explicit "what this does not protect" list.
- A winter log of cold nights and condition change per machine, with a cap flag when the engine caps it.
- Spring condition, first service need and last-spring comparison for the recap.
- Redaction/privacy: worker and bay identities stay behind the crew panel; show machine name and cover state, not raw ids (`equipment-desk.tsx:1112-1115`).

## Accessibility

- Keyboard path: freeze countdown → yard board → lay-up dialog → confirm, with focus returning to the machine tile; shared dialog traps focus and handles Escape before the fee posts (`action-dialog.tsx:264-285`).
- Stored, covered and exposed are icon + text + pattern, never colour alone; each tile's accessible name matches its visible state.
- Fee in dollars and cents with tabular figures; days are whole numbers with the threshold named.
- Reduced motion: winter log updates as a static list, no snow animation required for meaning.
- Cover choice is a radio group with arrow-key support; Confirm names the machine; plain copy for lay-up, cover and cold wear.
- At 360 px the yard board is one column with states as icon + word, no horizontal overflow, each tile at least 44 px tall, axe serious/critical clean.

## Player mental model and learnability

- **Prerequisites:** cold is hard on batteries, fuel and seals; storing a machine well protects it.
- **Likely misconception:** "A roof is enough." The dialog separates fogging, fuel treatment and cover, and the winter log shows what each machine actually had.
- **First success:** laying up one machine and watching its exposure line disappear from the winter log.
- **Teaching order:** freeze countdown → idle list → lay-up → cover → fee → spring condition.
- **Safe practice:** a practice winter with a short countdown; lay-up previewed and cancelable before the fee posts.

## Usability risks

- **One machine forgotten in the yard** - prevention: exposed filter and countdown warning; recovery: lay up late at the shown risk.
- **Fee charged twice** - prevention: tile shows stored and dialog disables the action; recovery: receipt linked from journal.
- **Cover assumed to protect everything** - prevention: dialog lists what cover does and does not protect; recovery: winter log attributes each loss.
- **Notice mistaken for protection** - prevention: receipt shows posted fee and state change, not just notice; recovery: spring condition is proof.
- **Capped cold-loss log read as full protection** - prevention: label the cap and what it hides; recovery: spring condition is the settled answer.
- **Trust risk: burst estimate read as the lay-up fee** - prevention: label it an estimate and name its basis; recovery: lay-up receipt shows the actual charge.
- **Already-stored machine disabled with no reason** - prevention: "already stored" on the picker row; recovery: receipt opens from the journal.

## Emotional experience and pacing

- **Before:** end-of-season fatigue with a hint of satisfaction — the last chores.
- **During:** a focused checklist as the countdown narrows and the yard empties.
- **After:** peace of mind, or an honest pang for the machine left out.
- **Peak and ending:** the freeze arriving with the yard buttoned up; the spring card. Remove nagging ambiguity — every machine is stored or knowingly exposed.

## Juice and feedback moments

- **Countdown crosses a threshold** (level 1): banner tightens its copy and the exposed count appears; reduced motion: static text; sound: none.
- **A machine is laid up** (level 2): tile gets its cover badge and the receipt posts; reduced motion: final badge; sound: one soft latch, opt-in.
- **Spring start** (level 3): conditions settle and stored machines read healthy; reduced motion: final list; sound: one warm engine start, opt-in.

## Open questions

- Should cover be a per-machine choice, a shed capacity, or both?
- How much of the cold-loss cap should the player see before spring?
- Does the yard board stay fun at twenty machines, or need grouping by shed?

## Acceptance criteria

- [ ] A student can complete the core task without JSON, raw ids or tool names.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Yard board shows idle, covered and lay-up state for every machine.
- [ ] Freeze deadline is signalled with a countdown before it arrives.
- [ ] Lay-up previews fee and protection, posts a receipt and cannot double-charge.
- [ ] A machine left out shows its cold exposure honestly, including any engine cap.
- [ ] Spring condition reflects the lay-up choice for each machine.
- [ ] Lay-up dialog shows fee, cover and protection before commitment and ends in a receipt linked to the notice.
- [ ] Fee is unit-labelled with tabular figures and an unavailable spring condition is "unavailable", never a guess.
- [ ] Already-stored or job-booked machines cannot be laid up, with a visible disabled reason.
- [ ] Yard board and lay-up dialog have no horizontal overflow at 360 px and are axe serious/critical clean.
- [ ] A test names the behaviour: lay-up posts the fee once, the tile becomes stored, and the winter log attributes exposure to machines left out.

## Core dependencies (out of scope)

- Cold wear, the cold-loss cap, cover protection and lay-up fee posting are engine-owned; the UI displays them.
- The freeze calendar and threshold come from the engine; the UI shows the countdown and never moves the date.
- Lay-up as a state mutation is engine authority; the UI never claims protection it did not receive.
- Publishing a winter log, spring condition and a lay-up quote is engine/observation work.
- Any value the engine does not publish keeps an honest unavailable state with a reason.
