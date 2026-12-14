# Equipment winter lay-up - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/environmental-prompts/46-equipment-winter-lay-up-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the Equipment desk now shows a "Laid up" badge on each machine row, a "Laid up" fleet chip, and a winter banner with a due count, deadline, tonight's low, freeze-risk alert, burst estimate and laid-up ids, and `lay_up_machine` is reachable from the desk quick actions, but there is still no dedicated lay-up dialog with a checklist, no winter log history and no spring de-winterisation card, and the banner's due count, day-280 deadline and burst estimate are irrigation winterisation figures rather than machine lay-up figures.

## What the prompt asks for

- See the yard clearly: every machine's working or idle, covered or open, condition and lay-up state, sortable by "exposed" and "worst condition".
- Know the deadline: the freeze threshold is signalled early with a countdown, not discovered the morning after.
- Lay up for a real cost: fogging, fuel treatment and cover post a charge with a preview, a notice and a receipt.
- Feel real protection: lay-up reduces cold wear, and the winter log shows covered against exposed machines.
- See honest exposure: machines left out show condition loss, attributed per machine, including any engine cap.
- Weigh cost against damage: the lay-up fee beside the cold damage avoided, in the same units.
- Start spring informed: each machine's spring condition tells the lay-up story and the first service need.
- Surfaces: Guided Farm gets the yard board, freeze countdown, lay-up dialog, winter exposure log and spring card; Manual uses `get_machinery_status` and the lay-up form; the AI cockpit uses the machinery status call, the lay-up order and condition deltas.
- Workers and automation: a lay-up is a work order with a crew and queue, and queued machines are listed for review before the fee posts.
- Accessibility: stored, covered and exposed are icon, text and pattern; fees are dollars and cents with tabular figures; days are whole numbers with the threshold named.
- An empty state when every machine is stored or out of the freeze.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Yard board with lay-up state per machine | partial | partial | partial | `src/_astro/src/components/game/equipment-desk.tsx:233-276` renders a condition gauge and a "Laid up" badge per row (`:244`, `:260`); `laidUp` is projected at `src/farmbench/engine/observe-views.ts:2268` and typed at `src/_elysia/app/src/protocol.ts:1075`; there is no covered or open state and no exposed filter. |
| Freeze countdown before the freeze | partial | partial | partial | The banner shows "do it by day 280" (`equipment-desk.tsx:676-681`) from `WINTERISATION_DEADLINE_DAY` (`src/farmbench/engine/water-rights.ts:951`); the machine freeze window is day 330 (`src/farmbench/engine/machinery.ts:1589-1600`) and only appears inside lay-up results (`src/farmbench/tools/registry/machinery-logistics.ts:1684`, `:1787`). |
| Lay-up with preview, notice and receipt | partial | yes | yes | `lay_up_machine` is defined at `machinery-logistics.ts:1564-1800`; the generic dialog's Review step dry-runs it (`src/_astro/src/components/game/action-dialog.tsx:133-151`; `src/_elysia/app/src/sessions/manager.ts:735`), the fee is 8,500 cents (`src/farmbench/engine/machinery-system.ts:2390`), and the notice is posted at `machinery-logistics.ts:1739-1748`; there is no receipt surface and no protection copy. |
| Protection is real and shown | partial | partial | partial | Night cold soak is skipped while cover is active (`machinery-system.ts:2656`, `:2442-2453`) and protection spans the following spring (`:2423-2432`); the UI shows only the badge and the laid-up count (`equipment-desk.tsx:260`, `:626`). |
| Winter log, covered versus exposed | no | partial | partial | The comparator is an advisory notice string (`src/farmbench/engine/machinery.ts:1713-1769`; `observe-views.ts:4516-4528`); `coldExposureCount` is held in engine state (`machinery-system.ts:2669`, `:2685`) but is not projected, and there is no log. |
| Honest exposure with attribution | partial | partial | partial | `MACHINE_COLD_EXPOSURE` names the machine and temperature (`machinery-system.ts:2695-2705`); the per-machine condition drop is not shown in the equipment UI. |
| Fee beside damage avoided, same units | no | partial | no | The comparator reports exposed, laid-up and avoided percentages (`machinery.ts:1721-1727`, `:1768`) while the fee is 8,500 cents (`machinery-system.ts:2390`); nothing puts them side by side. |
| Spring condition card | no | partial | partial | `unlay_machine` (`machinery-logistics.ts:1805`) and `draw_machine_from_layup` (`:1935-1940`) exist as raw tools; condition is current state (`equipment-desk.tsx:265-273`), but no spring comparison or first-service card exists. |
| Cannot double-charge a laid-up machine | partial | yes | yes | A second lay-up in the same year is refused (`machinery-logistics.ts:1600-1610`); the badge shows stored state, but the action is not disabled per machine. |
| Busy machine refused with a job link | partial | yes | yes | `MACHINE_BUSY` at `machinery-logistics.ts:1670-1675`; the booking board exists in the dossier (`equipment-desk.tsx:1213-1259`) but is not linked from the refusal. |
| Crew and automation review before the fee | no | no | no | Lay-up is a direct tool, not a work order (`machinery-logistics.ts:1564-1800`), and the Night pass auto-lays-up machines and posts 8,500 cents each (`machinery-system.ts:2476-2483`, `:2537-2542`) with no review queue in the desk. |
| Accessibility: icon plus text, money, days | partial | partial | partial | The badge is text only (`equipment-desk.tsx:260`); money is formatted in the preview and the banner (`:691`); the glossary's nearest entry is `cover-crop` (`src/_astro/src/game/glossary.ts:64`), with no lay-up, machine cover or cold-wear entry. |
| Empty state | no | n/a | n/a | No lay-up surface owns one; the banner renders whenever a due count or tonight's low exists (`equipment-desk.tsx:664`). |

