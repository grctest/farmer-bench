# Planting-window farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/28-planting-window-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - soil temperature, GDD progress, stand emergence and a replant flag already reach the Crop desk, and insurance policies and claims have a real home in the Finance desk, but there is no planting-window chart, no per-field final planting or insurance deadline, no crop comparison, no seed-consumption queue states, and no flowering view.

## What the prompt asks for

- Read the window per field: GDD remaining, soil temperature against the crop gate, predicted flowering, frost and rain, the optimum window, the final planting date and the insurance deadline.
- Plan per crop: compare planting slopes, calibrated soil-temperature gates, frost-tender overrides and remaining GDD.
- Execute cleanly: plant with real seed units, machine and operator, and make sure a queued order never consumes the same seed twice.
- Watch for damage (crusting, frost kill, population triggers) and decide on a replant with its cost and expected gain in view.
- Protect coverage: enroll before the sales-closing deadline, file planted acres, and claim prevented planting only with a policy, an active event and filed acreage.
- See heat at flowering: predicted and actual flowering through GDD, vernalization and photoperiod into grade and yield.
- Judge the year through yield, replant expense and coverage - not labels.
- A Planting desk with Window, Fields, Damage, Insurance and Season tabs plus the weather strip and suggestion cards.
- Warnings for soil below the gate, frost, the final planting date, the insurance deadline, crusting, low population and flowering heat.
- Both March-based run days and January-based insurance dates are always labelled.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Per-field window header (soil temp vs gate, GDD, final date, insurance deadline) | partial | partial | no | `crop-plan.ts:108-130` chips "Season GDD" and "Soil temp" (warning under 10 °C, a UI-side constant, not the crop gate); `crop-desk.tsx:970-1074` field conditions; no final planting date or insurance deadline |
| Window chart (date vs yield factor, optimum band) | no | no | no | No chart component in `crop-desk.tsx`; `season-journey.tsx:17-35` shows only the current calendar stamp |
| Compare crops table | partial | partial | no | Crop catalog and guide (`crop-desk.tsx:844-914`); no side-by-side slope, gate, frost tenderness or remaining GDD |
| Planting dialog (field, crop, seed units, machine, operator, day, establishment, insurance) | partial | yes | no | `crop-season-wizard.tsx:45-84` offers field + operation with a two-line plan (`season-plan.ts:31-60`); machine, operator, seed and intended day only appear in the generic action form |
| Queue with seed not consumed vs consumed | no | partial | no | `plan-tray.tsx` is a generic list; `plan.ts:3-16` has no seed state; no "queued, seed reserved" chip |
| Damage card with replant cost and expected gain | partial | partial | no | `field-stand-card.tsx:161-320` shows emerged plants/ac, crust loss, engine replant trigger and forecast band; the Replant button opens `plant` prefilled (`290-300`) with only "Costs a second planting pass" |
| Insurance panel (policy, deadline, filed acres, coverage, PP eligibility) | partial | partial | no | Finance desk policy rows and details (`finance-desk.tsx:247,345-388`); `enroll-insurance` action (`action-catalog.ts:922-927`); claim wizard (`finance-desk.tsx:515-521`, `insurance-claim-wizard.tsx:98`); `file_acreage_report` exists only as an engine tool (`disaster-aid.ts:35-58`) |
| Flowering panel (predicted, heat risk, actual) | no | no | no | No flowering field is read or rendered anywhere in `crop-plan.ts` or `crop-desk.tsx` |
| Season view: on-time vs late, replant cost, coverage, yield | partial | no | no | `season-recap.tsx:86-115` summarizes money settled vs estimated and score; no on-time/late split |
| March-based and January-based dates both labelled | no | no | no | No dual-date helper exists; `season-journey.tsx:35` prints one "month/day" stamp |
| Warnings before commitment | partial | partial | no | `crop-plan.ts:71-175` stress chips; stand forecast (`field-stand-card.tsx:89-146`); `suggestions.ts:102-333` has no planting-window or insurance-deadline card |
| Rejections in the journal with a plain code | partial | partial | no | `language.ts:3-30` has no planting, frost, seed or insurance code; fallback is underscored words (`32-38`) |
| AI cockpit timing view | no | no | partial | `AIScreen.tsx:98-101` log/timeline only |

Legend: yes = reachable and complete for the requirement; partial = reachable but missing state, preview or recovery; no = absent from that mode; n/a = the mode does not have that surface.

## Gaps

