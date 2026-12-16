# Equipment winter lay-up - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/environmental-prompts/46-equipment-winter-lay-up-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported. `lay_up_machine` is a real, priced, previewable tool and laid-up machines get a badge and a count, but the winter strip describes irrigation frost protection rather than the yard, and there is no yard board, lay-up dialog, receipt, winter log or spring card.

<!-- test-run-evidence:start -->
## Test run evidence

> 2026-12-16 · `ux_playwright/specs/environmental-prompts/46-equipment-winter-lay-up-farmer.e2e.ts` · 12 expected · 1 unexpected · 0 flaky · 220 s · seed per test, Guided Farm, slot 1

| Test | Outcome | Evidence |
|---|---|---|
| the Guided Farm reads as plain language, with no JSON or tool names | verified | passed end to end; probe annotation: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS |
| an expensive or irreversible action shows a preview before it is confirmed | verified | passed end to end |
| a turn result is visible in the farm journal and can be inspected | verified | passed end to end |
| The yard board shows idle, covered and lay-up state for every machine | gap holds | gap: the lay-up line is a count plus raw ids; there is no per-machine yard tile with idle, covered or stored state - EWL-01 has the Night pass lay up and charge 8,500 c per machine automatically, and EWL-04 leaves the cover state unread [assertion: Error: expect(locator).toBeVisible() failed] |
| The freeze deadline is signalled with a countdown before it arrives | gap holds | gap: the banner names a deadline day but no days-remaining countdown, and it does not name the freeze threshold - EWL-02 has the lay-up deadline calendar-only while cold damage is temperature-driven, so a sub-zero October night charges cold-soak while lay-up is inactive [assertion: Error: expect(locator).toBeVisible() failed] |
| Lay-up previews its fee and protection, posts a receipt, and cannot double-charge | gap holds | gap: there is no lay-up dialog: no fee, cover choice or protection summary is previewed, no receipt posts, and no stored state disables a second charge - EWL-03 posts the Night fee with no cash guard, EWL-05 diverges on busy/out-of-service guards, and EWL-09 silently ignores the declared daysUntilFreeze/fuelLitres [assertion: Error: expect(locator).toBeVisible() failed] |
| A machine left out shows its cold exposure honestly, including any engine cap | gap holds | gap: there is no winter exposure log attributing cold nights and condition loss to a machine left out, and no cap label - EWL-06 shows repeat exposure attenuates by max(0.1, 1/(1 + count*0.25)) with no published rule, and EWL-04 resumes cold-soak silently when a shed fails [assertion: Error: expect(locator).toBeVisible() failed] |
| Spring condition reflects the lay-up choice for each machine | gap holds | gap: there is no spring start-up card comparing each machine's condition with its lay-up choice - results stage 7 shows the persona lens is a static condition/resale rewrite, never a stored machine or a cold night [assertion: Error: expect(locator).toBeVisible() failed] |
| No raw tool name, JSON or machine id appears on a player surface; the lay-up dialog… | gap holds | gap: the laid-up machines are listed by raw record id in monospace, and there is no lay-up dialog with fee, cover and protection or a receipt linked to a notice; EWL-01 means the agent is not the one deciding the lay-up [assertion: Error: expect(locator).toBeVisible() failed] |
| The fee is unit-labelled with tabular figures, days are whole numbers with the… | gap holds | gap: no lay-up fee is shown anywhere; the freeze copy names a day but no threshold, and an absent spring condition is simply omitted rather than shown as unavailable - EWL-02 makes that day calendar-based, and EWL-07 prices two recovery paths differently (unlay 8,500 c vs free draw-out) [assertion: Error: expect(locator).toBeVisible() failed] |
| A machine already stored or in a job cannot be laid up from the dialog, and the… | gap holds | gap: there is no lay-up dialog, so an already-stored machine cannot be shown disabled with "already stored", nor a booked machine with "finish or cancel the job first"; EWL-05 also has the Night pass skip out-of-service machines the tool can store [assertion: Error: expect(locator).toBeVisible() failed] |
| The yard board and lay-up dialog have no horizontal overflow at 360 px and pass axe… | UNEXPECTED FAIL | Error: no serious or critical axe violations · expect(received).toEqual(expected) // deep equality · - Expected - 1 · + Received + 3 (artifact: ux_playwright/.campaign/artifacts/chunk-022/environmental-prompts-46-e-c9692-erious-critical-violations-/test-failed-1.png, ux_playwright/.campaign/artifacts/chunk-022/environmental-prompts-46-e-c9692-erious-critical-violations-/error-context.md) |
| A test names the behaviour: lay-up posts the fee once, the tile becomes stored, and the… | gap holds | gap: no lay-up can be posted, no tile changes to stored, and no winter log attributes exposure to a machine left out; EWL-01 also means the automatic Night pass can charge the fee before the player decides [assertion: Error: expect(locator).toBeVisible() failed] |

