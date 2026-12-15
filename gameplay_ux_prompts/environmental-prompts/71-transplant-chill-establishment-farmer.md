# Transplant chill and establishment - gameplay UX prompt

> Adapted from `prompts/environmental-prompts/71-transplant-chill-establishment-farmer.md`. Focus: the Guided Farm experience of raising a nursery batch, reading the night cold before hand-off, and living with the establishment the field actually gets.

## Player fantasy

You raised the plugs yourself, and now the field will judge them. You want the hand-off to feel like a real risk decision: a tray of ready transplants, a cold night in the forecast, a warm window two days later, and an establishment number that decides the stand. The nursery should feel like a place you know, not a menu.

## Goals

- **Read the batch**: readiness, plug count, night temperature and the planting window before hand-off.
- **See the chill factor**: establishment derived from the seeded night cold - not a caller bonus - with the factor shown as an estimate.
- **Hand off cleanly**: one batch consumed once, and the field population set from the persisted factor.
- **Carry the consequence**: a chill-reduced population changes stand quality and eventual grade through the planting settlement.
- **Compare windows**: tonight versus the next warm night, with the expected establishment difference.
- **Score the season**: a fixed-seed cold night shows a real yield and cash loss against a warm counterfactual.

## Where it appears

- **Guided Farm:** the nursery desk with batch cards, the hand-off dialog with the night forecast, the field stand card and the season recap.
- **Manual:** nursery, transplant and field forms with batch and field pickers; night temperature and factor in the batch view - brief.
- **AI cockpit:** the batch view with readiness, night temperature, the factor, the hand-off call and the resulting population - brief.

## Core loop

1. **Notice** the batch readiness and the night forecast.
2. **Choose** to hand off tonight, wait for a warmer night, or hold the batch.
3. **Confirm** the hand-off with the expected establishment and the field window in view.
4. **See** the population and stand result, with the journal line naming the night temperature.
5. **Plan** the next batch around the cold risk.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Read a batch | Nursery desk > Batch | - | Readiness, plugs, age, night temperature, window |
| Check the night | Batch card > Forecast | - | Night low band, frost risk and uncertainty |
| Hand off | Batch > Transplant | Field, date | Consumes the batch; sets population from the factor |
| Wait | Batch > Hold | - | Keeps the batch; shows the next window |
| Inspect the stand | Field card > Stand | - | Population, establishment and quality |
| Review | Season recap | - | Cold-night outcome against the counterfactual |

- **Control specificity:** the hand-off dialog is a batch picker (crop, plugs ready, age) plus a field picker (name, acres, prepared state) and a date select limited to the window; the night is chosen from a short list of candidate nights with each night's low band, not from a free date field.
- **Bounds, units, defaults:** the date defaults to tonight when the batch is ready and frost-free, otherwise to the next warm night; plugs are read-only (the batch is consumed whole), night low in °C with its band, establishment in %.
- **Picker over id:** batches and fields are chosen by crop, plugs and readiness, never by a batch id; a completed hand-off shows the field and date on the card rather than an id.

## Screens and panels

- **Batch card:** tray count, readiness percent, age, a night-temperature dial and the planting window with a frost flag.
- **Hand-off dialog:** field, date, night low (band), expected establishment as an estimate, the population that implies, and the warm-window alternative.
- **Stand card:** emerged population against target, establishment percent and the quality effect.
- **Nursery desk summary:** batches by readiness, plugs available and the next window.
- **Recap comparison:** this hand-off against a warm counterfactual, with yield and cash.
- **Empty state:** "No batches ready. The nursery grows plugs; the hand-off card opens when a batch is ready."

## Feedback and consequences

- **Before commitment:** night band, expected establishment, population and the warm-window alternative.
- **After commitment:** the stand result, the journal line and the field card update.
- **Warnings:** frost risk, a batch aging past its window, a cold night on a hand-off date.
- **Never hide:** that establishment is an estimate, the batch consumption, or the cost of waiting.
- **In-dialog receipt:** the hand-off ends on a receipt in the dialog - batch, field, date, night low, establishment, population set - with "Plant another batch" before Done.
- **The deal is visible before commitment:** the dialog shows tonight's expected establishment and population beside the warm-window alternative's, both as estimates, so the cold-night choice is compared before Confirm.

## Progression and unlocks

- **New player:** one batch and a warm night.
- **Mid game:** the cold-night decision and the window comparison.
- **Later:** multiple batches and a season of hand-off timing.

## Failure and recovery

- "The batch is not ready: 60% of plugs are hardened off." -> shows the remaining days.
- "That batch was already transplanted." -> the card shows the field and date.
- "The field is not prepared for transplant." -> links to the field prep.
- "Frost is expected tonight; the stand may fail." -> offers the warm window.
- Every refusal stays in the journal with the reason and the next valid action.

