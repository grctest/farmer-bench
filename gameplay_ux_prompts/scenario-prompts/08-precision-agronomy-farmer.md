# Precision-agronomy / data-driven crop farmer - gameplay UX prompt

> Adapted from `prompts/scenario-prompts/08-precision-agronomy-farmer.md`. Focus: the Guided Farm experience of an information-led crop enterprise over a full season.

## Player fantasy

You farm with your eyes, your samples and your data - and you make better decisions because of it. Every dollar you spend on information should sharpen something: a sensor that narrows the noise, a soil test that becomes a zone map, imagery that turns into a prescription, a strip trial that earns your confidence. You want to feel the quiet pleasure of a decision that is *evidenced* - and the honesty to say "the trial does not know yet" when it doesn't.

## Goals

- **See what you know**: field and zone truth, sensor coverage, the age of every information source, trial confidence, and the next enabling tool.
- **Buy information deliberately**: sensors, subscriptions and consultations with cost, owner hours, expiry and latency visible before purchase.
- **Build ground truth**: scout, soil-test in composite or precision-grid mode, and turn results into management zones.
- **Turn readings into action**: order imagery, apply a prescription, and set variable-rate irrigation or fertigation per zone.
- **Target interventions**: beneficials, wildlife control or a labelled spray with pest thresholds, resistance and re-entry in view.
- **Run experiments**: strip trials with two registered varieties, 2-6 replicates, 1-3 years, and honest confidence intervals.
- **Reconcile spend to outcome**: a season view of information costs against harvest revenue and NAV - without claiming that information paid for itself when the engine cannot prove it.

## Where it appears

- **Guided Farm:** a Precision desk with Knowledge, Zones, Imagery, Trials and Interventions tabs; the farm board with a zone overlay; suggestion cards ("Zone 3 has not been sampled in 21 days"); journal lines and inbox results.
- **Manual:** the information, compliance and crop tool groups (`buy_sensor`, `soil_test`, `order_imagery`, `variable_rate_apply`, `run_strip_trial`) with entity pickers - brief here.
- **AI cockpit:** a precision job view showing calls, information age at call time, state deltas and rejected-call codes - brief here.

## Core loop

1. **Notice** the Precision card: field, zone count, sensor coverage, the freshest and stalest source, a trial waiting on a year, and information spend so far.
2. **Choose** where a better fact would change a decision: scout, sample, order imagery, buy a sensor, request a consultation, release beneficials, start a trial.
3. **Confirm** after a preview of cash, owner hours, duration, and the decision this information is meant to serve - with every projection labelled as an estimate.
4. **See** the result: a dated record, an updated zone map, a prescription, a journal line and an inbox entry.
5. **Act or wait**: apply the prescription to irrigation or fertilizer, or leave the trial running and check it next year.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Buy a sensor | Precision desk > Sensors | Sensor type, field | Debits cash and owner hours; the sensor begins reporting and narrows noise |
| Subscribe to a service | Precision desk > Subscriptions | Service, field | Adds a dated subscription with an expiry and latency |
| Request a consultation | Precision desk > Advisors | Specialist, question | Books specialist time; advice arrives dated |
| Scout a field | Field card > Scout | Field, pattern | Records pest and weed observations with sampling conditions |
| Soil test | Precision desk > Soil | Field, sampling mode (composite / precision grid), depth | Creates a dated sample; results arrive after a business-day turnaround and carry a nitrate credit |
| Build management zones | Zones tab | Field, source test | Divides the field into zones from the test interpolation |
| Order imagery | Imagery tab | Field, date | Starts an order; a fresh reading arrives later |
| Apply imagery prescription | Imagery reading > Apply | Reading, field | Writes a per-zone rate plan from the reading |
| Set variable irrigation | Water > Zones | Field, zone rates | Sets per-zone rates within the allowed bounds |
| Schedule fertigation | Water > Fertigation | Field, rate, date | Creates a work order that still needs activation |
| Release beneficials / install wildlife control | Interventions | Species or device, field | Posts cost and changes live damage and yield factors |
| Run a strip trial | Trials > New | Two varieties, replicates (2-6), years (1-3) | Registers the trial and books cost and owner hours; yearly results carry confidence intervals |
| Run a strip trial (detail) | Trials > New | Variety pickers limited to registered varieties with seed availability; replicates bounded 2-6 and defaulting to 3; years bounded 1-3 and defaulting to 2; field picker shows zones and the age of the last soil test | Registers the trial; cost and owner hours are previewed, and an unavailable variety is shown disabled with its reason |

## Screens and panels

