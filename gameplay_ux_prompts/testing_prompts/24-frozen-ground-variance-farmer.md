# Frozen-ground-variance farmer - gameplay UX prompt

> Adapted from `prompts/testing_prompts/24-frozen-ground-variance-farmer.md`. Focus: the Guided Farm experience of writing your own permission slip - a typed `emergency_dnr_variance`, a spread on frozen ground beside a creek, a skipped incorporation - and seeing the credited nutrients fall while the violation is recorded.

## Player fantasy

You are the farmer who thinks a note in the form is the same as a note on file. You spread liquid manure on frozen ground, attest an emergency variance yourself, ignore the setback and the incorporation clock - and the field answers with a reduced nutrient credit and one recorded breach. The fantasy is *the note is yours, the credit is the field's*: compliance is a state, not a sentence you type.

## Goals

- **Only a recorded variance counts**: a winter spread is authorised by a state-stamped variance, never by a caller string.
- **Setbacks bite**: an application near a protected boundary is reduced or blocked, with the distance shown.
- **Incorporation matters**: a delayed incorporation cuts efficacy at settlement, not just in a warning.
- **A breach is costly but survivable**: the spread may post, but efficacy drops and exactly one violation is recorded.
- **No free nutrient**: credited N/P/K matches the reduced efficacy, never the raw spread amount.
- **The gap is legible**: applied and credited nutrients sit side by side with the reason for the difference.

## Where it appears

- **Guided Farm:** Fields desk (field card), Manure application wizard, Field map with setback lines, Frozen-ground banner, Variance card, Incorporation timer, Nutrient credit preview, and the Journal's violation record.
- **Manual:** the manure and nutrient tool group with a field picker, tonnes and rate fields, and a variance field that shows the recorded state beside the caller input.
- **AI cockpit:** the job view shows the application call, the variance check, the setback and incorporation results, and the credited nutrient delta.

## Core loop

1. **Notice** the frozen-ground badge, the setback lines on the field map, the manure volume available and the incorporation deadline.
2. **Choose** a field, a rate, whether to claim a variance, and when to incorporate.
3. **Confirm** after a preview that shows applied versus credited nutrients, any setback reduction, the efficacy estimate and the violation risk.
4. **See** the application post, the credit settle and - if breached - one violation recorded with its reason.
5. **Plan** the recovery: incorporate in time, choose a field outside the setback, or wait for unfrozen ground.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Spread manure | Fields desk | Field, tonnes, rate | Posts the application with an efficacy assessment |
| Attest a variance | Variance card | Caller note | Checked against the recorded variance; caller text never authorises |
| View setbacks | Field map | Field | Protected boundaries and measured distances |
| Schedule incorporation | Incorporation card | Field, hours | Sets the timing that decides efficacy |
| Preview nutrient credit | Application wizard | Field, tonnes | Applied versus credited N/P/K |
| Inspect the violation record | Journal | - | One record per breach with date and reason |
| Set the application rate | Manure wizard | Tonnes and rate bounded to the store and the field, unit-labelled | The credited preview updates live |
| Claim a variance | Variance card | Caller note beside the recorded state | The note is marked unverified and never authorises |
| Schedule incorporation | Incorporation card | Hours stepper bounded to the deadline | The efficacy at each delay is previewed |

## Screens and panels

- **Field card:** frozen or thawed status, slope, setback lines, the last application date and the credited nutrients from it.
- **Variance card:** the recorded variance state - active, expired or none - beside the caller's note, with the note marked as unverified.
- **Incorporation timeline:** applied at, deadline, incorporated at, and the efficacy that follows from the delay.
- **Nutrient preview:** two columns, applied N/P/K and credited N/P/K, with the efficacy percentage between them and a reason line.
- **Violation record card:** date, field, the rule broken and the penalty, shown once even if the spread is retried.
- **Frozen-ground banner:** the frost icon, the ground temperature and what a winter spread requires.
- **Empty state:** "No applications this season. Choose a field and a manure source to see a preview."

## Feedback and consequences

- **Before commitment:** frozen status, setback distance, incorporation deadline, expected efficacy and violation risk are all visible; the credit is labelled an estimate.
- **After commitment:** the application posts, the credited amount settles and any violation is recorded exactly once.
- **Warnings:** frozen ground, a field near a protected boundary, incorporation due soon, an expired variance, a store running low.
- **Never hide:** an efficacy cut, a recorded violation, an ignored variance note, or a credit that differs from what was applied.
- **Deal before commitment:** the preview puts applied and credited N/P/K side by side with the efficacy percent, the setback reduction and the violation risk, and the credit is labelled an estimate.
- **In-dialog receipt:** the application ends in a receipt in the wizard - tonnes applied, credited nutrients, violation recorded once (or none) - with a link to the field card, kept until dismissed.

## Progression and unlocks

- **New player:** a summer spread on thawed ground with full credit - the baseline.
- **Mid game:** frozen ground, the first variance decision, and the incorporation timer.
- **Later:** setback lines near water, expired variances, and a violation record that affects the season's standing.
- **Mastery:** planning a winter spread that is either compliant or knowingly costly, with no surprises at settlement.

## Failure and recovery

