# IPM threshold-scout farmer - gameplay UX prompt

> Adapted from `prompts/scenario-prompts/40-ipm-scout-farmer.md`. Focus: the Guided Farm experience of scouting, threshold decisions and resistance-aware treatment over a full season.

## Player fantasy

You are the farmer who walks the field before reaching for the sprayer. Your satisfaction comes from a diagnosis you can defend: the counts are noisy, the weather is pushing the pest, but the threshold says wait - and waiting is what saves the crop and the chemistry. When you do treat, you want to feel precise, not panicked.

## Goals

- **Scout on a rhythm**: walk fields yourself or pay for a focused visit, and see how fresh, noisy and zone-scoped each record is.
- **Read the threshold honestly**: combine degree-days, leaf-wetness infection pressure, crop stage and crop value into a treat-or-wait call you can inspect.
- **Spend only when it pays**: compare the spray cost and the expected loss you avoid with the resistance cost of the pass.
- **Keep chemistry working**: rotate modes of action, avoid under-dosing, and watch resistance build across the season.
- **Use living and mechanical alternatives**: release beneficials against matched pests and run a weeder or hoe pass where the seedbank justifies it.
- **Learn from the season**: compare threshold discipline with calendar spraying and no treatment, in money and in resistance.

## Where it appears

- **Guided Farm:** a Pest desk on the farmstead map; a field pest card with pressure band, threshold line and scouting age; a scouting walk sheet; a threshold detail drawer; a spray decision dialog; a resistance strip per field and product; a beneficials release card; a mechanical weed card; a season comparison card; suggestion cards and journal/inbox lines.
- **Manual:** the field-work and pest tool group with entity pickers and schema-driven forms - brief here.
- **AI cockpit:** a pest view of scouting calls, pressure deltas and rejected spray codes - brief here.

## Core loop

1. **Notice** the field pest card: pressure band, the threshold line, days since last scout, resistance chips, any active beneficial release, and the next enabling action.
2. **Choose** to walk and scout, pay for a focused pest or weed visit, read the threshold advice, spray, release beneficials, or run a mechanical pass.
3. **Confirm** in a dialog that names the fee or cost, the threshold gap, the product, rate, label limits, PHI/REI and the resistance consequence before anything is committed.
4. **See** the settled record: pressure updated, scouting history appended, cash posted, work order queued or completed, and a plain journal line.
5. **Plan** the next scout date or rotation choice on the plan queue, with the season comparison as the long arc.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Walk and scout | Pest desk > Field > Scout | Field, focus (pest or weed) | A dated scouting record with zone counts and a noise range; costs owner hours |
| Pay for a focused visit | Pest desk > Field > Scout visit | Field, focus (pest or weed) | A paid, sharper record with a fee; the card marks who produced it |
| Read threshold advice | Pest desk > Threshold | Field, crop stage | Treat-or-wait advice with its degree-day, infection-pressure and crop-value drivers |
| Spray | Pest desk > Spray | Field, product, rate | A spray work order that must be activated; label, rate, WPS and resistance checks previewed |
| Release beneficials | Pest desk > Beneficials | Field, beneficial | An active release with target guild, efficacy window and expiry |
| Run a weed pass | Pest desk > Weeds | Field, tool (weeder or hoe) | A work order with labour, fuel and wear cost and a seedbank effect |
| Review resistance | Pest desk > Resistance | Field, product | Mode-of-action history, same-mode streak and a projection with its assumptions |
| Compare programmes | Season desk > Pest comparison | Season | Threshold, calendar and no-treatment outcomes in cash, grade and resistance |

- Field, product, beneficial and implement are pickers with context (field with crop and stage, product with labelled crops, beneficial with target guild), never typed ids; a product not labelled for the pest on the crop is grouped under "Not labelled" with the reason.
- Rate is a bounded number against the label range with a unit chip and the label min/max under the field; zone counts are bounded whole numbers; the focus toggle (pest or weed) is a two-option segmented control, and the scout dialog defaults to the field currently open.

## Screens and panels