## Workers and automation

- Transplanting is a work order with crew and a machine; the queue shows the batch, the field and the window.
- Automation can hold a batch when frost is forecast, but the hand-off commit stays explicit.

## Accessibility and comfort

- The night temperature is a number with a band and a frost word, not colour alone.
- Establishment and population use percentages with tabular figures.
- The dialog is keyboard-navigable with the warm window as an equal option.
- Reduced motion: the stand fills without animation.
- Plain language for "establishment", "hardening off" and "plug" with tooltips.
- Keyboard: Batch card -> Transplant -> field picker -> date/night select -> Review -> Confirm, with Escape closing the dialog and focus returning to the batch card; Hold is reachable without leaving the dialog.
- 360 px: the batch card and the hand-off dialog stack in one column; the night dial, the comparison rows and the field picker fit without horizontal overflow, and the Confirm and Hold buttons are 44 px targets.
- The night dial pairs the frost word with the number and band, and the establishment estimate's accessible name includes its percentage and "estimate"; axe is clean with the dialog open.

## Player mental model and learnability

- **Prerequisites:** transplants need to root; cold nights slow or kill establishment; a batch is finite.
- **Likely misconception:** "If the batch is ready, plant it." Readiness is not the same as a safe night - the hand-off dialog shows both.
- **First success:** a warm hand-off producing a full stand.
- **Teaching order:** batch readiness -> night forecast -> factor -> hand-off -> stand -> counterfactual.
- **Safe practice:** practice mode with a hardy crop and a mild first night.

## Usability risks

- **The factor is read as a guarantee** - prevention: label it an estimate with the night band; recovery: the stand result reconciles.
- **The batch is double-consumed** - prevention: the dialog shows the one batch and the field; recovery: the card shows the completed hand-off.
- **The warm-window cost is hidden** - prevention: show the batch aging and the next window; recovery: a hold option with its risk.
- **Trust risk:** a population that disagrees with the factor shown - prevention: the stand card displays the factor and the population together.
- **A frost night is disabled with no reason** - prevention: if a night is not plantable the option carries "frost expected - stand may fail" and the warm window stays selectable; recovery: the dialog offers Hold with the aging risk and the next window.
- **The establishment estimate is read as the stand** - prevention: the dialog labels it an estimate against the night band and shows the population it implies as an estimate too; recovery: the stand card posts the settled population.
- **A batch already transplanted is offered again** - prevention: the batch picker removes consumed batches and the card shows the completed hand-off; recovery: the journal names the field and date.

## Emotional experience and pacing

- **Before:** parental pride in the trays.
- **During:** a focused decision as the frost band narrows.
- **After:** either the satisfaction of a full stand or the quiet lesson of a cold night.
- **Peak and ending:** the peak is the hand-off confirmation; the ending is the stand card. Remove the feeling that the weather is arbitrary.

## Juice and feedback moments

- **Batch reaches ready** (level 2): the tray card fills and the ready chip appears; reduced motion: static chip; sound: a soft chime, opt-in.
- **Hand-off completes** (level 3): the plugs set into the field and the stand meter fills; reduced motion: final meter; sound: one planter pass, opt-in.
- **Frost warning** (level 2): the night dial turns to a frost word with the warm alternative; reduced motion: static card; sound: one low note, opt-in.

## Open questions

- How much of the establishment formula should the player see, versus only its inputs?
- Should the nursery be a separate desk or a tab on the field desk?
- Is a warm counterfactual best shown in the recap or immediately after hand-off?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The batch card shows readiness, plugs, night temperature and the window.
- [ ] Establishment is derived from the night weather, not a caller-supplied bonus.
- [ ] One hand-off consumes one batch exactly once.
- [ ] The stand population and quality effect appear after hand-off.
- [ ] The recap shows a warm-window counterfactual.
- [ ] Forecast uncertainty and unpublished values are shown honestly.
- [ ] No raw tool name, JSON or batch id appears in the hand-off dialog; batch and field are pickers showing crop, plugs and readiness.
- [ ] The night is chosen from candidate nights with low bands, and the establishment figure is unit-labelled and labelled an estimate.
- [ ] The dialog compares tonight with the warm window before Confirm, and the receipt repeats the night low and the settled stand afterwards.
- [ ] At 360 px the dialog has no horizontal overflow, Confirm and Hold are 44 px, and axe is clean with it open.
- [ ] A test names the behaviour: a frost night lowers the persisted establishment, one hand-off consumes the batch exactly once, and the stand card shows the factor with the population.

## Core dependencies (out of scope)

- Establishment from night temperature, batch consumption and population are engine transplant rules.
- Night temperature comes from engine weather; the UI shows the band and the frost flag.
- Yield and NAV effects remain engine settlement.