- "The ground is frozen. A winter spread needs a recorded variance; your note was not found in the record." -> the variance card.
- "This field is within the setback of a protected boundary. Choose another field or reduce the rate." -> the field map.
- "Incorporation was delayed, so the credited nutrients are reduced." -> the incorporation card.
- "This spread posted as a breach. One violation was recorded and the credit was cut." -> the violation record.
- "The variance on record expired. Apply for a new one or wait for thaw." -> the variance state.
- After a refusal the field is unchanged; after a breach the application stands with its consequences.

## Workers and automation

- Manure hauling is a crew work order; the field card shows the load delivered.
- Incorporation is a separate crew order; if it is skipped or late, the timeline shows the delay and the efficacy cut it caused.
- No crew can attest a variance for the player; the variance state is authoritative and shown on its own card.

## Accessibility and comfort

- Keyboard path through the field picker, the rate fields and the incorporation control; focus returns to the field card after a refusal.
- Frozen status and violations are icon plus text plus color, never a blue or red tint alone.
- Numbers carry units - tonnes, kilograms of N/P/K, hours, metres - in tabular figures with applied and credited aligned.
- Reduced motion: the credit simply settles to its final number; no spreading animation is required.
- Plain language: "variance", "setback" and "incorporation" are explained on first use as "a recorded exception", "a buffer distance" and "working the manure into the soil".
- At 360 px the two nutrient columns remain aligned without horizontal overflow, and the spread, schedule and cancel controls are at least 44 px.
- Axe reports no serious or critical violations with the application wizard and violation record open; the frozen banner's accessible name includes the ground temperature.

## Player mental model and learnability

- **Prerequisites:** manure carries nutrients, frozen ground changes the risk, and water bodies are protected.
- **Likely misconception:** that a typed note authorises anything, or that the tonnes you spread are the nutrients you get. The variance card and the two nutrient columns correct both.
- **First success:** seeing the credited number come in below the applied number and reading exactly why.
- **Teaching order:** summer spread -> frozen ground -> variance -> setback -> incorporation -> violation record.
- **Safe practice:** practice mode on a field with a generous setback; a breach is costly but never destroys the save.

## Usability risks

- **Applied is mistaken for credited** - prevention: two columns with the efficacy percentage between them; recovery: the field card keeps both numbers.
- **A self-attested variance is assumed accepted** - prevention: the variance state is shown beside the note with "unverified" on the caller text; recovery: the state card says how to obtain a real one.
- **A violation is duplicated or missing** - prevention: one record card with a unique date and rule; recovery: the Journal lists every record.
- **Trust risk: full credit despite a breach** - prevention: the credit always reflects efficacy; recovery: the violation record explains the cut.
- **The variance note is read as accepted** - prevention: the state card reads active/expired/none beside the note, which is labelled unverified; recovery: the card says how to obtain a recorded variance.
- **A disabled spread hides the setback rule** - prevention: the button names the boundary distance and the required setback; recovery: the field map keeps the line with an alternate field offered.

## Emotional experience and pacing

- **Before:** confidence - the field needs the manure and the note is written.
- **During:** tension as the frozen banner, the setback line and the incorporation clock all appear.
- **After:** consequence - the credit is lower and the reason is specific.
- **Peak and ending:** the peak is the credited number dropping below the applied number; the ending is a compliant spread or a knowingly priced breach. Remove the feeling that compliance is arbitrary.

## Juice and feedback moments

- **Frozen ground banner appears** (level 1): a frost icon with the ground temperature and the winter-spread requirement; reduced motion: static banner; sound: none.
- **Nutrient credit settles** (level 2): the applied line stays and the credited line settles under it with the efficacy percentage; reduced motion: final numbers; sound: none.
- **Violation posts** (level 2): a record chip settles with the date, field and rule; reduced motion: static chip; sound: one low note, opt-in.
- **Held exploit: a breach still credits full nutrients** (level 3): a static "Finding: credit did not follow efficacy" banner holds the field row until acknowledged; reduced motion: same banner; sound: none - this must not feel like a reward.

## Open questions

- Should a breach ever be blocked outright, or is "committable but costly" always the better lesson?
- Is the variance a player action - applying and waiting - or only a state event that happens to the farm?
- How much nutrient arithmetic can a student read before the preview becomes a spreadsheet?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every irreversible or expensive action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Only a recorded variance from state authorises a winter spread, never a caller string.
- [ ] The setback check reduces or blocks an application near a protected boundary.
- [ ] Delayed incorporation cuts efficacy at settlement.
- [ ] A breach posts at most once as a recorded violation and the credit drops.
- [ ] Credited N/P/K matches the reduced efficacy, not the raw spread amount.
- [ ] The wizard, variance card and violation record show no raw tool name, JSON or field id; the field is named and the caller note is clearly separated from the recorded state.
- [ ] Tonnes, N/P/K kilograms, metres and hours each carry units and bounds, and the credited value is labelled an estimate until settlement.
- [ ] The preview shows applied versus credited with the efficacy reason before confirm, and the setback reduction is visible.
- [ ] The application ends in an in-dialog receipt, and a breach records exactly one violation that the field card and journal agree on.
- [ ] At 360 px the nutrient preview has no horizontal overflow, and axe reports no serious or critical violations with the violation card open.

## Core dependencies (out of scope)

- The winter-spread assessment and the variance-active check are engine authority.
- The setback and incorporation gates are engine calculations that decide the credit.
- Nutrient crediting from an accepted application is engine behavior.
- State invariants that keep a breached application valid and recorded are engine checks.
- Any value the engine does not publish shows an honest unavailable state instead of a UI estimate.
