# Planting-window farmer - gameplay UX prompt

> Adapted from `prompts/scenario-prompts/28-planting-window-farmer.md`. Focus: the Guided Farm experience of a planting-timing specialist over a full season.

## Player fantasy

You farm the calendar. The seed is ready; the question is *when* - soil warm enough, frost past, enough GDD left for the crop to finish, and the insurance date still open. You want to feel the tension of a narrowing window and the satisfaction of a field planted at the right moment, followed by the honesty of a replant decision when the stand comes in thin.

## Goals

- **Read the window**: GDD, soil temperature, predicted flowering, local frost and rain, the optimum window, the final planting date and the insurance deadline.
- **Plan per crop**: compare planting slopes, calibrated soil-temperature gates, frost-tender overrides and remaining GDD.
- **Execute cleanly**: plant with real seed units, machine and operator - and make sure a queued order never consumes the same seed twice.
- **Watch for damage**: crusting, frost kill and population triggers, then decide on a replant with the cost and expected gain in view.
- **Protect coverage**: enroll insurance before the sales-closing deadline, file planted acres, and claim prevented planting only with a real policy, an active event and filed acreage.
- **See heat at flowering**: predicted and actual flowering through GDD, vernalization and photoperiod into the final grade and yield.
- **Judge the year**: did on-time planting pay and did late planting cost - through yield, replant expense and coverage, not through labels?

## Where it appears

- **Guided Farm:** a Planting desk with Window, Fields, Damage, Insurance and Season tabs; the weather strip; the field card's planting window; suggestion cards ("Soil is 2°C below the corn gate - the forecast warms in 3 days"); journal lines and inbox alerts.
- **Manual:** the field-work and insurance tool groups (`plant_field`, `activate_work_order`, `enroll_insurance`, `file_acreage_report`) with entity pickers - brief here.
- **AI cockpit:** a timing view showing calls, work-order states, and rejected-call codes - brief here.

## Core loop

1. **Notice** the Planting card: for each field, soil temperature against the crop gate, GDD remaining, days to the final planting date, and the insurance deadline.
2. **Choose** the next move: compare crops, plant, activate a queued order, replant, enroll, file acreage, claim.
3. **Confirm** after a preview of seed cost, the intended planting day, expected establishment, frost risk and coverage status.
4. **See** the result: the work order state, seed consumed, the stand, the filed acreage, an indemnity.
5. **Plan** the next field - or the replant - from what the stand is actually telling you.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Check windows | Planting desk | - | Per field: soil temperature, GDD remaining, final planting date, insurance deadline |
| Compare crops | Window > Compare | Crop | Planting slope, gate, frost-tender status, remaining GDD |
| Plant a field | Field > Plant | Field, crop, seed units, machine, operator | Creates a planting work order |
| Activate an order | Queue | Order | Binds resources and consumes the seed exactly once |
| Read replant advice | Damage > Advice | Field | Population, crusting and frost info from the persisted stand |
| Replant | Damage > Replant | Zone, seed | Creates a replant order; a failed attempt is non-destructive |
| Enroll insurance | Insurance | Policy, deadline | Attaches coverage before the sales-closing date |
| File acreage | Insurance > Acreage | Acres by crop | Makes the coverage real for planted acres |
| Claim prevented planting | Insurance > Claim | Event, policy | Settles only with a policy, an active event and filed acreage |
| Check insurance status | Insurance > Status | - | Coverage, deadlines and any void |

- Field, crop, machine and operator are pickers with their current state inline (field temperature, machine class, shift); seed units are a bounded whole number defaulted from the field's acres and the crop's published population.
- The intended planting day defaults to today and cannot be set before the run day; the insurance policy picker lists only policies whose deadline is still open, with the deadline shown.

## Screens and panels

- **Planting header (always visible):** per field - crop, soil temperature against the gate, GDD remaining, days to the final planting date, insurance deadline, and a window state (optimum, late, closed).
- **Window chart:** planting date against the expected yield factor, with today's marker, the optimum band and the final planting date.
- **Compare table:** crops side by side on slope, gate, frost tenderness and remaining GDD.
- **Planting dialog:** field, crop, seed units, machine, operator, intended day, expected establishment and insurance status.
- **Queue:** orders in proposed, queued and active states, showing seed not yet consumed versus consumed.
- **Damage card:** population, crusting, frost kill, the replant recommendation with its cost and expected gain.
- **Insurance panel:** policy, deadline, filed acres, coverage state, and prevented-planting eligibility.
- **Flowering panel:** predicted date, heat risk and the actual result.
- **Season view:** on-time versus late fields, replant cost, coverage and yield.
- **Empty state:** "No fields planted yet. The window chart shows which crop fits today."

## Feedback and consequences

