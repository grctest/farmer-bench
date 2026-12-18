# Planting-window farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/28-planting-window-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - the planning layer is honest and specific. `season-plan.ts` composes a per-field soil-temperature gauge against a 10 °C spring gate, planting and optimum windows, an explicit "Insurance deadline: not published to this view" state, rotation verdict and plant-back warnings (`src/_astro/src/game/season-plan.ts:108-223`), and `field-stand-card.tsx` renders emerged plants/acre, crust loss, a target-population comparison and the engine's replant verdict without deriving one in the UI (`src/_astro/src/components/game/field-stand-card.tsx:438-547`). Insurance policy deadlines are read with days remaining (`insurance-plan.ts:156-229`). Missing: there is no Planting desk with Window/Fields/Damage/Insurance/Season tabs, no window chart with yield slope and today marker outside perennials, no final-planting-date countdown, no March-vs-January dual date labels, and no prevented-planting eligibility surface tying policy + event + filed acreage.

## What the prompt asks for

- A Planting desk with Window, Fields, Damage, Insurance and Season tabs, the weather strip and the field card's planting window.
- Reading GDD, soil temperature, predicted flowering, frost/rain, optimum window, final planting date and insurance deadline.
- Comparing planting slopes, calibrated soil-temperature gates, frost-tender overrides and remaining GDD per crop.
- Planting with real seed units and a work order that never consumes the same seed twice on activation.
- Reading damage from the persisted stand - crusting, frost kill, population trigger - and deciding a replant with cost/expected gain.
- Insurance: enroll before sales closing, file planted acres, claim prevented planting only with a real policy, active event and filed acreage.
- Seeing heat at flowering through GDD/vernalization/photoperiod into grade and yield.
- Season recap separating on-time and late fields with costs, replant expense and coverage.
- In-dialog receipts for planting/replanting/insurance with repeat action.
- Accessibility: window chart text summary and table toggle, both date bases labelled, reduced motion, 8th-grade copy.

## Current UX support

Legend: yes = complete; partial = reachable but missing the timing frame, preview or recovery; no = absent; n/a = no such surface.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Planting desk with five tabs | no | n/a | partial | No Planting desk in `office-dialog.tsx:76-242`; the pieces live in Crop, Fields, Insurance and work orders. |
| Window card: soil temp vs gate, GDD, final date, insurance deadline | partial | yes | partial | Soil-temp gauge and windows (`season-plan.ts:108-194`), GDD fraction (`season-plan.ts:94-99`); insurance deadline explicitly unavailable (`:129-135`); no final date. |
| Compare crops: slope, gate, frost tenderness, remaining GDD | partial | yes | partial | `plantingWindows` reads catalog windows (`crop-plan.ts:641-646`); no comparison table. |
| Window chart with optimum band, today marker, yield slope | partial | n/a | n/a | `WorkWindowStrip` has band + today marker + text (`work-window-strip.tsx:15-70`) but is wired only to perennials (`perennial-desk.tsx:480`). |
| Plant with seed units, machine, operator; consume once | yes | yes | partial | `plant_field` action (`action-catalog.ts:163`), bounded seed units (`action-fields.ts:540-541`), activation is engine-side. |
| Damage/replant advice from persisted stand | yes | yes | partial | Stand card with emerged/target population, crust loss, engine verdict (`field-stand-card.tsx:465-539`). |
| Replant with cost and expected gain | partial | yes | partial | Replant is an engine action; no cost/gain preview surface on the stand card. |
| Insurance enrollment before sales-closing deadline | partial | yes | partial | `enroll_insurance` action (`action-catalog.ts:1365`); policy deadlines with days (`insurance-plan.ts:188-195`). |
| Acreage filing and prevented-planting eligibility | partial | yes | partial | `file_acreage_report` and `claim_prevented_planting` actions (`action-catalog.ts:1539`, `:1354-1358`); no eligibility card tying policy+event+acres. |
| Both date bases labelled (March/January) | no | partial | partial | No dual-label surface; run-day and insurance-day labels are not printed together anywhere in `src/_astro`. |
| Flowering heat: predicted and actual, grade/yield effect | no | partial | partial | GDD fraction exists (`season-plan.ts:94-99`); no flowering panel or heat-risk line. |
| Season recap: on-time vs late, replant, coverage | no | partial | partial | Season recap exists (`season-recap.ts`) but no timing split. |
| In-dialog receipt with repeat action | partial | yes | n/a | Shared receipt stage and "Do another" (`action-dialog.tsx:115`, `:1065-1137`). |
| Accessibility: chart text alternative, word states | partial | partial | n/a | Window strip has `aria-label` and text (`work-window-strip.tsx:46-68`); stand card states carry words. |

