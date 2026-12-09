# Lime - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/input-03-lime.md` against the current FarmBench dashboard.

## Verdict

Partially supported - `Apply lime` is a first-class Guided chore and a lime recommendation can be read from the inbox, but there is no pH gauge, lag timeline, ceiling warning or spreader-readiness chip.

## What the prompt asks for

- Show field pH against the crop's comfortable band and explain why it matters in plain language.
- Buy lime in tons, line up the lime-capable spreader and apply at a chosen rate.
- Make the lag honest: pH moves over time, not on the spreading day, and the card says when movement begins.
- Cap the benefit: more lime is not better; the pH ceiling is shown and respected.
- Show the payoff: better pH -> better nutrient availability -> better yield and quality.
- Guided Farm: `Soil pH` card in the field drawer, `Lime recommended` suggestion, spreader-requirement chip, lime application card in the plan queue.
- Manual: `More tools` -> `Nutrients` -> `Apply lime`, spreader kit check, ton inventory panel.
- AI cockpit: a soil timeline with pH, lime applications and the model's reason.
- pH gauge, lime card with recommended t/ac, price, ceiling and lag, lag timeline, spreader chip with hire/buy links, history, empty state.
- Before/after feedback, warnings, tutorials, work-order handling, keyboard and unit support.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Read pH and a lime recommendation | partial | partial | partial | `recommend_lime` (`w3-read-tools.ts`) is read-only and needs `targetPh`; `get_field_status` also reports pH. Results are inbox text in `inbox-card.tsx` |
| Buy lime in tons | partial | partial | partial | `order_input` (`inputs.ts`) via the generic shop list; no ton price, no lime-specific card |
| Apply lime at a chosen rate | partial | partial | partial | `apply_lime` (`field-work.ts`) is the Guided chore `Apply lime`; the form shows `tonsPerAcre` (max 10) but no recommendation, ceiling or cost preview |
| Spreader readiness check | no | partial | no | `apply_lime` requires an owned spreader with `lime_spreader_kit` and reports hopper loads; the engine refuses, but no chip shows readiness before the form is filled |
| Lag timeline (`spread -> movement -> settled`) | no | no | no | No lag UI; `limeStatus` and `limeStale` exist in `FieldObservation` (`observe.ts`) but are dropped by `view-model.ts` |
| pH gauge with crop band | no | no | no | `selected-entity.tsx` shows only `crop · stage · acres`; no gauge component exists |
| History by field and season | partial | partial | partial | `journal-panel.tsx` local journal plus inbox, not grouped by field |
| AI soil timeline | no | no | no | `AIScreen.tsx` logs only; `RunDetail.tsx` transcript has tool names and codes |

## Gaps

- `src/_astro/src/game/view-model.ts` throws away `ph`, `limeStatus` and `limeStale`; the field card cannot show acidity even though the observation has it.
- `src/_astro/src/game/action-catalog.ts` exposes `apply_lime` but not `recommend_lime` as a chore, so the recommendation is buried in More Tools and requires the student to type a `targetPh`.
- `src/_astro/src/components/game/action-dialog.tsx` shows a raw rate input with no recommended value, no pH-after preview and no ceiling warning.
- `src/_astro/src/components/game/shop-dialog.tsx` does not tell the student how many tons a field needs or what a ton costs.
- There is no spreader-readiness surface: the student discovers the kit requirement only when the call fails.
- No lag timeline, no pH history, no harvest credit.
- The AI cockpit has no soil decision view.

## Proposed UX

- **Soil pH card (field drawer, Soil tab):** a gauge from acid to alkaline with the crop's comfortable range highlighted, the current value and a word (`low`, `in band`, `high`), plus one plain sentence (`Sour soil locks up phosphorus - lime raises pH slowly`).
- **Lime card:** `Recommended 2.1 t/ac`, `Price $X/t`, `pH ceiling 7.0`, `pH starts moving after N days`, `Spread by Day 40 to affect this crop`. The recommendation comes from `recommend_lime` with the crop's target band prefilled, not typed by the student.
- **Lag timeline:** a three-step strip `Spread -> first movement -> settled` with dates, so the wait is visible before committing.
- **Spreader chip:** `Lime spreader: available` (green text plus check) or `not available` with `Hire contractor` and `Buy spreader` links that open the existing machinery tools.
- **Application wizard:** Field -> Tons and rate -> Review. The rate input prefills the recommendation, shows cost and expected pH by a future day, and caps at the ceiling with an explanation when exceeded.
- **Plan queue card:** shows tons, acres, spreader and the expected pH date; cancellable before it executes.
- **While waiting:** the field says `Lime working - pH movement begins Day N`; no immediate credit is shown.
- **After the lag:** the gauge rises, the nutrient panel updates and the field delta card explains the change.
- **Warnings:** `Rate above the pH ceiling - the extra lime is wasted`, `No lime spreader available - hire one or your load waits`, `This field will not move before harvest`.
- **Manual:** a `Nutrients` group with `Read lime recommendation`, `Buy lime`, `Apply lime` and `Soil test`, reusing the same card.
- **AI cockpit:** a soil timeline with pH, lime applications and the model's reason.

## Data and server needs

- Surface `ph`, `limeStatus`, `limeStale`, CEC/buffer inputs and the crop pH band in a typed field projection (`protocol.ts`), from `FieldObservation`.
- Add `recommend_lime` to the Guided catalog with a crop target prefill; the tool is already read-only.
- Extend `PreviewResult.details` for `apply_lime`: tons, cost, expected pH path, lag days, hopper loads and spreader availability.
- Product metadata for lime: unit, price per ton, pack size (`TurnContext.products`).
- Inventory tons and average cost for the ton inventory panel.
- A pH history source (field history or run report) for the trend view.
- `suggestions.ts` rule: `Field 2 pH 5.6 is below the corn band - lime recommended`.
- Spreader list is already in `TurnContext.machines`; add the kit capability to the machine projection so the chip can be computed.

## Accessibility

- pH carries a number and a word; the gauge is not colour-only.
- Tons show `t/ac` or `t/ha` per the unit setting, always with the unit.
- The lag timeline is readable as plain text with dates.
- The wizard is keyboard-complete and returns focus to the field card.
- Reduced motion removes the gauge sweep and shows the final value.
- The spreader chip uses text plus icon, not colour alone.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can explain why lime is applied now but helps later.
- [ ] The pH band, recommendation, ceiling and lag are visible before the load is committed.
- [ ] A missing spreader is caught before the application is queued.
- [ ] Over-application past the ceiling is capped or warned with a reason.
- [ ] pH visibly moves after the lag and the nutrient panel reflects it.
- [ ] Cash and ton inventory move exactly once, and rejections leave the form and inventory intact.

## Core dependencies (out of scope)

- The pH response curve, lag length, pH ceiling, `phQualityFactor` and ton conversion are engine-owned.
- Spreader capability and hopper capacity are equipment rules owned by the machinery seam.
- Whether lime can be applied in any season or only in a window is an engine rule.
- Lime product SKUs and prices are catalog data.