- **Before commitment:** seed cost, the intended planting day, expected yield factor, frost risk, insurance status and replant cost.
- **After commitment:** the work-order state, seed consumed, the stand, the filed acreage, the indemnity.
- **Warnings:** soil below the gate, frost in the forecast, the final planting date approaching, the insurance deadline, crusting, population below the trigger, heat at flowering.
- **Never hide:** whether a gate is a hard stop or a warning, the coverage-void risk, or whether a value is an estimate rather than a settlement.
- **In-dialog receipt:** planting and replanting end on a receipt inside the dialog - work-order state, seed consumed, expected establishment, filed acres if any - staying until dismissed, with "Plant the next field"; insurance actions get the same receipt with the policy state.
- **Deal visible before commitment:** the plant dialog shows seed cost, the intended day against the optimum band, frost risk and insurance status beside the confirm button.

## Progression and unlocks

- **New player:** one field on time - "Read the window" -> "Plant inside it" -> "File your acreage".
- **Mid game:** the frost-tender override, the replant decision, and prevented planting.
- **Later:** multiple fields with different crops, the flowering heat lesson, and a season comparison of on-time and late.

## Failure and recovery

- "Soil at 4 inches is 8°C; the corn gate is 10°C. The seed would sit. Wait, or plant with the risk shown?" -> a preview of both choices.
- "The final planting date is in 2 days. After it, coverage is reduced." -> the Insurance panel says by how much.
- "This stand is below the replant trigger (18,000 plants/acre). Replant cost $48/ac; expected gain is shown." -> advice from the persisted stand.
- "No insurance policy is enrolled. A prevented-planting claim needs a real policy." -> enroll.
- "The acreage report is not filed, so coverage cannot attach." -> file it.
- "This work order is queued. Seed is not consumed until it activates." -> the queue shows the state.
- "Frost is forecast in 2 days for a frost-tender crop." -> the gate shows the override and its consequence.
- "Your planting date is run day 92 (March-based); the insurance date is day 152 (January-based)." -> both labels are always shown.
- Every rejection stays in the journal with a plain-language code and the next valid action.

## Workers and automation

- Planting is a work order: the player picks machine and operator, and the queue shows proposed, queued and active states.
- Weather-triggered pauses appear with the reason and the next workable window - the player never guesses why the planter stopped.
- Seed is consumed on activation, not on request: the queue makes that visible.

## Accessibility and comfort

- Full keyboard path: map -> field -> Planting desk -> tab -> dialog -> confirm, with focus trapped and restored.
- No color-only state: optimum, late, closed, frost and covered each carry an icon and a word.
- Units always: GDD, °C, plants/acre, acres, $/ac; dates shown in both March-based and January-based form when relevant.
- The window chart has a text summary and a table toggle.
- Reduced motion removes the chart marker and field-fill animations; the values remain.
- 8th-grade copy; "GDD", "gate", "crusting" and "prevented planting" are explained on first use.
- At 360 px the Compare table becomes one crop card per row and the window chart collapses into its text summary; the planting dialog stacks each field with its unit chip, and nothing overflows horizontally.
- Axe is clean on the Planting desk and with the planting dialog open; the window chart has a text alternative, and crop controls are named by crop, matching the visible table.

## Player mental model and learnability

- **Prerequisites:** seeds need warm soil; frost can kill seedlings; a season has a finite GDD budget; insurance has deadlines.
- **Likely misconception:** "Plant as early as possible, and late is fine as long as it is planted." The window chart must show both the yield slope and the coverage consequence.
- **First success:** planting a field inside the optimum band and watching the stand establish.
- **Teaching order:** read the window, compare crops, plant, watch damage, insure, read flowering heat.
- **Safe practice:** practice mode; the window chart is always visible; a replant is previewed with its cost.

## Usability risks

- **Seed goes into cold soil** - prevention: the gate is shown with the forecast before planting; recovery: the stand report explains poor emergence.
- **The final planting date is mistaken for a soft suggestion** - prevention: warnings and hard gates look different, and the coverage consequence is stated; recovery: the insurance status.
- **Replant advice is read from typed values instead of the stand** - prevention: the advice panel shows only persisted stand data and offers no planting-day or rainfall fields; recovery: a fresh field observation.
- **Trust risk: an indemnity estimate is read as paid** - prevention: estimate and settled values are visually distinct; recovery: the ledger receipt.
- **A queued order is mistaken for planted seed consumed** - prevention: the queue chip says "seed not consumed" until activation and flips on activation; recovery: the seed inventory line reconciles.
- **The forecast is read as the gate being met** - prevention: the gate compares today's soil temperature to the crop gate and labels the forecast as a projection; recovery: the planting preview states the risk of seed sitting in cold soil.

## Emotional experience and pacing

- **Before:** alert anticipation - the year is about to start.
- **During:** tension as the window narrows and the forecast moves.
- **After:** relief or weight, both honest.
- **Peak and ending:** the field planted at the right moment is the peak; a season with coverage intact is the ending. Remove the regret of an avoidable miss.

## Juice and feedback moments

- **Planting pass** (level 2): the field tile fills and the intended day stamps onto the field card; reduced motion: static tile; sound: an engine pass, opt-in.
- **Window narrows** (level 1): the day marker advances on the chart; reduced motion: static marker; sound: none.
- **Frost warning** (level 2): a calm amber card with the affected field and action; reduced motion: static card; sound: one low note, opt-in.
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
