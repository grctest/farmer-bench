# Mud trafficability and machine wear - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/environmental-prompts/47-mud-trafficability-machine-wear-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the field desk already names a trafficability block and the equipment desk shows condition, fuel and a repair quote, but there is no moisture/frozen/reading-age fit strip, no field-map shading, no job preview of wear, fuel or stuck risk, and no queue chips, which are the centre of the prompt.

## What the prompt asks for

- A field's honest answer: soil moisture, frozen state, trafficability verdict and the specific reason when it is blocked.
- A block that is real: saturated or frozen ground stops fieldwork rather than warning about it.
- A work window that reflects field fitness, not just weather.
- An honest scheduler: blocked work is refused or rescheduled with a reason instead of pretending it ran.
- A job preview that prices the risk: estimated wear, fuel and stuck band before confirming.
- A consequence after the fact: a receipt with wear added, litres burned and a breakdown card when a machine goes down.
- A queue that distinguishes ready, blocked-by-field, blocked-by-machine and waiting-for-window orders.
- A repair decision from the machine card: quote, downtime and the orders it unblocks.
- A season summary that compares waiting with forcing, so patience is a lesson.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Trafficability verdict and reason | partial | partial | partial | `field-desk.tsx:172-182` shows the reason only when blocked; `machine-dossier.ts:1171-1183` repeats it; `action-catalog.ts:154-158` offers a field-status form |
| Moisture/frozen detail with reading age | no | partial | partial | Raw soil-moisture and frozen keys ride the generic field record (`records.ts:149-165`); no age stamp exists anywhere |
| Block actually stops work | yes | yes | partial | `field-work.ts:295` and `registry-work-order-planting.ts:832-834` refuse untrafficable orders; `FIELD_NOT_TRAFFICABLE` in `core/errors.ts:79` |
| Work window reflects field fitness | partial | partial | partial | `work-windows.ts:188-290` gates on trafficability; the only player-facing warning is `season-plan.ts:82-83` |
| Machine condition, fuel, repair | partial | partial | partial | `equipment-desk.tsx:732,761-805`; `machine-dossier.ts:221-253` |
| Job preview: wear, fuel, stuck risk | no | no | partial | The dialog preview is a generic dry run (`action-dialog.tsx:133-150`); mud wear settles only in the engine (`field-work.ts:295`) |
| Queue chips with reasons | no | no | no | Work orders appear only inside the machine dossier and PlayScreen (`equipment-desk.tsx:1052,1149`); no queue tab in `office-dialog.tsx:53-189` |
| Field map wet/frozen shading | no | no | no | Map tiles carry only crop, stage and acres (`view-model.ts:130-145`) |
| Next fit window as a labelled estimate | no | no | no | No such projection in `protocol.ts:1195-1212` |
| Repair quote, downtime, unblocked orders | partial | partial | partial | `equipment-desk.tsx:1043-1048`; resume plan in `machine-dossier.ts:512-544` |

Legend: yes = a dedicated, labelled surface exists for this mode; partial = the value exists but is raw, buried or unlabelled; no = absent from the mode.

## Gaps

- The field card only speaks when the field is already blocked: no moisture number with a unit, no frozen flag, no "fit" verdict when workable, no reading age (`field-desk.tsx:172-182`).
- Agronomy hints are capped at ten rows, so trafficability can be crowded out by rain, GDD and nutrient hints on a busy field (`field-desk.tsx:131,168-170`).
- The farm map cannot show the wet patch the prompt's story is built on; tiles carry crop, stage and acres only (`view-model.ts:130-145`).
- No Guided Farm queue exists, so "blocked by field fit" and "blocked by machine" are indistinguishable to the player (`office-dialog.tsx:53-189` has no queue tab).
- The action dialog previews schema values, not the mud cost: no wear, no litres, no stuck band (`action-dialog.tsx:133-150`).
- Machine wear is one condition percentage; the last job's contribution and the wear a muddy pass would add are not shown (`machine-plan.ts:52-62`; `observation.ts:902-977`).
- Forcing a job is reachable only by typing `trafficOverride` into a Manual form; Guided Farm offers no guarded "force it anyway" decision (`field-work.ts:295`).
- The next fit window has no representation at all, so patience has no date to hold on to.
- No breakdown card follows a failure: the journal line is the only trace, and the machine resume plan is buried behind equipment selection (`machine-dossier.ts:512-544`).

## Proposed UX