- **New truth** - Probe annotation on `the Guided Farm reads as plain language, with no JSON or tool names`: tool name "get_elevator_slots" shown to the player; tracked in KNOWN_TOOL_NAME_LEAKS
- **New truth** - `The yard board and lay-up dialog have no horizontal overflow at 360 px and pass axe…` fails before its gap marker: Error: no serious or critical axe violations · expect(received).toEqual(expected) // deep equality · - Expected - 1 · + Received + 3.

<!-- test-run-evidence:end -->

## What the prompt asks for

- A yard view: every machine working or idle, covered or open, its condition, and whether lay-up is applied.
- The freeze deadline signalled early as a countdown, not discovered the morning after.
- Lay-up with a real cost - fogging, fuel treatment, cover - posted with a notice and a receipt.
- Real protection: lay-up reduces cold wear, and the winter log shows covered versus exposed machines.
- Honest exposure: machines left out show condition loss, attributed on the card.
- Cost against damage, in the same units, so the fee is weighed against what it avoids.
- A spring start informed by each machine's condition and the lay-up story behind it.
- The deal visible before the fee posts, an in-dialog receipt, and no double charge.
- A machine with a booked job listed disabled with its reason.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Yard state per machine | partial | partial | partial | The machine list has condition and `Laid up` / `Down` badges (`equipment-desk.tsx:239-282`); `layUpStructureId` is published (`observe-views.ts:2834`) but cover state is not shown |
| Freeze countdown | partial | partial | no | The Equipment desk strip prints `Tonight's low N °C`, `Freeze risk tonight` and a deadline day (`equipment-desk.tsx:1037-1079`); the deadline and due count come from the field winterisation slice (`observe-views.ts:2951-2972`) |
| Lay-up with cost and receipt | partial | yes | partial | `lay_up_machine` posts `MACHINE_LAY_UP_COST_CENTS` and a notice (`machinery-system.ts:2390-2393`; `machinery-logistics.ts:1564-1750`); the dialog receipt is the generic stage (`action-dialog.tsx:443-455`) with no journal link |
| Preview fee and protection | partial | yes | partial | The tool has `dry_run` returning cost, lay-up day and days to freeze (`machinery-logistics.ts:1695-1705`); the form does not foreground it |
| Cover decision | partial | yes | partial | A covered shed is required and capacity-checked (`machinery-logistics.ts:1531-1560`); the player cannot see bay counts or which shed will be used before submitting |
| Winter log of exposure | no | no | no | No per-machine cold-night exposure or condition change surface exists |
| Cost versus avoided damage | no | no | no | The strip shows a burst-pipe estimate (`equipment-desk.tsx:1062-1066`), which is irrigation, not machine cold wear |
| Spring card | no | no | no | No spring start-up surface; the season recap has no machinery section (`season-recap.ts:761-773`) |
| Disabled reason for busy machines | partial | yes | partial | The tool refuses `MACHINE_BUSY`, `SHED_FULL`, `ALREADY_LAID_UP` (`machinery-logistics.ts:1640-1690`); the generic action button only carries `action.reason` (`equipment-desk.tsx:228-230`) |
| Empty state | no | no | no | No yard surface to carry one |

Legend: yes = the surface exists and covers the requirement; partial = something is shown but a named part is missing; no = nothing player-facing exists.

## Gaps

