# Biochar - gameplay UX prompt

> Adapted from `prompts/plan-prompt/input-05-biochar.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

You pay a lot for a load of black, crumbly char and work it into one field. It looks like nothing happened - until the dry spell, when that field holds its water, and the next season, when it is still better. This is the one input you buy for the land, not for the crop.

## Goals

- Present biochar as a premium, long-lived amendment whose value is multi-season.
- Make the price feel real and the commitment deliberate: it is expensive per acre and the benefit is slow.
- Show the two-season duration plainly: the effect belongs to the field and survives crop changes.
- Keep stacking honest: slots and the uptake cap are visible before purchase.
- Teach the stewardship question: improving land you lease is a different bet from improving land you own.

## Where it appears

- **Guided Farm:** `Biochar` card in Shop > Inputs > Amendments; `Amendments` section in the field drawer with a two-season timeline; a `Long-term soil investment` suggestion on low-organic ground.
- **Manual:** `More tools` -> `Nutrients` -> `Apply soil amendment`; biochar profile; active amendment list.
- **AI cockpit:** an amendment timeline with the model's reasoning about cost vs multi-season payoff.

## Core loop

1. **Notice** - the field card shows low water holding or a declining organic-matter trend.
2. **Compare** - open Amendments: biochar costs more than compost but lasts 730 days and holds more water.
3. **Decide** - the preview shows cost, effect, slots used and a two-season strip (`Season 1: 100%`, `Season 2: 100%`).
4. **Apply** - confirm, and the field shows `Biochar active - 730 days`.
5. **Reap** - the next dry spell shows better water holding, and the following season the chip is still there with the remaining days.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Buy biochar | Shop > Inputs | Quantity | Debits cash once, adds inventory |
| Apply biochar | Field -> Amendments | Field, acres | Queues the application, consumes inventory |
| Compare amendments | Amendments section | - | Shows price, duration and effects side by side |
| View duration | Field drawer | - | Two-season timeline with remaining days |
| View stacking | Amendments section | - | Slots used and uptake factor headroom |

- Acres is a bounded stepper defaulted to the whole field with a live `$98/acre` total, clamped to the field size; the field picker shows its active amendments, slots left and whether it is leased, and the amendment is chosen by name rather than an id.

## Screens and panels

- **Biochar card:** `$98/acre`, `Lasts 730 days - two seasons`, effect rows (nutrient uptake, water holding), and a short note that the benefit stays with the field.
- **Two-season timeline:** Season 1 and Season 2 bars with the remaining days, so the player sees the investment span.
- **Active amendment row:** duration bar, `Day 120 of 730`, effect summary, `Expires Day 850`.
- **Stacking meter:** slots used of the maximum and the current uptake factor against the cap.
- **Decision helper:** for leased fields, a neutral line: `This field is leased. Soil improvements stay with the land.` with `Learn more`.
- **History:** amendments by field and season with the harvest trend.
- **Empty state:** `No long-term amendments on this field`.

## Feedback and consequences

- **Before commitment:** total and per-acre cost, effect summary, duration, slots after applying, and whether the cap will be hit.
- **On application:** inventory down, cash down once, a journal line, and the active chip.
- **Across seasons:** the duration bar persists through the year boundary; an Inbox note warns 30 days before expiry with `Renew` or `Lapse`.
- **At harvest:** the season report compares the field with its own history and shows whether the water-holding effect showed up in a dry year.
- **Warning:** `This purchase is larger than this season's expected return - the value is in the second season`.
- **In-dialog receipt:** applying ends on a receipt with acres, total cost, the slots after, the expiry day and the two-season strip, with `Amend another field` beside `Done`.
- **The deal before the commitment:** the preview shows acres, per-acre and total cost, effect rows, duration, slots after, cap status and the lease note when the field is leased, all in one block.

## Progression and unlocks

- Unlocks after the first amendment or the `Invest in the land` objective.
- Tutorial 1: compare compost and biochar. Tutorial 2: apply biochar and find the two-season timeline. Tutorial 3: check it survived the year boundary.
- Later layers: a long-term soil plan across fields, and a `Land steward` badge for a field improved for two seasons.

## Failure and recovery

- `No amendment slots left on this field.` Shows the active list and next expiry.
- `No biochar in inventory.` Offers `Buy` and keeps the form filled.
- `Not enough cash - this load needs $X more.` Offers fewer acres or another field.
- `This field is frozen.` Offers the next workable day.
- A rejected application changes no soil, inventory or cash.

## Workers and automation

