# Sorghum (millet) - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/crops-06-sorghum.md` against the current FarmBench dashboard.

## Verdict

Partially supported - sorghum follows the same generic crop chores and its heat/drought stress can appear as alerts, but there is no field-fit comparison against corn, no confidence labeling, no header-compatibility check and no sorghum-specific price surface.

## What the prompt asks for

- Teach sorghum as a drought hedge: a higher heat ceiling and a flatter stress response, honestly presented.
- Make sorghum-versus-corn a first-class decision on a hot, dry field, not a catalog paragraph.
- Be honest about confidence: label "estimated" when the drought response comes from a generic fallback rather than a sorghum-specific curve.
- Cover the full loop: warm planting, N at 100 lb/ac, harvest at 56 lb/bu, storage and sale.
- Confirm the corn header works on sorghum without a mismatch penalty.
- Provide a sorghum guide with a heat-ceiling dial and a corn comparison chart, a field-fit comparison, stress chips with confidence notes, a harvest panel with a header check, a lot card and market desk, and an empty state.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Compare sorghum versus corn on this field | no | no | no | Records has no comparison view (`records-dialog.tsx`); no projected crop-comparison data |
| Plant with warm-soil window | partial | partial | no | Generic `plant` chore (`action-catalog.ts:44-52`); the May 15 - Jul 5 window is not shown |
| Heat and drought chips with confidence | partial | partial | no | Alerts can mention crop stress (`journal-panel.tsx:243-259`, `evidence-lists.tsx:143-239`), but with no "estimated" label or yield effect |
| Fertilize with uptake hint | partial | partial | no | Generic `Fertilize a field` (`action-catalog.ts:63-71`) |
| Harvest with header compatibility check | no | partial | no | `harvest_field` form (`action-catalog.ts:101-110`); header scope is only a schema field |
| Store and sell at sorghum's own reference price | no | partial | no | Storage and selling are Manual tool entries; the lot card and reference price are absent |
| Season review of which crop won | no | no | no | No season review screen |

## Gaps

- No field-fit comparison table: heat tolerance, water response, projected yield bands, input cost and net are not shown for corn versus sorghum.
- No confidence labeling, so a generic drought response would look as certain as a sorghum-specific one.
- No heat-ceiling dial or water-response chart, and no indication of whether a heat event was inside or above the 38 °C ceiling.
- Header compatibility is not confirmed before booking, and a mismatch would only surface as an error code.
- No lot card or market desk, so sorghum's own reference price cannot be distinguished from corn's.
- No split-field trial or season review.

## Proposed UX

- **Sorghum guide** hero card: "Drought hedge" with a heat-ceiling dial and a water-response chart plotting sorghum beside corn, annotated "estimated" wherever the response is not crop-specific.
- **Field-fit comparison** on a selected field: soil, expected water stress, corn versus sorghum yield bands, input cost and net comparison, with a one-line verdict.
- **Field card**: stage timeline (planted → emergence → vegetative → boot → flowering → grain fill → mature), heat chip, drought chip with a confidence note, N/water stress and disease pressure.
- **Harvest panel**: moisture against the 13-14% market band and 13-13.5% storage band, 18% severe gate and a header check line ("Corn header covers sorghum: OK").
- **Lot card and market desk**: 56 lb/bu test weight, grade, dockage, the sorghum reference price and channel comparison.
- **Season review**: which crop actually won on this field and why.
- Primary flow: hot/dry field → plan board suggests sorghum → compare with corn → plant → heat/drought chips → harvest with header check → store → sell → season review.

## Data and server needs

- `TurnContext`: per-field water-holding/soil data, heat ceiling, drought-response curve plus a confidence flag (estimated versus crop-specific), projected yield bands for corn and sorghum, header crop-scope compatibility, 56 lb/bu profile and sorghum reference price.
- Protocol: `CropComparisonView`, `StressChipView` with confidence, `HeaderCheckView`, `SorghumLotView`.
- Routes: `GET /api/sessions/:id/crops/:cropId/compare?fieldId=...`, `GET /api/sessions/:id/market/prices`, `GET /api/sessions/:id/storage`.
- Redactions: `records.ts` skips market and climate (`records.ts:15-29`); crop data comes from the catalog projection in `observation.ts:171-188`, not from Records.

## Accessibility

- The comparison chart has a table alternative and a text summary.
- "Estimated" and confidence labels are plain words, not faded styling.
- Heat and drought chips use icon + text + color.
- Numbers always carry units (bu/ac, lb/ac, °C, $/bu); reduced motion keeps the dial static.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can explain the sorghum drought hedge and when it should beat corn.
- [ ] The comparison uses this field's soil and weather, not a generic claim.
- [ ] Any non-crop-specific drought response is visibly labeled as an estimate.
- [ ] The corn header is accepted for sorghum harvest without a mismatch penalty, and sorghum settles at its own reference price.

## Core dependencies (out of scope)

- The water-stress fallback curve and heat-ceiling yield model.
- The 56 lb/bu grain-handling profile and storage spoilage model.
- Market pricing for sorghum and the corn comparison.
- Header crop-scope data in the equipment catalog.