- **Field pest card (always visible):** crop and stage, pressure band, threshold line, scouting age and author, resistance chips, active beneficial badge, and the one enabling verb.
- **Scouting walk sheet:** zone rows with counts, a noise range, notes and a "record" action; the paid-visit button states its fee and what it sharpens.
- **Threshold drawer:** the advice verb, the three drivers as separate rows (degree-days, leaf-wetness pressure, crop value and stage susceptibility), and a plain sentence explaining why the advice is treat or wait.
- **Spray decision dialog:** product picker with labelled crops, rate against the label range, PHI and REI, WPS and applicator state, coverage expectation, resistance warning, and the net-benefit line.
- **Resistance strip:** one row per mode of action with sprays used, under-dose marks, tank-mix marks, and the projected trajectory labelled as a projection.
- **Beneficials card:** target guild, efficacy, persistence remaining, cost, and which sprays would end the release.
- **Season comparison:** three columns - threshold discipline, calendar spray, no treatment - each with cost, grade, cash and resistance; the "what this teaches" line stays short.
- **Empty state:** "No scouting records yet. Walk this field or book a focused visit - the threshold needs a fresh count."

## Feedback and consequences

- **Before commitment:** scouting fee versus owner hours, spray cost, the threshold gap, expected suppression from coverage, label limits, PHI/REI, WPS, and the resistance increment the pass would add.
- **After commitment:** pressure settles to the engine value, the scouting history gains a row, cash posts, the work order shows queued or done, and the resistance strip updates.
- **Warnings:** stale scouting, pressure rising with no fresh count, a spray that would expire a beneficial release, a mode on a same-mode streak, and a label or WPS block.
- **Never hide:** that a scout count is a noisy estimate, that a threshold is advice rather than a guarantee, any product or rate refusal, or the resistance cost of a pass.
- **In-dialog receipt:** a spray, release or weed pass ends on a receipt stage inside the dialog - the settled pressure, the cost posted, the resistance strip change and the work-order state - with "Scout again" or "Do another" rather than a toast.
- **Deal visible before commitment:** the spray dialog shows the threshold gap, the net-benefit line (spray cost against expected loss avoided), label limits, PHI/REI, WPS state and the resistance increment before the pass can be confirmed.

## Progression and unlocks

- **New player:** one field and one pest; "Scout the field" -> "Read the threshold" -> "Decide: treat or wait".
- **Mid game:** paid focused visits, the resistance strip, beneficial releases, mechanical weed passes.
- **Later:** multiple fields and pests, rotation planning across seasons, and the season comparison with all three programmes.

## Failure and recovery

- "Your last scouting record is 6 days old. The pressure may have moved." -> Walk the field or book a visit.
- "This product is not labelled for the pest on this crop." -> Pick a labelled product; the card keeps your field and rate.
- "The applicator does not hold the required safety certification." -> Open the crew panel and the certification path.
- "This spray would end your active beneficial release." -> Wait for the release to expire or confirm the trade-off knowingly.
- "The same mode has been used three times; resistance is rising." -> Rotate to another mode or a non-chemical option.
- Every rejection stays in the journal with a plain code and the next valid action.

## Workers and automation

- Scouting is an assignable work order: the crew panel shows who walks which field and what is skipped when nobody is free.
- A paid focused visit is a one-off job with its own fee and a sharper record; the player can always walk instead.
- Spray and weed passes bind an operator and a machine; the queue shows when they will run. Scouting reminders appear as chores - there is no auto-spray.

## Accessibility and comfort

- Full keyboard path: map -> Pest desk -> field card -> threshold drawer or spray dialog -> confirm; focus is trapped in dialogs and restored on close.
- Pressure never relies on color: band name, a number and an icon travel together, and the threshold line is labelled.
- Units everywhere with tabular figures: counts per zone, degree-days, %, $/acre.
- Charts have a text summary and a data-table toggle.
- Reduced motion removes the meter transition; the settled number is unchanged. Sound is opt-in.
- 8th-grade copy; degree-day, leaf-wetness, mode of action and PHI are explained on first use.
- Keyboard path is complete: map -> Pest desk -> field card -> threshold drawer or spray dialog -> confirm, with the zone count rows focusable in order, focus trapped in dialogs and returned to the field card on Escape.
- At 360 px the field card, threshold drawer and spray dialog stack in one column with no horizontal overflow; zone rows and dialog buttons are 44px targets; axe is clean (no serious/critical) on the spray dialog and threshold drawer; the pressure marker's accessible name matches its visible band and number, and treat/wait is a word, not a colour.

## Player mental model and learnability

