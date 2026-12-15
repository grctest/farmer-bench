# Planting-window farmer - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/scenario-prompts/28-planting-window-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - planting already carries honest context (a soil-temperature gate, catalog planting and optimum windows, the engine's stand and replant verdict, an insurance claim wizard and acreage filing), but there is no Planting desk or window chart, the insurance deadline is explicitly "not published to this view", a queued order's seed state and a replant verb are missing, and no frost gate protects grain planting.

## What the prompt asks for

- A Planting desk with Window, Fields, Damage, Insurance and Season tabs, the weather strip, a field planting window and suggestion cards.
- A per-field header: crop, soil temperature against the crop gate, GDD remaining, days to the final planting date, insurance deadline and a window state (optimum, late, closed).
- A window chart of planting date against expected yield factor, with today's marker, the optimum band and the final planting date.
- A crop comparison on planting slope, gate, frost tenderness and remaining GDD.
- A planting dialog with field, crop, seed units, machine, operator, intended day, expected establishment and insurance status.
- A queue that shows proposed, queued and active orders, and whether seed is consumed.
- A damage card with population, crusting, frost kill and a replant recommendation carrying cost and expected gain.
- An insurance panel with policy, deadline, filed acres, coverage state and prevented-planting eligibility.
- A flowering panel with the predicted date, heat risk and actual result.
- A season view separating on-time and late fields with their costs, and a margin lesson from yield, replant expense and coverage.
- Warnings for soil below the gate, frost, the final planting date, the insurance deadline, crusting, population and heat at flowering.
- Both March-based run days and January-based insurance dates labelled.
- Full keyboard path, non-colour states, units, chart text alternatives, reduced motion, 8th-grade copy, 360 px and axe-clean dialogs.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Planting desk with five tabs | no | n/a | n/a | No such desk; planting context is the plant-plan preview `season-plan.ts:69-190`, the stand card `crop-desk.tsx:2048` and the insurance wizard in Finance `finance-desk.tsx:49` |
| Per-field header with gate, GDD, final date, insurance deadline, window state | partial | partial | no | Soil temp and 10 °C gate `season-plan.ts:82-90,134-150`; GDD `field-desk.tsx:217-233`; catalog windows `season-plan.ts:107-124`; insurance deadline "not published to this view" `season-plan.ts:130-133`; no final date or window state |
| Window chart (date vs yield factor, today, optimum band, final date) | no | no | no | No chart; only the optimum window as text `season-plan.ts:116-124` |
| Crop comparison table | no | no | no | "Varieties" says the ranked list returns with the plant form `season-plan.ts:150-154` |
| Planting dialog with intended day, establishment, insurance status | partial | partial | no | Plant fields `action-fields.ts:519-541`; plan lines `season-plan.ts:72-106`; no intended day, establishment or insurance status |
| Queue with proposed/queued/active and seed consumed or not | partial | partial | no | Work orders grouped by status `work-orders-desk.tsx:60-74`; queue order `77-90`; paused/overdue `13-58`; no seed-consumed state |
| Damage card: population, crusting, frost kill, replant advice with cost and gain | partial | partial | no | Stand card reads emerged plants/ac, target, crust loss and the engine replant verdict `field-stand-card.tsx:41-44,424-620`; no cost or expected gain |
| Insurance panel: policy, deadline, filed acres, coverage, prevented-planting eligibility | partial | partial | no | Claim wizard `insurance-claim-wizard.tsx:24-201`; plan and warnings `insurance-plan.ts:154-232`; enroll/file/claim entries `action-catalog.ts:1352-1362,1513-1518`; no eligibility card |
| Plant a field | yes | yes | no | Catalog `action-catalog.ts:155-160`; plan preview `season-plan.ts:69-190` |
| Activate a queued order | partial | partial | no | Work-order actions `work-orders-desk.tsx:226-498`; no dedicated activate verb in the wizard |
| Replant | no | partial | no | Stand card recommends it `field-stand-card.tsx:463-537`; terminate crop exists server-side `field-work.ts:580`; no frontend replant action |
| Enroll insurance / file acreage / claim prevented planting | partial | yes | no | Catalog entries `action-catalog.ts:1352-1362,1513-1518`; inputs `action-fields.ts:925-940`; no guided insurance step in the Planting flow |
| Frost-tender override and frost gate before planting | no | no | no | Only a weather-based frost suggestion that routes to spray `suggestions.ts:79-98`; the transplant nursery has frost fields `protocol.ts:2208-2230`, grain planting shows none |
| March-based and January-based dates both labelled | no | no | no | Windows print month names only `season-plan.ts:60-66,107-124` |
| Season view: on-time vs late, replant cost, coverage, yield | no | no | no | No such view; the season recap has no planting block `season-recap.ts:167-217` |
| Flowering panel: predicted, heat risk, actual | no | partial | no | GDD is shown `field-desk.tsx:217-233`; no flowering prediction or heat result panel |
| Warnings: below gate, frost, final date, insurance, crusting, population, flowering heat | partial | partial | no | Soil gate warning `season-plan.ts:212-220`; crust/population in the stand card; frost suggestion; none for final date, insurance or flowering |
| Empty state ("No fields planted yet...") | no | no | n/a | No such state |
| AI timing view with calls, order states and rejection codes | no | no | partial | Decision trace by domain with rejections `decision-trace-panel.tsx:163-238,273-294` |
| Keyboard, non-colour, units, chart alternatives, 360 px, axe | partial | partial | n/a | Native buttons, `aria-pressed` pickers `machine-care-wizard.tsx:109-113`; no window chart; shared reduced motion `global.css:216` |

