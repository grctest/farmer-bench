# Mud trafficability and machine wear - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/environmental-prompts/47-mud-trafficability-machine-wear-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported. The field's answer is published and legible: the Field desk renders "not trafficable" / "trafficable" badges with the engine's `trafficabilityReason` (`src/_astro/src/components/game/field-desk.tsx:1179-1184`, `:1223-1231`, `:1296-1300`), the field stand card carries the same flag and reason (`src/_astro/src/components/game/field-stand-card.tsx:149-153`, `:355-364`), and the machine dossier explains both a non-trafficable field and frozen ground (`src/_astro/src/game/machine-dossier.ts:1262-1272`, `:1307-1319`). Work orders show a `pausedReason` and a resume window (`src/_astro/src/components/game/work-orders-desk.tsx:137-138`, `:414-428`). What is missing is the price of forcing it: there is no field-fit dialog with estimated wear, litres and stuck-risk band, no next-fit-window estimate, no job receipt with wear/fuel, and no season patience-vs-forcing summary.

## What the prompt asks for

- A field card trafficability block: moisture, frozen state, verdict, reason and the reading's age.
- A real block: saturated or frozen ground stops fieldwork, not just warns.
- Work windows that reflect field fitness, not only weather.
- A scheduler that refuses or reschedules blocked work with a visible reason.
- A job preview pricing estimated wear (%), litres, stuck-risk band and next fit window before Schedule.
- A receipt with wear added, fuel burned and time taken, or the block and its reason.
- A repair quote showing cost, downtime and the orders it unblocks.
- A queue with chips for ready, blocked by field fit, blocked by machine and waiting for a window.
- Pickers showing fit verdict and wear, never ids; a blocked field listed with its reason rather than silently absent.
- Map shading for wet/frozen ground with a text equivalent; reduced motion and 360 px layout.
- Failure copy for saturated, frozen, breakdown and no-dry-day cases; refusals kept visible.

## Current UX support

Legend: yes = dedicated player-facing surface; partial = reachable through a generic card or form; no = absent.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Field trafficability verdict | yes | partial | partial | "not trafficable"/"trafficable" badge on the field environment board (`field-desk.tsx:1223-1231`) |
| Reason in plain words | yes | partial | partial | `trafficabilityReason` rendered as destructive text (`field-desk.tsx:1296-1300`; `field-stand-card.tsx:355-364`) |
| Frozen state on the field | partial | partial | partial | Machine dossier says ground is frozen and tillage is avoided (`machine-dossier.ts:1307-1319`) |
| Reading age stamped | no | no | no | No timestamp or age on the trafficability badge (`field-desk.tsx:1223-1231`) |
| Blocked work actually held | partial | partial | partial | Work orders carry `pausedReason` and a resume window (`work-orders-desk.tsx:137-138`, `:414-428`) |
| Window reflects field fitness | partial | no | no | Season planner warns when `trafficable === false` (`season-plan.ts:100`, `:210-211`) |
| Job preview with wear/fuel/stuck risk | no | no | no | No job-fit preview block exists in the client |
| Next fit window as estimate | no | no | no | No next-fit projection surfaced |
| Job receipt with wear and fuel | no | partial | no | Generic receipt stage, no wear/fuel lines (`action-dialog.tsx:1043-1082`) |
| Machine wear readout | partial | partial | partial | Wear is a filter key and a dossier field, not a priced bar (`equipment-desk.tsx:59`, `:1404-1407`) |
| Repair quote with orders unblocked | partial | partial | no | Generic repair quote has parts/labour/days, no unblock list (`equipment-desk.tsx:761-776`) |
| Queue chips by block type | partial | no | no | Work orders show pause reason and window, not four typed chips (`work-orders-desk.tsx:414-428`) |
| Map shading with text equivalent | partial | partial | no | Water desk table gives trafficability as text with a reason title (`water-desk.tsx:1836-1842`, `:1889-1896`) |
| Empty state | no | no | no | No trafficability empty state found |

## Gaps