- The "window" itself does not exist: `crop-plan.ts:108-130` shows GDD as a percent and soil temperature against a hard-coded 10 °C, but no optimum band, final planting date, insurance deadline or window state (optimum/late/closed).
- `crop-desk.tsx:918-968` is a rotation calendar by crop group, not a planting-date chart; there is no yield-factor curve or today marker.
- `crop-season-wizard.tsx:45-84` never asks for seed units, machine, operator or intended day, and its plan (`season-plan.ts:31-60`) lists only field, acres, crop, stage, soil temp, soil water, GDD and operation.
- The plan tray (`plan-tray.tsx`) has no concept of reserved seed; the engine consumes seed on activation, so the queue's most important teaching moment is invisible.
- `field-stand-card.tsx:290-300` offers "Replant this field" but no cost, no expected gain and no side-by-side with waiting; the prompt's replant decision is reduced to a button.
- `file_acreage_report` has no Guided action entry (`action-catalog.ts` has enroll and claim but not file), so the "coverage cannot attach" lesson can only be met in Manual.
- There is no prevented-planting eligibility card and no coverage-void warning; `insurance-plan.ts:154-` builds claim lines from whatever policy fields exist, but nothing states "policy + active event + filed acreage".
- No flowering surface exists, so the heat-at-flowering lesson and its effect on grade and yield never reach the player.
- `glossary.ts:20-49` defines seedbed, stand, emergence and GDD, but not gate, crusting, prevented planting or APH, which the prompt teaches on first use.
- `AIScreen.tsx:98-101` has no timing view for work-order states or rejected calls.

## Proposed UX

- **Planting desk** (Office tab "Planting") with a Window header: one row per field showing crop, soil temperature against a named gate ("8 °C of 10 °C needed"), GDD remaining in days, days to the final planting date, insurance deadline, and a window chip (Optimum / Late / Closed) with icon and word.
- **Window chart:** a small curve of planting date against expected yield factor, today's marker, the shaded optimum band, and the final planting date as a hard vertical line; a text summary and a table toggle sit under it. Both date systems are printed: "day 92 (March-based) · Apr 2 · insurance day 152 (January-based)".
- **Compare table:** crops side by side on planting slope, soil-temperature gate, frost-tender flag and remaining GDD, with the currently selected crop row highlighted.
- **Planting dialog:** field, crop, seed units (with inventory available), machine, operator, intended day, expected establishment band, frost risk and insurance status; the confirm shows seed cost and the yield-factor estimate before opening the engine form.
- **Queue:** each order carries a state chip - Proposed, Queued (seed reserved, not consumed) - and an activation step that says "activate now: consumes 240 units of seed once"; a duplicate request for the same seed lot is refused in place.
- **Damage card:** population against the engine trigger, crusting, frost kill, and a replant panel with "Replant cost $48/ac · expected gain +7 bu/ac · net +$X" or a clear "wait" verdict; the action is a replant order, not a plain plant.
- **Insurance panel:** policy card (coverage, premium, deductible, deadline), filed acres by crop, coverage state, and a prevented-planting checklist with three rows - policy, active event, filed acreage - each with its own action.
- **Flowering panel:** predicted date, heat-risk band and the actual result once it passes, with the yield effect as a labelled estimate.
- **Season view:** planted on time vs late fields, replant spend, coverage paid, and yield - each as a settled or estimated row.
- **Empty state:** "No fields planted yet. The window chart shows which crop fits today." with a *Read the window* action.

## Data and server needs

- Publish per-field window facts in a typed `CropDeskView` (`protocol.ts` currently has only `fieldHistory`): crop gate °C, optimum window start/end, final planting date, insurance deadline, GDD remaining and predicted flowering day.
- Add the yield-factor curve points and the final-date cutoff so the chart is drawn from engine values, not a UI formula.
- Type the queue: work-order id, state, seed product, units reserved, units consumed, and the activation day.
- Project replant economics (cost, expected gain) from the engine's persisted stand values; `field-stand-card.tsx` already refuses to derive a replant call UI-side, which is the right pattern.
- Add `file_acreage_report` to the Guided action catalog and expose prevented-planting eligibility as structured fields (policy, event, filed acres).
- Publish both date bases from the engine (run day March-based, insurance day January-based) with their labels, instead of one session calendar.
- Add planting/frost/insurance codes to `language.ts`.

## Accessibility

- Keyboard path: map -> field -> Planting desk -> tab -> dialog -> confirm, with focus trapped and restored.
- No colour-only state: optimum, late, closed, frost and covered each carry an icon and a word.
- Units always: GDD, °C, plants/acre, acres, $/ac; dates always show both bases when relevant.
- The window chart has a text summary and a table toggle; the compare table is a real table with headers.
- Reduced motion removes marker and field-fill animation; values remain.
- 8th-grade copy; GDD, gate, crusting, prevented planting and APH get first-use glossary entries.

## Player mental model and learnability

- **Prerequisites:** seeds need warm soil; frost can kill seedlings; a season has a finite GDD budget; insurance has deadlines.
- **Likely misconception:** "Plant as early as possible, and late is fine as long as it is planted." The window chart must show both the yield slope and the coverage consequence.
- **First success:** planting a field inside the optimum band and watching the stand establish.
- **Teaching order:** read the window, compare crops, plant, watch damage, insure, read flowering heat.
- **Safe practice:** practice mode; the window chart is always visible and a replant is previewed with its cost.

## Usability risks