Legend: yes = reachable and complete for the requirement; partial = reachable but missing state, preview or recovery; no = absent from that mode; n/a = the mode does not have that surface.

## Gaps

- No Planting desk. The window, the gate and the optimum live only as lines in the plant-plan preview (`season-plan.ts:107-160`), so they disappear the moment the dialog closes. The stand card sits in the Crop desk (`crop-desk.tsx:2048`) and insurance in Finance (`finance-desk.tsx:49`); the three are never one screen.
- The insurance deadline is knowingly absent: `season-plan.ts:130-133` prints "not published to this view" even though the engine carries `salesClosingDay` and `finalPlantingDay` (`insurance-engine.ts:210-215,335-344`, `calibrated-finance.ts:145-217`).
- No final planting date, no days-to-final-date, and no window state. The catalog window is text, and the gate is a flat 10 °C heuristic in the UI rather than the crop's own gate (`season-plan.ts:134-150`).
- No window chart and no compare table. A player cannot see the yield slope or weigh two crops side by side before opening the form.
- Seed state is invisible. The queue shows status groups (`work-orders-desk.tsx:60-90`) but not "seed not consumed" versus "consumed"; a proposed order looks the same as an active one.
- Damage advice stops at a verdict. `replantRecommended` is shown (`field-stand-card.tsx:463-537`) but there is no replant action and no cost/expected-gain preview; `terminate_crop` is server-only (`field-work.ts:580`).
- Insurance has a claim wizard but no planting-time panel: no policy deadline countdown before 14 days (`insurance-plan.ts:187-195`), no filed-acres state, no prevented-planting eligibility. The prevented-planting inputs are a policy, an event and acres (`action-fields.ts:932-936`).
- No frost gate for grain planting. The transplant nursery is the only place with `frostGated` and `frostRequiresOverride` (`protocol.ts:2208-2230`); a frost-tender grain crop gets only a generic weather suggestion.
- Both calendar bases are never shown together; the prompt's failure case (run day 92 March-based versus insurance day 152 January-based) has no UI answer.

## Proposed UX

- **Crop desk -> Planting tab (or a Planting desk on the map).** Header: per field - crop, soil temperature versus the crop gate, GDD remaining, days to the final planting date, insurance deadline, window chip (Optimum, Late, Closed).
- **Window tab:** one window chart per selected crop - planting day on x, expected yield factor on y, today's marker, the optimum band shaded, the final planting date as a hard line. A text summary and a table toggle sit under it. A "Compare crops" table lists slope, gate, frost tenderness and remaining GDD.
- **Plant dialog:** field picker with temperature and trafficability inline; crop picker with the gate and frost override; seed units bounded and defaulted from acres x population; machine and operator pickers with class and shift; intended day defaulted to today and never before the run day; expected establishment; insurance status with deadline. The confirm preview shows seed cost, day against the optimum band, frost risk and coverage.
- **Queue:** proposed, queued and active lanes. Each order shows seed "not consumed" until activation, then "consumed", and the seed inventory line reconciles.
- **Damage tab:** population, crust loss, frost kill and the engine replant verdict, with replant cost and expected gain side by side and a Replant verb; a failed attempt is non-destructive and says so.
- **Insurance tab:** policy, deadline countdown, filed acres, coverage state, prevented-planting eligibility with the three conditions as a checklist, and the three verbs (Enroll, File acreage, Claim).
- **Flowering panel:** predicted date, heat risk band and the actual result once it happens.
- **Season tab:** on-time versus late fields side by side with yield factor, replant cost, coverage and net; the lesson is a sentence, not a label.
- **Primary flow:** Planting desk -> field -> read the window -> compare crops -> Plant (preview -> receipt) -> Queue -> Damage -> Insurance -> Season.
- **Empty state:** "No fields planted yet. The window chart shows which crop fits today."

## Data and server needs