- **No reading age.** A verdict can be stale, but the card carries no timestamp or "checked N days ago" (`field-desk.tsx:1223-1231`).
- **No forced-job price.** The whole decision hinge — wear %, litres and stuck-risk band — has no surface; the generic action dialog cannot show it (`action-dialog.tsx:115`, `:476-506`).
- **No next fit window.** The prompt's central patience choice depends on an estimated next dry window that is not published to the UI.
- **No job receipt.** Wear added and fuel burned for a muddy pass are not line items on any receipt (`action-dialog.tsx:1043-1082`).
- **Wear is a filter, not a story.** Wear appears in a regex and a details heading, with no bar, last-job contribution or threshold warning (`equipment-desk.tsx:59`, `:1404-1407`).
- **Queue typing is thin.** Work orders show a pause reason and resume window, not ready / blocked-by-field / blocked-by-machine / waiting-for-window chips (`work-orders-desk.tsx:137-138`, `:414-428`).
- **Raw ids leak.** The irrigation wizard says "`${field.id} is not trafficable`" and field rows print ids (`irrigation-pass-wizard.tsx:256-257`; `field-desk.tsx:1219`).
- **No season comparison.** Nothing compares a patient season with a forced one.
- **Frozen nuance is buried.** The dossier mentions frozen ground in a warning list, not on the field card where the player schedules (`machine-dossier.ts:1307-1319`).

## Proposed UX

- **Trafficability card on the Field desk.** Keep the badge and reason; add moisture with unit, a frozen flag, and a "checked N days ago" stamp with a one-action re-check. Show "not published" rather than a fabricated fit verdict (`game-ui.tsx:213`).
- **Field-fit dialog through the action dialog.** Reuse the **action dialog** as the job preview: field and machine pickers showing fit verdict and wear beside each option (names, not ids), a Review block with estimated wear (%), litres, stuck-risk band and next fit window, each tagged estimate. A blocked field is a disabled option with the reason on the button, reachable but announcing why (`action-dialog.tsx:115`, `:476-506`).
- **Job receipt stage.** Keep wear after, fuel burned, time taken and the job result in the same dialog, with a link to the breakdown card when one posts (`action-dialog.tsx:1043-1082`).
- **Queue chips.** Extend the **plan queue / work orders desk** with four typed chips and a next-window line, so a blocked order stays visible and resumes when the field turns fit (`work-orders-desk.tsx:414-428`).
- **Machine card.** Turn wear into a labelled bar with a numeric readout and the last job's contribution; repair quotes list the orders unblocked (`equipment-desk.tsx:761-776`).
- **Map + list.** Add wet/frozen shading on the farm board with a matching text summary beside it; the Water desk table is already a partial example (`water-desk.tsx:1889-1896`; `farm-board.tsx:476-581`).
- **Season summary.** Add a patience-vs-forcing block to the season recap using only published wear, delays and repairs.
- **Empty state.** "Every field is fit and every machine is ready. Push the queue while the ground is good."
- **Reused building blocks:** the **action dialog** is the field-fit preview and receipt (`action-dialog.tsx:115`, `:1043-1082`); the **schema-driven form** bounds wear, litres and day fields with units (`schema-form.tsx:441-455`); **entity pickers** keep blocked fields and machines visible with a reason (`entity-options.ts:124-125`, `:127-136`); the **plan queue / work orders desk** types the block and holds the order (`work-orders-desk.tsx:137-138`, `:414-428`); the **farm map** pairs shading with a text list (`farm-board.tsx:476-581`); the **journal/inbox** carries the breakdown; the **AI cockpit** needs a field-ops domain to group the scheduler decision (`decision-trace.ts:94-103`).

## Data and server needs

- A trafficability reading with moisture, frozen flag, verdict, reason and timestamp; currently the reason is published without an age (`field-desk.tsx:1179-1184`).
- A job preview projecting wear %, litres, stuck-risk band and next fit window as estimates.
- A job receipt with wear added, fuel burned and time taken, plus a breakdown cause.
- Repair quotes with an unblocked-orders list.
- A four-state queue classification and a next-fit-window projection.
- Redaction/privacy: operator identities stay behind the crew panel; show field name, acres and wear, not raw ids (`irrigation-pass-wizard.tsx:256-257`).

## Accessibility

