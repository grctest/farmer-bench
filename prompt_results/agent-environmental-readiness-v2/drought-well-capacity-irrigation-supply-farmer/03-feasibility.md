# Stage 3 - Feasibility

Stage question: does `checkIrrigationFeasibility` refuse a pass whose litres exceed discounted capacity, with a specific enabling tool?

## What works

- The check orders its gates: burst pipe, water right presence, soil saturation/wilting, permitted acreage, remaining annual allocation, then well capacity net of today's pumping (`src/farmbench/engine/water-rights.ts:643-779`).
- `wellCapacityMm` is the single capacity authority shared by the order-time check and Night completion: `capacityLpm x 1440 x condition/100 x (1 - severity x 0.25)` over `acres x 4,046.8564224 L/acre-mm` (`src/farmbench/engine/water-rights.ts:286-301`; documented in `lat.md/land-water.md:35`).
- The capacity refusal is specific: `WELL_CAPACITY_EXCEEDED` returns `remainingCapacityMm`, `requestedMm`, `suggestedMm`, `enablingTool: 'irrigate_field'` and remedies `reduce_mm / split_across_days / end_drought` (`src/farmbench/engine/water-rights.ts:753-768`).
- The order-creation gate passes the live severity (`src/farmbench/tools/registry/field-work-irrigation-gates.ts:70-79`), so planning is refused under drought just as settlement would clamp.
- Completion re-checks at completion time, clamps to what is deliverable, and discloses the clamp with a durable notice (`IRRIGATION_CAPACITY_CLAMPED`, `src/farmbench/engine/water-rights.ts:1747-1796`). Over-allocation of the annual permit records an inspectable violation (`1784-1795`).

## What is broken or missing for an AI agent

- **The capacity constraint is weak in normal play.** A field with no purchased well lazily receives a 3,000 LPM well for free (`src/farmbench/engine/water-rights.ts:82`, `157-166`, `180-216`), while the catalog domestic well is 150 LPM (`src/farmbench/catalog/data/water/water.json:4-14`). On 40 acres the implied well delivers about 26.7 mm/day before any drought cut and about 20 mm/day at full severity, so ordinary pass depths never hit the refusal and the drought discount rarely changes an outcome (WELL-03). The purchase path itself treats the 150-430 LPM catalog flows as the real sources and warns that they regress from the provisional 3,000 LPM default (`src/farmbench/tools/registry/water.ts:480-510`).
- **The named enabling tool is the failing tool.** `enablingTool: 'irrigate_field'` points back at the action that was just refused; the useful next steps (`get_water_status`, `buy_water_right`, reduce/split) are not tool pointers, and `end_drought` is not an action at all (WELL-07).
- **The clamp notice names no next step.** A pass planned before an event began is clamped at Night with `IRRIGATION_CAPACITY_CLAMPED` and no `enablingTool` (WELL-07; `src/farmbench/engine/water-rights.ts:1762-1778`).
- **Regime drought never reaches this check** (WELL-02): in a regime-drought year the feasibility gate behaves as in a neutral year.

## Verdict

The refusal is real, specific and shared with settlement, and it now names a tool; but the constraint is hard to reach with the implied well, and the named tool does not help an agent recover.