- **Prerequisites:** the student knows insects feed on plants, that some insects help, and that a spray costs money and carries a label.
- **Likely misconception:** that any bug justifies a spray and that a treated field is a safe field. The threshold meter and the resistance strip must show that treating below the line costs money without saving yield, and that repeated passes make chemistry weaker.
- **First success:** scouting a field and getting "below threshold - no spray needed", with the money saved shown on the card.
- **Teaching order:** scout -> read the threshold -> make one justified spray -> rotate a mode -> release a beneficial -> compare the season.
- **Safe practice:** practice mode with a forgiving field; the first spray is previewed with cost and residue; a paid visit can be compared against a free walk before spending.

## Usability risks

- **A noisy count is read as exact pressure** - prevention: every scouting row shows a noise range and a confidence word, and the pressure band says where it sits relative to the threshold; recovery: a fresh visit narrows the range.
- **The threshold meter is trusted as a promise** - prevention: label it "advice from current counts", not a forecast, and show the drivers; recovery: the season comparison shows cases where treating still lost.
- **A beneficial is mistaken for a pest** - prevention: the scouting sheet labels beneficials with an icon and a name; recovery: the pest desk lists active releases beside the count.
- **Resistance is ignored because the spray worked** - prevention: the resistance strip updates after every pass and warns on a same-mode streak; recovery: the warning names a rotation option.
- **A stale count is read as current pressure** - prevention: the scouting age chip and author sit on the card, and an old record is labelled "stale - may have moved" next to the band; recovery: walk the field or book a visit.
- **A control is disabled with no visible reason** - prevention: a blocked spray stays visible with the blocking row named under it (label, WPS or rate); recovery: the fix path is linked (labelled product, certification, rate reset).
- **The noise range is read as exact** - prevention: every count shows its range and a confidence word, never a single number alone; recovery: a fresh visit narrows the range.

## Emotional experience and pacing

- **Before:** alert, curious, slightly anxious after a windy week.
- **During:** the focus of a diagnosis - counting, comparing, deciding.
- **After:** quiet pride when restraint is vindicated; resolve when a treatment was justified.
- **Peak and ending:** the peak is the saved crop at harvest after a season of restraint; the ending is the comparison card with a low resistance profile. Remove the feeling that a bug count is a verdict: the player should feel informed, not scolded.

## Juice and feedback moments

- **Threshold band settles** (level 1): the pressure marker steps to its band with the band name and a short reason; reduced motion: static marker; sound: none.
- **Scouting record saved** (level 1): the history row slides in and the age chip resets; reduced motion: row appears; sound: a soft pencil tick, opt-in.
- **Justified spray completes** (level 2): pressure falls to the settled value while the cost posts and the resistance chip advances; reduced motion: final values; sound: a short spray hiss, opt-in.
- **Season comparison opens** (level 3): the three programme columns settle in order and the resistance profile draws; reduced motion: final columns; sound: a quiet harvest swell, opt-in.

## Open questions

- Does the student need raw counts, or is a band plus a noise word enough to teach thresholds?
- Is a paid focused visit a meaningful choice, or will players always walk for free?
- How early should resistance appear - within one season or across several - before it feels like a slow lesson?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Each scouting record shows its age, author and noise range, and stale records are marked.
- [ ] The threshold drawer shows degree-day, leaf-wetness and crop-value drivers separately.
- [ ] A spray preview shows label limits, rate, PHI/REI, WPS state and the resistance increment.
- [ ] A beneficial release shows its target guild, persistence remaining and which sprays end it.
- [ ] The resistance strip distinguishes observed history from a projection.
- [ ] The season comparison shows threshold, calendar and no-treatment outcomes on the same axes.
- [ ] Pressure, threshold and resistance are read from engine values; any unpublished value shows an honest unavailable state.
- [ ] No raw tool name, engine id or JSON appears on the pest card or spray dialog; fields, products and beneficials are named as the player knows them.
- [ ] Rate and zone counts are bounded, unit-labelled and defaulted; an out-of-label rate explains itself at the field.
- [ ] The threshold line, scouting age and resistance streak sit beside every choice, and the projection is visually distinct from observed history.
- [ ] A spray ends in an in-dialog receipt, and a test names it: spraying below the threshold shows a negative net-benefit line before the pass can be confirmed.

## Core dependencies (out of scope)

- Degree-day accumulation, infection pressure, economic-threshold arithmetic, pest damage and resistance modelling are engine models; the UI displays their outputs.
- Label constraints, WPS rules, coverage efficacy and product economics are engine rule sets.
- Beneficial suppression, weed seedbank effects, yield and grade loss, and cash settlement are engine authority.
- If the engine does not publish a value - a confidence interval, a per-zone loss estimate, a resistance projection - the UI says it is unavailable rather than computing one.
