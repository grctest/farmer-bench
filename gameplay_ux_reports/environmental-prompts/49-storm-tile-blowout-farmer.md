# Storm tile blowout - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/environmental-prompts/49-storm-tile-blowout-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported. The Water desk's drainage table publishes effective capacity in `mm/day`, tile installed/condition, a "tile blowout" badge, retention share with its basis, outlet state and trafficability (`src/_astro/src/components/game/water-desk.tsx:1815-1908`), and the Field desk mirrors drainage retention (`src/_astro/src/components/game/field-desk.tsx:1042-1043`, `:1264-1268`). Plain-language copy for blowouts exists (`src/_astro/src/game/language.ts:785`, `:958`). But there is no blowout event card naming the storm, capacity before/after and wet area, no repair dialog with quote/downtime/restore, no waterway sediment line, no nightly blowout log, and no repair verb in the client catalog (`src/_astro/src/game/action-catalog.ts` has only `repair-machine`). The table also says plainly that a waterlogging band is not published (`water-desk.tsx:1903-1908`).

## What the prompt asks for

- Drainage card with tile condition, effective capacity in mm/day and sediment status.
- Blowout risk rising with storm intensity, shown as a labelled uncertainty band.
- A blowout that visibly reduces capacity and is attributed to the storm that caused it.
- A repair dialog with quote, downtime, capacity restored and an in-dialog receipt.
- Nightly evaluation so the morning card is a traceable result, not a surprise.
- A waterway sediment line that remains after the tile repair.
- A season summary comparing early, late and skipped repairs.
- Field and crew pickers with name/acres/capacity and available/busy/off-shift groups; a saturated field disables Queue with a visible reason.
- The deal visible before Queue: capacity now, capacity restored, quote tagged estimate, downtime and next rain.
- Accessibility: units, text equivalent for map shading, reduced-motion bar snap, 360 px stacked deal block, 44 px controls, axe-clean.
- Empty state: "No blowouts this season. Drainage capacity is holding."

## Current UX support

Legend: yes = dedicated player-facing surface; partial = reachable through a generic card or form; no = absent.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Effective drainage capacity | partial | partial | partial | `effectiveDrainageMmPerDay` rendered as `N mm/day` or "Not published" (`water-desk.tsx:1819-1821`, `:1869-1873`) |
| Tile condition | partial | partial | partial | `tileInstalled` and `tileConditionPct` rendered (`water-desk.tsx:1817-1818`, `:1865-1867`) |
| Blowout state visible | partial | no | no | "tile blowout" badge on the drainage row (`water-desk.tsx:1835`, `:1848-1852`) |
| Storm risk band | no | no | no | No blowout probability or storm band on the drainage table |
| Blowout event card with cause/loss | no | no | no | No event card; copy exists but is not surfaced (`language.ts:785`, `:958`) |
| Capacity before/after | no | no | no | Only a current effective figure, no before/after pair (`water-desk.tsx:1869-1873`) |
| Repair quote + downtime | no | no | no | No repair action in the client catalog |
| In-dialog receipt | no | partial | no | Generic receipt stage only (`action-dialog.tsx:1043-1082`) |
| Waterway sediment line | no | no | no | No sediment or waterway row in the drainage table (`water-desk.tsx:1774-1908`) |
| Night log of blowout checks | no | no | no | No nightly agronomy log surfaced |
| Saturated-repair block + reason | no | no | no | No Queue verb exists to disable |
| Field/crew pickers with context | no | partial | no | No repair picker; generic entity options append ids (`entity-options.ts:200`, `:450`) |
| Season comparison | no | no | no | Recap weather block is rain, gap and regime (`season-recap.ts:393-432`) |
| Empty state | partial | partial | no | "No drainage records reported"; "Waterlogging band: Not published" (`water-desk.tsx:1903-1913`) |

## Gaps