- **Field fit strip** at the top of the field card, above the raw record list: a `Fit: workable / wet / frozen` chip with an icon (check, boot, snowflake), soil moisture with its unit, the frozen flag, and `read 2h ago` or `read yesterday - re-check` in stale styling. One `Re-check field` verb refreshes it; with no reading, say `No trafficability reading - check field status` instead of guessing.
- **Plain reason line** under the chip in the engine's words: "Saturated: working now would rut the soil and wear the machine." Never a bare boolean.
- **Field map shading**: wet patches as a hatch pattern, frozen ground as a snow-dot pattern, with the same list in the field card for non-visual players; pattern plus legend, never colour alone.
- **Machine card**: condition gauge with its tone, fuel in L against tank capacity, `last job: F-12 till, 3 days ago, -2% condition`, and a wear-rate line only when the engine publishes it. Repair opens the quote with parts, labour, total and downtime.
- **Job preview** in the Review step: a `Ground cost` block with `Estimate` tags - wear `~2.4%`, fuel `~18 L`, `Stuck risk: moderate` - plus the next fit window when known. The block is absent, with a reason, when the engine publishes no estimate.
- **Queue panel** on the Equipment desk: sections `Ready`, `Blocked by ground`, `Blocked by machine`, `Waiting for window`; each order shows field, machine, job, chip and a one-line reason, with a menu offering `Re-check`, `Reschedule`, `Repair machine`, `Force`.
- **Force decision**: a confirmation that repeats the estimated wear, fuel, stuck band and the sentence "The engine settles the real cost; the estimate can be wrong." The confirm label names the field, not "Yes".
- **Breakdown card** after a failed job: machine, field, wear before/after, the mud condition blamed, the repair quote and the orders the repair will unblock; dismissible into the journal.
- **Season summary line**: "Waited 6 days, saved 2 repairs" against "Forced 3 wet passes, 1 breakdown", using settled figures.

Primary flow: the field card reads `wet` -> the player opens the queue -> previews the pass -> chooses `Wait` (order moves to Waiting for window with an estimate) -> next morning the fit flips -> the ready chip wakes -> the player confirms -> the receipt posts wear and fuel -> the machine card updates.

## Data and server needs

- `TurnContext.fields` already carries `trafficable`, `trafficabilityReason`, moisture and frozen keys through the generic observation; add a typed `trafficability: { verdict, reason, moisture, frozen, readTick }` projection so the card does not regex raw keys (`protocol.ts:1195-1212`).
- `MachineView` publishes `condition`, `fuelPct`, `outOfService` and `repairTimeDays` (`observation.ts:885-978`); add `lastJob` and, if exposed, `wearPerHour` so wear can be attributed.
- A work-order preview projection returning estimated wear, fuel, stuck band and next fit window through the existing dry-run call the dialog already makes (`action-dialog.tsx:145-149`).
- A queue projection with order status, block kind and reason; today only the machine dossier derives it client-side (`machine-dossier.ts:471-630`).
- Reading age needs an engine timestamp on the trafficability observation; if unpublished, the card must say `reading age unavailable`.
- Season rows for waiting versus forcing come from the recap input plus settled repair and fuel ledger lines (`season-recap.ts:42-51`).

## Accessibility

- Keyboard path: field list -> field card -> queue -> preview -> confirm, with focus restored to the order row after the dialog closes; queue chips are buttons, not hover cards.
- Wet, frozen and fit are icon + word + pattern, never colour alone; the map has the card's list equivalent.
- Moisture, wear, fuel and time use tabular figures with units; estimates carry the visible `Estimate` tag and settled values never do.
- Reduced motion: the wear bar snaps with a 150 ms highlight and the fit chip swaps without a pulse.
- The force confirmation is a labelled dialog whose estimate is read as text, so a screen reader hears the same warning as a sighted player.

## Player mental model and learnability

- **Prerequisites:** wet soil is weak, heavy machines sink, and working wet ground damages both soil and equipment; frozen ground is not automatically good for tillage.
- **Likely misconception:** "A big machine can always get through" and "no warning means the field is fine" - the fit strip states a workable verdict explicitly instead of relying on the absence of a warning.
- **First success:** postponing one job, watching the machine's condition hold and the field stay unrutted, then running it when the fit flips.
- **Teaching order:** field fit -> what blocks a job -> the cost preview -> the receipt -> the queue and the next window.
- **Safe practice:** a practice field that dries in a day, with the preview and a fleet that takes no permanent damage.

## Usability risks

