# Flower grading line - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/processing-07-flower-grading-line.md` against the current FarmBench dashboard.

## Verdict

Partially supported - bouquet, wreath and dried-flower processing lines exist and the processing output already reports flower grade, vase life, turgor and damage, but there is no grading table, cooler, packing step, price board or bouquet bench.

## What the prompt asks for

- Make a complete flower chain: fresh intake, grading, cooling, packing, optional bouquets, pricing and sale to a florist.
- Make grades legible and fair: florist A/B/C/cull derived from actual stems and bunches, never a player- or caller-typed label.
- Make cooling and packing feel like preservation rather than free degradation.
- Give each grade a trustworthy, source-set price - no caller-supplied price anywhere.
- Show how long bunches hold and how they decay on the line.
- Make labour, energy and packaging costs visible per batch.
- Make the line contribute to NAV and have resale value.
- Be honest if a piece is not in the game: "research in progress", never a fake result.
- Provide a line card, grading table, cooler panel, packing/bouquet bench, price board, shelf-life strip, cost panel and empty state.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Flower line in the Shop | no | no | no | Shop tabs are seeds, inputs, animals, equipment and people (`shop-dialog.tsx:8-16`); `build_processing_line` is a More-tools specialist with bouquet/wreath/dried kinds (`value-added-processing.ts:55-198`) |
| Intake of fresh bunches | partial | yes | no | Harvest produces flower lots; `process_value_added_batch` accepts flower bunch lots through the generic form (`schema-form.tsx`) |
| Grading table with A/B/C/cull and reasons | no | no | no | Grades are computed internally (`flower-quality.ts`, `flower-contract.ts`) and only the output fields reach the tool result |
| Cooler panel | no | no | no | No cooler entity or control is surfaced in the dashboard |
| Packing step and bouquet bench | partial | partial | no | Bouquet/wreath/dried are processing line kinds, chosen inside a generic `kind` select; no bench or recipe UI |
| Price board by grade (read-only) | no | no | no | Sale is `sell_product`/`sell_direct`; the flower grade price is never displayed |
| Shelf-life strip | no | no | no | `vaseLifeDaysRemaining` is in the processing output but no component shows it |
| Cost panel (labour, energy, packaging) | no | no | no | Costs are posted to the ledger but not itemized in the UI |
| NAV/resale of the line | partial | partial | no | NAV appears in the HUD (`view-model.ts:156-162`) with no breakdown |
| Honest "research in progress" for missing steps | no | no | no | No disabled-step treatment exists |

## Gaps

- No flower-grading surface: intake, grading, cooling and packing are either absent or hidden inside one generic processing form.
- Grade reasons ("long stems, no blemish → A") are never shown; the persisted grade and the vase-life/turgor/damage fields only appear in the raw tool output.
- No cooler entity or control, so "cooling preserves grade" cannot be experienced.
- No price board; the florist grade price and buyer acceptance rules are invisible.
- No shelf-life strip or decay curve per grade.
- No itemized labour/energy/packaging costs.
- Missing steps are neither built nor honestly disabled with "Coming soon - research in progress".

## Proposed UX

- **Line card** in Holdings: intake capacity, cooler temperature, bunches in each grade, oldest bunch age, labour and energy per day, next action.
- **Grading table**: a bench of bunch cards, each with a grade stamp and the reason ("long stems, no blemish → A"), plus an A/B/C/cull summary bar and a list view.
- **Cooler panel**: temperature, capacity, decay rate, "cooling preserves grade" explanation and a warm-too-long warning.
- **Packing and bouquet bench**: pack sizes and bouquet recipes with a margin preview (inputs by grade, wrapper cost, output value).
- **Price board**: florist A/B/C prices read-only, with acceptance rules ("cull never sells at premium").
- **Shelf-life strip**: hold life per grade, decay curve and days remaining.
- **Cost panel**: labour, cooling energy and packaging per batch, itemized.
- **Unimplemented steps** are rendered disabled with "Coming soon - research in progress", never faked.
- **Empty state**: "No fresh flower bunches - harvest cut flowers or sunflowers."
- Primary flow: harvest → intake → grade table → cool → pack or bouquet → price board → sell → review grade mix and waste.

## Data and server needs

- `FlowerLineView`: cooler state, intake capacity, grade distribution, oldest age, labour/energy per day.
- `FlowerBunchView`: bunch id, stem grade and reason, cut date, hold life remaining, turgor, damage, price by grade.
- `FlowerPriceBoardView`: grade prices, buyer rules and read-only flag.
- `BouquetRecipeView`: grade inputs, wrapper cost, output value and margin.
- The processing output already exposes `flowerGrade`, `vaseLifeDaysRemaining`, `turgorPct` and `damagePct` (`value-added-processing.ts:176-196`); project them per lot instead of leaving them in raw JSON.
- Protocol: `FlowerLineView`, `FlowerBunchView`, `FlowerPriceBoardView`, `BouquetRecipeView`; structured preview sections (`protocol.ts:690-697`).
- Routes: `GET /api/sessions/:id/flower-line`, `GET /api/sessions/:id/flower-line/bunches`, `GET /api/sessions/:id/flower-line/prices`.
- Redactions: `market` is skipped by Records (`records.ts:15-29`), so the price board must be served deliberately; `redactSeeds` (`observation.ts:22-36`) does not affect flower data.

## Accessibility

- Keyboard path through intake, grading table, cooler and sale.
- Grades use letters + shapes + colour, never colour alone; the grading table has a list view for screen readers.
- Units are bunches, $/bunch, $, days and °C; decay and cost changes are announced as text.
- Reduced motion for the wilting animation.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can take fresh bunches through grading, cooling, packing and sale without the raw payload.
- [ ] Grades A/B/C/cull come from stem quality and are explained, never typed in.
- [ ] No screen offers a price input; every price is read-only.
- [ ] Cooling slows decay; packing preserves grade.
- [ ] Bouquet economics show inputs, costs and output value.
- [ ] Labour, energy and packaging costs are itemized.
- [ ] The line has resale/NAV value shown once.
- [ ] Unimplemented steps are honestly disabled, not faked.
- [ ] Cull cannot reach the premium florist outlet.

## Core dependencies (out of scope)

- Florist grade rules beyond the current flower-quality fields, the cooler model and the bouquet output catalog.
- Stem-quality derivation, decay rates and the price table.
- Labour/energy/packaging cost model, NAV/resale and the florist buyer outlet.
