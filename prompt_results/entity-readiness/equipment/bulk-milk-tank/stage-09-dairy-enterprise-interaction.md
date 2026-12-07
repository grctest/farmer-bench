# Stage 09 - Interaction with the dairy enterprise

**Stage question:** Is the milk loop real, not record-only: `dailyMilkKg` per cow -> 2,000 L buffer -> `dairyTankTick` -> pickup -> quality grade -> cash; does a cooler failure warm +3 C/tick and a `tankDumpNotice` lead to a dumped volume and a saleable loss; does a full tank block milking instead of minting phantom milk?

## Gate verdicts

| Gate | Verdict | Evidence class |
|---|---|---|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Pass | source-verified |
| Effective | Pass | source-verified |
| Observable & recoverable | Pass | source-verified |
| Settled & durable | Pass | source-verified |
| Repeatable & economical | Pass | source-verified |

## Evidence matrix

| Claim | Exact file:line or symbol | Class | Verdict |
|---|---|---|---|
| Daily yield per cow | `src/farmbench/engine/dairy-operations.ts#dailyMilkKg` (lines 152-164) | source-verified | Confirmed |
| Units per head haircut by dump share | `src/farmbench/engine/livestock-tick-helpers.ts#productUnitsPerHead` (lines 480-530) | source-verified | Confirmed |
| Tank tick per herd each tick | `src/farmbench/engine/livestock-tick.ts` lines 1511-1533 | source-verified | Confirmed |
| Full dump zeroes units and books a loss | `src/farmbench/engine/livestock-tick.ts` lines 631-650, 1776 | source-verified | Confirmed |
| Sale applies dump share and spoilage | `src/farmbench/tools/livestock/registry-livestock-sales.ts` lines 1111-1152 | source-verified | Confirmed |
| Full tank blocks collection | `src/farmbench/tools/livestock/registry-livestock.ts` lines 1549-1570 | source-verified | Confirmed |
| Milk grade from components/SCC | `src/farmbench/engine/dairy-operations.ts#milkGrade` (lines 614-629) | source-verified | Confirmed |

## Trace

Cow lactation -> `dailyMilkKg` -> lb units * (1 - dumpShare) -> herd `productUnits` -> collection -> inventory -> sale -> `milkGrade`/spoilage haircut -> cash. Warm/failed tank -> `dairyTankTick` -> dump share -> notice + loss. Full tank -> `TANK_FULL`.

## Source-verified specifics and gaps

- No core-loop defect: milk is not merely logged. A warm tank reduces or zeroes saleable units and a full dump posts a real monetary loss (source-verified).
- A full tank stops further collection rather than creating phantom milk (source-verified).
