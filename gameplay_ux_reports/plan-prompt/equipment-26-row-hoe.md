# Row hoe - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/equipment-26-row-hoe.md` against the current FarmBench dashboard.

## Verdict

**Not supported** - row hoeing is a raw work-order operation; row spacing, canopy, operator skill and injury risk never appear as a planner or warning.

## What the prompt asks for

- Make inter-row work feel precision-oriented: row spacing, crop stage, canopy and operator skill all matter.
- Teach the crop-injury trade-off: a pass too close or too late hurts the crop.
- Make the row hoe the cheap, skilled alternative to the wide mechanical weeder.
- Refuse the wrong conditions clearly: closed canopy, solid-seeded crop, misaligned rows.
- Keep wear, service, breakdown, repair and lay-up on one asset page.
- Keep every pass traceable to weed reduction and any crop injury.
- Provide an "Inter-row window" card, Row Hoe Planner, crop-injury warning, canopy-closed refusal card, canopy strip, asset page and hoeing log.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Run a row-hoeing pass | no | partial | no | `weed` work-order operation; no Guided action |
| See row spacing and crop stage | no | no | no | `rowSpacingM` and crop stage ride in `context.fields` (`observe-views.ts:2140-2170`) but are dropped by `view-model.ts:72` |
| Canopy status / days to closure | no | no | no | No canopy projection is rendered |
| Operator skill match | no | partial | no | Worker skill is in `context.workers` (`observation.ts:94-111`), but the hoe form does not compare it to the job |
| Injury-risk warning | no | no | no | `hoeInjuryRisk` is computed but unrendered |
| Closed-canopy / non-row refusal | no | no | no | Engine rejection only |
| Condition / repair | no | partial | no | Holdings condition/down (`holdings-card.tsx:64-81`) |
| Hoeing log with injury | partial | partial | no | Local journal + generic records (`records.ts:135`) |
| Hoe vs weeder compare | no | no | no | Shop equipment tab only opens a form |

Legend: yes = a dedicated player-facing surface; partial = reachable through a generic form, list or log; no = absent.

## Gaps

- **No Guided entry point.** The player must open Manual and configure the work order by hand.
- **No inter-row window surface.** Row spacing, crop stage and canopy cover are not shown together, and canopy closure is not forecast.
- **Skill matching is invisible.** Worker skill exists in the context, but the planner cannot say "operator skill is low for this spacing - injury risk elevated" or offer a crew shortcut.
- **No injury warning before the pass.** The computed `hoeInjuryRisk` never reaches the form.
- **Refusals are codes.** Closed canopy and non-row crops are not pre-empted with a plain reason and alternative.
- **No cheap-versus-wide comparison.** The row hoe's economic role versus the mechanical weeder is never explained.
- **No asset page or shop compare.**

## Proposed UX

- **"Inter-row window" card** on a row-crop field: row spacing, canopy status, days before closure.
- **Row Hoe Planner:** field picker with row spacing, crop stage, canopy cover, weed stage and trafficability; depth control; operator picker with skill; preview of weeds removed, injury risk, fuel, hours and cost.
- **Canopy strip:** open / closing / closed with days to closure and a "hoe now" recommendation.
- **Crop-injury warning:** "Operator skill is low for this spacing - injury risk elevated" with a crew shortcut.
- **Canopy-closed refusal card** with the alternative ("wait for the weeder" or "stop inter-row work").
- **Row Hoe asset page:** condition ring, hours, service due, attached tractor.
- **Shop compare card:** new / used / lease, 75 hp, 6.1 m, with a note that it is cheaper than the mechanical weeder but row-specific.
- **Hoeing log:** stage, skill, weeds removed and injury.

## Data and server needs

- Surface `rowSpacingM`, crop stage and `hoeInjuryRisk` from `context.fields` in the planner.
- Add a canopy-cover projection and days-to-closure to the field view (engine data if it exists; otherwise a frontend estimate must be labelled as such).
- Match worker skill against the operation in the planner using `context.workers` (`observation.ts:94-111`).
- Return typed `weed` work-order preview details: weeds removed, injury booked, fuel, hours, cost.
- Record injury with the pass in typed records.

## Accessibility

- The planner is fully operable by keyboard; the primary action follows the preview.
- Canopy status uses words plus a bar, not colour alone.
- Injury warnings use icon + text.
- Reduced motion removes field animation.
- Units are shown (ac, h, L, hp, m, in/cm); row spacing is explained.
- Tables have headers and readable rows.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Row spacing, crop stage and canopy status are visible before confirming.
- [ ] A closed canopy or non-row crop is refused with a reason and next step.
- [ ] Operator skill affects the injury warning before the pass.
- [ ] Fuel, hours, condition and cash change exactly once.
- [ ] The hoeing log persists and records injury.
- [ ] Retrying a rejected pass does not double-charge or double-hoe.

## Core dependencies (out of scope)

- The exact weed removal, crop injury, yield and fuel math are engine-owned.
- Row-spacing and canopy refusals are engine gates; if a gate is not enforced, the UI warns rather than claiming a hard block it cannot guarantee.
- Whether herbicide-resistance state is persisted is engine-dependent; do not claim a resistance change the simulation does not record.
- Working width, tractor requirement and operations come from the catalog.
- Repair quotes, downtime and auction economics are engine numbers.
