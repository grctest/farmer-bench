# Compost - gameplay UX prompt

> Adapted from `prompts/plan-prompt/input-04-compost.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

You spread compost on a tired field and the soil keeps giving back all year: it holds water better, feeds the crop slowly and leaves the ground healthier than it found it. It is the rare purchase that feels like an investment in the dirt itself.

## Goals

- Present compost as a soil amendment with a clear profile: what it gives, how long it lasts and what it costs.
- Let the player buy it, apply it, and then see it as an active effect on the field, not a one-off receipt.
- Show the slow-release nature: benefits accrue over the season rather than on the application day.
- Keep stacking honest: the field shows how many amendments are active and how much headroom remains.
- Connect the amendment to the harvest and to the field's long-term quality.

## Where it appears

- **Guided Farm:** `Amendments` section in the field drawer; `Compost` card in the Shop > Inputs shelf; a `Build organic matter` suggestion before cover crops or planting; an active-amendment chip on the field card.
- **Manual:** `More tools` -> `Nutrients` -> `Apply soil amendment`; amendment picker with profile and duration; field amendment list.
- **AI cockpit:** a soil-amendment timeline with product, cost, effect and remaining days.

## Core loop

1. **Notice** - the field card says `Low water holding` or the season report flags declining organic matter.
2. **Compare** - open the Amendments section and read the compost profile against the other amendments: effect lines, duration and price per acre.
3. **Preview** - choose acres and see the cost, the expected effect and the amendment slots it will use.
4. **Apply** - confirm; the load goes to the plan queue and the field shows `Compost active - 365 days`.
5. **See it work** - as the season advances the water-holding and nutrient effects show on the field card, and the harvest report compares the treated field with its history.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Buy compost | Shop > Inputs | Quantity | Debits cash once, adds inventory |
| Apply compost | Field -> Amendments | Field, acres | Queues the application, consumes inventory |
| Compare amendments | Amendments section | - | Side-by-side profiles, durations and prices |
| View active amendments | Field drawer | - | List with effect, start day, remaining days, slots used |
| Plan next season | Amendments section | - | Shows which amendments expire before planting |

- Acres is a bounded stepper defaulted to the whole field with a `$42/acre` readout, clamped to the field size; the field is a picker showing its active amendments and slots left, and the amendment is chosen by name and profile rather than an id.

## Screens and panels

- **Amendment card:** name, source line, three effect rows (nutrient uptake, water holding, slow nitrogen), `Lasts 365 days`, `$42/acre`, and an `Apply` button.
- **Active amendments list:** one row per amendment with a duration bar, `Day 20 of 365`, the effect summary, and `Expires before next planting` as a warning chip.
- **Stacking meter:** `3 of 6 amendment slots used - uptake factor 1.06 of 1.20`.
- **Comparison drawer:** compost vs biochar vs biologicals on price, duration and effect, so the player can choose by intent.
- **History:** amendments by field and season with cost and the following harvest result.
- **Empty state:** `No amendments on this field yet` with a `Compare amendments` button.

## Feedback and consequences

- **Before commitment:** cost per acre and total, the effect summary, duration, slots after applying, and the stacking cap status.
- **On application:** inventory down, cash down once, a journal line, and an active chip on the field card.
- **During the season:** the duration bar shrinks and the effect appears in the field's water-holding and nutrient readings.
- **At expiry:** an Inbox note `Compost on Field 2 expires in 14 days` with `Renew` or `Let it lapse`.
- **At harvest:** the season report compares yield and quality with the field's own history, not with a scripted ideal.
- **In-dialog receipt:** applying ends on a receipt with acres, cost, the slots after and the expiry date, with `Amend another field` beside `Done`.
- **The deal before the commitment:** the preview shows acres, cost per acre and total, the three effect rows, duration, slots after and the cap status together, and the effect sizes are labelled estimates until the season report.

## Progression and unlocks

- Unlocks with the first soil test or the `Build the soil` objective.
- Tutorial 1: compare two amendments. Tutorial 2: apply compost and find it on the field. Tutorial 3: read the expiry notice and renew.
- Later layers: a multi-field amendment plan, a cover-crop-plus-compost rotation, and a `Soil builder` badge.

## Failure and recovery

- `No amendment slots left on this field (6 of 6).` Shows the active list and the next expiry date.
- `No compost in inventory.` Offers `Buy` and keeps the form filled.
- `Not enough cash for this load.` Shows the gap and offers fewer acres.
- `This field is frozen.` Offers the next workable day.
- A rejected application changes no soil, inventory or cash.

## Workers and automation

- Spreading runs as a work order with a machine and crew; the plan queue shows hours and fuel.
- Automation can remind the player before an amendment expires; applying stays a confirmed action.
- In AI mode the cockpit shows which amendment the model chose, why, and the slots it expected to use.

## Accessibility and comfort

- Effect rows are text summaries, not icons alone; duration is shown in days and as a bar.
- Prices show per acre and in total, with units.
- The comparison drawer is a real table with headers and keyboard navigation.
- Reduced motion keeps duration bars static per tick.
- Colour-blind-safe chips for `active`, `expiring` and `expired`.
- At 360 px the amendment card, stacking meter and comparison drawer stack in one column with no horizontal overflow, and the acres stepper keeps 44 px targets.
- Axe is clean with the amendment dialog open (no serious/critical); each effect row's text is its accessible name, and the duration bar is announced as `Day N of 365`.

## Player mental model and learnability

- **Prerequisites:** the student knows soil can be amended and that organic matter helps water holding and slow-release nutrients.
- **Likely misconception:** compost is a one-day fertilizer hit. The card must show the three effect rows, the 365-day duration and the benefit accruing over the season.
- **First success:** apply compost to one field and find the active chip with its duration bar on the field card the same day.
- **Teaching order:** compare amendments, apply compost, find the active effect, read the expiry notice, renew or lapse.
- **Safe practice:** comparing several amendments in the drawer before spending anything.

## Usability risks

- **Ignoring the stacking cap** - prevention: the stacking meter shows slots used and the uptake factor against 1.20 before applying; recovery: the refusal shows the active list and the next expiry date.
- **Forgetting an amendment expires** - prevention: an Inbox note 14 days before expiry with `Renew` and `Let it lapse`; recovery: the active list keeps the expiry date visible.
- **Expecting an instant yield jump** - prevention: the effect rows describe slow nitrogen and water holding, not a one-day boost; recovery: the season report compares the field with its own history.
- **The stacking uplift read as linear** - prevention: the meter shows `1.06 of 1.20` with the cap marked and says more amendments stop helping past the cap; recovery: the refusal names which amendment to let lapse first.
- **An expiring amendment silently vanishing from the field card** - prevention: an `expiring` chip with the date stays visible 14 days out; recovery: the Inbox note offers `Renew` or `Let it lapse` and the history keeps the lapse.

## Emotional experience and pacing

- **Before:** a tired field and a wish to build rather than dose.
- **During:** considered comparison of price, duration and effect.
- **After:** quiet satisfaction as the duration bar and effect readings persist through the season.
- **Peak and ending:** the harvest comparison with the field's own history is the ending; renewal day is a small peak.

## Juice and feedback moments

- **Compost applied** (level 2): the active chip appears and the duration bar begins at `Day 20 of 365`; reduced motion: instant chip; sound: none.
- **Stacking meter update** (level 1): the slots and uptake factor numbers change with the cap marked; reduced motion: same; sound: none.
- **Expiry notice** (level 1): an Inbox note with the two actions; reduced motion: same; sound: none.

## Open questions

- Are three effect rows understandable without a legend, or should each have a one-line gloss?
- Should the 365-day clock pause in winter, or run straight through the year?
- Would a seasonal soil-improvement summary teach the slow benefit better than the harvest report alone?

## Acceptance criteria

- [ ] A student can explain what compost does, how long it lasts and what it costs.
- [ ] An applied amendment appears on the field with a running duration and can be found again later.
- [ ] The stacking meter shows slots and the uptake cap before the player commits.
- [ ] Expiry produces an actionable notice, not a silent disappearance.
- [ ] The harvest report compares the treated field with its own history.
- [ ] Rejections are specific and non-destructive.
- [ ] No raw tool name, JSON or amendment id appears on the compost surface; amendments are compared and chosen by name and profile.
- [ ] Acres and cost are bounded, unit-labelled (`ac`, `$`) and defaulted to the whole field, and effect sizes are labelled estimates.
- [ ] The preview shows acres, cost, effect rows, duration, slots after and the cap status together, and applying ends in a receipt.
- [ ] An expiring amendment shows an `expiring` chip with its date before it lapses; a test names that behaviour.
- [ ] At 360 px the dialog has no horizontal overflow and axe is clean with it open.

## Core dependencies (out of scope)

- The amendment profiles, effect sizes, duration, stacking caps and nutrient-credit maths are engine-owned.
- Whether compost is a catalog SKU or an engine profile is a catalog decision; the UI must not promise a purchasable item that does not exist.
- The 365-day duration and its persistence across the year boundary are engine state.
