# Transplant chill and establishment - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/environmental-prompts/71-transplant-chill-establishment-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Not supported - the engine raises bounded nursery batches and derives establishment from batch health times the seeded night temperature, and a nursery projection exists, but the dashboard has no nursery desk, batch card, night forecast, hand-off dialog or stand reconciliation; the tools are reachable only in Manual or the tool index, and the projected batch view is dropped before it reaches the frontend.

## What the prompt asks for

- Read the batch before hand-off: readiness, plug count, night temperature and the planting window.
- See the chill factor as establishment derived from the seeded night cold, labelled an estimate, not a caller bonus.
- Hand off cleanly: one batch consumed once, population set from the persisted factor.
- Carry the consequence: a chill-reduced population changes stand quality and eventual grade through the planting settlement.
- Compare windows: tonight versus the next warm night with the expected establishment difference.
- Score the season: a fixed-seed cold night against a warm counterfactual, with yield and cash.
- Warnings for frost, an aging batch and a cold hand-off night; never hide the batch consumption or the cost of waiting.
- Accessibility: night temperature as number plus band plus frost word, tabular percentages, keyboard dialog with the warm window as an equal option, reduced motion, plain-language tooltips.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Batch card: readiness, plugs, age, night temperature, window | no | partial | partial | `transplantView` publishes batch id, crop, cells, health and ready dates (`observe-views.ts:5096-5135`); it has no night temperature and no frontend consumer; `raise_transplants` returns the batch (`crop-animal-expansion.ts:845-877`) |
| Night forecast with frost band and uncertainty | no | no | no | Seven-day `tMinC`/`tMaxC` exist in `TurnContext.weather.days` (`observation.ts:1118-1135`); no nursery or hand-off surface reads them |
| Hand-off dialog with expected establishment, population and warm alternative | no | partial | partial | `plant_transplants` returns `establishmentFactorPct` and bonus only after the batch is consumed (`crop-animal-expansion.ts:1016-1031`); the frost gate demands `frostOverride` (`work-order-planting.ts:119-142,1490`); no preview of the night factor |
| Establishment derived from night weather, not a caller bonus | partial | yes | partial | `transplantWeatherFactor` (0.9 at <=0 °C, 0.95 at <=5 °C, else 1) times batch health (`transplants.ts:341-351,389-395`); the bonus readout exists (`observe-views.ts:652-669`) but only in a tool |
| One batch consumed exactly once | no | yes | partial | `useTransplantBatch` removes the batch (`transplants.ts:420-427`); refusals for unknown, not ready and expired (`transplants.ts:361-380`); no UI shows the consumed batch afterwards |
| Stand population and quality effect after hand-off | partial | partial | partial | `FieldStandCard` shows emerged plants, crust loss and replant (`field-stand-card.tsx:126-266`); establishment bonus is not shown there |
| Recap warm-window counterfactual | no | no | no | No counterfactual projection exists; `season-recap.ts` has no transplant line |
| Batch health, expiry and aging warnings | partial | partial | partial | `transplantAlerts` covers ready, expired and low health (`transplants.ts:473-528`) and is projected (`observe-views.ts:5120-5134`) into inbox alerts; no batch card explains them |
| Empty state, glossary and accessibility | no | no | no | No transplant glossary entry; generic form labels only; no keyboard hand-off dialog |

Legend: yes = dedicated player-facing surface; partial = reachable through a generic form, list, record or alert; no = absent.

## Gaps

- No frontend surface exists for transplants: `transplantView` is returned in the observation (`observe.ts:3423,3962`) but `DeskViews` has no `transplants` slice (`protocol.ts:929-962`), `TurnContext` has no field, and a grep of `src/_astro/src` finds only the roadmap line.
- The batch projection carries no night temperature, no expected establishment and no frost risk, so the one decision the prompt centres on cannot be made from it.
- The weather factor is applied inside `useTransplantBatch` after the planting work order is created (`crop-animal-expansion.ts:966-973`); the player cannot preview tonight versus a warmer night before committing.
- The frost gate is a refusal with an override, not a decision surface: there is no warm-window alternative, no cost of waiting, and no explanation of the expected stand difference.
- The establishment bonus is only visible after the fact in the tool result and, separately, in the microclimate readout; the stand card does not reconcile factor, population and quality.
- Batch health drifts each night from greenhouse disease pressure (`transplants.ts:431-471`), but nothing on a card shows the trend or the humidity lever.
- The nursery verbs are not in the action catalog (`action-catalog.ts`), so Guided Farm reaches them only through the tool index.
- No season comparison exists, and the engine publishes no warm counterfactual run.

## Proposed UX

- **Nursery desk (or a Nursery tab on the Crop desk):** a summary row `2 batches · 1 ready · next window day 142`, then one expanded batch card and the rest as compact rows.
- **Batch card:** `Pumpkin · 4,800 plugs · ready day 138-152 · health 96%`, a readiness bar, and a night dial: `Tonight 3 °C · frost risk low` with the band and the frost word. A footer chip `Expected establishment 91% (estimate)`.
- **Hand-off dialog:** field picker, date, `Tonight's low 3 °C (band -1 to 6)`, `Expected establishment 91% -> about 4,370 plants` labelled an estimate, and an equal-weight alternative card `Wait for day 141: low 9 °C, establishment about 97%, but the batch ages 3 days`. Cost of waiting is shown, not hidden.
- **Confirm step:** the dialog names the single batch and the destination field, and the button says `Use batch TRANS-1-2 on F-4`. After commit it shows the settled factor, population and journal line.
- **Stand card addition:** `Establishment 91% (transplant credit 2.0%) · 4,370 of 4,800 plugs` beside emerged plants, so the factor and the population are read together.
- **Cold-night warning:** if the hand-off date has a frost band, the dialog leads with `Frost is expected tonight; the stand may fail` and keeps the warm window as a first-class option.
- **Recap:** if the engine publishes a warm counterfactual, one comparison row `cold night vs warm night: -6% stand, -$412`; otherwise `No counterfactual run was published` rather than a made-up number.
- **Progressive disclosure:** summary -> batch row -> hand-off dialog -> raw tool result in Manual. One dialog at a time; the nursery never opens more than one expanded card.
- **Primary flow:** notice readiness and the night forecast -> compare tonight with the next warm night -> choose hand off or hold -> confirm the batch and field -> read the stand result -> plan the next batch around the cold risk.

