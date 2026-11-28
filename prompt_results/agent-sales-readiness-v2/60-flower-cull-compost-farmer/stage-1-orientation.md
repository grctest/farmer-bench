# Stage 1: Orientation — The flower-cull-compost farmer

**Stage verdict: works-with-gap.** Lot grades and vase life are observable, but cull-specific compost/waste/donation state is thin and a fresh observation has no cull-disposal slice.

## Intent from the design docs
`lat.md/crops.md#Crops and soil#Yield and harvest` defines where a cut lot is graded; `lat.md/compliance-trade.md#Compliance and trade integrity#Food safety` defines unsound-lot blocks; `lat.md/environmental-systems.md` defines composting and waste duties.

## What the current source actually does
- **runtime-probed:** seed-1 `get_observation.sales` contains only `energyExport`; no cull-disposal slice is published even though `src/farmbench/engine/flower-quality.ts:53-65` stamps grades from vase life.
- **source-verified:** `src/farmbench/engine/grade-discounts.ts:55-73` publishes `immature/chilled/rotted`, florist grades and `cull:0.65`; `src/farmbench/engine/food-safety.ts#UNSOUND_LOT_GRADES` (`:408-417`) now includes `cull`.
- **source-verified:** `src/farmbench/engine/observe.ts#buildObservation` carries grade and vase-life readouts; the disposal tools (`collect_waste`, `donate`) must be discovered from the tool list rather than an opportunity.

## Probe (fixed seed)
- Command: `node --import /tmp/opencode/register.mjs /tmp/opencode/b059-probe60.ts`
- Seed: `1`
- Observed ledger delta: cash 0; no cull-disposal opportunity in observation
- Source symbols inspected: `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/engine/flower-quality.ts`, `src/farmbench/engine/grade-discounts.ts#GRADE_DISCOUNTS`, `lat.md/environmental-systems.md`

## Fix / residual gap
See `findings-and-fixes.md` for the severity-ranked fix tied to this stage. A passing stage needs no code change; an advisory or dead stage names the live consumer that must be added.
