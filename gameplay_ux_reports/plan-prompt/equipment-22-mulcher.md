# Mulcher - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/equipment-22-mulcher.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - the cover-mix row in the crop desk already shows biomass, a service credit and a termination window, and `Terminate a crop` is a first-class action, but there is no mulch verb in the action catalog, no N-credit or residue preview, no order tip, no next-crop bonus card and no termination log.

## What the prompt asks for

- Make cover termination a decision: when to terminate, biomass N on the table, residue left behind.
- Teach the order effect: mulch before tillage earns the establishment leg; mulch after the window does not.
- Keep `mulch` (residue management) and `terminate_cover` (ending the cover) distinct verbs with distinct results.
- Keep mulcher wear, service, breakdown, repair, calibration and lay-up on one asset page.
- Be honest about calibration: show it only if the engine consumes it.
- Make every termination traceable to nitrogen, residue and the next crop.
- Provide a Cover Termination Planner, a cover panel, an order tip, a next-crop benefit card and a termination log.
- Support a cover plan queued in order ("terminate 3 days before planting, then till") and show the AI's timing choice, N booked and downstream effect.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Cover stand, biomass, termination window visible | partial | partial | no | `CoverMixRow` shows stage, `forageKgHa` biomass, service credit and "Terminate between day 60 and 151" (`field-pass-planner.tsx:173-199`); the window comes from a fixed spring range (`observe-views.ts:2856-2860`) |
| Distinct `mulch` and `terminate_cover` verbs | partial | partial | partial | `Terminate a crop` maps to `terminate_crop` (`action-catalog.ts:144-152`); no mulch action exists; `start_work_order` exposes `operation` as a free text field (`scheduler.ts:340-360`) though the engine accepts both (`work-orders.ts:70-100`) |
| Biomass N and residue preview before commit | no | no | no | The cover row publishes only `serviceCreditCents` (`field-ops-plan.ts:190-217`); residue is in the field view (`observe-views.ts:2834-2836`) but not on the cover row; N credit is computed at completion (`crop-operations.ts:1395-1399`, `1436-1500`) |
| Order tip and establishment-bonus preview | no | no | no | The +2.5% leg lives in harvest settlement (`crop-completion.ts:964-995`); the only carry signal is a journal alert after the fact (`observe-alerts.ts:1126-1145`) |
| Mulcher asset page (condition, hours, service, calibration, attachment) | partial | partial | partial | Generic machine dossier and calibration table (`equipment-desk.tsx:758-1261`, `979-1039`); the mulcher has a real calibration routine (`machinery-logistics.ts:120`) |
| Termination log and next-crop outcome | no | no | no | Records is a generic id index (`records-dialog.tsx:38-60`); no cover history anywhere |
| Immature-cover / wrong-order warnings | no | no | no | Termination eligibility is an engine gate (`registry-work-orders.ts:201-230`); the UI never explains it beforehand |
| Trafficability warning in the planner | no | partial | no | Field conditions show only for a machine with a linked field (`equipment-desk.tsx:866-899`); no cover planner check |

Legend: yes = a dedicated player-facing surface; partial = reachable through a generic form, list or log; no = absent.

## Gaps

- **The mulch verb is unreachable as a chore.** The engine schedules `mulch` (`work-orders.ts:81`) and the mulcher carries both capabilities (`equipment.json:596`), yet the action catalog has no mulch entry, so Guided Farm cannot offer it and Manual users must type `mulch` into a free-text `operation` field (`scheduler.ts:340-360`).
- **The cover card is a credit line, not a decision surface.** It shows dollars of service credit but not the nitrogen credit, residue cover or a maturity recommendation (`field-pass-planner.tsx:173-199`).
- **The order effect is invisible until it is lost.** Nothing shows the +2.5% establishment leg before mulching; the residue-carry alert (`observe-alerts.ts:1126-1145`) appears only after the season and reads as a notice, not a plan.
- **No after-state.** Terminating does not surface the N credit in the nutrient panel or the residue rise; those live in engine state (`crop-operations.ts:1436-1500`).
- **`Terminate a crop` hides the cover story.** The label and description ("End a stand early", `action-dialog` via `action-catalog.ts:149-151`) do not say cover, do not distinguish mulch from terminate and do not preview biomass N.
- **Calibration is a stamp table, not a status.** The calibration board lists kinds and dates (`equipment-desk.tsx:979-1039`) with no "this calibration is live / read-only" label, even though the mulcher routine clears a resume-incorporation debit (`machinery-logistics.ts:120`).
- **No history.** A student cannot inspect last year's termination and its next-crop outcome.