Legend: yes = dedicated player-facing surface; partial = reachable through a generic form, list or log; no = absent.

## Gaps

- **The banner counts fields, not machines.** `dueCount` filters `state.fields` by overdue winterisation (`observe-views.ts:2346-2358`; `water-rights.ts:1002-1003`) while the copy says "N machines not yet winterised" (`equipment-desk.tsx:675-681`).
- **The banner deadline is the irrigation deadline.** Day 280 (`water-rights.ts:951`) is not the machine freeze window at day 330 (`machinery.ts:1589-1600`); the machine countdown is never shown ahead of time.
- **The burst estimate is a burst-pipe repair.** It is `BURST_PIPE_REPAIR_COST_CENTS` (`water-rights.ts:965`, `:1037`), and the alert says "burst pipes are possible" on the Equipment desk (`equipment-desk.tsx:686-688`); it is not the cost of a seized engine or a flat battery.
- **No dedicated lay-up dialog.** The quick action opens the generic `ActionDialog` (`action-dialog.tsx:94-151`) with raw machine, shed, days and fuel inputs; there is no checklist, no cover capacity, and no statement of what lay-up protects or does not.
- **No receipt.** The result posts a notice (`machinery-logistics.ts:1739-1748`) and returns `costCents`, `layUpDay` and `daysUntilFreeze` (`:1785-1788`), but the desk shows neither as a receipt.
- **No winter log.** `coldExposureCount` and the last exposure day are not in any observation (`machinery-system.ts:2669`, `:2685`; `observe-views.ts:2265-2284`).
- **No spring card.** `unlay_machine` and `draw_machine_from_layup` are the only de-winterisation surfaces (`machinery-logistics.ts:1805`, `:1935-1940`), and both are raw tool forms.
- **Automatic lay-up spends without review.** `applyMachineLayUp` is hard-coded `automatic = true` (`machinery-system.ts:2477`) and posts the fee per machine at Night while shed space lasts (`:2537-2542`).
- **The banner truncates the stored list.** At most four laid-up ids are shown with no "and N more" (`equipment-desk.tsx:699-702`).
- **No exposed or worst-condition sort.** The fleet has only a free-text search (`equipment-desk.tsx:714-719`).
- **No cover state on the row.** `MachineView` carries `laidUp` but not `layUpStructureId` (`protocol.ts:1039-1077`).
- **The winterisation slice is untyped.** `desks.infrastructure` is `unknown` (`protocol.ts:941`) and the desk reads it defensively with `asRecord` (`equipment-desk.tsx:326-343`).

## Proposed UX