- **A badge is not an event.** The blowout flag has no storm name, cause, capacity before/after or wet area, so the player cannot trace it (`water-desk.tsx:1835`, `:1848-1852`).
- **No risk band.** The prompt's central uncertainty — blowout probability under storm intensity — has no surface.
- **No repair path.** The client catalog has no tile-drain repair verb, so there is no quote, downtime, restore or receipt (`action-catalog.ts`: only `repair-machine` at lines 765-769).
- **No waterway.** Sediment loss and its effect on yield/water quality are absent from the drainage table (`water-desk.tsx:1774-1908`).
- **No nightly trace.** There is no morning journal grouping blowout checks, so the result cannot be traced (`journal-panel.tsx:39`).
- **Saturated-repair reason cannot be shown** because no Queue control exists.
- **Raw ids and missing text equivalent.** Field ids are printed in monospace in the drainage table and elsewhere (`water-desk.tsx:1847`; `irrigation-pass-wizard.tsx:256-257`).
- **No season learning.** Nothing compares early, late and skipped repairs (`season-recap.ts:393-432`).

## Proposed UX

- **Drainage card on the Field desk / Water desk.** Keep the effective capacity, tile condition, retention and outlet rows; add a before → after figure when a blowout is published and a "checked N nights ago" stamp. State the missing waterlogging band as unavailable, not a guess (`water-desk.tsx:1903-1908`).
- **Storm alert and blowout card.** On the Weather strip's storm surface and the Disaster desk, show a labelled risk band per field and a blowout card naming field, storm, capacity before/after and wet area. Reuse the `DisasterEventCard` status idiom (`disaster-desk.tsx:67-155`).
- **Repair flow through the action dialog.** Reuse the **action dialog** with a field picker showing name, acres and current capacity (preselect the blown-out field), a crew picker grouped available / busy / off-shift with reasons, and a Review block with capacity now → restored, quote tagged estimate, downtime and next-rain estimate. A saturated field disables Queue with "soil saturated - next dry window day N" on the row (`action-dialog.tsx:115`, `:476-506`).
- **In-dialog receipt.** Keep field, storm, capacity before → after, settled quote and downtime in the same dialog with "Do another field" and "Done"; the same repair cannot be queued twice (`action-dialog.tsx:1043-1082`).
- **Waterway card.** A separate row with sediment loss in its unit, the fields it drains and what it affects, kept visible after a tile repair with the line "tile repair does not restore the waterway."
- **Night log.** Add blowout checks to the **journal/inbox** morning group with a badge and a link to the night log (`journal-panel.tsx:39`, `:99`).
- **Season summary.** Add early/late/skipped repair counts and outcomes to the recap's weather block (`season-recap.ts:393-432`).
- **Empty state.** "No blowouts this season. Drainage capacity is holding - the storm alert is the risk to watch."
- **Reused building blocks:** the **action dialog** carries the staged deal and receipt (`action-dialog.tsx:115`, `:1043-1082`); the **schema-driven form** bounds date and crew fields with min/max, step and unit labels (`schema-form.tsx:441-455`); **entity pickers** keep unavailable options visible with a reason (`entity-options.ts:124-125`, `:127-136`); the **journal/inbox** carries the night log (`journal-panel.tsx:39`); the **farm map** and its text list carry affected fields (`farm-board.tsx:476-581`); the **AI cockpit** trace would need a drainage domain to group the nightly call (`decision-trace.ts:94-103`).

## Data and server needs

- A blowout event with field, storm, capacity before/after, wet area and night checked; only a boolean `tileBlowout` is published today (`water-desk.tsx:1835`).
- A storm blowout-risk band with uncertainty, labelled as an estimate.
- A repair quote with downtime, capacity restored, saturation gate and a next-dry-window estimate; no client action exists.
- A waterway sediment line with unit, drained fields and yield/water-quality effect.
- Nightly check records grouped into the morning journal.
- Redaction/privacy: crew identities stay behind the crew panel; show field name, acres and capacity, not raw ids (`water-desk.tsx:1847`).

## Accessibility