- The strip conflates two winters. `Winter lay-up` (`equipment-desk.tsx:1046`) is fed by `desks.infrastructure.winterisation`, whose `dueCount` counts **fields** not winterised (`observe-views.ts:2956-2968`), and whose burst estimate is a pipe repair. A player reads it as machinery lay-up and gets irrigation advice.
- No yard board. Machines render as one list with a badge; there is no filter (all, exposed, worst condition, stored), no cover state, no per-machine lay-up date or year.
- No lay-up dialog. `lay_up_machine` reaches the desk only through the workshop group regex on its description ("storage-prep" matches Storage & drying, `equipment-desk.tsx:65-73,756-765`); it opens the generic form with no fee summary, no cover radio, no "what this protects / does not protect" list and no shed capacity.
- No receipt. The tool posts a notice (`machinery-logistics.ts:1740-1750`) but the receipt does not link it, show the machine stored, cover yes/no or the posted fee.
- The winter log does not exist: there is no exposure line per machine, no condition change over cold nights and no disclosure of any engine cap.
- No spring card and no comparison to last spring; `layUpThroughYearIndex` (`machinery-system.ts:2430-2432`) is engine truth nothing displays.
- No cost-versus-damage framing anywhere; the fee is a payment with no counterfactual.
- No double-charge guard visible to the player: the tool refuses `ALREADY_LAID_UP` (`machinery-logistics.ts:1601-1608`) but the tile does not show `stored` distinctly from `lay-up available`.
- Automatic Night lay-up exists (`machinery-system.ts:2455-2560`) with no player review queue; the prompt's "every queued machine is listed before the fee posts" is unmet.

## Proposed UX

- Turn the strip into a **Freeze countdown** card: `First freeze in 6 days` with the threshold named (`-2 °C`), a plain line `An exposed machine takes cold wear and a flat battery`, and a `See exposed machines (4)` link that sets the yard filter. Keep the irrigation frost line, if needed, on the Water desk where its source lives.
- **Yard board** on the Equipment desk: tiles grouped by state with a filter select (all, exposed, worst condition, stored) and a sort `Sort: exposed first`. Each tile: machine icon, name, `Condition 71%` with numeric readout, state chip `stored` / `covered` / `exposed` / `in a job`, and a lay-up date when stored.
- **Lay-up dialog** in three steps: machine (picker showing idle state and condition, busy machines disabled with `finish or cancel the job first`), cover (`Cover in shed 2 · 3 bays free` radio yes/no with bay counts), then a deal summary: `Fee $85.00`, `Protects: cold soak, fuel treatment, sprayer drain`, `Does not protect: a failed shed, a flat battery`, `Leaving it out: full cold exposure`. Confirm names the machine; an already-stored machine is disabled with `already stored`.
- **Receipt stage**: `Shed 2 · fee $85.00 posted · stored through spring`, a `View journal notice` link and `Lay up another machine`.
- **Winter log** card in the desk, one line per machine: `Tractor 1 · covered · 12 cold nights · condition 71% -> 69%` with a cap label when the engine caps it and `not published` where a value is missing.
- **Spring card** at the first day after the freeze: each machine's condition, `first service: hydraulic filter`, and one comparison line `Tractor 1 - stored last winter, 3% better than the exposed baler`.
- **Empty state:** `Every machine is out of the freeze or already stored. Nothing to do until the countdown starts.`
- **Progressive disclosure:** countdown and exposed count first; cover choice once a shed exists; winter log after the first freeze night; spring comparison at season start.

## Data and server needs

- Publish per machine: cover state (`stored`, `covered`, `exposed`), `layUpDay`, `layUpYearIndex`, `layUpThroughYearIndex`, the shed id and its free bays - only `layUpStructureId` reaches the desk today (`observe-views.ts:2834`).
- Publish shed capacity and occupancy so the cover choice is priced (`coveredShedForLayUp` exists only inside the tool, `machinery-logistics.ts:1531-1560`).
- Publish a winter exposure record per machine: cold nights experienced, condition delta, capped flag - the prompt's winter log has no backing record today.
- Publish spring condition and first service need per machine, or an honest `Condition unavailable` with the reason.
- Give `lay_up_machine`'s `dry_run` result a typed preview block (fee, shed, bays, protection, days to freeze) that the dialog can render without parsing prose (`machinery-logistics.ts:1695-1705`).
- Surface the Night automatic lay-up decisions as a review queue before the fee posts (`machinery-system.ts:2455-2560`).

## Accessibility