- Application runs as a work order with a machine and crew; the plan queue shows hours and fuel.
- Automation can remind the player before expiry; renewal stays a confirmed action.
- In AI mode the cockpit shows the model's choice, the multi-season reasoning and the slots it expected.

## Accessibility and comfort

- Duration is shown as days and as a season strip, with text labels on each segment.
- Costs show per acre and total, with units; effect rows are sentences, not icons.
- The timeline is keyboard-readable and the comparison table has headers.
- Reduced motion keeps bars static per tick.
- The lease note is plain text with a link, not a warning colour alone.
- At 360 px the biochar card, the two-season timeline and the stacking meter stack in one column with no horizontal overflow, and the acres stepper keeps 44 px targets.
- Axe is clean with the amendment dialog open (no serious/critical); the season strip segments are announced as text (`Season 1: 100%`) and the lease note reads as a sentence.

## Player mental model and learnability

- **Prerequisites:** the student has seen at least one amendment and knows amendments occupy slots on a field.
- **Likely misconception:** biochar is just expensive compost. The comparison must show it lasts 730 days across two seasons while compost lasts 365, and that the benefit attaches to the field.
- **First success:** apply biochar and find the two-season timeline with `Biochar active - 730 days` persisting after a crop change.
- **Teaching order:** compare compost and biochar, read the two-season strip, apply, check the chip after the year boundary.
- **Safe practice:** the comparison drawer, where $98 per acre can be weighed against compost's profile without buying.

## Usability risks

- **Buying more than the cap allows** - prevention: the stacking meter shows slots and the uptake factor before purchase; recovery: the refusal shows the active list and next expiry.
- **Regretting the spend in season one** - prevention: the warning says the value is in the second season and the timeline shows both; recovery: the history keeps the two-season harvest trend so the payoff is visible later.
- **Improving leased land unknowingly** - prevention: a neutral lease note on the field with `Learn more`; recovery: the decision is made before applying, not after.
- **Reading the two-season strip as guaranteed returns** - prevention: the strip shows duration, not dollars, and the warning separates the multi-season value from this season's return; recovery: the history keeps the two-season harvest trend so the payoff is judged on evidence.
- **A capacity or slot figure read from stale state** - prevention: the preview recomputes slots and the cap when the dialog opens and says when the field changed since the card was drawn; recovery: the refusal shows the current active list and next expiry.

## Emotional experience and pacing

- **Before:** the tension of a large, slow purchase.
- **During:** deliberate commitment - acres, cost, slots, duration.
- **After:** patience rewarded across the dry spell and into the second season.
- **Peak and ending:** the second-season chip still showing remaining days is the ending; the dry-spell water holding is the quiet peak.

## Juice and feedback moments

- **Biochar applied** (level 2): the two-season timeline fills its first segment and the chip appears; reduced motion: instant timeline; sound: none.
- **Year boundary survived** (level 3): the chip stays with the remaining days and the second-season segment lights; reduced motion: static segment highlight; sound: none.
- **Cap reached warning** (level 1): the preview shows the uptake factor flat at the cap; reduced motion: same; sound: none.

## Open questions

- Should the game model any compensation for soil improvements on leased land, or only state them?
- Is a two-season strip clear enough, or does the player need a dollar-per-season comparison?
- What harvest evidence would convince a student that biochar helped in a dry year?

## Acceptance criteria

- [ ] A student can explain why biochar costs more than compost and why it might still be worth it.
- [ ] The two-season duration is visible before purchase and after application.
- [ ] The stacking cap is shown before the player commits.
- [ ] The effect persists across the year boundary and the chip still shows the remaining days.
- [ ] An expiry reminder appears before it lapses.
- [ ] Rejections are specific and non-destructive.
- [ ] No raw tool name, JSON or amendment id appears on the biochar surface; amendments are chosen by name with their profile.
- [ ] Acres and cost are bounded, unit-labelled (`ac`, `$`) and defaulted to the whole field; the two-season strip is labelled as duration, not a dollar guarantee.
- [ ] The preview shows acres, per-acre and total cost, duration, slots after, cap status and the lease note together, and applying ends in a receipt.
- [ ] The chip survives the year boundary with its remaining days and the expiry reminder fires before it lapses; a test names that.
- [ ] At 360 px the dialog has no horizontal overflow and axe is clean with it open.

## Core dependencies (out of scope)

- The biochar profile, effect sizes, 730-day duration, stacking caps and nutrient effects are engine-owned.
- Whether biochar is a catalog SKU or an engine profile is a catalog decision.
- Lease compensation for soil improvements is not modelled; the UI only states that improvements attach to the field.