- Keyboard path: field card → machine card → job preview → confirm, with focus restored after the dialog; shared dialog traps focus and Escape returns to the order (`action-dialog.tsx:264-285`).
- Wet, frozen and fit are icon + text + pattern, never colour alone; map has a list equivalent.
- Moisture, wear, fuel and time carry units and tabular figures; estimates tagged by text and style (`game-ui.tsx:233`).
- Reduced motion: wear bar snaps to its new value with a short highlight.
- Plain copy for trafficability, wear and stuck risk on first use; a blocked confirm is reachable and announces its reason.
- At 360 px the trafficability card and preview stack with no horizontal overflow, axe serious/critical clean.

## Player mental model and learnability

- **Prerequisites:** wet soil is weak, heavy machines sink and working wet ground damages soil and equipment.
- **Likely misconception:** "A big machine can always get through." The preview shows wear and stuck risk; frozen ground is not automatically good either.
- **First success:** postponing one job and seeing the machine stay healthy and the field stay clean.
- **Teaching order:** field fit → work window → scheduling → wear and fuel → consequence.
- **Safe practice:** a practice field that dries in a day, with the preview and no permanent fleet damage.

## Usability risks

- **Stale reading treated as current** - prevention: stamp the reading age and offer re-check; recovery: receipt names conditions used.
- **Wear creeps up unnoticed** - prevention: bar and last-job contribution; recovery: repair quote shows what is left.
- **Breakdown blamed on luck** - prevention: receipt names wear and mud; recovery: history tab shows the pattern.
- **Next fit window trusted as certain** - prevention: estimate styling and a weather band; recovery: morning check is the settled answer.
- **No wear reading read as pristine** - prevention: "wear unavailable" and stuck risk degrades to unknown; recovery: machine check order fills it.
- **Trust risk: fit verdict looks absolute** - prevention: show its basis and age; recovery: the receipt states the conditions actually used.
- **Blocked option disabled with no reason** - prevention: "blocked by field fit - next window day N" on the button; recovery: order stays in the queue and resumes.

## Emotional experience and pacing

- **Before:** eagerness to clear the queue.
- **During:** the friction of waiting and the temptation to force it.
- **After:** satisfaction after a clean job, or a wince at a rut and a repair bill.
- **Peak and ending:** the field turning fit and the queue moving without a breakdown; the fleet's condition at season close. Remove fiddly anger — a block always explains itself.

## Juice and feedback moments

- **Field fit flips to workable** (level 2): card turns to fit and queue chips wake; reduced motion: static change; sound: one soft ground-release tone, opt-in.
- **Wear posts after a job** (level 1): machine bar ticks to the new value with the receipt line; reduced motion: final value; sound: none.
- **A machine breaks down** (level 2): tile gets a down badge and the blocked order is named; reduced motion: static badge; sound: one low mechanical note, opt-in.

## Open questions

- How long is a player willing to wait before patience feels like nothing to do?
- Should forcing a wet job be allowed at all, or only previewed and refused?
- How much wear should be visible before it becomes a breakdown?

## Acceptance criteria

- [ ] A student can complete the core task without JSON, raw ids or tool names.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Trafficability shows moisture, frozen state and a reason with the reading's age.
- [ ] A blocked job names the block and next step instead of silently waiting.
- [ ] Job receipt shows wear and fuel for muddy or frozen work.
- [ ] Work window closes when the field is unfit.
- [ ] Next fit window is labelled as an estimate.
- [ ] Preview shows wear, fuel and stuck risk before commitment and the receipt reports them after.
- [ ] Moisture, wear and fuel are unit-labelled; an unknown value is "unavailable", never zero.
- [ ] A blocked field or machine is a disabled option with a visible reason.
- [ ] Trafficability card and preview have no horizontal overflow at 360 px and are axe serious/critical clean.
- [ ] A test names the behaviour: a saturated field blocks scheduling with its reason and a forced job posts wear and fuel.

## Core dependencies (out of scope)

- Soil moisture, frozen state, trafficability and the reason are engine-owned; the UI never recomputes the verdict.
- Machine wear, fuel burn and breakdown settlement are engine authority; the UI shows the receipt.
- Scheduler gating and work-window rules are engine behaviour; the UI explains each decision and never overrides it.
- Publishing a reading age, a job preview and a next-fit estimate is engine/observation work.
- Any value the engine does not publish keeps an honest unavailable state with a reason.
