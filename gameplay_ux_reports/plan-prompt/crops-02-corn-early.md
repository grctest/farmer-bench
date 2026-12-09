# Corn (early hybrid) - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/crops-02-corn-early.md` against the current FarmBench dashboard.

## Verdict

Partially supported - the early hybrid can be planted, scouted, harvested and sold through the same generic corn chores, but nothing in the dashboard compares it with full-season corn, dates its frost escape or reconciles the seed premium.

## What the prompt asks for

- Teach that "earlier" is not "better": frost escape versus yield ceiling, disease tolerance and insurance comfort.
- Show the frost-escape benefit as a date and a probability, not a flavor line on a seed bag.
- Put the seed premium in the ledger as its own line, and show the payoff only where frost risk is real.
- Keep corn fundamentals consistent so the hybrid comparison is fair.
- Let the student compare two hybrids on the same field and see which wins under this year's weather.
- Show a non-RMA final-planting note as a coverage caveat, not a silent reduction.
- Produce a season review that reconciles frost loss avoided, yield difference and seed cost.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Compare full-season versus early hybrid | no | no | no | Variety is only a schema field inside the generic Plant form (`action-dialog.tsx`); no comparison table exists |
| Plant early hybrid with window shown | partial | partial | no | `plant` chore (`action-catalog.ts:44-52`); the Apr 10 - May 25 window is not rendered |
| Frost-risk forecast for the harvest window | no | partial | no | `WeatherCard` shows seven days of seed-derived temperatures (`weather-card.tsx:116-134`); no first-frost probability or harvest-window overlay |
| Scout disease against the hybrid's lower tolerance | partial | partial | no | Generic `Scout a field` (`action-catalog.ts:83-90`); alerts appear in the journal (`journal-panel.tsx:243-259`) without hybrid context |
| Harvest with drydown preview for the earlier window | no | partial | no | `harvest_field` form (`action-catalog.ts:101-110`); `get_field_harvest_outlook` is a tool-browser entry |
| Store or sell into the early market | no | partial | no | `store_grain`/`sell_product` are tool-browser entries; Guided Farm has no storage or market surface |
| Season review: was the premium worth it? | no | no | no | No season review screen in either island |
| Seed premium as a separate ledger line | no | no | no | Journal entries have codes and messages only (`protocol.ts:681-688`); the delta card shows cash (`feedback.ts:76-114`) |

## Gaps

- No hybrid comparison card with maturity, GDD, yield ceiling, disease rating, seed cost and planting window side by side.
- No frost-risk strip with a date and probability, and no distinction between the early and full-season harvest windows.
- The seed premium is buried in a generic seed total; there is no cost-delta preview in the planting dialog.
- No non-RMA final-planting caveat or link to prevented-planting handling.
- No season review, so the student never learns whether the premium paid.
- Disease events do not name the hybrid's susceptibility as a factor.

## Proposed UX

- **Hybrid comparison card** (Records → Crops → Corn, or the seed picker): two columns with maturity, GDD to finish, yield ceiling, disease rating, seed cost and planting window, plus a one-line verdict ("Best on frost-prone ground; full-season wins on warm, low-risk fields").
- **Frost-risk strip** on the Field card: a small calendar heat strip with the harvest window and first-frost probability, highlighting the early hybrid's earlier window; a text alternative says "First frost likely Oct 2; early harvest window ends Oct 15".
- **Planting dialog** additions: seed premium as its own line, the earlier harvest window, and a clearly worded non-RMA note with a link ("Final planting day for coverage is May 25; after that, prevent-planting rules apply").
- **Field card** badge: "Frost escape: ~8 days earlier", plus a disease chip that reflects the hybrid's lower tolerance.
- **Season review** card: "Was the premium worth it?" comparing frost loss avoided, yield difference and seed cost, with a verdict sentence.
- Primary flow: spring plan → seed picker → compare hybrids → plant with premium/caveat preview → frost strip during the season → harvest earlier → store/sell → season review.

## Data and server needs

- `TurnContext`: hybrid traits per crop variety (maturity, GDD, yield ceiling, disease rating, seed cost), first-frost probability by day, the insurance/prevented-planting calendar, and a season-review aggregate (frost loss avoided, yield delta, seed spend).
- Protocol: `HybridComparisonView`, `FrostRiskView`, `PlantingCostLineView`, `SeasonReviewView`.
- Routes: `GET /api/sessions/:id/crops/:cropId/varieties`, `GET /api/sessions/:id/fields/:fieldId/frost`, `GET /api/sessions/:id/season-review`.
- Redactions: `redactSeeds` strips any key containing "seed" from the observation (`observation.ts:22-36`); hybrid seed cost and inventory need safe explicit field names. `records.ts` skips market and climate (`records.ts:15-29`), so frost and price history must be projected directly.

## Accessibility

- Hybrid comparison is a keyboard-navigable table read row by row, announcing trait name and both values together.
- The frost strip has a text alternative and pairs color with a label and a number.
- Units (days, bu/ac, °C, $) match the rest of the crop screens.
- Reduced motion keeps the strip static; focus is trapped in the comparison dialog.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can explain in one sentence why they would or would not pay the early-hybrid premium after one season.
- [ ] The planting dialog shows the earlier window, the seed premium and the non-RMA caveat before commitment.
- [ ] The frost-escape benefit appears as a dated risk comparison, not a cosmetic badge.
- [ ] The season review reconciles frost loss avoided, yield difference and seed cost.

## Core dependencies (out of scope)

- GDD accumulation, frost dates and hybrid trait values in the crop catalog.
- The disease and yield model that turns hybrid ratings into bushels.
- Insurance and prevented-planting rules; the UI can explain them but cannot invent coverage the engine does not model.
- Market pricing for the earlier harvest window.
