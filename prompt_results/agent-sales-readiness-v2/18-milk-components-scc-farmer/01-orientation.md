# Stage 1 - Orientation: components, SCC tier, grade and cold chain before sale

## What the loop needs

Before selling milk the agent should see, from observation and the dairy tools: the settled fat/protein percentages, SCC tier and discount, milk grade, tank temperature and dump share, and the net multiplier the check will use. Design intent: `lat.md/livestock.md` ("Dairy and processing"), `lat.md/environmental-systems.md`.

## Source trace

- Saleable lots (`src/farmbench/engine/observe-views.ts:860-951`): generic grade, moisture, mycotoxin, quote - **no milk-specific fat/protein/SCC/multiplier fields**, even though the milk lot persists them (`src/farmbench/tools/livestock/registry-livestock.ts:2015-2027`: `milkFatPct`, `milkProteinPct`, `scc`, `grade`, `netPriceMultiplier`).
- Herd/milking view (`observe-views.ts:4692-4705`): `milkingsDue/Done/Missed`, `tankTempC`, `scc`.
- `manage_dairy action=get_dairy_status` (`src/farmbench/tools/registry/animal-care.ts:2282-2337`): tank machine, `tankTempC`, cooler capacity vs required, `dumpShare`, milk hold, antibiotic screen, milking counts, `scc`, mastitis, withdrawal, parlor qualification, `enablingTool`.
- `get_herd_status`/livestock observation include herd `milkFatPct`/`milkProteinPct` on individuals, not the lot.

## What works

SCC, mastitis, tank temperature, dump share, holds and withdrawal are visible with enabling tools. Cold-chain status is a first-class readout.

## What is broken or missing

The component percentages and the `netPriceMultiplier` that actually set the check are not readable per stored milk lot before the sale (F-18-02). The agent sees SCC but not the fat/protein or the blended multiplier, so it cannot reconcile the expected milk check against the grade.

## Fix

Project the persisted milk lot fields (`milkFatPct`, `milkProteinPct`, `scc`, `grade`, `netPriceMultiplier`) into the saleable-lot slice, and add derived components to `get_dairy_status`.