## Proposed UX

- **Cover card** on the field (inside the crop desk, above the pass planner): `Cover: 82% biomass · ~34 kg N/ha est. · terminate before planting`, with a stage chip (`building` / `ready` / `late`) and two buttons: `Terminate cover` and `Mulch residue`.
- **Cover Termination Planner** dialog: a field picker with cover species; an operation segmented control with icons and one-line consequences (`End cover - banks N and residue` vs `Mulch only - chops residue, cover continues`); a depth input only if the engine exposes one; then a preview block with labelled estimates - `Biomass N credit est.`, `Residue cover est.`, `Establishment leg +2.5%` (or an amber `No establishment bonus - residue after tillage`), `Fuel`, `Hours`, `Cost`, and a trafficability warning.
- **Order tip** under the preview: "Mulch before tillage earns +2.5% establishment. Mulch after tillage and the leg is missed." with a `Check plan order` shortcut that opens the plan tray.
- **Wait option**: when the stage is `building`, the primary action becomes `Wait - biomass still rising`, with the low-N estimate shown if the player terminates anyway.
- **Next-crop benefit card** after completion: `Cover ended: +N kg N, residue 1.8 t/ha - plant to see the establishment leg`.
- **Mulcher asset page**: keep the dossier, but add three chips at the top - working width `4.6 m`, capacity `8 ac/h`, attached tractor - and render calibration as either `Live - affects incorporation` or `Read-only status`.
- **Records tab**: a termination log per field with date, operation (`mulch` or `terminate_cover`), biomass, N credit, residue and the following crop's outcome.
- **Primary flow:** cover card -> planner -> operation choice -> preview with N/residue/order -> confirm -> field nutrient and residue update -> next-crop card -> log entry.
- **AI cockpit:** group the transcript's termination calls by field and show the model's operation choice, timing day, N booked, residue and whether the establishment leg was captured (`decision-trace-panel.tsx:190-200`, `320-340`).

## Data and server needs

- Publish a pre-commit cover-termination estimate (biomass N, residue, establishment-leg eligibility) on the field observation, not only the post-settlement values (`observe-views.ts:2846-2860`; `crop-operations.ts:1436-1500`).
- Derive `terminationWindow` from stand stage rather than the fixed spring `startDay: 60, endDay: 151` (`observe-views.ts:2857-2860`), or label it as a season-relative window.
- Replace `nextTool: 'terminate_crop'` with a typed choice that includes the mulch alternative (`observe-views.ts:2850`; `field-ops-plan.ts:209-211`).
- Add a typed `operation` enum to the `start_work_order` schema so the UI can render mulch/terminate as options instead of free text (`scheduler.ts:340-360`).
- Expose the mulch carry state (`timing-curves.ts:1186-1225`) as a field view field in addition to the alert (`observe-alerts.ts:1126-1145`).
- Extend `EquipmentDeskView`/`MachineView` with installed factory options and calibration consumer status (`protocol.ts:988-996`, `1017-1063`), since `MachineView` currently has no option field.
- Surface the termination ledger entry (day, field, operation, N and residue) as a typed record for the log.

## Accessibility

- The operation segmented control is a radio group reachable by arrow keys, with the preview announced before the primary button.
- N and residue render as numbers plus a text-scale bar (`~34 kg N/ha`, not color alone); the meter in `field-pass-planner.tsx:36-48` is already a native `<meter>` with `aria-valuetext`.
- Reduced motion removes the residue-rise animation; the numbers still update.
- Units are always shown: ac, ac/h, kg N/ha, %, h, L, hp, m; money with separators.
- The cover card carries a one-sentence screen-reader summary ("Cover mix, 82% biomass, ready to terminate, about 34 kg N per hectare").

## Player mental model and learnability

- **Prerequisites:** a cover mix is growing and the student knows it must end before the cash crop.
- **Likely misconception:** mulch and terminate are the same act, or the order with tillage does not matter. `mulch` chops residue while the cover lives; `terminate_cover` ends it; only mulch before till earns the establishment leg.
- **First success:** terminate a mature cover with the guided timing and watch the N credit and residue land on the field.
- **Teaching order:** cover maturity, the two operations, the N/residue preview, the order with tillage, then calibration honesty.
- **Safe practice:** an immature cover warns and offers to wait; a rejected job never double-terminates or double-charges (engine ids are per field and year).

## Usability risks