## Gaps

- **No Planting desk or window chart for planting.** The only band/today-marker component is used by perennials (`perennial-desk.tsx:480`), so the yield-slope lesson is unavailable to this persona.
- **No final planting date.** `season-plan.ts:129-135` honestly prints "not published to this view" for the insurance deadline; the final planting date is not projected at all.
- **No March-vs-January dual labels.** The prompt's concrete failure mode (run day 92 vs insurance day 152) has no surface.
- **No crop comparison table.** Catalog windows are read (`crop-plan.ts:641-646`) but not compared side by side.
- **No prevented-planting eligibility card.** Three actions exist but nothing composes "policy + active event + filed acreage" into a yes/no with reasons.
- **No flowering heat panel.** GDD progress is shown as a percentage, not as predicted/actual flowering with a yield effect.
- **Replant cost/gain not shown.** The stand card gives the engine verdict (`field-stand-card.tsx:537-539`) but not the decision economics.
- **Raw ids as labels.** Field ids and order ids print in `font-mono` (`field-stand-card.tsx:461`, `people-desk.tsx:784`).
- **Disabled reason hidden.** Plant buttons use `title={action.reason}` (`crop-desk.tsx:424-425`) - invisible on touch.
- **AI cockpit generic.** No timing/work-order-state/rejection view (`AIScreen.tsx:633-645`).

## Proposed UX

- **Planting workspace** in the Home tray (no new office desk needed): a Window tab with the per-field band/today-marker chart (reuse `WorkWindowStrip`, `work-window-strip.tsx:15-70`), a Fields tab reusing the field card's soil-temp/window lines (`season-plan.ts:108-194`), a Damage tab reusing the stand card (`field-stand-card.tsx:438-547`), an Insurance tab and a Season tab.
- **Window chart:** optimum band, final planting date, today marker and expected yield factor, with a text summary and table toggle; hard gates and soft warnings styled differently, each with the coverage consequence stated.
- **Compare table:** crops side by side on slope, gate, frost tenderness and remaining GDD, using only published catalog values; frost-tender overrides shown before planting.
- **Plant dialog:** seed units bounded from field acres and published population, intended day defaulting to today, machine/operator pickers, expected establishment and insurance status; receipt names work-order state and seed consumed on activation, with "Plant the next field" (`action-dialog.tsx:1129`).
- **Damage card:** keep the persisted-stand verdict; add replant cost and expected gain beside it, and state "advice from persisted stand - no planting-day or rainfall field" on the card.
- **Insurance panel:** policy with sales-closing deadline, filed acres, coverage state and prevented-planting eligibility shown as three required conditions (policy, active event, filed acreage) with a reason for each missing item.
- **Dual date labels:** everywhere a day appears in this workspace, print both March-based run day and January-based insurance date when relevant.
- **Season view:** on-time vs late fields, replant cost, coverage and yield in the existing season recap.
- **Empty state:** "No fields planted yet. The window chart shows which crop fits today."
- Progressive disclosure: header/chart always; compare/damage/insurance one layer; raw forms in More tools.

## Data and server needs

- Publish final planting date, sales-closing deadline and both date bases (run day + January day) as bounded fields; today's `season-plan.ts:129-135` "not published" state is honest but must become real data if the lesson is to land.
- Publish crop planting slope, calibrated soil-temperature gate, frost-tender status and remaining GDD per crop for the compare table.
- Publish yield factor by planting date with today's marker and optimum band (the window projection exists in catalog paths; expose it as a view).
- Publish work-order state with seed-consumed-on-activation flag so the queue can say "seed not consumed" until activation.
- Publish replant cost and expected gain from the persisted stand; never accept caller-supplied day/rainfall as evidence.
- Publish prevented-planting eligibility as three conditions with reasons; publish predicted/actual flowering day and heat effect.
- Keep RNG-seed redaction (`observation.ts:255-268`); field/order identity stays visible with context.
- Any unpublished value keeps an honest unavailable state (`season-plan.ts:129-135`, `field-stand-card.tsx:527`), never a guess.

## Accessibility

- Full keyboard path map → field → Planting workspace → tab → dialog → confirm, with focus trap and restore (`action-dialog.tsx:264-285`).
- No colour-only state: optimum, late, closed, frost and covered carry icon and word.
- Units always: GDD, °C, plants/acre, acres, $/ac; both date bases labelled.
- Window chart has a text summary and table toggle (`work-window-strip.tsx:46-68` is the model).
- Reduced motion removes chart-marker and field-fill animations; values remain.
- 8th-grade copy; add handbook entries for GDD, gate, crusting and prevented planting.
- 360 px: compare table becomes one crop card per row, chart collapses to its text summary, 44 px dialog controls, axe-clean, names match visible crop/field text.