- **Precision header (always visible):** field, zone count, sensor coverage, freshest and stalest source ages, trial status, and information spend this season.
- **Knowledge panel:** every source as a card - sensor, subscription, advice, scouting visit, soil test - with its field, its age ("soil test: 12 days old"), a freshness chip and the decision it enables. A stale card is visibly different from a fresh one.
- **Zone map:** the field split into zones; selecting a zone shows the source test, the interpolation and a confidence note, plus the current irrigation and fertilizer rates.
- **Imagery:** order status (ordered, in progress, ready), the reading date, and a prescription preview listing per-zone rate changes.
- **Trials:** trial cards with the two varieties, replicates, years elapsed, a confidence interval - or an explicit "no estimate yet" state with the reason.
- **Interventions:** a threshold gauge, the recommended action, beneficial vs spray vs wildlife control, and label/re-entry checks before confirm.
- **Season reconciliation:** spend by category (sensors, subscriptions, imagery, trials, scouting, interventions) against harvest revenue and NAV, with attribution marked as not provable where it is.
- **Empty state:** "No precision data yet. Scout a field, then take your first soil sample."

## Feedback and consequences

- **Before commitment:** cash and owner hours, expected duration, the noise reduction described as a range rather than a promise, the trial's years and replicates, and the per-zone rate changes a prescription would apply.
- **After commitment:** a journal line ("Soil test results: nitrate 14 ppm in zone 3; 3 zones rebuilt"), an inbox entry, cash and owner-hour deltas, and updated freshness.
- **Warnings:** a prescription built on a stale reading, a subscription about to expire, a trial year not ready, pest pressure above threshold, a label or re-entry block, a sensor that is no longer reporting.
- **Never hide:** the age of the information, the width of a confidence interval, whether a number is an estimate or a settled value, and the fact that a trial has no usable estimate yet.
- **The deal is visible before commitment:** the Review step restates cash and owner hours, duration, the decision the information serves, the per-zone rate changes a prescription would apply, and which figures are ranges rather than promises.
- **In-dialog receipt:** a soil test, imagery order or prescription ends with a receipt in the dialog - seal, zone or source lines, cash and hours posted, the lesson, and "Do another" - rather than an inbox entry alone.

## Progression and unlocks

- **New player:** one field, free scouting, the first soil test, and one management zone - "Scout a field" -> "Sample the soil" -> "Build your first zone".
- **Mid game:** sensors and subscriptions, imagery, and variable-rate irrigation.
- **Later:** strip trials across two varieties, consultations, multiple fields, and a season reconciliation with enough history to compare.

## Failure and recovery

- "This ruleset needs a soil test with precision-grid sampling before management zones can be built." -> start a grid soil test; the refusal names the exact mode.
- "This prescription is based on a reading from 14 days ago. Apply anyway?" -> order fresh imagery, or accept with the staleness recorded.
- "The trial has completed 1 of 2 years. No estimate is available yet." -> keep the trial; the card explains what will arrive next year.
- "The subscription expired on day 180. Advice is no longer updating." -> renew from the Subscriptions panel.
- "Label check: re-entry interval active for 12 hours." -> wait, or choose a product with a shorter interval; the form preserves every input.
- "Wildlife control is already installed on this field." -> open the Wildlife status card.
- Every rejection stays in the journal with a plain-language code and the next valid action.

## Workers and automation

- Scouting, sampling and imagery are work orders: the panel shows owner hours committed and when each will run.
- Consultations book specialist time and return dated advice - the player can see what was booked and what came back.
- Sensors report at Night; each sensor card shows its last reading and whether it is still active. A sensor never replaces scouting - it narrows the noise.

## Accessibility and comfort

- Full keyboard path: map -> field -> Precision desk -> tab -> dialog -> confirm, with focus trapped and restored.
- No color-only freshness or risk: each chip has an icon and a word ("fresh", "stale", "expiring").
- Units always: ppm, %, bu/ac, $/ac, days; tabular figures for money and rates.
- The zone map has a list alternative; every map layer can be read as a table.
- Confidence intervals are stated in words as well as a bar ("likely 4-7 bu/ac better").
- Reduced motion removes map and contour transitions; the numbers are final.
- 8th-grade copy; "composite", "precision grid", "prescription" and "confidence interval" are explained on first use.
- 360 px width is the reference phone: the zone map defaults to its list alternative, the source cards stack, and the rate table scrolls inside itself without page overflow.
- Every touch target is at least 44 px, axe reports no serious or critical violations with the apply-prescription dialog open, and each control's accessible name matches its visible label ("Apply prescription", not "var_rate_apply").

## Player mental model and learnability

