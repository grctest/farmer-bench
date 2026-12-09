# Oats - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/crops-05-oats.md` against the current FarmBench dashboard.

## Verdict

Partially supported - oats can be planted, scouted, harvested and sold like any crop, but the bushels-per-acre seeding lesson, the 32 lb/bu test weight, the nurse-crop choice, airflow storage and the feed/food grade split are not surfaced.

## What the prompt asks for

- Teach that oats are seeded in bushels per acre, not seeds per acre, and that 32 lb/bu touches the moisture model, lot accounting and price.
- Make the early planting window a real opportunity and a real frost risk.
- Give the nurse-crop option a visible purpose and trade-off.
- Show the mould/high-airflow storage story so a damp lot is dangerous in an understandable way.
- Distinguish feed-grade from food-grade oats at sale.
- Provide an oats guide, seed calculator, nurse-crop card, Field card, harvest panel, bin card with mould risk, market desk and empty state.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Read the oats guide | no | partial | no | `get_crop_guide` is a tool-browser entry; output is inbox text (`inbox-card.tsx`) |
| Seed calculator (bu/ac → lb → seeds → bags) | no | partial | no | `SchemaForm` renders the plant tool's numeric fields (`schema-form.tsx`); no unit conversion or calculator |
| Plant early with frost exposure | partial | partial | no | Generic `plant` chore (`action-catalog.ts:44-52`); frost risk is not shown in the dialog |
| Choose a nurse crop | no | partial | no | `plant_intercrop` is a tool-browser entry; no picker or trade-off note |
| Field card with frost chip and countdown | partial | partial | no | Tile shows crop/stage only (`view-model.ts:72-88`); alerts show in the journal |
| Harvest panel with test weight and 16% gate | no | partial | no | `harvest_field` form only (`action-catalog.ts:101-110`) |
| Bin card with mould risk and airflow advice | no | partial | no | Storage tools are Manual-only entries; no bin state in `TurnContext` |
| Feed versus food grade at sale | partial | partial | no | Generic `Sell product` (`action-catalog.ts:311-316`); no grade reason or channel comparison |

## Gaps

- No seed calculator and no display of the bu/ac versus seeds/ac relationship; the 32 lb/bu seed weight is never named.
- No frost chip or early-window explanation in the planting dialog.
- Nurse-crop is a raw schema field with no "what this does" note, competition warning or effect on both crops.
- No bin card: mould risk, temperature, days held and airflow status have no surface; storage is a blind tool form.
- Feed and food grade are not distinguished on a lot card, and there is no grade reason.
- No empty state lesson for the first oats planting.

## Proposed UX

- **Oats guide**: early-spring ribbon, a "Why bushels?" card explaining the seed-rate unit, a mould-risk note and a feed/food grade explainer.
- **Seed calculator** in the planting dialog: enter acres and bu/ac, see pounds → seeds → bags with 32 lb/bu always named.
- **Nurse-crop card**: companion picker with a one-line purpose, competition warning and effect on both crops.
- **Field card**: stage timeline, frost chip in early spring, water/N stress, disease pressure and a harvest countdown.
- **Harvest panel**: moisture, test weight, 16% severe gate, shatter/lodging warnings and drydown forecast.
- **Bin card**: moisture, temperature, airflow status, days held, a mould-risk meter and a plain recommendation ("run the fan tonight" / "sell now at $X").
- **Market desk**: feed-grade and food-grade cards with requirements and net settlement on the same lot.
- Primary flow: early spring plan → seed calculator → plant with frost note → scout → harvest panel → bin/airflow → feed or food sale.

## Data and server needs

- `TurnContext`: test weight per lot, seed-rate units and conversion factors, nurse-crop plan, bin state (moisture, temperature, airflow, days, mould risk), grade reason, feed/food channel quotes.
- Protocol: `SeedRateView`, `BinView`, `GradeReasonView`, `OatsChannelView`.
- Routes: `GET /api/sessions/:id/storage`, `GET /api/sessions/:id/market`, `GET /api/sessions/:id/crops/:cropId/guide`.
- Redactions: `redactSeeds` strips any key containing "seed" from the observation (`observation.ts:22-36`), which would remove seed-rate data unless it is renamed or explicitly whitelisted; `records.ts` skips market and climate (`records.ts:15-29`).

## Accessibility

- The seed calculator labels every unit and supports keyboard entry with inline validation.
- Mould risk uses text, icon and color; the airflow recommendation is a sentence, not just a gauge.
- Charts have table alternatives and respect reduced motion.
- The nurse-crop comparison reads as a list in a screen reader.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can explain why oats are seeded in bushels and how 32 lb/bu affects the lot.
- [ ] The planting dialog shows bu/ac, seeds/ac, frost exposure and cost before commitment.
- [ ] A damp bin shows mould risk and a concrete airflow or sale recommendation.
- [ ] Feed and food grade are distinguished with the reason for the grade.

## Core dependencies (out of scope)

- The actual seed-rate conversion, test-weight profile and mould/spoilage model.
- The nurse-crop interaction model.
- The small-grain disease and frost model.
- Feed and food market pricing.