- Keyboard path: countdown -> yard board -> tile -> lay-up dialog -> confirm -> receipt, with focus returning to the tile on close.
- Stored, covered and exposed are icon, text and pattern, never colour alone.
- The fee is dollars and cents with tabular figures; days are whole numbers with the threshold named; temperatures carry °C.
- Reduced motion: the winter log updates as a static list; no snow animation is required for meaning.
- Plain copy on first use: `lay-up`, `cover`, `cold wear`.
- The cover choice is a radio group with arrow keys, Escape cancels before the fee posts, and Confirm names the machine.
- At 360 px the yard board is one column, each tile at least 44 px tall with an accessible name matching its visible state; axe serious/critical clean.

## Player mental model and learnability

- **Prerequisites:** cold is hard on batteries, fuel and seals, and storing a machine well protects it.
- **Likely misconception:** "A roof is enough." Cover is not lay-up - the dialog separates fogging, fuel treatment and cover, and the winter log shows what each machine actually had.
- **First success:** laying up one machine and watching its exposure line disappear from the winter log.
- **Teaching order:** countdown -> exposed list -> lay-up -> cover -> fee -> spring condition.
- **Safe practice:** a practice winter with a small machine and a short countdown; lay-up is previewed and cancelable before the fee posts.

## Usability risks

- **One machine is forgotten in the yard** - prevention: the exposed filter and a countdown warning; recovery: lay up late at the shown risk.
- **The fee is charged twice** - prevention: the tile reads `stored` and the dialog disables the action; recovery: the receipt links to the journal.
- **Cover is assumed to protect everything** - prevention: the dialog lists what cover does and does not protect; recovery: the winter log attributes each loss.
- **A notice is mistaken for protection** - prevention: the receipt shows the posted fee and the state change, not just the notice; recovery: the spring condition is the proof.
- **A capped cold-loss log reads as full protection** - prevention: the log labels the cap and what it hides; recovery: the spring condition is the settled answer.
- **The dialog is left open during a freeze and the fee posts late** - prevention: the frozen state shows in the dialog header and the fee posts only on Confirm; recovery: the receipt date is recorded and the countdown never moves backwards.

## Emotional experience and pacing

- **Before:** end-of-season fatigue with a hint of satisfaction - the last chores.
- **During:** a focused checklist as the countdown narrows and the yard empties.
- **After:** peace of mind, or an honest pang for the machine left out.
- **Peak and ending:** the peak is the freeze arriving with the yard buttoned up; the ending is the spring card. Remove nagging ambiguity - every machine is either stored or knowingly exposed.

## Juice and feedback moments

- **Countdown crosses a threshold** (level 1): the copy tightens and the exposed count appears; reduced motion: static text; sound: none.
- **A machine is laid up** (level 2): the tile gets its cover badge and the receipt posts; reduced motion: final badge; sound: one soft latch, opt-in.
- **Spring start** (level 3): each machine's condition settles and the stored ones read healthy; reduced motion: final list; sound: one warm engine start, opt-in.

## Open questions

- Should cover be a per-machine choice, a shed capacity, or both?
- How much of the cold-loss cap should the player see before spring?
- Does the yard board stay fun at twenty machines, or does it need grouping by shed?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The yard board shows idle, covered and lay-up state for every machine.
- [ ] The freeze deadline is signalled with a countdown before it arrives.
- [ ] Lay-up previews its fee and protection, posts a receipt, and cannot double-charge.
- [ ] A machine left out shows its cold exposure honestly, including any engine cap.
- [ ] Spring condition reflects the lay-up choice for each machine.
- [ ] No raw tool name, JSON or machine id appears on a player surface; the lay-up dialog shows fee, cover and protection before commitment and ends in a receipt linked to the notice.
- [ ] The fee is unit-labelled with tabular figures, days are whole numbers with the threshold named, and an unavailable spring condition is "unavailable", never a guess.
- [ ] A machine already stored or in a job cannot be laid up from the dialog, and the disabled reason is visible.
- [ ] The yard board and lay-up dialog have no horizontal overflow at 360 px and pass axe with no serious/critical violations.
- [ ] A test names the behaviour: lay-up posts the fee once, the tile becomes stored, and the winter log attributes exposure to the machines left out.

## Core dependencies (out of scope)

- Cold wear, the cold-loss cap, cover protection and the lay-up fee posting are engine-owned; the UI displays them.
- The freeze calendar and freezing-season threshold come from the engine; the UI shows the countdown and never moves the date.
- Lay-up as a state mutation is engine authority; the UI reflects the machine's state and never claims protection it did not receive.
- Any value the engine does not publish keeps an honest unavailable state with a reason.