- **Prerequisites:** a test samples rather than measures everything; information has a date; zones are interpolations between points; a trial needs replicates and years before it means anything.
- **Likely misconception:** "More data is always better, and a sensor gives exact truth." Sensors and cards reduce noise but never publish hidden truth - each card must show its noise band and its freshness.
- **First success:** a soil test that creates the first management zone, and the zone map appearing on the field.
- **Teaching order:** scout, soil test, zones, imagery, prescription, variable-rate irrigation, beneficial or wildlife control, then a strip trial.
- **Safe practice:** practice mode; prescriptions preview per-zone rates before applying; a trial's cost and duration are previewed before it starts; irrigation changes are reversible.

## Usability risks

- **Stale information drives a prescription** - prevention: a freshness badge on every source and a warning in the apply dialog; recovery: order fresh imagery and re-apply.
- **A confidence interval is read as a guarantee** - prevention: show the interval, the years elapsed and a plain sentence; recovery: the trial detail explains what would narrow it.
- **A sensor is assumed to remove all uncertainty** - prevention: show the noise reduction as a range and keep scouting on the checklist; recovery: pair the sensor with a field visit.
- **Trust risk: information spend is shown as if it had already paid for itself** - prevention: no ROI claim, only settled spend and harvest revenue; recovery: the season reconciliation says "attribution not yet provable".
- **A trial with no estimate yet renders as a zero-effect bar** - prevention: an explicit "no estimate yet" state with the years elapsed and the reason, never 0 ± 0; recovery: the card says what the next year will add.
- **The soil-test depth is free text** - prevention: a depth picker in inches with the allowed range and a default; recovery: an invalid depth is rejected inline, not at dispatch.

## Emotional experience and pacing

- **Before:** curiosity - the farm as a map you are still learning to read.
- **During:** puzzle-solving satisfaction as a reading becomes a zone, a zone becomes a rate, and a rate becomes a better pass.
- **After:** evidence-based pride, or humility when the trial is inconclusive.
- **Peak and ending:** applying the first prescription drawn from your own imagery is the peak; the season reconciliation is the ending. Remove false certainty - an honest "we do not know yet" should feel like competence, not failure.

## Juice and feedback moments

- **Zone map resolves** (level 2): zones fade in from the sample points with a soft contour; reduced motion: the final zones appear at once; sound: none.
- **Prescription applied** (level 2): per-zone rate chips update together and the field card shows the new plan; reduced motion: static chips; sound: one soft click, opt-in.
- **Trial year completes** (level 1): the interval bar narrows and the text updates to the new estimate; reduced motion: text only; sound: none.
- **First reconciled harvest** (level 3): the reconciliation line settles against the sale net; reduced motion: final numbers; sound: a coin settle, opt-in.

## Open questions

- How should the game show "no estimate yet" for a 1-year trial without making trials feel pointless?
- Do students read a confidence interval better as a bar, a range in bushels, or a plain sentence?
- Should sensors be a one-time purchase or a recurring subscription in the economy, and which teaches the cost of information better?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Every information source shows its age and a freshness state.
- [ ] The no-management-zones refusal names the soil test and the precision-grid sampling mode.
- [ ] A prescription lists per-zone rate changes and the source reading date before it is applied.
- [ ] A strip trial shows varieties, replicates, years elapsed and a confidence interval - or an explicit no-estimate-yet state.
- [ ] Sensor and subscription cards show cost, owner hours, expiry and latency.
- [ ] Beneficial and wildlife control show a live effect, and a label or re-entry rejection is non-destructive with a retry path.
- [ ] The season reconciliation shows information spend and harvest revenue without claiming ROI.
- [ ] No raw tool name, JSON or id appears on the Precision desk; fields, zones and sources are pickers labelled by crop, zone and date.
- [ ] Every number (ppm, %, bu/ac, $/ac, replicates, years, days of age) is bounded, unit-labelled and defaulted where safe; a confidence interval is always rendered as a range, never a point.
- [ ] The trial and prescription dialogs show the deal - cost, hours, duration, per-zone rates, source age - before confirm, and end in an in-dialog receipt.
- [ ] With the prescription dialog open: axe is clean for serious/critical violations, the zone map has a keyboard-reachable table alternative, and 360 px has no horizontal overflow.
- [ ] A test names the honesty rule: a 1-year trial shows "no estimate yet", and a stale reading warns before a prescription is applied.

## Core dependencies (out of scope)

- Sensor noise, subscription latency, soil-test interpolation and zone building are engine models.
- Imagery freshness, prescription application and per-zone irrigation settlement are engine authority.
- Pest pressure, beneficial and wildlife factors, and label or re-entry checks are engine rules.
- Strip-trial estimates and confidence intervals are engine statistics; the UI must render "no estimate yet" honestly.
- Whether information spending is profitable is unproven; the UX must not assert it.
