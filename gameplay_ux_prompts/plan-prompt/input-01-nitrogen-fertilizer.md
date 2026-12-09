# Nitrogen fertilizer - gameplay UX prompt

> Adapted from `prompts/plan-prompt/input-01-nitrogen-fertilizer.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

The corn is knee-high and pale, and you know exactly what it is missing. You buy the nitrogen, choose the rate and the timing, and a few weeks later the rows are dark green. Overdo it and you can almost see the money washing down the ditch after a storm.

## Goals

- Let the player shop, store and apply nitrogen as a real input with a real price and real inventory.
- Show the field's nitrogen need from soil and crop stage, and let the player choose rate, timing and method.
- Reward good use: the right rate in the right window, split across passes, is retained by the crop.
- Punish bad use visibly: over-application burns and leaches, late application wastes money, and the harvest report shows the difference.
- Connect every application to a harvest outcome, not just to a soil number.

## Where it appears

- **Guided Farm:** `Nitrogen` card in the Shop > Inputs shelf; a `Nutrient check` chip on the crop card; a `Sidedress N` suggestion with days left in the window; an application card in the plan queue; a harvest `Nutrition` line in the season report.
- **Manual:** `More tools` -> `Nutrients` -> `Buy fertilizer` / `Apply fertilizer`; schema form with field, product, rate, method and timing; soil panel with available N.
- **AI cockpit:** a `Nutrition` timeline listing each rate, retention estimate, cost and the model's stated reason.

## Core loop

1. **Notice** - the field card says `N low: 18 lb/ac available`, or the crop tip yellows.
2. **Read** - open the nutrient panel: soil N, crop stage target, days left in the window, price per unit.
3. **Plan** - pick a product and a rate; the preview shows retained N, burn risk and leaching risk for the coming weather.
4. **Confirm** - the dialog shows cost and inventory; the application joins the plan queue.
5. **See** - soil N rises after the pass, a journal line posts, and the harvest report shows the yield response; next, decide on a second pass.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Buy nitrogen | Shop > Inputs | Quantity | Debits cash once and adds units to inventory |
| Apply nitrogen | Field -> Nutrients | Field, rate, method, timing | Queues the application and consumes inventory |
| Plan a split | Application wizard | Two passes | Shows retention compared with one large pass |
| Scout deficiency | Crop card | Field | Reports stage, colour and N status |
| View soil test | Field -> Soil | - | Shows N, P, K, pH and organic matter |
| Cancel queued pass | Plan queue card | Confirm | Returns the order before it executes |

## Screens and panels

- **Nutrient panel:** an N gauge with the available amount, a target band per growth stage, and `low / on target / high` in words.
- **Application wizard (3 steps):** Field -> Rate & timing -> Review. The rate uses the player's unit setting with a recommended band and a warning outside it. Method choices are broadcast, incorporated or split, each with a one-line explanation.
- **Retention preview:** `Single pass: 55% retained - Split pass: 71% retained`, plus a leaching risk bar driven by soil texture and coming rainfall.
- **Inventory card:** product, units on hand, average cost, expiry.
- **History:** passes by field and season with rate, cost and the harvest result.
- **Empty state:** `No nitrogen in the shed` with a `Buy` shortcut.

## Feedback and consequences

- **Before commitment:** cost, retained N estimate, burn risk, leaching risk and days left in the window.
- **On application:** inventory down, cash down once, a journal line, and a plan-queue card with the scheduled day.
- **After the pass:** soil N rises by the retained amount, not the applied amount; the field delta card says so.
- **At harvest:** the nutrition line attributes yield to the N available through the season.
- **Warnings:** `Rate is 1.4x the crop target - burn risk`, `N window closes in 3 days`, `Heavy rain in 2 days - leaching risk high`.

## Progression and unlocks

- Unlocks with the first planted crop.
- Tutorial 1: apply one pass at the recommended rate. Tutorial 2: compare single vs split retention. Tutorial 3: read the harvest nutrition line.
- Later layers: variable rate by zone, a saved two-pass template, and a `Nutrient steward` badge for a season with high retention and no burn.

## Failure and recovery

- `No nitrogen in inventory.` Offers `Buy 500 lb` and keeps the dialog filled in.
- `The nitrogen window for corn closed on Day 142.` Shows the next crop or the next field where it is open.
- `This field is not planted.` Explains that there is nothing to feed and offers another field.
- `This product has expired.` Offers a replacement product.
- A rejected application consumes nothing and posts nothing.

## Workers and automation

- The application runs as a work order for the available machine and crew; the plan queue shows the machine, hours and fuel.
- The player can save a split-application template and queue both passes in one go.
- Automation may suggest `Apply N when the crop reaches stage V4`, but the player confirms.
- In AI mode the cockpit shows the rate and timing the model chose and the retention it expected.

## Accessibility and comfort

- Rates show `lb/ac` or `kg/ha` following the setting, always with the unit.
- Risk bars carry a word label (`Low`, `Medium`, `High`) as well as colour.
- The rate input is keyboard-friendly with step buttons and a reset to the recommended band.
- Reduced motion replaces the gauge animation with an instant value update.
- Long histories collapse to a per-season summary.

## Player mental model and learnability

- **Prerequisites:** the student knows a crop needs nitrogen and that a field's soil test reports available N.
- **Likely misconception:** more nitrogen is always more yield. The preview must show burn risk above the crop target and leaching loss below it, with the retained amount rather than the applied amount rising in the soil.
- **First success:** apply one pass at the recommended rate and see retained N credited to the soil, not the full applied amount.
- **Teaching order:** read the nutrient panel, choose a rate within the band, apply one pass, compare split vs single retention, read the harvest nutrition line.
- **Safe practice:** a low-stakes field early in the season where an over-application warns before it burns.

## Usability risks

- **Applying outside the nitrogen window** - prevention: the suggestion shows days left and the wizard shows the close date; recovery: the refusal names the closed window and offers the next open field or crop.
- **Losing a filled form when inventory is empty** - prevention: the shortfall is checked inline; recovery: `Buy 500 lb` keeps every rate and field value.
- **Trusting the retention preview as exact** - prevention: it is labelled an estimate with split and single values side by side; recovery: the harvest nutrition line reconciles what the season actually delivered.

## Emotional experience and pacing

- **Before:** worry at a pale, knee-high crop.
- **During:** analysis and intent - rate, timing, method, weather.
- **After:** either the rows go dark green or the report explains why the response was small; both are informative.
- **Peak and ending:** the harvest nutrition line is the ending; the green-up is the pleasant middle, not the proof.

## Juice and feedback moments

- **Application queued** (level 1): the plan-queue card appears with the scheduled day and inventory drops; reduced motion: instant card; sound: none.
- **Crop greens up after the pass** (level 3): the field tile deepens over a few days; reduced motion: a stage chip change instead of colour; sound: none.
- **Rate out of band** (level 1): the warning bar names `1.4x the crop target - burn risk`; reduced motion: same; sound: none.

## Open questions

- Should the player see a single number for N need, or a range with the weather-driven uncertainty?
- Does the split-pass comparison teach retention better as a bar or as dollars?
- At harvest, how strongly should the report attribute yield to nitrogen without overclaiming?

## Acceptance criteria

- [ ] A student can buy nitrogen, apply it, and explain why the rate and timing they chose were good or bad.
- [ ] The preview shows both retention and leaching risk before the pass is queued.
- [ ] A split application visibly retains more than one large pass in the preview.
- [ ] Over-application and out-of-window attempts are warned or refused with a specific reason.
- [ ] The harvest report connects the season's nitrogen to a yield outcome.
- [ ] Inventory and cash move exactly once per purchase or application.
- [ ] No rejected action consumes inventory or cash.

## Core dependencies (out of scope)

- The uptake curve, retention model, burn and leaching penalties, yield response and expiry rules are engine-owned.
- A published maximum application rate does not exist in the core yet; until it does, the UI can only warn, not promise a hard limit.
- Reference crop nitrogen needs and removal rates come from the catalog.
