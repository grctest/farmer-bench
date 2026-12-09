# Chisel plow (12 ft) - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/equipment-17-chisel-plow-12ft.md` against the current FarmBench dashboard.

## Verdict

**Partially supported** - Prep a field (till) is a Guided chore with a preview, but depth and pass count are generic schema inputs and there is no residue/compaction before-after, no-till refusal card or tillage log.

## What the prompt asks for

- Make tillage a deliberate reset: residue incorporation, compaction relief and failed-stand clearing with a visible before/after.
- Teach that depth and pass count matter: a deep pass costs more and does more; a shallow pass should not claim full relief.
- Respect no-till: refuse the pass with a clear reason.
- Make moisture and trafficability gates real: refuse wet or frozen ground rather than smearing it.
- Keep fuel, hours, wear, service, repair and lay-up in the same flow.
- Keep every pass traceable to field history.
- Provide a Tillage Planner, before/after strip, no-till refusal card, plow asset page, shop compare and tillage log.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Run a tillage pass | yes | yes | no | "Prep a field (till)" maps to `start_work_order operation=till` (`action-catalog.ts:53-62`) |
| Depth and pass count | partial | partial | no | Schema-derived numeric inputs (`action-catalog.ts:544-561`); no recommended band or honest relief preview |
| Residue / compaction before-after | no | no | no | `context.fields` records carry `residueKgHa`, `compaction`, `deepCompaction`, `tillageSystem` (`observe-views.ts:1935-2120`) but `view-model.ts:72` drops them |
| No-till refusal with alternative | no | partial | no | Engine rejects; the UI shows a code in the journal, not a refusal card |
| Wet/frozen refusal with next window | no | partial | no | Engine rejects; trafficability/soil water are not shown before submit |
| Fuel, hours, wear in preview | partial | partial | no | Generic preview details (`preview-results.tsx:12-58`); machine condition in Holdings only |
| Plow condition / service / repair | no | partial | no | `holdings-card.tsx:64-81`; no asset page |
| Tillage log by field | partial | partial | no | Local journal (`language.ts:117`) and generic records (`records.ts:135`) |
| Shop compare (150 hp, 3.7 m) | no | no | no | Equipment tab only opens the `buy_machine` form (`shop-dialog.tsx:124-133`) |

Legend: yes = a dedicated player-facing surface; partial = reachable through a generic form, list or log; no = absent.

## Gaps

- **No Tillage Planner.** The player gets a field select and raw input fields, with no residue, compaction, moisture or no-till badges and no live preview of incorporated residue or relieved compaction.
- **No before/after strip.** The soil-profile visual and its text alternative do not exist.
- **Refusals are codes.** No-till, wet and frozen refusals arrive as result codes after submission; there is no pre-emptive card with the alternative ("plant directly" or "change the field's tillage policy").
- **Depth honesty is not visible.** A shallow pass is not distinguished from a deep pass in any UI copy.
- **Wear is invisible.** A low-condition plow's slower acres and higher fuel are not shown in a preview.
- **No plow asset page.** Condition, hours, service due and attached tractor are scattered across Holdings and inbox dumps.
- **No shop compare.** Horsepower and width are not shown at purchase time.

## Proposed UX

- **Tillage Planner** from a field's Reset chip: field picker with residue, compaction, moisture and no-till badges; depth slider with a recommended band; pass count; live preview of residue incorporated, compaction relief, hours, fuel and cost.
- **Before/after strip:** two small soil-profile bars showing residue on top and compaction layers, animating from old to forecast state, with a text summary alternative.
- **No-till refusal card:** "This field is managed no-till. Chisel plowing would break the rotation." with alternatives (plant directly, or change the field's tillage policy elsewhere).
- **Plow asset page:** condition ring, hours, service due, attached tractor.
- **Shop compare card:** new / used / lease, 150 hp, 3.7 m width.
- **Tillage log:** field, depth, passes, fuel and outcome.
- **Primary flow:** field card "Heavy residue - 82% · compaction moderate" -> planner -> depth/passes -> preview -> Till -> field meters move and the log records the pass.

## Data and server needs

- Surface the field observation keys already delivered in `context.fields`: `residueKgHa`, `compaction`, `deepCompaction`, `tillageSystem`, `trafficable`, `soilWaterMm`.
- Add machine condition, hours, service due and attached tractor to the machinery projection (`observation.ts:83`).
- Return typed `start_work_order` preview details for tillage: residue delta, compaction delta, hours, fuel, cost and a wet/frozen/no-till verdict.
- Include completed tillage work orders in records (`workOrders` in the observation is currently filtered to non-terminal orders, `observe-views.ts:3188`).
- Expose catalog specs in the shop compare card.

## Accessibility

- The depth slider and pass stepper are arrow-key operable; the preview is always visible before the primary Till button.
- Residue/compaction meters use labels and patterns, not colour alone.
- Reduced motion removes the soil-profile animation.
- Units are shown (ac, in/cm, h, L, hp, m); money uses separators.
- The before/after strip has a text summary alternative.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A no-till field is refused with a reason and an alternative.
- [ ] Wet or frozen ground is refused.
- [ ] Depth and pass count visibly change the preview and the result.
- [ ] Clearing a failed stand permits replanting.
- [ ] Fuel, hours, condition and cash change exactly once per pass.
- [ ] The tillage log is inspectable and persists across the season.
- [ ] Retrying a rejected pass does not double-charge or double-till.

## Core dependencies (out of scope)

- The exact residue-incorporation, compaction-relief and seedbed math, fuel burn and crop-yield response are engine-owned.
- Tractor horsepower requirement and working width come from the catalog.
- Depth calibration exists only if the engine consumes it; otherwise show depth as a setting with its modelled effect and no calibration promise.
- Repair quotes, downtime and auction economics are engine numbers.