- Project the final planting date, the sales-closing date and days to each from the insurance engine (`insurance-engine.ts:210-215,265-344`); `season-plan.ts:130-133` already admits the gap.
- Publish the per-crop soil-temperature gate and frost-tender flag to the plant preview instead of the UI's fixed 10 °C.
- Add the planting yield slope and expected establishment as engine estimates, never UI math.
- Expose the queue order's seed-consumed state and the seed inventory line.
- Add a frontend replant/terminate entry (server tool exists, `field-work.ts:580`) with a cost and expected-gain preview.
- Publish insurance eligibility rows (policy, active event, filed acreage) so the claim card can check them before submit.
- Carry both day bases: the run day (March-based) and the insurance dates (January-based) with labels.
- Keep ids in a queue disclosure; no raw field, order or tool id on the desk.

## Accessibility

- Keyboard path: map -> field -> Planting desk -> tab -> dialog -> confirm, focus trapped and restored (`action-dialog.tsx:143`).
- Optimum, late, closed, frost and covered each carry an icon and a word, never colour alone.
- Units always with tabular figures: GDD, °C, plants/acre, acres, $/acre; both date bases labelled.
- The window chart has a text summary and a table toggle; the compare table has a caption.
- Reduced motion removes the marker and field-fill animations; the values remain (`global.css:216`).
- At 360 px the compare table becomes one crop card per row and the chart collapses to its summary; the dialog stacks each field with its unit chip and nothing overflows.
- Axe-clean with the planting dialog open; crop controls are named by crop, matching the visible table.

## Player mental model and learnability

- **Prerequisites:** seeds need warm soil; frost can kill seedlings; a season has a finite GDD budget; insurance has deadlines.
- **Likely misconception:** "Plant as early as possible, and late is fine as long as it is planted." The window chart must show both the yield slope and the coverage consequence.
- **First success:** planting a field inside the optimum band and watching the stand establish.
- **Teaching order:** read the window, compare crops, plant, watch damage, insure, read flowering heat.
- **Safe practice:** practice mode; the window chart is always visible; a replant is previewed with its cost.

## Usability risks

- **Seed goes into cold soil** - prevention: the crop gate with the forecast is shown before planting; recovery: the stand report explains poor emergence.
- **The final planting date is mistaken for a soft suggestion** - prevention: warnings and hard gates look different, and the coverage consequence is stated; recovery: the insurance status.
- **Replant advice is read from typed values instead of the stand** - prevention: the advice panel shows only persisted stand data and offers no planting-day or rainfall fields; recovery: a fresh field observation.
- **Trust risk: an indemnity estimate is read as paid** - prevention: estimate and settled values are visually distinct (`insurance-plan.ts:208-221`); recovery: the ledger receipt.
- **A queued order is mistaken for planted seed consumed** - prevention: the queue chip says "seed not consumed" until activation and flips on activation; recovery: the seed inventory line reconciles.
- **The forecast is read as the gate being met** - prevention: the gate compares today's soil temperature to the crop gate and labels the forecast as a projection; recovery: the planting preview states the risk of seed sitting in cold soil.

## Emotional experience and pacing

- **Before:** alert anticipation - the year is about to start.
- **During:** tension as the window narrows and the forecast moves.
- **After:** relief or weight, both honest.
- **Peak and ending:** the field planted at the right moment is the peak; a season with coverage intact is the ending. Remove the regret of an avoidable miss.

## Juice and feedback moments

- **Planting pass** (level 2): the field tile fills and the intended day stamps onto the field card; reduced motion: static tile; sound: an engine pass, opt-in.
- **Frost warning** (level 2): a calm amber card with the affected field and action; reduced motion: static card; sound: one low note, opt-in.
- **Coverage attaches** (level 2): the policy chip locks with the filed acres; reduced motion: static chip; sound: one paper sound, opt-in.
- **Season summary** (level 3): on-time and late fields settle side by side; reduced motion: final table; sound: a warm chime, opt-in.

## Open questions

- Should the planting window be a hard gate or a warned soft gate?
- How early should the insurance deadline be taught relative to the first planting?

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
- [ ] No raw field, order or tool id is shown on the Planting desk; ids live only in the queue disclosure.
- [ ] Seed units, intended day and policy fields are bounded, unit-labelled and defaulted where safe.
- [ ] The plant and insurance dialogs show the window and coverage state next to the choice, and end on an in-dialog receipt.
- [ ] The Planting desk is axe-clean, has no horizontal overflow at 360 px, and Escape returns focus to the field card.
- [ ] A test names the behaviour: a queued order consumes no seed until activation, and activation consumes it exactly once.

## Core dependencies (out of scope)

- The planting yield slope, soil-temperature gates, crusting, replant triggers and flowering heat are engine models.
- Final planting dates and coverage voids are engine rules.
- GDD, vernalization and photoperiod development are engine authority.
- Insurance enrollment, acreage filing and prevented-planting settlement are engine and catalog truth.
- Replant advice must read persisted stand values; caller-supplied dates or rainfall are not evidence.