- **Seed goes into cold soil** - prevention: the gate is shown with the forecast before planting; recovery: the stand report explains poor emergence.
- **The final planting date is mistaken for a soft suggestion** - prevention: hard gates and warnings look different, and the coverage consequence is stated; recovery: the insurance status.
- **Replant advice is read from typed values instead of the stand** - prevention: the advice panel shows only persisted stand data and offers no planting-day or rainfall fields; recovery: a fresh field observation.
- **Trust risk - an indemnity estimate is read as paid** - prevention: estimate and settled values are visually distinct (`settlement-preview.ts:25-33`); recovery: the ledger receipt.

## Emotional experience and pacing

- **Before:** alert anticipation - the year is about to start.
- **During:** tension as the window narrows and the forecast moves.
- **After:** relief or weight, both honest.
- **Peak and ending:** the field planted at the right moment is the peak; a season with coverage intact is the ending. Remove the regret of an avoidable miss.

## Juice and feedback moments

- **Planting pass** (level 2): the field tile fills and the intended day stamps onto the field card; reduced motion: static tile; sound: an engine pass, opt-in.
- **Window narrows** (level 1): the day marker advances on the chart; reduced motion: static marker; sound: none.
- **Frost warning** (level 2): a calm amber card with the affected field and the action; reduced motion: static card; sound: one low note, opt-in.
- **Coverage attaches** (level 2): the policy chip locks with the filed acres; reduced motion: static chip; sound: one paper sound, opt-in.
- **Season summary** (level 3): on-time and late fields settle side by side; reduced motion: final table; sound: a warm chime, opt-in.

## Open questions

- Should the planting window be a hard gate or a warned soft gate?
- How early should the insurance deadline be taught relative to the first planting?
- Is the replant decision better as a card or as a side-by-side field comparison?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The window card shows soil temperature against the crop gate, GDD remaining, final planting date and insurance deadline.
- [ ] March-based run days and January-based insurance dates are both labelled.
- [ ] A queued planting order consumes no seed until it activates, and activation consumes it once.
- [ ] Replant advice is computed from the persisted stand, not from typed planting day or rainfall.
- [ ] Frost-tender crops show the frost gate before planting.
- [ ] Insurance enrollment and acreage filing show their deadlines and coverage state.
- [ ] Prevented planting requires a policy, an active event and filed acreage.
- [ ] Heat at flowering shows predicted and actual flowering and the yield effect.
- [ ] The season separates on-time and late fields with their costs.

## Core dependencies (out of scope)

- The planting yield slope, soil-temperature gates, crusting, replant triggers and flowering heat are engine models.
- Final planting dates and coverage voids are engine rules.
- GDD, vernalization and photoperiod development are engine authority.
- Insurance enrollment, acreage filing and prevented-planting settlement are engine and catalog truth.
- Replant advice must read persisted stand values; caller-supplied dates or rainfall are not evidence.

## Progress (2026-12-13)

- **Ledger:** Partially supported - open (`gameplay_ux_reports/LEDGER.json`).
- **Delivered since the report** (from `gameplay_ux_reports/_rerun/partials/partial_plan_of_attack-14-scenario-personas-enterprises.md`): flower stand/lot detail; field-card primitive; workspace tabs; ~75 code sentences.
- **Still open:**
  - The "window" itself does not exist: `crop-plan.ts:108-130` shows GDD as a percent and soil temperature against a hard-coded 10 °C, but no optimum band, final planting date, insurance deadline or window state (optimum/late/closed).
  - `crop-desk.tsx:918-968` is a rotation calendar by crop group, not a planting-date chart; there is no yield-factor curve or today marker.
  - `crop-season-wizard.tsx:45-84` never asks for seed units, machine, operator or intended day, and its plan (`season-plan.ts:31-60`) lists only field, acres, crop, stage, soil temp, soil water, GDD and operation.
  - The plan tray (`plan-tray.tsx`) has no concept of reserved seed; the engine consumes seed on activation, so the queue's most important teaching moment is invisible.
  - `field-stand-card.tsx:290-300` offers "Replant this field" but no cost, no expected gain and no side-by-side with waiting; the prompt's replant decision is reduced to a button.
  - `file_acreage_report` has no Guided action entry (`action-catalog.ts` has enroll and claim but not file), so the "coverage cannot attach" lesson can only be met in Manual.
  - There is no prevented-planting eligibility card and no coverage-void warning; `insurance-plan.ts:154-` builds claim lines from whatever policy fields exist, but nothing states "policy + active event + filed acreage".
  - No flowering surface exists, so the heat-at-flowering lesson and its effect on grade and yield never reach the player.
  - `glossary.ts:20-49` defines seedbed, stand, emergence and GDD, but not gate, crusting, prevented planting or APH, which the prompt teaches on first use.
  - `AIScreen.tsx:98-101` has no timing view for work-order states or rejected calls.
- **Verification:** wave audit only; this doc was not re-checked against source in this pass.
