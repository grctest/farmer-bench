# Multi-year climate regime - gameplay UX prompt

> Adapted from `prompts/environmental-prompts/19-multi-year-climate-regime-farmer.md`. Focus: the Guided Farm experience of reading a multi-year wet/dry/heat/cool baseline, planning across years, and living with whiplash.

## Player fantasy

You are not farming one season; you are farming a run of them. You want to feel the climate's mood - a wet decade that makes drainage precious, a hot run that punishes the planting date that worked last year - and to plan with that memory instead of reacting to each forecast alone. The almanac is the artifact you love.

## Goals

- **Read the baseline**: the current year's regime label (wet, dry, heat, cool) and the catalog-backed outlook on the climate desk, with the years behind it.
- **See persistence**: the regime advances across years with wet/dry persistence and whiplash suppression, shown as a run rather than a random label each spring.
- **Connect baseline to weather**: the regime's effect on daily temperature and rain visible in the season, so the label is not decoration.
- **Plan against it**: crop and planting-date choices that respond to the regime, with the expected fit shown and the result carried to yield.
- **Use the advanced controls**: regime tools reachable on the public surface when the player wants to inspect or pin a run.
- **Learn whiplash**: when a wet year flips to dry, the card explains the damped swing and what it means for the plan.
- **Score the run**: the season recap compares the regime's promise with the farm's result.

## Where it appears

- **Guided Farm:** the climate desk with the regime ribbon (this year plus prior years), the almanac card, the planting planner's regime-fit hint and journal notes at a regime change.
- **Manual:** `get_climate`, `get_field_status` and the advanced-systems regime forms with year and regime inputs - brief.
- **AI cockpit:** the climate view with the regime sequence, persistence inputs, the tools called and the resulting weather deltas - brief.

## Core loop

1. **Notice** the year's regime on the ribbon and the outlook's uncertainty band.
2. **Choose** a crop and planting window that fits - or deliberately bets against - the baseline.
3. **Confirm** the plan with the regime-fit note and the weather risk in view.
4. **See** the season unfold under the regime, with wet/dry or heat/cool stretches annotated in the journal.
5. **Review** at year end: did the baseline hold, flip, or whiplash - and what will next year inherit?

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Read the regime | Climate desk > Ribbon | - | Regime label, prior years, outlook band and confidence |
| Inspect persistence | Ribbon > Year detail | Year | Regime, its source and the whiplash note |
| Plan a crop | Planting planner | Crop, field, window | Regime-fit hint and weather risk preview |
| Inspect the sequence | Manual / cockpit regime form | Years, seed | The catalog-backed run with labels and transitions |
| Pin a regime | Advanced tools > Regime | Year, regime | Applies the run for inspection or practice; result shown |
| Review the run | Season recap | - | Regime days, plan fit and the farm result |

