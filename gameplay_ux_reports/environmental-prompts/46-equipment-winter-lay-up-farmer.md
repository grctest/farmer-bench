# Equipment winter lay-up - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/environmental-prompts/46-equipment-winter-lay-up-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Not supported - the engine implements the lay-up state, fee, shed cover, sprayer drain and the exposed-versus-laid-up comparator, but Guided Farm has no yard board, freeze countdown, lay-up dialog, winter log or spring card, and `lay_up_machine` is not in the guided action catalog, so the ritual is reachable only through Manual.

## What the prompt asks for

- See the yard clearly: every machine's state - working or idle, covered or open, condition, and whether lay-up is applied.
- Know the deadline: the freeze threshold is signalled early with a countdown, not discovered the morning after.
- Lay up for a real cost: fogging, fuel treatment and cover post a real charge with a notice and a receipt.
- Feel real protection: lay-up reduces cold wear, and the winter log shows covered against exposed machines.
- See honest exposure: machines left out show condition loss and the card attributes it.
- Weigh cost against damage: the lay-up fee beside the cold damage avoided, in the same units.
- Start spring informed: each machine's spring condition tells the lay-up story.
- Guided Farm: Equipment desk yard board, freeze countdown card, lay-up dialog, winter exposure log, spring start-up card.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Yard board with idle, covered and lay-up state | no | partial | partial | `laidUp`, `layUpStructureId` and `laidUp` alert are projected (`src/farmbench/engine/observe-views.ts:2257, 2268`; `src/farmbench/engine/observe-alerts.ts:1557-1566`), but the Equipment desk renders a flat fleet list and dossier (`src/_astro/src/components/game/equipment-desk.tsx:643-760`) |
| Freeze countdown | no | partial | no | The countdown exists (`daysUntilFreezingSeason`, `src/farmbench/engine/machinery.ts:1597-1605`) and is returned by the lay-up tools (`src/farmbench/tools/registry/machinery-logistics.ts:1683, 1785`); no surface shows it ahead of time |
| Lay-up with fee preview, notice and receipt | no | yes | partial | `lay_up_machine` previews with `dry_run`, posts `MACHINE_LAY_UP_COST_CENTS` and emits a notice (`machinery-logistics.ts:1564-1800`; fee `src/farmbench/engine/machinery-system.ts:2390`); not in the guided catalog (`src/_astro/src/game/action-catalog.ts`) |
| Protection is real and shown | partial | partial | partial | Lay-up cover suppresses overnight cold exposure (`src/farmbench/engine/machinery-system.ts:2423-2458, 2656-2682`) and storm exposure (`src/farmbench/engine/infrastructure-assets.ts:1450-1477`); the only player text is an inbox alert |
| Winter log, covered versus exposed | no | partial | partial | The cold-exposure comparator is advisory in the observation (`src/farmbench/engine/observe-views.ts:4490-4520`; `src/farmbench/engine/machinery.ts:1732-1772`); it is a notice line, not a log |
| Honest exposure with attribution | partial | partial | partial | `MACHINE_COLD_EXPOSURE` notice names the machine and temperature (`machinery-system.ts:2695-2705`); the condition drop is not shown per machine in the UI |
| Fee beside damage avoided, same units | no | partial | no | The comparator reports exposed versus laid-up loss percentages (`machinery.ts:1756-1768`); the fee is 8,500 cents (`machinery-system.ts:2390`); nothing sets them side by side |
| Spring condition card | no | partial | partial | Machine condition is current state (`src/_astro/src/game/machine-dossier.ts:221-251`); no spring comparison or story exists |
| Cannot double-charge a laid-up machine | partial | yes | partial | The tool refuses an already laid-up machine for the year (`machinery-logistics.ts:1598-1610`); the UI shows no stored badge to prevent a retry |
| Busy machine is refused | partial | yes | partial | `MACHINE_BUSY` when a work order is active or reserved (`machinery-logistics.ts:1668-1680`); the job link is not shown on the tile |
| Accessibility: icon plus text, fee in dollars and cents, days as whole numbers | no | no | no | No lay-up surface owns these; the glossary has no lay-up, cover or cold-wear entry (`src/_astro/src/game/glossary.ts`) |
| Empty state | no | n/a | n/a | No lay-up surface owns one |

Legend: yes = dedicated player-facing surface; partial = reachable through a generic form, list or log; no = absent.

## Gaps

- **No yard board.** The Equipment desk lists machines and a dossier (`equipment-desk.tsx:643-760`); there is no stored, covered or exposed grouping or filter.
- **No freeze countdown card.** `daysUntilFreezingSeason` (`machinery.ts:1597-1605`) is only echoed inside a lay-up result.
- **The lay-up verb is not guided.** `lay_up_machine` exists in the registry (`machinery-logistics.ts:1564-1800`) but has no `action-catalog.ts` entry, so Guided players cannot lay a machine up at all.
- **The protection is invisible.** The Night gate skips covered machines (`machinery-system.ts:2656-2682`), and the UI shows only a low-severity laid-up alert.
- **The comparator is buried in notices.** The exposed-versus-laid-up percentages (`machinery.ts:1756-1768`) are rendered as a notice string (`observe-views.ts:4516`), not a log with a column per machine.
- **The fee and the avoided damage are never compared.** There is no surface that puts 8,500 cents beside the condition points saved.
- **No spring card.** Nothing compares this spring's condition with the lay-up decision.
- **The shed choice is a tool argument only.** `structureId` is an input (`machinery-logistics.ts:1585-1590`), and shed capacity is not visible in the dialog.
- **Irrigation winterisation is the only winter ritual on screen.** The Water desk shows a winterisation checklist and burst repair estimate for pivots (`src/_astro/src/components/game/water-desk.tsx:350-360, 935-1010`; `src/farmbench/tools/registry-work-order-activation.ts:2276-2430`), which the equipment ritual should echo rather than duplicate.