- **Yard board** on the Equipment desk: one tile per machine with an icon plus text for working, idle, covered or exposed, a condition bar, and a lay-up badge; sort and filter by "exposed", "worst condition" and "not stored".
- **Freeze banner:** "First freeze in 6 days" with the day-330 threshold named, the countdown as a whole number, and one plain line about what a freeze does to an exposed machine; keep the irrigation frost watch on the Water desk (`src/_astro/src/components/game/water-desk.tsx:890-963`) rather than borrowing its numbers.
- **Lay-up dialog:** the fee in dollars and cents, the shed or cover choice with free capacity, a checklist of fogging, fuel treatment and cover, what lay-up protects and what it does not, and the notice text that will be filed; confirm repeats the fee.
- **Lay-up receipt:** the posted fee, the machine, the shed and a link to the journal notice, with the already-laid-up case showing the receipt instead of an error.
- **Winter log:** per machine, the cold nights experienced and the condition change, with the engine cap labelled where it caps.
- **Spring card:** each machine's condition, the first service it needs, and a one-line comparison with last spring; `draw_machine_from_layup` is the spring verb.
- **Empty state:** "Every machine is out of the freeze or already stored. Nothing to do until the countdown starts."
- **Primary flow:** notice the countdown, filter exposed machines, open one, preview the fee and protection, confirm, read the receipt, watch the winter log, open spring.

## Data and server needs

- Type the infrastructure winterisation slice instead of `unknown` (`protocol.ts:941`), and publish a machine-specific due count rather than reusing the field count (`observe-views.ts:2346-2358`).
- Publish `daysUntilFreezingSeason` in the fleet or weather view (`machinery.ts:1596-1600`).
- Add `layUpStructureId`, the shed name and the free floor area to `MachineView` (`protocol.ts:1039-1077`; `machinery-logistics.ts:1535-1559`).
- Project `coldExposureCount` and the last exposure day, or retain a winter log per machine-year (`machinery-system.ts:2669`, `:2685`).
- Publish the comparator as structured data (`machinery.ts:1713-1769`) instead of a notice string (`observe-views.ts:4528`).
- Make automatic lay-up a reviewable queue before posting (`machinery-system.ts:2476-2483`, `:2537-2542`).
- Give `lay_up_machine` a guided definition with a machine target and prefilled inputs rather than treating it as a specialist action (`src/_astro/src/game/action-catalog.ts:1200-1277`).
- Show `dry_run` preview fields in the form itself, not only behind the Review step (`action-catalog.ts:1187`; `manager.ts:735`).

## Accessibility

- Keyboard path: freeze banner, yard board, lay-up dialog, confirm, with focus returning to the machine tile.
- Stored, covered and exposed are icon, text and pattern, never colour alone; the current badge is text only (`equipment-desk.tsx:260`).
- The fee is dollars and cents with tabular figures; days are whole numbers with the threshold named.
- Reduced motion: the winter log updates as a static list; no snow animation is required for meaning.
- Plain copy explains "lay-up", "cover" and "cold wear" on first use, and the glossary should carry them (`src/_astro/src/game/glossary.ts`).

## Player mental model and learnability

- **Prerequisites:** cold is hard on batteries, fuel and seals, and storing a machine well protects it.
- **Likely misconception:** "A roof is enough" - cover is not the same as lay-up, and the dialog should separate fogging, fuel treatment and cover while the winter log shows what each machine actually had.
- **First success:** laying up one machine and watching its exposure line disappear from the winter log.
- **Teaching order:** freeze countdown, idle list, lay-up, cover, fee, spring condition.
- **Safe practice:** a practice winter with a small machine and a short countdown; lay-up is previewed and cancelable before the fee posts.

## Usability risks

- **Trust risk: the banner number is read as machines** - prevention: label it as irrigation systems or split it into "fields overdue" and "machines open"; recovery: the Water desk already explains the field count (`water-desk.tsx:908-914`).
- **The fee is charged twice** - prevention: the tile shows "stored" and the dialog disables the action; recovery: the receipt is linked from the journal.
- **Cover is assumed to protect everything** - prevention: the dialog lists what cover does and does not protect; recovery: the winter log attributes each loss.
- **An automatic night fee surprises the player** - prevention: list machines queued for lay-up and their total before the Night pass; recovery: show the posted fee per machine in the receipt and allow `unlay_machine` at a known price.

## Emotional experience and pacing

- **Before:** end-of-season fatigue with a hint of satisfaction - the last chores.
- **During:** a focused checklist as the countdown narrows and the yard empties.
- **After:** peace of mind, or an honest pang for the machine left out.
- **Peak and ending:** the peak is the freeze arriving with the yard buttoned up; the ending is the spring card. Remove nagging ambiguity - every machine is either stored or knowingly exposed.

## Juice and feedback moments

- **Freeze countdown crosses a threshold** (level 1): the banner tightens its copy and the exposed count appears; reduced motion: static text; sound: none.
- **A machine is laid up** (level 2): the tile gets its cover badge and the receipt posts; reduced motion: final badge; sound: one soft latch, opt-in.
- **Spring start** (level 3): each machine's condition settles and the stored ones read healthy; reduced motion: final list; sound: one warm engine start, opt-in.