- **Mulching after tillage and losing the leg** - prevention: the order tip and the amber preview line "No establishment bonus - residue came too late"; recovery: `Check plan order` reorders the plan steps.
- **Terminating an immature cover** - prevention: `Biomass still building - terminating now gives little N` with a wait option; recovery: the low-N estimate is shown if the player accepts.
- **Attributing N to the wrong operation** - prevention: the planner names which operation ran and the log records it; recovery: the termination log distinguishes `mulch` from `terminate_cover`.
- **Trusting calibration (trust)** - prevention: the asset page labels calibration `Live` or `Read-only`; recovery: the note explains the debit it clears.

## Emotional experience and pacing

- **Before:** a timing judgment - is the cover ready, and is the order right?
- **During:** decisive mechanical work, one short decision with a clear consequence.
- **After:** the quiet pleasure of free fertility when the N credit posts.
- **Peak and ending:** the N credit landing in the nutrient panel is the peak; the next planting card showing the establishment leg is the ending. Remove the silent loss of a mistimed termination.

## Juice and feedback moments

- **Termination pass** (level 2): the cover stand collapses on the field map and the residue meter rises; reduced motion: instant state change; sound: chopper hum, opt-in.
- **N credit posts** (level 2): the nutrient panel counts up the credit and lands on the settled value; reduced motion: final value; sound: none.
- **Order warning** (level 1): the amber note slides in with the bonus at stake; reduced motion: same; sound: none.
- **Establishment leg shown** (level 1): the next planting card displays `+2.5%` with a small leaf icon; reduced motion: same; sound: none.

## Open questions

- Do students naturally mulch before tillage, or does the plan queue need to enforce the order?
- How much N does a cover actually return in the simulation, and is it worth the timing fuss?
- Should the two operations be merged for beginners and split later?

## Acceptance criteria

- [ ] A student can terminate a cover crop and see the N and residue result without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] `mulch` and `terminate_cover` are presented as distinct actions with distinct results.
- [ ] The establishment leg is previewed when mulch precedes tillage and explained when it is missed.
- [ ] Terminating an immature cover warns about low N and offers to wait.
- [ ] Fuel, hours, condition and cash change exactly once.
- [ ] Calibration is labeled live or read-only according to its engine consumer.
- [ ] The termination log persists and is inspectable.
- [ ] Retrying a rejected job does not double-charge or double-terminate.

## Core dependencies (out of scope)

- The biomass-N, residue, establishment-bonus and yield math, fuel burn and cover growth are engine-owned.
- Working width, tractor requirement and operations come from the catalog.
- Whether the mulcher calibration debit has a settlement consumer is engine-dependent; if not, the page must show calibration as read-only status.
- Repair quotes, downtime and auction economics are engine numbers.

## Progress (2026-12-13)

- **Ledger:** Partially supported · open (`LEDGER.json`).
- **Delivered since the report** (relevant wave highlights, `_rerun/partials/partial_plan_of_attack-08-equipment-fleet.md`):
  - machine identity page
  - calibration state
- **Still open** (this report's own Gaps):
  - **The mulch verb is unreachable as a chore.** The engine schedules `mulch` (`work-orders.ts:81`) and the mulcher carries both capabilities (`equipment.json:596`), yet the action catalog has no mulch entry, so Guided Farm cannot offer it and Manual users must type `mulch` into a free-text `operation` field (`scheduler.ts:340-360`). - still open
  - **The cover card is a credit line, not a decision surface.** It shows dollars of service credit but not the nitrogen credit, residue cover or a maturity recommendation (`field-pass-planner.tsx:173-199`). - still open
  - **The order effect is invisible until it is lost.** Nothing shows the +2.5% establishment leg before mulching; the residue-carry alert (`observe-alerts.ts:1126-1145`) appears only after the season and reads as a notice, not a plan. - still open
  - **No after-state.** Terminating does not surface the N credit in the nutrient panel or the residue rise; those live in engine state (`crop-operations.ts:1436-1500`). - still open
  - **`Terminate a crop` hides the cover story.** The label and description ("End a stand early", `action-dialog` via `action-catalog.ts:149-151`) do not say cover, do not distinguish mulch from terminate and do not preview biomass N. - still open
  - **Calibration is a stamp table, not a status.** The calibration board lists kinds and dates (`equipment-desk.tsx:979-1039`) with no "this calibration is live / read-only" label, even though the mulcher routine clears a resume-incorporation debit (`machinery-logistics.ts:120`). - _likely addressed - verify_ (wave: "calibration state")
  - **No history.** A student cannot inspect last year's termination and its next-crop outcome. - still open
- **Verification:** 2026-12-13 wave audit; not spot-checked in source.