## Proposed UX

- **Yard board** on the Equipment desk: one tile per machine with an icon plus text for working, idle, covered or exposed, a condition bar, and a lay-up badge. Sort by "exposed" and "worst condition".
- **Freeze banner:** "First freeze in 6 days" with the threshold named, the countdown as a number, and one plain line about what a freeze does to an exposed machine.
- **Lay-up dialog:** the fee in dollars and cents, the shed or cover option, what lay-up protects and what it does not, and the notice text that will be filed. Confirm repeats the fee.
- **Lay-up receipt:** the posted fee, the machine, the cover and a link to the journal notice.
- **Winter log:** per machine, the cold nights experienced and the condition change, with the engine cap labelled where it caps.
- **Spring card:** each machine's condition, the first service it needs and a one-line comparison with last spring.
- **Empty state:** "Every machine is out of the freeze or already stored. Nothing to do until the countdown starts."
- **Primary flow:** notice the countdown -> filter exposed machines -> open one -> preview the fee and protection -> confirm -> read the receipt -> watch the winter log -> open spring.

## Data and server needs

- Type the machinery observation fields already published: `laidUp`, `layUpStructureId`, `coldStartRiskPct`, `freezing` (`src/farmbench/engine/observe-views.ts:2250-2270`; `src/_elysia/app/src/protocol.ts:1040-1055`).
- Add `lay_up_machine`, `unlay_machine` and `draw_machine_from_layup` to the guided catalog (`src/farmbench/tools/registry/machinery-logistics.ts:1564-1990`).
- Expose `daysUntilFreezingSeason` in the weather or fleet view (`src/farmbench/engine/machinery.ts:1597-1605`).
- Publish the comparator as structured data per machine (`exposedLossPct`, `laidUpLossPct`, `avoidedLossPct`) instead of a notice string (`machinery.ts:1756-1768`; `observe-views.ts:4516`).
- Publish shed free capacity so the dialog can disable an impossible cover choice (`machinery-logistics.ts` `coveredShedForLayUp`).
- A winter log with each cold night and a spring comparison needs history the engine does not retain; that is engine work.

## Accessibility

- Keyboard path: freeze banner -> yard board -> lay-up dialog -> confirm, with focus returning to the machine tile.
- Stored, covered and exposed are icon, text and pattern, never colour alone.
- The fee is dollars and cents with tabular figures; days are whole numbers with the threshold named.
- Reduced motion: the winter log updates as a static list; no snow animation is required for meaning.
- Plain copy explains "lay-up", "cover" and "cold wear" on first use; add them to the glossary (`src/_astro/src/game/glossary.ts`).

## Player mental model and learnability

- **Prerequisites:** cold is hard on batteries, fuel and seals, and storing a machine well protects it.
- **Likely misconception:** "A roof is enough" - cover is not the same as lay-up, and the dialog separates fogging, fuel treatment and cover while the winter log shows what each machine actually had.
- **First success:** laying up one machine and watching its exposure line disappear from the winter log.
- **Teaching order:** freeze countdown -> idle list -> lay-up -> cover -> fee -> spring condition.
- **Safe practice:** a practice winter with a small machine and a short countdown; lay-up is previewed and cancelable before the fee posts.

## Usability risks

- **Trust risk: one machine is forgotten in the yard** - prevention: the "exposed" filter and a countdown warning; recovery: lay up late at the shown risk.
- **The fee is charged twice** - prevention: the tile shows "stored" and the dialog disables the action; recovery: the receipt is linked from the journal.
- **Cover is assumed to protect everything** - prevention: the dialog lists what cover does and does not protect; recovery: the winter log attributes each loss.
- **A notice is mistaken for protection** - prevention: the receipt shows the posted fee and the state change, not just the notice; recovery: the spring condition is the proof.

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

## Core dependencies (out of scope)

- Cold wear, the cold-loss cap, cover protection and the lay-up fee posting are engine-owned (`src/farmbench/engine/machinery-system.ts:2390-2705`); the UI displays them.
- The freeze calendar and the freezing-season threshold come from the engine (`src/farmbench/engine/machinery.ts:1589-1605`); the UI shows the countdown and never moves the date.
- Lay-up as a state mutation is engine authority (`src/farmbench/tools/registry/machinery-logistics.ts:1564-1990`); the UI reflects the machine's state and never claims protection it did not receive.
- A winter log and spring comparison need retained history, which the engine does not currently keep.
- Any value the engine does not publish keeps an honest unavailable state with a reason.