## Data and server needs

- Promote the transplant projection (`observe-views.ts:5096-5135`) into a typed `TransplantDeskView` on `DeskViews` (`protocol.ts:929-962`) and `TurnContext`, with `batches[]`, `readyBatches`, `nextWindowDay` and `alerts[]`.
- Add `nightTemperatureBand` (from `TurnContext.weather.days`), `frostRisk`, `expectedEstablishmentPct` and `impliedPopulation` per batch; the establishment estimate must call the engine's `transplantWeatherFactor` (`transplants.ts:341-351`) as a preview, not re-implement the formula in the UI.
- Expose a dry-run or preview action for `plant_transplants` that returns the factor, population and frost verdict before the batch is consumed; today the factor is only in the committed result (`crop-animal-expansion.ts:1016-1031`).
- Return the consumed batch id, field and settled bonus in the planting result so the card can show `already transplanted to F-4 on day 139`.
- Surface `establishmentBonusPct` and `transplantHealthPct` on the field row or stand card; the readout already exists in `populationBonusSplit` (`observe-views.ts:652-669`).
- Add `raise_transplants` and `plant_transplants` entries to `action-catalog.ts` with entity pickers, so Guided Farm does not route through the tool index.
- The alerts are already in the observation (`transplants.ts:473-528`); link each to the batch card.
- For the recap comparison, require an engine-published counterfactual; until then show only the actual hand-off.

## Accessibility

- The night temperature is a number with a band and a frost word, never colour alone.
- Establishment and population use percentages and counts with tabular figures.
- The dialog is keyboard-navigable, and the warm-window alternative is an equal button, not a footnote.
- Reduced motion: the stand meter fills without animation (`global.css:216-219`).
- One-time tooltips for `establishment`, `hardening off` and `plug`.

## Player mental model and learnability

- **Prerequisites:** transplants need to root, cold nights slow or kill establishment, and a batch is finite.
- **Likely misconception:** "if the batch is ready, plant it." Readiness is not a safe night, and the hand-off dialog shows both.
- **First success:** a warm hand-off producing a full stand with the factor and population agreeing.
- **Teaching order:** batch readiness -> night forecast -> establishment factor -> hand-off -> stand -> comparison.
- **Safe practice:** practice mode with a hardy crop and a mild first night.

## Usability risks

- **The establishment factor read as a guarantee** - prevention: label it an estimate with the night band and the uncertainty; recovery: the stand card reconciles the result.
- **The batch double-consumed** - prevention: the dialog shows one batch and one field, and the button names both; recovery: the card shows the completed hand-off and the tool refuses a repeat (`transplants.ts:361-380`).
- **The warm-window cost hidden** - prevention: show batch aging and the next window beside the alternative; recovery: a hold option with its risk and expiry warning.
- **Trust risk: population disagrees with the factor shown** - prevention: the stand card displays the factor and the population together with the persisted basis (`observe-views.ts:660-663`).

## Emotional experience and pacing

- **Before:** parental pride in the trays and a glance at the sky.
- **During:** a focused decision as the frost band narrows.
- **After:** the satisfaction of a full stand or the quiet lesson of a cold night - never the feeling that the weather was arbitrary.
- **Peak and ending:** the peak is the hand-off confirmation; the ending is the stand card that shows what the night did.

## Juice and feedback moments

- **Batch reaches ready** (level 2): the tray card fills and the ready chip appears; reduced motion: static chip; sound: a soft chime, opt-in.
- **Hand-off completes** (level 3): the plugs set into the field and the stand meter fills to the settled population; reduced motion: final meter; sound: one planter pass, opt-in.
- **Frost warning** (level 2): the night dial turns to a frost word with the warm alternative; reduced motion: static card; sound: one low note, opt-in.

## Open questions

- How much of the establishment formula should the player see versus only its inputs?
- Should the nursery be a separate desk or a tab on the Crop desk?
- Is the warm counterfactual best shown in the recap or immediately after hand-off?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The batch card shows readiness, plugs, night temperature and the window.
- [ ] Establishment is derived from the night weather, not a caller-supplied bonus.
- [ ] One hand-off consumes one batch exactly once.
- [ ] The stand population and quality effect appear after hand-off.
- [ ] The recap shows a warm-window counterfactual only when the engine publishes one.
- [ ] Forecast uncertainty and unpublished values are shown honestly.

## Core dependencies (out of scope)

- Establishment from night temperature, batch consumption and population are engine transplant rules (`transplants.ts`); the UI displays them and never recomputes them.
- Night temperature comes from engine weather; the UI shows the band and the frost flag.
- A warm-window counterfactual requires an engine-published comparison run; without it the recap must not invent one.
- Yield and NAV effects remain engine settlement.