- Pin dialog controls: the year is a bounded whole-number input (the run's first year to the current year) defaulted to this year, and the regime is a picker from the catalog with the label and a one-line meaning per option; the seed is a text field prefilled with the current seed and a "same sequence as" note, and pinning states that it changes the practice run only.

## Screens and panels

- **Regime ribbon:** one chip per year, colour + word (Wet / Dry / Heat / Cool), with a wavy connector marking a whiplash year; the current year is outlined, not just brighter.
- **Almanac card:** the current regime in plain language ("A wet run, year 2 of 3: more rain days and softer heat"), the catalog source, and an outlook band rather than a point.
- **Year detail drawer:** regime, persistence inputs, the whiplash suppression note, and which daily weather fields it shifts (rain, temperature).
- **Planting planner hint:** a small fit chip (good / neutral / poor) with the reason ("heat regime: early window risks flowering heat") - an estimate, clearly labelled.
- **Regime change journal entry:** "The run turned wet after three dry years; the swing was damped by whiplash suppression."
- **Empty state:** "No regime history yet. The first year is drawn from the catalog; the ribbon fills as years turn."
- **Unavailable state:** if no outlook is published for next year, the almanac says "Outlook unavailable" rather than inventing one.

## Feedback and consequences

- **Before commitment:** the regime label, the fit hint as an estimate, the planting window and the forecast band with uncertainty.
- **After commitment:** the plan in the queue, the journal note, and the weather that follows.
- **Warnings:** a whiplash transition, a regime shift mid-plan, a crop poorly matched to the baseline.
- **Never hide:** that the outlook is probabilistic, that persistence can fail, or that the fit hint is a projection rather than a guarantee.

- **In-dialog receipt:** pinning a regime ends on a receipt inside the dialog - the year, the regime, the seed and the note that only the practice run changed - with "Inspect another year" and "Done"; the real run's record is one click away.

## Progression and unlocks

- **New player:** the ribbon shows this year; the almanac explains the label in one sentence.
- **Mid game:** persistence and whiplash appear once a second year begins; the planner hint unlocks with the second planting.
- **Later:** the advanced regime form and multi-year comparison, so a student can test a hypothesis across seeds.

## Failure and recovery

- "The regime form is not available in this mode." -> names the mode and the Manual path.
- "That regime is not in the catalog." -> lists the available regimes.
- "No outlook is published for next year." -> honest unavailable state with the reason.
- "That year has already passed and cannot be re-pinned." -> the detail drawer shows its record.
- Every rejection stays in the journal with a plain reason and the next valid action.

## Workers and automation

- Regime inspection is not crew work; if an advisor or automation reads the outlook, it appears in the cockpit with the calls and the confidence, never as an invisible change.
- A plan queued for a future window shows which regime assumption it was built on and flags when that assumption changes.

## Accessibility and comfort

- The ribbon is keyboard-navigable, each chip reading "year, regime, whiplash yes or no".
- Regime is never colour alone: each chip carries its word and an icon.
- The outlook shows a band and a confidence word, not a single number.
- Reduced motion: the ribbon updates in place without sliding.
- Plain language for "regime", "persistence" and "whiplash" with first-use tooltips.

- The regime ribbon is reachable by arrow keys at 360 px with no horizontal overflow - it scrolls inside its own row with the current chip kept in view - and each chip is at least 44 px tall.
- Axe serious/critical clean on the climate desk with the pin dialog open; each ribbon chip's accessible name is its visible text ("Year 3, wet, whiplash"), and the whiplash connector is described in words, not only as a bend.

## Player mental model and learnability

- **Prerequisites:** weather varies year to year; a run of similar years is different from a single forecast.
- **Likely misconception:** "The label tells me this year's weather." It shifts the baseline; daily weather still varies inside it, and the almanac says so.
- **First success:** reading the ribbon and correctly predicting that a wet run means more rain days.
- **Teaching order:** label -> almanac sentence -> ribbon history -> persistence -> whiplash -> planning hint.
- **Safe practice:** practice mode with the regime form; pinning a regime changes only the practice run.

## Usability risks

- **The regime label is read as a forecast** - prevention: the almanac calls it a baseline with an outlook band; recovery: the season shows the daily weather inside it.
- **A whiplash year looks like a bug** - prevention: the connector and the journal line explain the damped swing; recovery: the year detail shows the inputs.
- **The fit hint is taken as advice** - prevention: label it an estimate with reasons; recovery: the recap compares hint and result.
- **Trust risk:** a regime sequence that changes on reload - prevention: show the seed and the catalog source; recovery: the sequence view is reproducible.

- **A missing outlook read as "normal year"** - prevention: "Outlook unavailable" renders distinctly from a neutral regime and names the reason; recovery: the current regime and history still stand.
- **The pin dialog silently changing the real run** - prevention: the dialog states "practice run only" next to the button and the receipt repeats it; recovery: the real run's year detail is one click from the receipt.

## Emotional experience and pacing

- **Before:** curiosity - what kind of run is this?
- **During:** a slow strategic hum as the player matches plans to the baseline and watches a year turn.
- **After:** perspective - the season is one line in a longer story.
- **Peak and ending:** the peak is a whiplash year that rewards a flexible plan; the ending is the multi-year recap. Remove the feeling that a single bad year is the whole game.

## Juice and feedback moments

- **New year ribbon chip** (level 2): the chip settles in with its regime word and the connector draws; reduced motion: chip appears with the word; sound: one soft calendar tick, opt-in.
- **Whiplash transition** (level 3): the ribbon bends and the almanac rewrites its sentence; reduced motion: static connector plus the journal line; sound: a low weather swell, opt-in.
- **Plan fits the regime** (level 2): the fit chip warms and a short reason line appears; reduced motion: static chip; sound: none.

## Open questions

- Does a student read a ribbon faster than a small table of years?
- Should the planning hint show expected yield impact, or only a fit word, to avoid false precision?
- How should a regime shift mid-season be announced without feeling like a rug pull?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The climate desk shows the current regime label, prior years and the catalog source.
- [ ] Persistence and whiplash are explained in plain language at the year detail.
- [ ] The outlook is shown as an uncertain band, never a point forecast.
- [ ] The planting planner shows a regime-fit estimate with its reason.
- [ ] The advanced regime form is reachable in Manual and the cockpit.
- [ ] An unpublished outlook shows an honest unavailable state.

- [ ] Pinning a regime ends in an in-dialog receipt naming the year, regime, seed and that only the practice run changed.
- [ ] The pin dialog bounds the year to the run's years, lists regimes from the catalog with their meaning, and prefills the seed.
- [ ] A missing outlook reads "Outlook unavailable" with its reason, distinct from a neutral regime.
- [ ] The ribbon at 360 px has no horizontal overflow, the pin dialog is axe serious/critical clean, and each chip's accessible name is its visible text.
- [ ] A test names the behaviour: the same seed reproduces the same regime sequence.

## Core dependencies (out of scope)

- The regime catalog, sequence generator, persistence and whiplash suppression are engine authority.
- Applying a regime to daily weather is engine physics; the UI never recomputes it.
- Any planning advice the engine does not publish stays unavailable rather than being invented by the UI.