## Open questions

- Should cover be a per-machine choice, a shed capacity, or both?
- How much of the cold-loss cap should the player see before spring?
- Should the automatic freeze-season lay-up be opt-in, queued for review, or fully automatic with a receipt?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The yard board shows idle, covered and lay-up state for every machine.
- [ ] The freeze deadline is signalled with a countdown before it arrives.
- [ ] Lay-up previews its fee and protection, posts a receipt, and cannot double-charge.
- [ ] A machine left out shows its cold exposure honestly, including any engine cap.
- [ ] Spring condition reflects the lay-up choice for each machine.
- [ ] The winter banner names machines when it counts machines and fields when it counts fields.

## Core dependencies (out of scope)

- Cold wear, the cold-loss cap, cover protection and the lay-up fee posting are engine-owned (`src/farmbench/engine/machinery-system.ts:2390-2705`); the UI displays them.
- The freeze calendar and the freezing-season threshold come from the engine (`machinery.ts:1589-1600`); the UI shows the countdown and never moves the date.
- Lay-up as a state mutation is engine authority (`machinery-logistics.ts:1564-1800`); the UI reflects the machine's state and never claims protection it did not receive.
- A winter log and a spring comparison need retained history, which the engine does not currently keep.
- Any value the engine does not publish keeps an honest unavailable state with a reason.

## Progress (2026-12-13)

- **Ledger:** Partially supported - status: open.
- **Partial plan:** `_rerun/partials/partial_plan_of_attack-02-weather-water-environment.md`.
- **Delivered since the report:** regime-aware 7-day weather strip; band gauge; field environment board; storage threshold honesty; weather recap. These are area-level wave highlights from the partial plan, not a per-report re-verdict.
- **Still open:**
  - **The banner counts fields, not machines.** `dueCount` filters `state.fields` by overdue winterisation (`observe-views.ts:2346-2358`; `water-rights.ts:1002-1003`) while the copy says "N machines not yet winterised" (`equipment-desk.tsx:675-681`).
  - **The banner deadline is the irrigation deadline.** Day 280 (`water-rights.ts:951`) is not the machine freeze window at day 330 (`machinery.ts:1589-1600`); the machine countdown is never shown ahead of time.
  - **The burst estimate is a burst-pipe repair.** It is `BURST_PIPE_REPAIR_COST_CENTS` (`water-rights.ts:965`, `:1037`), and the alert says "burst pipes are possible" on the Equipment desk (`equipment-desk.tsx:686-688`); it is not the cost of a seized engine or a flat battery.
  - **No dedicated lay-up dialog.** The quick action opens the generic `ActionDialog` (`action-dialog.tsx:94-151`) with raw machine, shed, days and fuel inputs; there is no checklist, no cover capacity, and no statement of what lay-up protects or does not.
  - **No receipt.** The result posts a notice (`machinery-logistics.ts:1739-1748`) and returns `costCents`, `layUpDay` and `daysUntilFreeze` (`:1785-1788`), but the desk shows neither as a receipt.
  - **No winter log.** `coldExposureCount` and the last exposure day are not in any observation (`machinery-system.ts:2669`, `:2685`; `observe-views.ts:2265-2284`).
  - **No spring card.** `unlay_machine` and `draw_machine_from_layup` are the only de-winterisation surfaces (`machinery-logistics.ts:1805`, `:1935-1940`), and both are raw tool forms.
  - **Automatic lay-up spends without review.** `applyMachineLayUp` is hard-coded `automatic = true` (`machinery-system.ts:2477`) and posts the fee per machine at Night while shed space lasts (`:2537-2542`).
  - **The banner truncates the stored list.** At most four laid-up ids are shown with no "and N more" (`equipment-desk.tsx:699-702`).
  - **No exposed or worst-condition sort.** The fleet has only a free-text search (`equipment-desk.tsx:714-719`).
  - **No cover state on the row.** `MachineView` carries `laidUp` but not `layUpStructureId` (`protocol.ts:1039-1077`).
  - **The winterisation slice is untyped.** `desks.infrastructure` is `unknown` (`protocol.ts:941`) and the desk reads it defensively with `asRecord` (`equipment-desk.tsx:326-343`).
- **Verification:** Wave audit 2026-12-13; no source spot-check in this pass.