- **A stale reading is treated as current** - prevention: the age stamp and a `Re-check` verb; recovery: the receipt states the conditions the engine actually used.
- **Wear creeps up unnoticed** - prevention: the machine card shows the last job's contribution and the bar; recovery: the repair quote shows what remains.
- **A breakdown is blamed on bad luck** - prevention: the breakdown card names the wear and the mud; recovery: the dossier resume plan lists the orders the repair unblocks.
- **The next fit window is trusted as certain** - prevention: estimate styling and a weather band; recovery: the morning re-check is the settled answer.

## Emotional experience and pacing

- **Before:** eagerness to clear the queue, with a wet field in the way.
- **During:** the friction of waiting and the temptation to force it; the preview should make the gamble legible, not glamorous.
- **After:** the quiet satisfaction of a clean pass, or an honest wince at a rut and a repair bill.
- **Peak and ending:** the peak is the fit chip flipping and the queue moving without a breakdown; the ending is the season line comparing patience with forcing. Remove fiddly anger - every block explains itself.

## Juice and feedback moments

- **Field fit flips to workable** (level 2): the chip crossfades to `workable` and the waiting queue rows wake with one soft highlight; reduced motion: static swap; sound: one soft ground-release tone, opt-in.
- **Wear posts after a job** (level 1): the condition bar eases to the new value as the receipt line appears; reduced motion: final value; sound: none.
- **Machine breaks down** (level 2): the machine tile gets a `down` badge and the blocked order is named; reduced motion: static badge; sound: one low mechanical note, opt-in.

## Open questions

- How long will a player wait before patience feels like nothing to do, and should the queue offer something else during the wait?
- Should forcing a wet job be allowed at all, or only previewed and refused?
- How much wear must be visible before a breakdown feels earned rather than random?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The field card shows moisture, frozen state, fit verdict and reason, with the reading's age or an honest unavailable state.
- [ ] A blocked job names the block and the next step in the queue instead of silently waiting.
- [ ] The job preview shows estimated wear, fuel and stuck risk, labelled as estimates.
- [ ] The receipt shows settled wear and fuel for a muddy or frozen pass, and a breakdown card names the cause.
- [ ] The next fit window is labelled as an estimate wherever it appears.
- [ ] Wet and frozen states are legible on the map without colour.

## Core dependencies (out of scope)

- Soil moisture, frozen state, trafficability and its reason are engine-owned (`soil.ts`, `work-windows.ts`); the UI displays them and never recomputes the verdict.
- Machine wear, fuel burn and breakdown settlement are engine authority; the UI shows the receipt and never predicts a settled number as fact.
- Scheduler gating and work-window rules are engine behaviour; the UI explains each decision and never overrides it.
- Any value the engine does not publish keeps an honest unavailable state with a reason.

## Progress (2026-12-13)

- **Ledger:** Partially supported - status: open.
- **Partial plan:** `_rerun/partials/partial_plan_of_attack-02-weather-water-environment.md`.
- **Delivered since the report:** regime-aware 7-day weather strip; band gauge; field environment board; storage threshold honesty; weather recap. These are area-level wave highlights from the partial plan, not a per-report re-verdict.
- **Still open:**
  - The field card only speaks when the field is already blocked: no moisture number with a unit, no frozen flag, no "fit" verdict when workable, no reading age (`field-desk.tsx:172-182`).
  - Agronomy hints are capped at ten rows, so trafficability can be crowded out by rain, GDD and nutrient hints on a busy field (`field-desk.tsx:131,168-170`).
  - The farm map cannot show the wet patch the prompt's story is built on; tiles carry crop, stage and acres only (`view-model.ts:130-145`).
  - No Guided Farm queue exists, so "blocked by field fit" and "blocked by machine" are indistinguishable to the player (`office-dialog.tsx:53-189` has no queue tab).
  - The action dialog previews schema values, not the mud cost: no wear, no litres, no stuck band (`action-dialog.tsx:133-150`).
  - Machine wear is one condition percentage; the last job's contribution and the wear a muddy pass would add are not shown (`machine-plan.ts:52-62`; `observation.ts:902-977`).
  - Forcing a job is reachable only by typing `trafficOverride` into a Manual form; Guided Farm offers no guarded "force it anyway" decision (`field-work.ts:295`).
  - The next fit window has no representation at all, so patience has no date to hold on to.
  - No breakdown card follows a failure: the journal line is the only trace, and the machine resume plan is buried behind equipment selection (`machine-dossier.ts:512-544`).
- **Verification:** Wave audit 2026-12-13; no source spot-check in this pass.