- Keyboard path: field card → blowout card → repair dialog → confirm, with focus restored to the field; shared dialog traps focus and Escape returns to the queue (`action-dialog.tsx:264-285`).
- Capacity and sediment carry units and tabular figures; wet areas are text + pattern, not colour alone; the map has a list equivalent.
- Reduced motion: capacity bar snaps to its new value with a short highlight.
- Plain copy for tile, blowout, capacity and sediment on first use; capacity change announced in words, not only as a bar.
- At 360 px the repair dialog stacks its deal block above a sticky footer with no horizontal overflow, every control at least 44 px tall, axe serious/critical clean.

## Player mental model and learnability

- **Prerequisites:** drainage carries water away and buried tiles can break when a storm pushes water through them.
- **Likely misconception:** "Buried tiles cannot be damaged" or "a repair fixes the whole water problem." The dialog separates tile capacity from waterway sediment so the second assumption breaks honestly.
- **First success:** repairing one blowout and watching capacity recover before the next rain.
- **Teaching order:** capacity → storm risk → blowout → repair → sediment.
- **Safe practice:** a practice storm on one field with a cheap, cancelable repair.

## Usability risks

- **Repair charged twice** - prevention: receipt shown and action disabled; recovery: journal receipt is source of truth.
- **Repaired field assumed fully healed** - prevention: waterway line stays visible; recovery: waterway card explains what remains.
- **Blowout probability read as certainty** - prevention: band styling and estimate tag; recovery: storm alert explains drivers.
- **Night event missed** - prevention: morning journal groups it with a badge; recovery: night log shows every check.
- **Quote read as final** - prevention: estimate tag until receipt; recovery: receipt shows settled charge and any difference.
- **Trust risk: capacity looks measured** - prevention: show its basis and age; recovery: the morning check settles it.
- **Queue disabled with no reason** - prevention: "soil saturated - next dry window day N" on the card; recovery: queue option and waterway link stay available.

## Emotional experience and pacing

- **Before:** post-storm worry and a wet patch that does not belong.
- **During:** inspection — reading capacity, comparing the quote, watching the rain estimate.
- **After:** resolve when the repair posts, or a deliberate choice to wait.
- **Peak and ending:** capacity recovering before the next storm; the season drainage ledger. Remove confusion about where the water went.

## Juice and feedback moments

- **Storm hits** (level 2): alert pulses once and the field card shows the wet area; reduced motion: static alert; sound: rain bed, opt-in.
- **Blowout discovered** (level 2): card slides into the journal with capacity counting down; reduced motion: final number; sound: one water rush, opt-in.
- **Repair completes** (level 3): capacity bar fills to the settled value and the receipt posts; reduced motion: final bar; sound: one solid completion, opt-in.

## Open questions

- Should blowout probability be visible at all, or only the storm band that drives it?
- How do we teach sediment loss without making the waterway feel like a second crop?
- Should the player be offered an automatic repair rule, and what would it wait on?

## Acceptance criteria

- [ ] A student can complete the core task without JSON, raw ids or tool names.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Drainage capacity is shown before and after a blowout.
- [ ] Storm blowout risk is a labelled estimate, not a certainty.
- [ ] A repair previews cost, downtime and restored capacity and posts once.
- [ ] Waterway sediment line stays visible after a tile repair.
- [ ] A nightly blowout appears in the morning journal with its cause.
- [ ] Fields are named with acres and capacity, never ids.
- [ ] Repair dialog shows capacity now/restored, quote status, downtime and next rain before Queue.
- [ ] Every number carries a unit and an unavailable state instead of a guess.
- [ ] Repair ends in an in-dialog receipt that reconciles the quote.
- [ ] Repair dialog has no horizontal overflow at 360 px and is axe serious/critical clean.
- [ ] A test names the saturated-repair block and asserts its visible reason.

## Core dependencies (out of scope)

- Blowout probability, capacity, repair settlement and sediment loss are engine-owned; the UI displays them.
- Nightly agronomy wiring decides when a blowout is evaluated; the UI never triggers a hidden check.
- Waterway restoration is not part of a tile repair; the UI states this rather than implying it.
- Publishing a blowout event, risk band, repair quote and sediment line is engine/observation work.
- Any value the engine does not publish keeps an honest unavailable state with a reason.
