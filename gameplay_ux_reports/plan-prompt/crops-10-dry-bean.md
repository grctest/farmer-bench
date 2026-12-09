# Dry beans - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/crops-10-dry-bean.md` against the current FarmBench dashboard.

## Verdict

Partially supported - dry beans can be planted, scouted, harvested, dried and sold through generic tool forms, but the 35 °C drying ceiling, the three-year Sclerotinia rotation view, the intentional low-N note, the splits/foreign-matter grade ticket and the feed-diversion path have no dedicated UI.

## What the prompt asks for

- Teach that dry beans are storage-sensitive: harvest at 16-22%, dry to 15% with air below 35 °C, keep the bin cool.
- Make the three-year rotation and shared Sclerotinia risk with sunflower visible before planting.
- Show the low 40 lb/ac nitrogen target as intentional, not a missing input.
- Make split beans and foreign matter part of the grade story with dollars.
- Cover the contract fallback and feed-diversion path.
- Provide a dry-bean guide, rotation-history panel, planting dialog with stand/low-N explanation, Field card, harvest panel, dryer card with a hard 35 °C line, bin card, lot card/market desk and empty state.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Read the dry-bean guide | no | partial | no | `get_crop_guide` is a tool-browser entry; output is inbox text (`inbox-card.tsx`) |
| Rotation history with Sclerotinia pressure | no | no | no | No rotation view or pathogen projection in `TurnContext` |
| Plant with low-N explanation | partial | partial | no | Generic `plant` chore (`action-catalog.ts:44-52`); N target is only a schema field |
| Harvest with moisture window | no | partial | no | `harvest_field` form (`action-catalog.ts:101-110`) |
| Dry with a 35 °C ceiling and heat-damage warning | no | partial | no | Dryer/storage tools are Manual-only entries; no dial, ceiling or warning in the UI |
| Bin card with spoilage clock | no | partial | no | No bin state projected (`protocol.ts:647-671`) |
| Grade ticket with splits and foreign matter | no | partial | no | Inbox text or generic sell form; no structured lot card |
| Feed diversion or contract fallback | no | partial | no | Tools exist in the browser; no side-by-side net comparison |

## Gaps

- No rotation-history panel or Sclerotinia meter sharing sunflower as a host.
- The planting dialog does not explain the deliberate low N; it looks like an omission.
- The dryer is a generic form: no temperature dial with a hard 35 °C safety line, expected time, fuel cost or heat-damage warning.
- No bin card with moisture, temperature, days held, spoilage risk and aeration.
- No grade ticket showing splits, foreign matter and their price effect, and no feed-versus-contract comparison.
- No empty state lesson ("gentle harvest").

## Proposed UX

- **Dry-bean guide**: a storage-sensitive badge, a drying-ceiling card ("Air above 35 °C damages seed quality"), a rotation diagram naming sunflower as a shared host and the 40 lb/ac N note.
- **Rotation-history panel**: field-by-field history with a Sclerotinia pressure meter and a "why three years?" explainer.
- **Planting dialog**: population, stand expectation, low N with an explanation, cost and harvest-window estimate.
- **Harvest panel**: moisture against the 16-22% band and 22% severe gate, drydown forecast and shatter warnings.
- **Dryer card**: air-temperature dial with a hard 35 °C line, target moisture, expected time, fuel cost and a heat-damage warning; the warning appears before confirmation.
- **Bin card**: moisture, temperature, days held, spoilage risk and aeration.
- **Lot card / market desk**: grade, splits, foreign matter, moisture and net settlement; a side-by-side "dry vs divert" comparison.
- Primary flow: plan board rotation warning → plant with low-N note → scout → harvest moisture → dryer at ≤35 °C → bin → grade ticket → contract or feed diversion.

## Data and server needs

- `TurnContext`: rotation history and shared pathogen pressure, dryer state and air temperature, bin state, grade factors (splits, foreign matter), feed and contract prices.
- Protocol: `RotationPressureView`, `DryerView` with a safety ceiling, `GradeTicketView`, `BinView`.
- Routes: `GET /api/sessions/:id/storage/dryers`, `GET /api/sessions/:id/fields/:fieldId/rotation`, `GET /api/sessions/:id/market`.
- Redactions: `records.ts` skips market and evidence (`records.ts:15-29`); `redactSeeds` strips any key containing "seed" (`observation.ts:22-36`), so seed/population fields need safe names.

## Accessibility

- The temperature dial has a numeric input and keyboard control, with the 35 °C threshold announced.
- Warnings pair text, icon and color.
- Tables announce units and sort by net price.
- Reduced motion keeps dryer progress as a static bar.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student understands the 35 °C drying ceiling and why it matters.
- [ ] Sunflower history visibly raises Sclerotinia pressure before planting.
- [ ] The low 40 lb/ac N target is explained rather than looking like a bug.
- [ ] Splits and foreign matter affect the grade ticket with dollars shown, and a rejected lot offers feed diversion or contract fallback without minting money.

## Core dependencies (out of scope)

- The drying, heat-damage and storage-rot models.
- The shared Sclerotinia pathogen model across sunflower and dry bean.
- The 60 lb/bu grain profile and grade rules.
- Market pricing for dry beans.