## Player mental model and learnability

- **Prerequisites:** seeds need warm soil, frost can kill seedlings, a season has finite GDD, insurance has deadlines.
- **Likely misconception:** plant as early as possible and late is fine as long as it is planted. The chart must show both yield slope and coverage consequence.
- **First success:** planting a field inside the optimum band and watching the stand establish.
- **Teaching order:** read window → compare crops → plant → watch damage → insure → read flowering heat.
- **Safe practice:** practice mode; window chart always visible; replant previewed with cost.

## Usability risks

- **Seed into cold soil** - prevention: gate shown with forecast before planting (`season-plan.ts:213-222`); recovery: stand report explains poor emergence.
- **Final date mistaken for a soft suggestion** - prevention: warnings and hard gates look different, coverage consequence stated; recovery: insurance status.
- **Replant advice from typed values** - prevention: stand card reads only persisted stand (`field-stand-card.tsx:299-301`); recovery: fresh field observation.
- **Trust risk - indemnity estimate read as paid** - prevention: estimate/settled visually distinct; recovery: ledger receipt.
- **Queued order mistaken for planted seed** - prevention: queue chip says "seed not consumed" until activation; recovery: seed inventory line reconciles.
- **Disabled plant with invisible reason** - prevention: button says "soil 8°C, gate 10°C" on its face, not only in `title` (`crop-desk.tsx:424-425`); recovery: planting preview states risk.

## Emotional experience and pacing

- **Before:** alert anticipation - the year is about to start.
- **During:** tension as the window narrows and the forecast moves.
- **After:** relief or weight, both honest.
- **Peak and ending:** field planted at the right moment; ending is a season with coverage intact. Remove the regret of an avoidable miss.

## Juice and feedback moments

- **Planting pass** (level 2): field tile fills and intended day stamps onto card; reduced motion: static; sound: engine pass, opt-in.
- **Window narrows** (level 1): day marker advances on chart; reduced motion: static marker; sound: none.
- **Frost warning** (level 2): calm amber card with field and action; reduced motion: static card; sound: one low note, opt-in.
- **Coverage attaches** (level 2): policy chip locks with filed acres; reduced motion: static chip; sound: one paper sound, opt-in.
- **Season summary** (level 3): on-time and late fields settle side by side; reduced motion: final table; sound: warm chime, opt-in.

## Open questions

- Should the planting window be a hard gate or a warned soft gate? The current build warns in `season-plan.ts:213-222` but never blocks in UI.
- How early should the insurance deadline be taught relative to first planting, given it is currently "not published to this view"?
- Is the replant decision better as a card or as a side-by-side field comparison? The stand card is one field at a time today.

## Acceptance criteria

- [ ] No JSON/tool names or raw field/order ids on player surfaces; ids only in the queue disclosure.
- [ ] Expensive/irreversible actions have preview and confirmation (`action-dialog.tsx:115`, `:476-506`).
- [ ] Results visible in journal/inbox and inspectable via Records.
- [ ] Window card shows soil temp vs gate, GDD remaining, final date and insurance deadline.
- [ ] Both March-based run days and January-based insurance dates labelled.
- [ ] Queued order consumes no seed until activation, and activation consumes once (engine authority, UI shows state).
- [ ] Replant advice computed from persisted stand, not typed day/rainfall (`field-stand-card.tsx:299-301`).
- [ ] Frost-tender crops show the frost gate before planting.
- [ ] Enrollment and acreage filing show deadlines and coverage state (`insurance-plan.ts:188-195`).
- [ ] Prevented planting requires policy, active event and filed acreage.
- [ ] Flowering shows predicted and actual with yield effect.
- [ ] Seed units, intended day and policy fields bounded, unit-labelled and defaulted.
- [ ] Plant/insurance dialogs show window and coverage state beside the choice, ending in a receipt with repeat.
- [ ] Planting workspace axe-clean, 360 px no overflow, Escape returns focus to field card.
- [ ] A test names the behaviour: a queued order consumes no seed until activation.

## Core dependencies (out of scope)

- Planting yield slope, soil-temperature gates, crusting, replant triggers, flowering heat, final planting dates, coverage voids, GDD/vernalization/photoperiod development, insurance enrollment/filing/prevented-planting settlement and replant advice from persisted stand are engine, catalog and scoring authority (`src/farmbench/...`). The UI shows published windows, stand verdicts and receipts.
- Publishing final dates, both date bases and crop slopes is a server projection need (`protocol.ts:2735-2839`), listed above; it does not change engine rules.
